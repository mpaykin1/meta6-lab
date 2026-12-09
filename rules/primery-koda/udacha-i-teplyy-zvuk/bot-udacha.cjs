const { chromium, webkit, devices } = require('playwright');
(async () => {
const which = process.argv[2] || 'chromium';
const br = await (which === 'webkit' ? webkit : chromium).launch();
const ctx = await br.newContext(which === 'webkit' ? { ...devices['iPhone SE'] } : { viewport: { width: 1100, height: 760 } });
const pg = await ctx.newPage(); const errs = [];
pg.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
if (which === 'webkit') await pg.addInitScript(() => { window.t = 1; window.P = 2; window.g = 3; window.W = 4; window.H = 5; });
await pg.goto('file:///home/claude/mc/test.html'); await pg.waitForTimeout(800);
await pg.evaluate(() => { localStorage.clear(); });
await pg.evaluate(() => { const s = document.getElementById('splash'); if (s) s.remove(); document.getElementById('play').click(); }); await pg.waitForTimeout(1500);
const st = () => pg.evaluate(() => { const T = __T, d = T.S.d, L = T.S.lau, p = T.G.player; return { f: d && d.f, eng: d && d.eng, talk: T.TALK.on, lau: L && Math.round(L.hp), Ldown: L && !!L.down, Ldead: L && !!L.dead, wnd: !!(L && L.wnd), foes: T.S.foes.filter(q => !q.dead).length, q: T.ST.q, fail: T.S.failOn, hp: Math.round(p.hp), pdown: !!p.down, pdead: !!p.dead, lc: !!T.S.lc, rise: T.S.riseT > 0, rw: !!T.S.rwFx, kur: Math.round(T.S.kur), kurT: Math.round(T.S.kurT), overT: T.G.overT, rwBtn: !document.getElementById('rewind8').hidden }; });
const tapAll = async (n = 40) => { for (let i = 0; i < n; i++) { const s = await st(); if (!s.talk || s.fail) return; await pg.waitForTimeout(250); await pg.click('#talk', { position: { x: 30, y: 300 } }); } };
const ok = (name, c, s) => console.log((c ? 'PASS ' : 'FAIL ') + name, JSON.stringify(s));
// get to the ambush
await pg.evaluate(() => { const T = __T, p = T.G.player; if (p.inCar) T.toggleCar(); const L = T.S.lau; p.x = L.x + 30; p.y = L.y; });
await pg.waitForTimeout(1200); await tapAll();
for (let i = 0; i < 12; i++) { await tapAll(); const z = await st(); if (z.foes > 0) break; await pg.evaluate(() => { __T.keys.KeyD = true; }); await pg.waitForTimeout(900); await pg.evaluate(() => { __T.keys.KeyD = false; }); await pg.waitForTimeout(600); }
await tapAll(); await pg.waitForTimeout(300);
let s = await st(); console.log('ambush', JSON.stringify(s));
// B: last chance
await pg.evaluate(() => { const T = __T, p = T.G.player; T.ST.diff = 0; T.S.invT = 0; p.hp = 30; p.armor = 0; p.damage(80, { kind: 'bullet', x: p.x + 50, y: p.y }); });
s = await st(); ok('B1 last chance on', s.lc && s.hp >= 12 && !s.pdead, s);
await pg.waitForTimeout(4500); s = await st(); ok('B2 healed, ended', !s.lc && s.hp >= 60, s);
// C: car blows up under the hero -> he falls and gets up
await pg.evaluate(() => { const T = __T, p = T.G.player; T.S.invT = 0; const c = T.G.cars.find(c => !c.dead && !c.driver && T.dist(c.x, c.y, p.x, p.y) < 3000); p.x = c.x; p.y = c.y; T.toggleCar(); window.__c = c; });
await pg.waitForTimeout(300);
await pg.evaluate(() => { const T = __T; T.ST.diff = 3; T.S.kur = 0; T.S.kurT = 0; T.ST.diff = 0; window.__c.explodeNow(); });
await pg.waitForTimeout(200); s = await st(); ok('C1 fell, not dead', s.pdown && !s.pdead && s.overT <= 0, s);
await pg.waitForTimeout(2500); s = await st(); ok('C2 got up', !s.pdown && !s.pdead && s.hp > 0, s);
await tapAll();
// G: Кураж on normal
await pg.evaluate(() => { const T = __T; T.ST.diff = 2; T.S.kur = 95; const q = T.S.foes.find(q => !q.dead && !q.calm); if (q) q.damage(999, { player: true, x: q.x - 20, y: q.y, kind: 'bullet' }); else T.S.kur = 100; });
s = await st(); ok('G Кураж burns', s.kurT > 0 || s.foes === 0, s);
await tapAll(); await pg.evaluate(() => { const T = __T, d = T.S.d; if (d && (d.f === 'meet' || d.f === 'walk')) { d.f = 'walk'; d.t = 9; } }); await pg.waitForTimeout(600); await tapAll();
// A: easiest — Laura is wounded, not dead; standing next to her lifts her
await pg.evaluate(() => { const T = __T; T.ST.diff = 0; const p = T.G.player, L = T.S.lau; p.x = L.x + 20; p.y = L.y; T.S.lau.damage(9999, { player: false, kind: 'bullet', x: 0, y: 0 }); });
await pg.waitForTimeout(300); s = await st(); ok('A1 wounded not dead', s.wnd && s.Ldown && !s.Ldead && !s.fail, s);
await pg.evaluate(() => { const T = __T, p = T.G.player, L = T.S.lau; p.x = L.x + 20; p.y = L.y; });
for (let i = 0; i < 12; i++) { await pg.evaluate(() => { const T = __T, p = T.G.player, L = T.S.lau; p.x = L.x + 20; p.y = L.y; }); await pg.waitForTimeout(250); }
await tapAll(); s = await st(); ok('A2 lifted', !s.Ldown && !s.wnd && s.lau > 0, s);
// D: hard — Laura dies far from the hero, rewind brings her back
await pg.evaluate(() => { const T = __T; T.ST.diff = 3; T.S.kurT = 0; T.S.kur = 0; const p = T.G.player, L = T.S.lau; if (p.inCar) T.toggleCar(); L.down = false; L.wnd = null; L.dead = false; if (L.hp <= 0) L.hp = 50; });
await pg.waitForTimeout(2500); // collect snapshots
await pg.evaluate(() => { const T = __T, p = T.G.player, L = T.S.lau; p.x = L.x + 700; p.y = L.y; });
await pg.waitForTimeout(9000); await tapAll();
await pg.evaluate(() => { const T = __T; T.S.lau.damage(9999, { player: false, kind: 'bullet', x: 0, y: 0 }); });
await pg.waitForTimeout(500); await tapAll(30); await pg.waitForTimeout(800);
s = await st(); ok('D1 fail screen with rewind', s.fail && s.rwBtn, s); await pg.screenshot({ path: '/home/claude/mc/fail8-' + which + '.png' });
await pg.click('#rewind8'); await pg.waitForTimeout(300); s = await st(); ok('D2 rewinding', s.rw && !s.fail, s);
await pg.screenshot({ path: `/home/claude/mc/rw-${which}.png` });
await pg.waitForTimeout(2200); s = await st(); ok('D3 Laura back', !s.rw && !s.Ldead && !s.Ldown && s.lau > 0 && s.f !== 'dead' && !s.fail, s);
// E: madness — hero dies on a job; with a full coin he may rewind
await tapAll();
await pg.evaluate(() => { const T = __T; T.ST.diff = 4; T.S.kur = 0; T.S.invT = 0; T.S.d.eng = true; const p = T.G.player; if (p.inCar) T.toggleCar(); p.damage(9999, { kind: 'bullet', x: p.x + 40, y: p.y }); });
await pg.waitForTimeout(300); s = await st(); ok('E1 hero dead', s.pdead || s.overT > 0, s);
await pg.waitForTimeout(1500); await pg.evaluate(() => { __T.S.kur = 100; }); await pg.waitForTimeout(3500); console.log('pre', JSON.stringify(await st())); await tapAll(); s = await st(); ok('E2 fail + rewind', s.fail && s.rwBtn, s);
await pg.click('#rewind8'); await pg.waitForTimeout(2300); s = await st(); ok('E3 alive again', !s.pdead && !s.fail && s.hp >= 70 && s.kur === 0, s);
// F: whole game from the start
await tapAll();
await pg.evaluate(() => { const T = __T; T.ST.diff = 4; T.S.kur = 0; T.S.invT = 0; T.S.d.eng = true; const p = T.G.player; if (p.inCar) T.toggleCar(); p.damage(9999, { kind: 'bullet', x: p.x + 40, y: p.y }); });
await pg.waitForTimeout(5300); await tapAll(); s = await st(); ok('F1 fail, no rewind on madness', s.fail && !s.rwBtn, s);
await pg.click('#restart8'); await pg.waitForTimeout(2500); await tapAll(); s = await st(); ok('F2 new game', !s.fail && s.q === 0 && !s.pdead, s);
// menu rules
await pg.evaluate(() => document.getElementById('menuBtn').click()); await pg.waitForTimeout(400);
const lm = await pg.evaluate(() => document.getElementById('luckM').textContent.length); ok('menu luck rules', lm > 200, { lm });
// soak: easiest, enemies alive, 25s of fighting
await pg.evaluate(() => { document.getElementById('menuBtn').click(); });
await pg.evaluate(() => { const T = __T; T.ST.diff = 0; });
for (let i = 0; i < 25; i++) { await pg.evaluate(() => { if (__T.TALK.on) __T.TALK.q = []; }); await pg.mouse.down(); await pg.waitForTimeout(500); await pg.mouse.up(); await pg.waitForTimeout(500); }
console.log('end', JSON.stringify(await st()));
console.log('ERRORS', errs.length, errs.slice(0, 5)); await br.close(); })();
