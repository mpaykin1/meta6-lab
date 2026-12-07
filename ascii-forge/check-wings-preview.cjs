// Replay a wings preview without external network requests.
const assert = require('node:assert/strict');
const {mkdir, readFile} = require('node:fs/promises');
const path = require('node:path');
const {chromium, devices, webkit} = require('playwright');

const preview = new URL('http://forge-preview.test/wings-preview.html');
const three = 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
const converter = new URL('https://mpaykin1.github.io/skills/meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/three-ascii.mjs');

async function main() {
  const [input, output, ...engines] = process.argv.slice(2);
  assert(input && output, 'Usage: node check-wings-preview.cjs WINGS_PREVIEW.html SCREENSHOT_DIR [chromium] [webkit]');
  const html = await readFile(input);
  const inputDirectory = path.dirname(input);
  const usesLocalModules = /['"]\.\/vendor\/three\.module\.min\.js['"]/.test(html.toString('utf8'));
  const files = new Map([
    [new URL('./wings.js', preview).href, path.join(inputDirectory, 'wings.js')],
  ]);
  if (usesLocalModules) {
    for (const module of ['three.module.min.js', 'three-ascii.mjs', 'surface.mjs']) {
      const relativePath = 'vendor/' + module;
      files.set(new URL(relativePath, preview).href, path.join(inputDirectory, relativePath));
    }
  } else {
    // Keep replaying older snapshots that still reference the published modules.
    files.set(three, path.join(__dirname, '../games/twilight-isles/lib/three.module.js'));
    files.set(converter.href, path.join(__dirname, 'vendor/three-ascii.mjs'));
    files.set(new URL('./surface.mjs', converter).href, path.join(__dirname, 'vendor/surface.mjs'));
  }
  const bodies = new Map([[preview.href, html]]);
  for (const [url, filename] of files) bodies.set(url, await readFile(filename));

  for (const engine of engines.length ? engines : ['chromium', 'webkit']) {
    const browserType = {chromium, webkit}[engine];
    assert(browserType, 'Unknown browser: ' + engine);
    const browser = await browserType.launch(engine === 'chromium' ? {
      executablePath: process.env.FORGE_CHROMIUM || undefined,
      args: ['--enable-unsafe-swiftshader'],
    } : {});
    try {
      const folder = path.join(output, engine);
      await mkdir(folder, {recursive: true});
      const page = await browser.newPage({
        ...devices['iPhone 13'],
        serviceWorkers: 'block',
      });
      const errors = [];
      const served = new Set();
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await page.route('**/*', route => {
        const url = route.request().url();
        const body = bodies.get(url);
        if (!body) {
          errors.push('Unexpected network request: ' + url);
          return route.abort();
        }
        served.add(url);
        return route.fulfill({
          contentType: url === preview.href ? 'text/html; charset=utf-8' : 'text/javascript',
          headers: {'access-control-allow-origin': '*'},
          body,
        });
      });

      await page.goto(preview.href);
      const canvas = page.locator('canvas');
      await canvas.waitFor();
      const first = await page.screenshot({path: path.join(folder, 'wings-1.png')});
      assert.deepEqual([...served].sort(), [...bodies.keys()].sort(), 'All modules must be served locally');
      assert.deepEqual(errors, []);
      await page.waitForTimeout(400);
      assert(!first.equals(await page.screenshot()), 'The first variant must animate');
      for (const variant of [2, 3]) {
        await page.locator('#variant').tap({timeout: 5000});
        await page.screenshot({path: path.join(folder, 'wings-' + variant + '.png')});
      }
      await page.locator('#ascii').tap({timeout: 5000});
      await page.screenshot({path: path.join(folder, 'wings-3-original.png')});
      assert.deepEqual(errors, []);
      console.log(engine + ' captured three wing variants and one original frame');
    } finally {
      await browser.close();
    }
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
