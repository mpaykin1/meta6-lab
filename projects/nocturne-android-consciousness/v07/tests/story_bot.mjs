// Regression bot for the v0.6 story on any build: first choice -> boat -> 3 relay nodes (choice index per prompt).
// Run: node v07/tests/story_bot.mjs <html> <choiceIndex 0|1> [outDir]
import { chromium, webkit, devices } from 'playwright';
process.on('uncaughtException', e => { console.error(e); process.exit(1); });
process.on('unhandledRejection', e => { console.error(e); process.exit(1); });
import http from 'http'; import fs from 'fs';
const [file, pick = '0', out = 'story_out'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); fs.createReadStream(file).pipe(r); }).listen(0);
const useWebKit = process.env.BROWSER === 'webkit';
const b = await (useWebKit ? webkit.launch() : chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }));
const p = await b.newPage({ ...(useWebKit ? devices['iPhone 13'] : {}), viewport: { width: +(process.env.VW || 844), height: +(process.env.VH || 390) }, hasTouch: true, isMobile: true });
if (useWebKit) await p.addInitScript(() => { for (const k of ['t','P','g','W','H']) Object.defineProperty(window,k,{value:Object.freeze({sentinel:k}),writable:true,configurable:true}); });
const errors = []; p.on('pageerror', e => errors.push(e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/`);
const log = [], choices = [];
let completed = false;
if (!['0','1','2'].includes(pick)) throw new Error('Invalid story branch '+pick);
const T0 = Date.now();
while (Date.now() - T0 < 240000) {
  const st = await p.evaluate(() => ({ m: document.getElementById('mission').textContent, nav: document.getElementById('nav').textContent,
    acts: [...document.querySelectorAll('#actions button')].filter(b => !b.disabled && b.offsetParent).map(b => b.textContent), scan: !document.getElementById('scan').disabled }));
  if (log.at(-1) !== st.m) { log.push(st.m); console.log('·', st.m, '|', st.acts.join(' / ')); }
  if (/Глава завершена|свободное плавание/.test(st.nav) || st.acts.includes('Начать заново')) { completed = true; console.log('STORY COMPLETE'); break; }
  const real = st.acts.filter(a => a !== 'Городская сеть' && a !== 'Начать заново');
  if (real.length) { const i = Math.min(+pick, real.length - 1); choices.push({mission: st.m, options: real, selected: i, text: real[i]}); await p.locator('#actions button', { hasText: real[i] }).first().click(); await p.waitForTimeout(900); continue; }
  const m = st.nav.match(/([\d.]+) м ([←→])/), sp = st.nav.match(/Скорость ([\d.-]+)/);
  if (m) {
    const d = +m[1], arrow = m[2], v = sp ? +sp[1] : 0;
    if (d < 0.9 && Math.abs(v) < 0.25) { await p.keyboard.press('KeyE'); await p.waitForTimeout(700); }
    else { const key = arrow === '←' ? 'ArrowLeft' : 'ArrowRight'; await p.keyboard.down(key); await p.waitForTimeout(Math.min(600, 60 + d * 40)); await p.keyboard.up(key); await p.waitForTimeout(d < 3 ? 900 : 250); }
  } else await p.waitForTimeout(500);
}
await p.screenshot({ path: `${out}/final.png` });
const save = await p.evaluate(() => { const r = localStorage.getItem('nocturne-world-v4'); return r ? JSON.parse(r) : null; });
if (useWebKit) { const changed = await p.evaluate(() => ['t','P','g','W','H'].filter(k => window[k]?.sentinel !== k)); if (changed.length) errors.push('Global canaries overwritten: '+changed.join(',')); }
const covered = choices.some(c => c.selected === +pick && c.options.length > +pick);
fs.writeFileSync(`${out}/story.json`, JSON.stringify({ completed, pick: +pick, covered, choices, log, errors, saveKeys: save && Object.keys(save) }, null, 1));
console.log('MISSIONS', log.length, 'ERRORS', errors.length, errors.join('|'), 'SAVE', save && Object.keys(save).join(','));
await b.close(); srv.close();
if (!completed || !covered || !save || errors.length) { console.error('FAIL story not complete, branch not covered, save missing or page errors'); process.exitCode = 1; }
