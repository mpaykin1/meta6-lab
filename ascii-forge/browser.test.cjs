const assert = require('node:assert/strict');
const {randomInt} = require('node:crypto');
const {readFile} = require('node:fs/promises');
const {mkdir, writeFile} = require('node:fs/promises');
const {createServer} = require('node:http');
const path = require('node:path');
const {chromium, devices, webkit} = require('playwright');

async function serve(request, response) {
  const sharedThree = '/games/twilight-isles/lib/three.module.js';
  const filename = request.url === sharedThree
    ? '..' + sharedThree
    : request.url.replace(/^\/ascii-forge\//, '');
  if (filename !== '..' + sharedThree &&
      (!/^[\w./-]*$/.test(filename) || filename.startsWith('/') || filename.split('/').includes('..'))) {
    response.writeHead(404).end();
    return;
  }
  const mime = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json'};
  try {
    const body = await readFile(path.join(__dirname, filename || 'index.html'));
    response.writeHead(200, {'Content-Type': mime[path.extname(filename || 'index.html')]});
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
}

const effects = [
  ['рассвет', 'dawn'],
  ['светлячки', 'fireflies'],
  ['дождь', 'rain'],
  ['снег', 'snow'],
  ['пепел', 'ash'],
];

// Keep the all-effects case and allow a failed random sample to be replayed.
const omitted = Number(process.env.FORGE_OMIT_MASK ?? randomInt(1, 31));

async function checkPhraseMatrix(page, engine) {
  const output = process.env.FORGE_SCREENSHOTS && path.join(process.env.FORGE_SCREENSHOTS, engine);
  const canvas = page.locator('#world');
  const toggle = page.locator('#menuToggle');
  const availability = page.locator('#availability');
  const input = page.locator('#phrase');
  const cases = [];
  // Select 30 of the 31 nonempty combinations, including the all-effects case.
  for (let mask = 1; mask < 32; mask++) {
    if (mask === omitted) continue;
    const selected = effects.filter((_, index) => mask & (1 << index));
    cases.push({
      phrase: selected.map(([word]) => word).join(' '),
      expected: 'Effects: ' + selected.map(([, id]) => id).join(', ') + '.',
      file: String(mask).padStart(2, '0') + '.png',
    });
  }
  if (output) {
    await mkdir(output, {recursive: true});
    await writeFile(path.join(output, 'phrases.json'), JSON.stringify(cases, null, 2) + '\n');
  }

  for (const {phrase, expected, file} of cases) {
    await toggle.tap();
    await input.fill(phrase);
    await page.locator('#submit').tap();
    assert.equal(await availability.textContent(), expected, phrase);
    await toggle.tap();
    const visibleText = await page.evaluate(() => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      const visible = [];
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const value = node.textContent.trim();
        if (!value || getComputedStyle(node.parentElement).visibility !== 'visible') continue;
        range.selectNodeContents(node);
        if ([...range.getClientRects()].some(rect => rect.width > 0 && rect.height > 0)) {
          visible.push(value);
        }
      }
      return visible;
    });
    assert.deepEqual(visibleText, [], phrase);
    if (output) await canvas.screenshot({path: path.join(output, file)});
  }

  const box = await canvas.boundingBox();
  assert(box, 'The world canvas must be visible');
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    assert.deepEqual(await page.evaluate(() => [scrollX, scrollY]), [0, 0]);
    assert.deepEqual(await canvas.boundingBox(), box);
    await page.waitForTimeout(500);
  }
  console.log(engine + ' PASS 30 effect phrases and 20 seconds of touch input; omitted mask ' + omitted);
}

async function check(browser, device, url) {
  const page = await browser.newPage(device);
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' || message.text().startsWith('ASCII material:')) {
        errors.push(message.text());
      }
    });
    if (url.endsWith('/standalone.html')) {
      await page.route('**/*', route => {
        if (route.request().url() === url) return route.continue();
        errors.push('Unexpected offline request: ' + route.request().url());
        return route.abort();
      });
    }
    await page.addInitScript(() => Object.assign(window, {t: 1, P: 2, g: 3, W: 4, H: 5}));
    await page.goto(url);
    await page.locator('#menuToggle').tap();
    const input = page.locator('#phrase');
    await input.fill('рассвет леса снег пепел дождь светлячки');
    await page.locator('#submit').tap();
    assert.equal(await page.locator('#availability').textContent(), 'Effects: dawn, snow, ash, rain, fireflies.');
    await page.locator('#menuToggle').tap();
    const canvas = page.locator('#world');
    const frame = await canvas.screenshot();
    await page.waitForTimeout(500);
    assert(!frame.equals(await canvas.screenshot()), 'The scene must animate with all five modifiers');
    await page.locator('#menuToggle').tap();
    await input.fill('');
    await page.locator('#submit').tap();
    assert.equal(await page.locator('#availability').textContent(), 'Scene reset.');
    assert.deepEqual(await page.evaluate(() => [scrollX, scrollY]), [0, 0]);
    if (url.endsWith('/')) {
      await page.locator('#menuToggle').tap();
      await checkPhraseMatrix(page, browser.browserType().name());
    }
    assert(await page.locator('#fatal').isHidden());
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function main() {
  assert(Number.isInteger(omitted) && omitted >= 1 && omitted <= 30,
    'FORGE_OMIT_MASK must be an integer from 1 to 30');
  console.log('Forge phrase sample: FORGE_OMIT_MASK=' + omitted);
  const server = createServer(serve);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const origin = 'http://127.0.0.1:' + server.address().port + '/ascii-forge';
  const urls = [origin + '/', origin + '/standalone.html'];
  try {
    for (const engine of process.argv.slice(2).length ? process.argv.slice(2) : ['chromium', 'webkit']) {
      const browser = await {chromium, webkit}[engine].launch(engine === 'chromium' ? {
        executablePath: process.env.FORGE_CHROMIUM || undefined,
        args: ['--enable-unsafe-swiftshader'],
      } : {});
      try {
        for (const url of urls) {
          await check(browser, devices['iPhone 13'], url);
          console.log(engine + ' PASS ' + url);
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    server.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
