const assert = require('node:assert/strict');
const {readFile, mkdir, writeFile} = require('node:fs/promises');
const {createServer} = require('node:http');
const path = require('node:path');
const {chromium, webkit} = require(process.env.FORGE_PLAYWRIGHT || 'playwright');
const root = path.resolve(__dirname, '../..');

async function completedFrame(page) {
  await page.evaluate(() => {
    const original = window.requestAnimationFrame;
    const state = {url:null,error:null};
    const wrapper = callback => original.call(window, time => {
      callback(time);
      if (state.url || state.error) return;
      try {
        const canvas = document.querySelector('#c'), gl = canvas.getContext('webgl2');
        if(gl.isContextLost() || gl.getParameter(gl.FRAMEBUFFER_BINDING) !== null) throw Error('No completed on-screen frame');
        gl.finish();state.url=canvas.toDataURL('image/png');
      } catch(error) {state.error=error.message;}
    });
    window.requestAnimationFrame=wrapper;
    window.__voxelFrameCapture={state,restore(){
      if(window.requestAnimationFrame !== wrapper) throw Error('Frame capture ownership changed');
      window.requestAnimationFrame=original;delete window.__voxelFrameCapture;
    }};
  });
  let state;
  try {
    await page.waitForFunction(() => window.__voxelFrameCapture.state.url || window.__voxelFrameCapture.state.error,null,{polling:100,timeout:15000});
    state=await page.evaluate(() => window.__voxelFrameCapture.state);
  } finally {await page.evaluate(() => window.__voxelFrameCapture.restore());}
  assert.equal(state.error,null);
  return Buffer.from(state.url.split(',')[1],'base64');
}

async function worldColors(page,png) {
  return page.evaluate(async data => {
    const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const context=canvas.getContext('2d');context.drawImage(image,0,0);
    // Diagnostic PNG inspection only; this canvas never renders the game.
    const x=Math.round(image.width*20/390),y=Math.round(image.height*180/844);
    const pixels=context.getImageData(x,y,Math.round(image.width*350/390),Math.round(image.height*540/844)).data;
    const colors=new Set();for(let i=0;i<pixels.length;i+=16)colors.add((pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4));
    return colors.size;
  },png.toString('base64'));
}

async function main() {
  const server = createServer(async (req, res) => {
    const relative = decodeURIComponent(req.url.split('?')[0]);
    const filename = path.resolve(root, '.' + relative);
    if (!filename.startsWith(root + path.sep)) return res.writeHead(403).end();
    try {
      const body = await readFile(filename.endsWith(path.sep) ? filename + 'index.html' : filename);
      const mime = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json'};
      res.writeHead(200, {'Content-Type':mime[path.extname(filename)] || 'application/octet-stream'}).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const output = process.env.FORGE_SCREENSHOTS || path.resolve(root, '../forge-voxel-captures');
  await mkdir(output, {recursive:true});
  try {
    for (const name of (process.env.FORGE_BROWSERS || 'chromium,webkit').split(',')) {
      const browser = await ({chromium,webkit}[name]).launch({headless:true,
        ...(name === 'chromium' && process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {})});
      try {
        const page = await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
        page.on('response', response => { if(response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
        await page.addInitScript(() => {
          for (const key of ['t','P','g','W','H']) globalThis[key] = 'occupied-' + key;
        });
        await page.goto(`http://127.0.0.1:${server.address().port}/ascii-forge/voxel/index.html`);
        // Реальный ввод через меню ☰: собор, дракон, лес и второй вариант той же фразы (БЕЗ ПОВТОРОВ).
        await page.waitForFunction(() => window.Forge && !window.Forge.busy() && window.Forge.state().seed, null, {timeout:90000});
        const reports = [], seen = new Map();let lastCathedralSeed=null;
        for (const [variant, phrase] of ['построили готический собор','прилетел огненный дракон','вырос лес','построили готический собор'].entries()) {
          await page.locator('#forgeMenu').click();
          await page.locator('#forgePhrase').fill(phrase);
          await page.getByRole('button', {name:'Создать',exact:true}).click();
          assert.equal(await page.locator('#forgePanel').isHidden(), true, 'меню закрывается после создания');
          await page.waitForFunction(() => !window.Forge.busy(), null, {timeout:90000});
          await page.waitForTimeout(1500);
          const report = {phrase, ...(await page.evaluate(() => window.Forge.state()))};
          if(phrase.includes('собор')){
            assert.equal(report.entity,'city');assert.equal(report.variant,'cathedral');
            assert.deepEqual(report.parts,['cathedral-foundation','cathedral-nave','cathedral-crown']);
            assert.ok(report.cells>500,'UI must build the actual stamp volume');
            if(lastCathedralSeed!==null)assert.notEqual(report.seed%3,lastCathedralSeed%3,'repeat cathedral must change a geometry variant, not only seed');
            lastCathedralSeed=report.seed;
          }
          assert.equal(await page.locator('#error').isVisible(), false);
          assert.deepEqual(await page.evaluate(() => ['t','P','g','W','H'].map(k => globalThis[k])), ['t','P','g','W','H'].map(k => 'occupied-' + k));
          const visibleText = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.offsetParent && !e.children.length && e.textContent.trim() && !e.closest('#forgePanel') && !e.closest('#controls') && e.id !== 'forgeMenu').length);
          assert.equal(visibleText, 0, 'ЧИСТЫЙ ЭКРАН: на игровом экране нет текста');
          const native=await completedFrame(page);
          await writeFile(path.join(output,`${name}-scene-${variant}.native.png`),native);
          const screenshot=await page.screenshot({path:path.join(output, `${name}-scene-${variant}.png`)});
          report.pageWorldColors=await worldColors(page,screenshot);
          report.nativeWorldColors=await worldColors(page,native);
          assert.ok(report.nativeWorldColors>=8,`Native world blank: ${JSON.stringify(report)}`);
          assert.ok(report.pageWorldColors>=8,`Page world blank: ${JSON.stringify(report)}`);
          if (seen.has(phrase)) assert.notEqual(seen.get(phrase), report.seed, 'та же фраза — другой seed и другая сборка');
          seen.set(phrase, report.seed);
          reports.push(report);
        }
        assert.equal(errors.length, 0, errors.join('\n'));
        await writeFile(path.join(output, `${name}-report.json`), JSON.stringify({reports,errors},null,2));
        console.log(JSON.stringify({browser:name,variants:reports,errors}));
      } finally { await browser.close(); }
    }
  } finally { await new Promise(resolve => server.close(resolve)); }
}
main().catch(error => {console.error(error);process.exitCode=1;});
