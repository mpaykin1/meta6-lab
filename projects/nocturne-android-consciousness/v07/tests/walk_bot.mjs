// NOCTURNE v0.7 district bot: drives the real build with keyboard input and asserts physics state.
// Run: node v07/tests/walk_bot.mjs [html] [outDir]   (needs playwright + chromium; set CHROME=/path if not default)
import { chromium, webkit, devices } from 'playwright';
process.on('uncaughtException', e => { console.error(e); process.exit(1); });
process.on('unhandledRejection', e => { console.error(e); process.exit(1); });
import http from 'http'; import fs from 'fs'; import path from 'path';
const file = path.resolve(process.argv[2] || new URL('../NOCTURNE_Android_Consciousness_v07.html', import.meta.url).pathname);
const out = process.argv[3] || 'walk_bot_out'; fs.mkdirSync(out, { recursive: true });
const vw = +(process.env.VW || 844), vh = +(process.env.VH || 390);
const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); fs.createReadStream(file).pipe(r); }).listen(0);
const url = `http://127.0.0.1:${srv.address().port}/`;
const useWebKit = process.env.BROWSER === 'webkit';
const b = await (useWebKit ? webkit.launch() : chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }));
const ctx = await b.newContext({ ...(useWebKit ? devices['iPhone 13'] : {}), viewport: { width: vw, height: vh }, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
if (useWebKit) await p.addInitScript(() => { for (const k of ['t','P','g','W','H']) Object.defineProperty(window,k,{value:Object.freeze({sentinel:k}),writable:true,configurable:true}); });
const errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const results = []; const ok = (name, cond, info = '') => { results.push({ name, pass: !!cond, info }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); };
const S = () => p.evaluate(() => window.__walk.state);
const hold = async (key, ms) => { await p.keyboard.down(key); await p.waitForTimeout(ms); await p.keyboard.up(key); };
const shot = n => p.screenshot({ path: `${out}/${n}.png` });
const until = async (fn, ms = 15000, step = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const s = await S(); if (fn(s)) return s; await p.waitForTimeout(step); } return S(); };
await p.goto(url); await p.waitForTimeout(2500);
await shot('00_start');
// first moral choice (release beam) -> mission done
await p.waitForSelector('#actions button', { timeout: 20000 });
await p.locator('#actions button').first().click();
await p.waitForFunction(() => window.__game.missionDone, null, { timeout: 30000 });
ok('mission done before walking', true);
await p.waitForSelector('#walkButton:not([hidden])', { timeout: 5000 });
ok('walk button visible after first choice', await p.isVisible('#walkButton'));
await p.click('#walkButton'); await p.waitForTimeout(1500);
let s = await S(); ok('entered body on own roof', s.active && s.lane === 'roof' && Math.abs(s.y - 4.067) < .02, JSON.stringify(s));
const vis = await p.evaluate(() => [...document.querySelectorAll('#hud *')].filter(e => e.offsetParent && e.children.length === 0 && e.textContent.trim() && !e.closest('button')).map(e => e.textContent.trim()));
ok('clean screen: no visible text while walking', vis.length === 0, JSON.stringify(vis));
await shot('01_body_on_roof');
// walk left: odd roof -> catwalk (descending) -> Lira's roof
await p.keyboard.down('ArrowLeft');
s = await until(s => s.surf === 'bridge', 12000); ok('walks onto CITY-21 catwalk', s.surf === 'bridge', JSON.stringify(s));
await shot('02_on_catwalk');
s = await until(s => s.surf === 'roof' && s.x < 2.55, 12000); ok('crosses catwalk to Lira roof', s.surf === 'roof' && Math.abs(s.y - 3.479) < .02, JSON.stringify(s));
ok('automatic sprint after holding', ['run', 'walk'].includes(s.clip), s.clip);
await p.keyboard.up('ArrowLeft'); await until(s => s.clip === 'idle', 4000);
// position over the fire escape (cx = 1.43)
let tries = 0;
while (tries++ < 30) { s = await S(); if (Math.abs(s.x - 1.43) < .25) break; await hold(s.x > 1.43 ? 'ArrowLeft' : 'ArrowRight', 90); await p.waitForTimeout(250); }
await until(s => s.clip === 'idle', 3000);
s = await S(); ok('stands above fire escape', Math.abs(s.x - 1.43) < .3, JSON.stringify(s));
await p.keyboard.press('ArrowDown');
s = await until(s => !s.air && s.surf === 'deck', 5000); ok('steps over parapet onto top deck', s.surf === 'deck' && Math.abs(s.y - 2.686) < .03 && s.lane.startsWith('esc'), JSON.stringify(s));
await shot('03_top_deck');
// descend all four flights (zigzag) with ▼ + direction
let deckYs = [s.y];
for (let k = 0; k < 4; k++) {
  const st = await S();
  const flights = await p.evaluate(lane => window.__district.S.filter(f => f.lane === lane && f.kind === 'flight').map(f => ({ x0: f.x0, x1: f.x1, y0: f.y0, y1: f.y1 })), st.lane);
  const f = flights.find(f => Math.abs(f.y1 - st.y) < .03); if (!f) break;
  for (let i = 0; i < 40; i++) { const q = await S(); if (Math.abs(q.x - f.x1) < .1) break; await hold(q.x > f.x1 ? 'ArrowLeft' : 'ArrowRight', 70); await p.waitForTimeout(180); }
  await until(s => s.clip === 'idle', 2500);
  const dirKey = f.x0 < f.x1 ? 'ArrowLeft' : 'ArrowRight';
  await p.keyboard.down('ArrowDown'); await p.keyboard.down(dirKey);
  const on = await until(s => s.surf === 'flight', 2500);
  if (k === 1) await shot('04_on_flight');
  if (k === 0) ok('takes the flight down with stairs_down clip', on.surf === 'flight' && on.clip === 'stairs_down', JSON.stringify(on));
  const after = await until(s => s.surf === 'deck' && Math.abs(s.y - f.y0) < .03, 9000);
  await p.keyboard.up(dirKey); await p.keyboard.up('ArrowDown');
  deckYs.push(after.y);
}
ok('descended 5 decks of the escape', deckYs.length === 5 && Math.abs(deckYs[4] - .385) < .03, deckYs.map(y => y.toFixed(3)).join(' '));
await until(s => s.clip === 'idle', 3000);
// jump from bottom deck to the statue pier (left)
await p.keyboard.down('ArrowRight'); await until(s => s.x > 1.78, 6000); await p.keyboard.up('ArrowRight'); await until(s => s.clip === 'idle', 3000);
await p.keyboard.down('ArrowLeft'); await until(s => s.x < 1.0 && s.facing < 0, 8000); await p.keyboard.press('Space');
s = await until(s => s.air, 2000); ok('jump: airborne', s.air, JSON.stringify(s));
await shot('05_jump');
s = await until(s => !s.air && !['jump_anticipation', 'jump_takeoff'].includes(s.clip), 4000);
await p.keyboard.up('ArrowLeft');
ok('lands on pier (CITY-18 pedestal)', s.surf === 'pier' && Math.abs(s.y - .856) < .03, JSON.stringify(s));
await until(s => s.clip === 'idle', 3000); await shot('06_pier');
// walk off the pier west end into the canal -> splash -> respawn with recovery
await p.keyboard.down('ArrowLeft');
s = await until(s => s.sunk, 15000); ok('falls into canal (splash)', s.sunk, JSON.stringify(s));
await p.keyboard.up('ArrowLeft'); await p.waitForTimeout(500); await shot('07_splash');
s = await until(s => !s.sunk && s.clip === 'recovery', 4000); ok('respawns at last safe surface with recovery clip', !s.sunk && s.clip === 'recovery', JSON.stringify(s));
await until(s => s.clip === 'idle', 4000);
// climb back up: deck 0 -> flights up with ▲
s = await S();
if (s.surf === 'pier') { // walk/jump to escape bottom deck to the east
  await p.keyboard.down('ArrowRight'); await until(s => s.x > -1.0, 8000); await p.keyboard.press('Space');
  await until(s => !s.air && s.surf === 'deck', 5000); await p.keyboard.up('ArrowRight');
}
s = await S(); ok('back on escape bottom deck', s.surf === 'deck', JSON.stringify(s));
for (let k = 0; k < 4; k++) {
  const st = await S();
  const flights = await p.evaluate(lane => window.__district.S.filter(f => f.lane === lane && f.kind === 'flight').map(f => ({ x0: f.x0, x1: f.x1, y0: f.y0, y1: f.y1 })), st.lane);
  const f = flights.find(f => Math.abs(f.y0 - st.y) < .03); if (!f) break;
  for (let i = 0; i < 40; i++) { const q = await S(); if (Math.abs(q.x - f.x0) < .1) break; await hold(q.x > f.x0 ? 'ArrowLeft' : 'ArrowRight', 70); await p.waitForTimeout(180); }
  await until(s => s.clip === 'idle', 2500);
  const dirKey = f.x1 > f.x0 ? 'ArrowRight' : 'ArrowLeft';
  await p.keyboard.down('ArrowUp'); await p.waitForTimeout(60); await p.keyboard.down(dirKey);
  await until(s => s.surf === 'flight', 2500);
  await until(s => s.surf === 'deck' && Math.abs(s.y - f.y1) < .03, 9000);
  await p.keyboard.up(dirKey); await p.keyboard.up('ArrowUp');
}
s = await S(); ok('climbed to the top deck with stairs_up', Math.abs(s.y - 2.686) < .03, JSON.stringify(s));
await until(s => s.clip === 'idle', 3000);
await p.keyboard.press('Space');
const trace = []; for (let i = 0; i < 25; i++) { trace.push(await S()); if (trace.at(-1).surf === 'roof' && !trace.at(-1).air) break; await p.waitForTimeout(100); }
s = await until(s => !s.air && s.surf === 'roof', 3000);
if (s.surf !== 'roof') console.log('TRACE', trace.map(q => `${q.clip}/${q.surf}/${q.y.toFixed(2)}/${q.lane}`).join(' ')); ok('jumps from top deck back onto the roof', s.surf === 'roof' && s.lane === 'roof', JSON.stringify(s));
await until(s => s.clip === 'idle', 3000);
// door in the roof hut (x = 1.9) -> stairwell transit -> bottom deck
for (let i = 0; i < 40; i++) { const q = await S(); if (Math.abs(q.x - 1.9) < .2) break; await hold(q.x > 1.9 ? 'ArrowLeft' : 'ArrowRight', 70); await p.waitForTimeout(200); }
await until(s => s.clip === 'idle', 3000);
await p.keyboard.press('KeyE');
s = await until(s => s.surf === 'deck' && s.y < .5, 5000); ok('roof door -> stairwell -> bottom deck', s.surf === 'deck' && s.y < .5, JSON.stringify(s));
// exit body, save, reload, restore
await p.waitForTimeout(1800);
await p.keyboard.press('KeyF'); await p.waitForTimeout(500);
s = await S(); ok('leaves body (shutdown, dormant)', !s.active && s.clip === 'shutdown', JSON.stringify(s));
const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('nocturne-world-v4')).walker);
ok('save contains walker snapshot', saved && saved.v === 1, JSON.stringify(saved));
await p.reload(); await p.waitForTimeout(2500);
s = await S(); ok('restored body position after reload', Math.abs(s.x - saved.x) < 1e-6 && s.lane === saved.lane, JSON.stringify(s));
const fps = await p.evaluate(() => new Promise(r => { let n = 0, t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / 3); }; requestAnimationFrame(f); }));
ok('frame loop alive after reload', fps > 20, fps.toFixed(1) + ' fps (headless SwiftShader)');
await p.click('#walkButton'); await p.waitForTimeout(2000); s = await S(); ok('re-enter body plays recovery from dormant pose', s.active && ['recovery', 'idle'].includes(s.clip), JSON.stringify(s));
await shot('08_reentered');
if (useWebKit) { const changed = await p.evaluate(() => ['t','P','g','W','H'].filter(k => window[k]?.sentinel !== k)); ok('global canaries preserved', changed.length === 0, changed.join(',')); }
ok('no page errors', errors.length === 0, errors.join(' | '));
fs.writeFileSync(`${out}/results.json`, JSON.stringify({ results, errors }, null, 1));
console.log(results.filter(r => !r.pass).length ? 'BOT: FAILURES ' + results.filter(r => !r.pass).length : 'BOT: ALL PASS');
await b.close(); srv.close();
process.exitCode = results.some(r => !r.pass) || !results.length ? 1 : 0;
