// Regression bot for the v0.6 story on any build: first choice -> boat -> 3 relay nodes (choice index per prompt).
// Run: node v07/tests/story_bot.mjs <html> <choiceIndex 0|1> [outDir]
import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs';
const [file, pick = '0', out = 'story_out'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); fs.createReadStream(file).pipe(r); }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const errors = []; p.on('pageerror', e => errors.push(e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/`);
const log = [];
const T0 = Date.now();
while (Date.now() - T0 < 240000) {
  const st = await p.evaluate(() => ({ m: document.getElementById('mission').textContent, nav: document.getElementById('nav').textContent,
    acts: [...document.querySelectorAll('#actions button')].filter(b => !b.disabled && b.offsetParent).map(b => b.textContent), scan: !document.getElementById('scan').disabled }));
  if (log.at(-1) !== st.m) { log.push(st.m); console.log('·', st.m, '|', st.acts.join(' / ')); }
  if (/Глава завершена|свободное плавание/.test(st.nav) || st.acts.includes('Начать заново')) { console.log('STORY COMPLETE'); break; }
  const real = st.acts.filter(a => a !== 'Городская сеть' && a !== 'Начать заново');
  if (real.length) { const i = Math.min(+pick, real.length - 1); await p.locator('#actions button', { hasText: real[i] }).first().click(); await p.waitForTimeout(900); continue; }
  const m = st.nav.match(/([\d.]+) м ([←→])/), sp = st.nav.match(/Скорость ([\d.-]+)/);
  if (m) {
    const d = +m[1], arrow = m[2], v = sp ? +sp[1] : 0;
    if (d < 0.9 && Math.abs(v) < 0.25) { await p.keyboard.press('KeyE'); await p.waitForTimeout(700); }
    else { const key = arrow === '←' ? 'ArrowLeft' : 'ArrowRight'; await p.keyboard.down(key); await p.waitForTimeout(Math.min(600, 60 + d * 40)); await p.keyboard.up(key); await p.waitForTimeout(d < 3 ? 900 : 250); }
  } else await p.waitForTimeout(500);
}
await p.screenshot({ path: `${out}/final.png` });
const save = await p.evaluate(() => { const r = localStorage.getItem('nocturne-world-v4'); return r ? JSON.parse(r) : null; });
fs.writeFileSync(`${out}/story.json`, JSON.stringify({ log, errors, saveKeys: save && Object.keys(save) }, null, 1));
console.log('MISSIONS', log.length, 'ERRORS', errors.length, errors.join('|'), 'SAVE', save && Object.keys(save).join(','));
await b.close(); srv.close();
