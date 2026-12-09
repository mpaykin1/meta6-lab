const { chromium, webkit, devices } = require('playwright');
(async () => {
const which = process.argv[2] || 'chromium', diff = +(process.argv[3] || 0);
const br = await (which === 'webkit' ? webkit : chromium).launch();
const ctx = await br.newContext(which === 'webkit' ? { ...devices['iPhone SE'] } : { viewport: { width: 1100, height: 760 } });
const pg = await ctx.newPage(); const errs = [];
pg.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 300)));
await pg.goto('file:///home/claude/mc/test.html'); await pg.waitForTimeout(800);
await pg.evaluate(() => { localStorage.clear(); });
await pg.evaluate(() => { const s = document.getElementById('splash'); if (s) s.remove(); document.getElementById('play').click(); }); await pg.waitForTimeout(1500);
await pg.evaluate((v) => { __T.ST.diff = v; }, diff);
const st = () => pg.evaluate(() => { const T = __T, d = T.S.d, L = T.S.lau, p = T.G.player; return { f: d && d.f, talk: T.TALK.on, fail: T.S.failOn, hp: Math.round(p.hp), dead: p.dead, foes: T.S.foes.filter(q => !q.dead).length, L: L && Math.round(L.hp), wnd: !!(L && L.wnd) }; });
const skip = () => pg.evaluate(() => { const T = __T; if (T.TALK.on) { T.TALK.q = []; T.talkTap && T.talkTap(); } });
await pg.evaluate(() => { const T = __T, p = T.G.player; if (p.inCar) T.toggleCar(); const L = T.S.lau; p.x = L.x + 30; p.y = L.y; T.S.d.lastCar = null; });
for (let i = 0; i < 20; i++) { await skip(); await pg.waitForTimeout(300); const z = await st(); if (z.f === 'fight') break; if (z.f === 'walk') await pg.evaluate(() => { __T.S.d.t = 9; }); }
let fails = 0, deaths = 0, minHp = 100, wounds = 0, lw = false, ld = false;
for (let i = 0; i < 120; i++) { // 60 s standing in the crossfire, shooting back now and then
  await skip(); if (i % 3 === 0) { await pg.mouse.move(600, 380); await pg.mouse.down(); await pg.waitForTimeout(150); await pg.mouse.up(); }
  await pg.waitForTimeout(350); const z = await st();
  if (z.fail) { fails++; await pg.evaluate(() => document.getElementById('again').click()); }
  if (z.dead && !ld) deaths++; ld = z.dead; if (z.wnd && !lw) wounds++; lw = z.wnd; minHp = Math.min(minHp, z.hp);
  if (z.wnd) await pg.evaluate(() => { const T = __T, p = T.G.player, L = T.S.lau; if (!p.inCar) { p.x = L.x + 20; p.y = L.y; } });
  if (z.foes === 0 && z.f === 'fight') await pg.evaluate(() => { const T = __T; for (let k = 0; k < 2; k++) { } });
}
console.log(which, 'diff', diff, { fails, deaths, wounds, minHp, end: await st() }, 'ERR', errs.slice(0, 3)); await br.close(); })();
