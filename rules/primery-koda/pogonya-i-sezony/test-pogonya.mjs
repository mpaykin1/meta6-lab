// Проверка механик погони и времён года: node test-pogonya.mjs [папка-копия] → «ИТОГ: PASS». Без браузера, без библиотек.
import path from 'node:path';
const dir = process.argv[2] ? path.resolve(process.argv[2], 'pogonya-i-sezony') : import.meta.dirname;
const M = async f => import('file://' + path.join(dir, f));
const V = await M('vremya.mjs'), Sd = await M('sledy.mjs'), L = await M('lyod.mjs'), Pz = await M('poezda.mjs'), Vl = await M('volki.mjs'), O = await M('oruzhie.mjs'), Gs = await M('gorod-svet.mjs'), Vr = await M('vragi.mjs'), R = await M('rezhisser.mjs'), Gb = await M('gibrid.mjs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const step = (f, sec, dt = 1 / 60) => { for (let t = 0; t < sec; t += dt) f(dt); };

// 1. ВРЕМЯ
const S = V.createSeasons(4, 0); S.play([[1, 2], [2, 2]]); const mid = []; step(dt => { S.tick(dt); mid.push(S.w.slice()); }, 1);
ok(mid.some(w => w[0] > 0.1 && w[1] > 0.1), 'сезоны: лето перетекает в осень плавно (смесь весов)');
step(dt => S.tick(dt), 4); ok(S.is(2) && Math.abs(S.w.reduce((a, b) => a + b) - 1) < 1e-6, 'сезоны: цепочка дошла до зимы, сумма весов = 1');
const D = V.createDay(0.5); ok(D.night && D.nightF === 1, 'сутки: полночь — ночь'); const D2 = V.createDay(0); ok(!D2.night && D2.nightF === 0, 'сутки: полдень — день');
ok(V.createDay(0.23).dusk > 0.8, 'сутки: на границе дня и ночи — сумерки (тёплый закат)');
const Mo = V.createSlowMo(); step(dt => Mo.tick(dt, true), 1); ok(Mo.ts < 0.6, 'замедление: вагон падает на экране — время ×0,5');
step(dt => Mo.tick(dt, true), 4); ok(Mo.ts > 0.95, 'замедление: через 3 с снова нормальная скорость, хотя событие ещё видно (перерыв 10 с)');
step(dt => Mo.tick(dt, true), 9); ok(Mo.ts < 0.6, 'замедление: после перерыва — снова срабатывает');

// 2. СЛЕДЫ И УКРЫТИЕ
const St = Sd.createStamps(3); St.push(1, 1, 8, 1); St.push(2, 2, 8, 1); St.push(3, 3, 8, 1); ok(!St.push(4, 4, 8, 1) && St.lost === 1, 'штампы: не больше буфера, лишнее считается');
ok(St.drain() === 3 && St.n === 0, 'штампы: после кадра буфер пуст');
const Pr = Sd.createPrints(400); const walker = { x: 0, y: 0, type: 'hero' }; for (let i = 0; i < 10; i++) { walker.x = i * 20; Pr.add(walker, i); }
const hunter = { x: 0, y: 5 }; let guard = 0; while (Pr.track(hunter) && guard++ < 200) { const a = Math.atan2(hunter.ty - hunter.y, hunter.tx - hunter.x); hunter.x += Math.cos(a) * 6; hunter.y += Math.sin(a) * 6; }
ok(Math.hypot(hunter.x - 180, hunter.y) < 40, 'следы: преследователь прошёл по цепочке к последнему следу героя');
ok(Sd.visibility({ cover: 1, speed: 0 }) < 60 && Sd.visibility({ cover: 1, speed: 100 }) > 250, 'укрытие: тихо в маках — 55 px, бегом — видно издалека');
ok(Sd.visibility({ cover: 0.5, speed: 0, lit: true, night: true }) > Sd.visibility({ cover: 0.5, speed: 0, night: true }) * 2, 'свет фонаря: видно в 2,2 раза дальше');
ok(Sd.visibility({ inCar: true }) === 1000, 'в машине видно всегда');
const fl = [{ x: 0, y: 0, t0: -1 }, { x: 900, y: 0, t0: -1 }]; ok(Sd.scareFlocks(fl, 10, 0, 300, 5) === 1 && fl[0].t0 === 5 && fl[1].t0 === -1, 'птицы: взлетают только рядом с шумом');

ok(Sd.TREAD.car[0] > Sd.TREAD.hero[0] && Sd.TREAD.mow[1] === 2 && Sd.TREAD.explosion[0] === 120, 'след: машина шире человека, коса режет (2), взрыв — 120');
// 3. ЛЁД, КИТЫ, ЛЬДИНЫ
const flat = () => 0.5, lake = { x: 0, y: 0, r: 1000 };
ok(L.lakeDist(lake, 0, 0, flat) < 0 && L.lakeDist(lake, 2000, 0, flat) > 0, 'озеро: внутри/снаружи');
ok(new Set([0, 1, 2, 3, 4, 5].map(a => Math.round(L.lakeDist(lake, Math.cos(a) * 1000, Math.sin(a) * 1000, Gb.vnoise)))).size > 3, 'озеро: берег природный (радиус дрожит)');
const holes = []; L.addHole(holes, 0, 0, 40); L.addHole(holes, 10, 0, 60); ok(holes.length === 1 && holes[0].r === 60, 'прорубь: рядом — растёт, а не плодится');
for (let i = 0; i < 12; i++) L.addHole(holes, i * 500, 0, 30); ok(holes.length === 8, 'прорубь: не больше 8 (шейдер uHole[8])');
const Wz = { lake, holes: [], floes: [], noise: flat, winter: true, time: 0, targets: [{ x: 300, y: 0, vx: -100, vy: 0, dead: false }] };
const wh = L.makeWhale(lake, 'whale', rnd); const states = new Set(); step(dt => { Wz.time += dt; Wz.targets[0].x = 300; states.add(L.updateWhale(wh, dt, Wz)); }, 12);
ok(states.has('crack') && states.has('breach') && Wz.holes.length >= 1, 'кит зимой: трещина → прыжок → прорубь');
ok(Math.hypot(Wz.holes[0].x - 300, Wz.holes[0].y) < 260, 'кит: прорубь у цели (засада впереди машины)');
const Ws = { ...Wz, winter: false, holes: [], floes: [L.makeFloe(300, 0, 80, rnd, Gb.vnoise)] }; const wh2 = L.makeWhale(lake, 'orca', rnd), st2 = new Set(); step(dt => { Ws.time += dt; Ws.targets[0].x = 300; st2.add(L.updateWhale(wh2, dt, Ws)); }, 12);
ok(!st2.has('crack') && st2.has('breach') && Ws.holes.length === 0, 'кит весной: без трещины, проруби нет — толкает льдины');
const wl = { kind: 'whale', x: 0, y: -300, ang: Math.atan2(300, 320), st: 'swim', t: 0, z: 0, size: 1 }, Wl = { lake, holes: [], floes: [], noise: flat, winter: true, time: 0, targets: [{ x: 0, y: 0, vx: 200, vy: 0 }] };
L.updateWhale(wl, 0.2, Wl); ok(Math.abs(wl.ang - Math.atan2(300, 320)) < 0.05, 'кит: плывёт туда, где машина будет через 1,6 с (упреждение)');
const f1 = L.makeFloe(0, 0, 60, rnd, Gb.vnoise), f2 = L.makeFloe(0, 0, 60, rnd, Gb.vnoise); ok(f1.pts.some((p, i) => Math.abs(p[0] - f2.pts[i][0]) > 1), 'льдины: каждая своей формы');
const big = L.makeFloe(0, 0, 90, rnd, Gb.vnoise); big.a = 0; ok(L.floeAt([big], 0, 0) === big && L.floeAt([big], 500, 0) === null, 'льдина: точка на ней / мимо');
const man = { x: 5, y: 0 }; L.updateFloes([big], [[man, 1]], 1 / 60); ok(man.floe === big, 'льдина: человек стоит на ней');
const rider = { x: 0, y: 0 }, drift = L.makeFloe(0, 0, 90, rnd, Gb.vnoise); drift.vx = 50; step(dt => L.updateFloes([drift], [[rider, 1]], dt, [50, 0]), 1); ok(rider.x > 30, 'льдина: груз едет вместе с ней');
const small = L.makeFloe(0, 0, 22, rnd, Gb.vnoise); small.a = 0; const car = { x: 0, y: 0 }, wet = []; step(dt => L.updateFloes([small], [[car, 15]], dt, [0, 0], { onWater: (o, why) => wet.push(why) }), 3);
ok(L.capacity(small) < 15 && small.sink > 0.5 && wet.includes('sink'), 'льдина: маленькая под машиной тонет (перегруз)');
const tip = L.makeFloe(0, 0, 45, rnd, Gb.vnoise); tip.a = 0; const edge = { x: 25, y: 0 }, wet2 = []; let flipped = false; step(dt => { edge.x = 25; edge.y = 0; L.updateFloes([tip], [[edge, 15]], dt, [0, 0], { onWater: (o, w) => wet2.push(w), fx: k => { if (k === 'flip') flipped = true; } }); }, 3);
ok(flipped && wet2.includes('flip'), 'льдина: машина на краю — крен, переворот, машина в воду');
const bigT = L.makeFloe(0, 0, 90, rnd, Gb.vnoise); bigT.a = 0; const e2 = { x: 50, y: 0 }; let fl2 = false; step(dt => { e2.x = 50; e2.y = 0; L.updateFloes([bigT], [[e2, 15]], dt, [0, 0], { fx: k => { if (k === 'flip') fl2 = true; } }); }, 3); ok(!fl2 && bigT.sink === 0, 'льдина: большая держит машину и на краю');
const A = L.makeFloe(0, 0, 50, rnd), B = L.makeFloe(80, 0, 50, rnd); A.vx = 100; L.updateFloes([A, B], [], 1 / 60, [0, 0]); ok(B.vx > 0 && A.vx < 100 && Math.hypot(A.x - B.x, A.y - B.y) >= 84, 'льдины: толкаются импульсом, не проходят друг сквозь друга');
const jf = L.makeFloe(0, 0, 60, rnd, Gb.vnoise); jf.a = 0; const jc = { x: 0, y: 0, vx: 400, vy: 0, speed: 400, angle: 0, acc: 300, throttle: 1 }; L.carOnFloes(jc, [jf], 1 / 60); jc.x = 300; ok(L.carOnFloes(jc, [jf], 1 / 60) === 'jump' && jc.air > 0, 'машина: съехала с края быстро — прыжок над водой');
const pushF = L.makeFloe(0, 0, 60, rnd, Gb.vnoise); pushF.a = 0; const pc = { x: 0, y: 0, speed: 50, angle: 0, acc: 300, throttle: 1 }; step(dt => L.carOnFloes(pc, [pushF], dt), 1); ok(pushF.vx < 0, 'машина: разгон толкает льдину назад (Ньютон)');
const fs = [L.makeFloe(0, 0, 60, rnd, Gb.vnoise)]; ok(L.splitFloe(fs, 0, 0, rnd, Gb.vnoise).length === 2 && fs.length === 2 && fs[0].R < 60, 'ракета: льдина раскалывается на две');
ok(L.deepWater({ holes: [], lake, floes: [], noise: flat, winter: false }, 0, 0) && !L.deepWater({ holes: [], lake, floes: [], noise: flat, winter: true }, 0, 0), 'вода: весной озеро глубокое, зимой держит');

const fx0 = L.makeFloe(10, 20, 50, rnd); fx0.a = Math.PI / 2; const [lx0, ly0] = L.floeLocal(fx0, 10, 70); ok(Math.abs(lx0 - 50) < 1e-9 && Math.abs(ly0) < 1e-9, 'льдина: перевод в её систему координат с поворотом');
ok(L.inPoly([[0, 0], [10, 0], [10, 10], [0, 10]], 5, 5) && !L.inPoly([[0, 0], [10, 0], [10, 10], [0, 10]], 15, 5), 'многоугольник: точка внутри / снаружи');
const sinkers = [{ x: 0, y: 0, vx: 100, vy: 0 }]; L.sink(sinkers[0]); let alive = sinkers; step(dt => { alive = L.updateSinking(alive, dt); }, 3.2); ok(alive.length === 0 && sinkers[0].vx < 5, 'утопление: машина тормозит и через 3 с исчезает');
// 4. ПОЕЗДА
const rail = { y: (k, x) => k * 1500, dy: () => 0, ddy: () => 0.0003, gapAt: (k, x) => (x > 100 && x < 150 ? { x: 125 } : null), deckH: 60 };
const tr = Pz.makeTrain(0, 0, 1, rnd); ok(tr.kinds[0] === 'L' && tr.kinds.length >= 6 && tr.kinds.length <= 10, 'поезд: локомотив + 5–9 вагонов');
const env = { storm: 0, fallers: [] }; let crashes = 0; step(dt => Pz.updateTrain(tr, dt, rail, env, { onCrash: () => crashes++ }), 4);
ok(tr.why === 'опора' && crashes === 1 && env.fallers.length >= 1, 'поезд: дыра в мосту → крушение «опора», одно крушение на состав');
const tr2 = Pz.makeTrain(0, -5000, 1, rnd); tr2.v = 300; const env2 = { storm: 1, fallers: [] }; step(dt => Pz.updateTrain(tr2, dt, { ...rail, gapAt: () => null }, env2), 3);
ok(tr2.why === 'метель' && env2.fallers.length >= 2, 'поезд: метель + поворот + скорость → искры 2,2 с → хвост срывается');
const tr3 = Pz.makeTrain(0, -5000, 1, rnd); step(dt => Pz.updateTrain(tr3, dt, { ...rail, gapAt: () => null, ddy: () => 0 }, { storm: 0, fallers: [], redSwitch: (k, x) => x > -4800 }), 2); ok(tr3.why === 'стрелка', 'поезд: красная стрелка → сход');
const land = []; Pz.updateFallers(env.fallers, 0.01); const left = (() => { let f = env.fallers; for (let i = 0; i < 200 && f.length; i++) f = Pz.updateFallers(f, 1 / 30, { land: (w, loot) => land.push(loot) }); return f; })();
ok(left.length === 0 && land.length >= 1, 'вагон: падает с высоты моста и бьётся о землю');
ok(Pz.WAGON_LOOT.t.includes('flame') && Pz.WAGON_LOOT.p.includes('med'), 'вагон: из цистерны — огнемёт, из пассажирского — аптечка');
const trains = [], cd = {}; Pz.spawnTrains(trains, [0, 1], 0, 0, cd, rnd); ok(trains.length === 2, 'расписание: по составу на линию'); Pz.spawnTrains(trains, [0, 1], 0, 0, cd, rnd); ok(trains.length === 2, 'расписание: второй на ту же линию не появляется');
trains[0].kinds = trains[0].kinds.map(() => null); const kept = Pz.retire(trains, 0, 10, cd, rnd); ok(kept.length === 1 && cd[trains[0].k] >= 14, 'расписание: после крушения пауза 4–10 с');

const tw = { k: 0, x: 1000, dir: 1, kinds: ['L', 'p', 't', 'b'], v: 280, derailX: null }; ok(Pz.wagonPos(tw, 2, rail)[0] === 1000 - 2 * Pz.WAGON_LEN, 'вагоны: идут друг за другом через 76');
const envF = { fallers: [] }; Pz.fallWagon(tw, 1, rail, envF, {}, rnd); ok(envF.fallers[0].kind === 'p' && envF.fallers[0].z === rail.deckH && tw.kinds[1] === null && tw.crashed, 'вагон: падает с высоты моста, место в составе пустое');
const boom = []; Pz.derailFrom(tw, 2, 'цистерна', rail, envF, { explode: x => boom.push(x) }); ok(boom.length === 1 && tw.why === 'цистерна' && tw.derailX !== null, 'цистерна: взрыв и сход с этой точки');
// 5. ВОЛКИ
const Wo = { list: [], t: 0 }; const train = { head: [0, 0], wagon: i => [i * -76, 0, 0], v: 280, dir: 1 }; const envW = { night: false, time: 0, trains: [train], prey: [{ x: 3000, y: 3000, type: 'hero' }], cam: { x: 0, y: 0 }, inView: () => true };
Vl.spawnPacks(Wo, envW, 0.1, rnd); ok(Wo.list.length >= 6 && Wo.list[0].pk.run === train, 'волки днём: стая бежит рядом с поездом');
ok(Wo.list[0].sc > Wo.list[1].sc && Wo.list[0].hp > Wo.list[1].hp, 'волки: вожак крупнее и крепче');
step(dt => { envW.time += dt; Vl.updateWolves(Wo, envW, dt); }, 3); ok(Wo.list.every(w => Math.abs(w.y) > 40 && Math.abs(w.y) < 140), 'волки: бегут сбоку от вагонов, не на рельсах');
const Wn = { list: [], t: 0 }; const envN = { ...envW, night: true, trains: [], prey: [{ x: 0, y: 0, type: 'hero', dead: false }] }; Vl.spawnPacks(Wn, envN, 0.1, rnd); const n0 = Wn.list.length; step(dt => { envN.time += dt; Vl.updateWolves(Wn, envN, dt); }, 0.1);
ok(n0 >= 6 && n0 <= 9, 'волки ночью: стая 6–9'); Vl.spawnPacks(Wn, envN, 3, rnd); ok(Wn.list.length === n0, 'волки: новая стая не раньше чем через 6 с');
const Wf = { list: [], t: 0 }; Vl.addPack(Wf.list, 400, 0, 7, null, rnd); Vl.updateWolves(Wf, { ...envN, prey: [{ x: 0, y: 0, type: 'hero' }] }, 0.01);
ok(new Set(Wf.list.map(w => Math.round(w.tx) + ',' + Math.round(w.ty))).size === 7 && Wf.list[0].tx === 0, 'волки: на подходе окружают веером — у каждого своя точка, вожак — прямо на добычу');
const bites = []; for (const w of Wn.list) { w.x = 0; w.y = 0; } step(dt => { envN.time += dt; Vl.updateWolves(Wn, envN, dt, { bite: (p, d) => bites.push(d) }); }, 2); ok(bites.length > 0 && bites[0] === 6, 'волки: кусают героя на 6');

const pkL = []; const pk = Vl.addPack(pkL, 0, 0, 7, null, rnd, 3); ok(pkL.length === 7 && pkL.every(w => w.pk === pk) && pkL[0].rank === 0, 'стая: 7 волков, один вожак');
// 6. ОРУЖИЕ И ДОБЫЧА
const st = { weapon: 'pistol', ammo: {}, hp: 50, deeds: {} }; let items = []; O.dropItems(items, 0, 0, ['rocket', 'med', 'docs'], rnd);
items = O.updateItems(items, 0.1, { x: 0, y: 0 }, st); ok(items.length === 3, 'добыча: не подбирается в первые 0,4 с (видно разлёт)');
for (const it of items) { it.x = 0; it.y = 0; it.vx = it.vy = 0; } items = O.updateItems(items, 0.5, { x: 0, y: 0 }, st); ok(!items.length && st.weapon === 'rocket' && st.ammo.rocket === 3 && st.hp === 90 && st.deeds.docs === 1, 'добыча: ракеты сразу в руки, аптечка лечит, компромат — в поступки');
const r1 = O.fire(st, { x: 0, y: 0 }, 0, 100); ok(r1.kind === 'rocket' && st.ammo.rocket === 2, 'ракета: летит, патрон списан');
st.ammo.rocket = 0; ok(O.fire(st, { x: 0, y: 0 }, 0).kind === 'empty' && st.weapon === 'pistol', 'нет патронов — сам переключился на пистолет');
st.weapon = 'flame'; st.ammo.flame = 99; let melted = 0; for (let i = 0; i < 200; i++) if (O.fire(st, { x: 0, y: 0 }, 0, 0, { water: () => true, winter: true }, rnd).melt) melted++; ok(melted > 10, 'огнемёт по льду: плавит прорубь');
const fires = []; O.addFire(fires, 0, 0, false, rnd); let F = fires; step(dt => { F = O.updateFires(F, dt, { summer: true, field: () => 1, bodies: [] }, {}, rnd); }, 3); ok(F.length > 1, 'огонь: летнее поле горит стеной');
ok(O.addFire([], 0, 0, true) === null, 'огонь: зимой не горит');
const world = { people: [{ x: 50, y: 0 }], cars: [{ x: 200, y: 0 }], pillars: [{ x: 30, y: 0, hp: 100, barrel: true }, { x: 150, y: 0, hp: 100 }] }; const later = [];
const hit = O.explode(0, 0, world, { later: (t, f) => later.push(t) }); ok(hit.people.length === 1 && hit.cars.length === 0 && world.pillars[0].dead && later[0] === 0.12, 'взрыв: радиусы, опора рухнула, бочка — цепной взрыв');

ok(O.WEAPONS.flame.ammo === 60 && O.WEAPONS.rocket.ammo === 3 && Object.values(O.WEAPONS).every(w => w.use), 'оружие: у каждого понятная польза и запас');
const stF = { weapon: 'pistol', ammo: {}, hp: 10, deeds: {} }; O.pickUp(stF, 'fuel'); O.pickUp(stF, 'money'); ok(stF.ammo.flame === 40 && stF.ammo.molotov === 2 && stF.deeds.money === 1 && stF.weapon === 'pistol', 'горючее: заряд огнемёта и 2 коктейля; деньги — в поступки');
// 7. ГОРОД И СВЕТ
const T1 = Gs.makeTown(0, 0, 6, (a, b, c) => Gb.ih(a * 31 + c, b * 17 + c * 3)), T2 = Gs.makeTown(0, 0, 6, (a, b, c) => Gb.ih(a * 31 + c + 999, b * 17 + c * 3));
const types = new Set(T1.lamps.map(l => l.type)); ok(types.size >= 3, 'фонари: разные типы (' + [...types] + ')');
ok(T1.lamps.length < (6 + 1) * 6 * 2 * 0.8, 'фонари: не сеткой — с пропусками (' + T1.lamps.length + ' из ' + (7 * 6 * 2) + ' мест)');
ok(new Set(T1.houses.map(h => h.w | 0)).size > 5 && T1.houses.some(h => h.neon), 'дома: разных размеров, есть неоновый бар');
ok(JSON.stringify(T1.houses.map(h => h.x)) !== JSON.stringify(T2.houses.map(h => h.x)), 'город: другой seed — другой город');
const lit = T1.lamps.find(l => !l.dead); ok(Gs.inLight(T1, lit.x, lit.y, 1) && !Gs.inLight(T1, lit.x, lit.y, 0), 'свет: под фонарём ночью — на свету, днём — нет');
const dead = { type: 'broken', dead: true, seed: 1 }; let on = 0; for (let t = 0; t < 60; t += 0.05) on += Gs.lampOn(dead, t); ok(on > 0 && on < 1200 * 0.15, 'разбитый фонарь: вспыхивает редко');
const gas = { type: 'gas', seed: 0 }; ok(Gs.lampBright(gas, 0, 1) !== Gs.lampBright(gas, 1.2, 1), 'газовый фонарь: свет дышит');
ok(Gs.inHouse(T1, -5000, -5000) === null && Gs.inHouse(T1, T1.houses[0].x + 2, T1.houses[0].y + 2) === T1.houses[0], 'дом: попадание; далеко от города — быстрый отказ');
ok(Gs.LIGHT_ORDER.length === 5 && /source-atop/.test(Gs.LIGHT_ORDER[2]) && /lighter/.test(Gs.LIGHT_ORDER[3]), 'свет: порядок — затемнение до огней');

ok(['gas', 'sodium', 'mercury', 'neon', 'neon2', 'fire', 'shop'].every(k => Gs.LIGHT[k].length === 3) && Gs.LIGHT.mercury[2] > Gs.LIGHT.mercury[0] && Gs.LIGHT.sodium[0] > Gs.LIGHT.sodium[2], 'свет: 7 цветов — ртуть холодная, натрий тёплый');
let made = 0; const pool = Gs.poolSprites(c => ({ c, n: ++made })); pool('gas'); pool('gas'); pool('neon'); ok(made === 2, 'спрайт света: один раз на тип (кэш)');
// 8. ВРАГИ И СПУТНИЦА
const hc = { x: 0, y: 0, angle: 0, fwd: 0, ai: {} }; let inp; step(dt => { inp = Vr.seekCar(hc, 500, 0, dt); }, 1.5); ok(inp.throttle === -1, 'машина врага: застряла 1,2 с — сдаёт назад');
const ec = { x: 0, y: 0, angle: 0, fwd: 0, speed: 0, crewIn: 2, ai: {} }; const r2 = Vr.enemyCarAI(ec, { x: 100, y: 0 }, true, 0.1); ok(r2.drop, 'машина врага: герой пешком рядом — высаживает людей');
const p = { x: 0, y: 0, st: 'go', tx: 0, ty: 0 }; const o1 = Vr.henchStep(p, 0.1, { vis: 300, hx: 100, hy: 0 }); ok(p.st === 'shoot' && o1.alert, 'бандит: видит героя — стреляет и зовёт своих');
const p2 = { x: 0, y: 0, st: 'go', tx: 0, ty: 0 }; Vr.henchStep(p2, 0.1, { vis: 55, hx: 200, hy: 0 }); ok(p2.st !== 'shoot', 'бандит: герой тихо в маках — не видит');
const p3 = { x: 0, y: 0, st: 'go', tx: 1, ty: 0 }; Vr.henchStep(p3, 0.1, { vis: 10, hx: 900, hy: 0 }); ok(p3.st === 'sweep', 'бандит: дошёл до точки — прочёсывает');
const p4 = { x: 0, y: 0, st: 'go', tx: 500, ty: 0 }; ok(Vr.henchStep(p4, 0.1, { vis: 10, hx: 900, hy: 0, track: () => true }).tracking, 'бандит: идёт по свежим следам');
const p5 = { x: 0, y: 0, st: 'go' }; ok(Vr.henchStep(p5, 0.1, { vis: 10, hx: 900, hy: 0, girl: { x: 10, y: 0, speed: 0, cover: 0, free: true }, girlVis: Vr.girlVis }).grab && p5.st === 'carry', 'бандит: схватил спутницу — несёт к машине');
ok(Vr.girlVis(0, 1) < 50 && Vr.girlVis(100, 0) > 350, 'спутница: тихо в маках почти не видна');
const g = { x: 0, y: 0, hp: 50 }, hero = { x: 100, y: 0, ang: 0, speed: 120 }; step(dt => { hero.x += 120 * dt; Vr.companionStep(g, hero, dt); }, 3); ok(Math.hypot(g.x - hero.x, g.y - hero.y) < 45, 'спутница: идёт за героем, не отстаёт');
const hc2 = { x: 10, y: 0, speed: 40 }; ok(Vr.companionStep({ x: 0, y: 0 }, { car: hc2 }, 0.1) === 'board', 'спутница: сама садится в машину героя');
Vr.companionHurt(g, 999); ok(g.hp === 1, 'спутница: от шальной пули не умирает');
ok(Vr.waveSize(0, 0) === 1 && Vr.waveSize(9, 0) === 4 && Vr.waveSize(9, 8) === 2, 'волны: 1→4 машины, не больше 10');

// 9. РЕЖИССЁР И РАЗГОВОРЫ
let clock = 0; const shown = []; const talk = R.createTalk({ show: (w, t) => shown.push(t), hide: () => shown.push('—') }, () => clock);
let done = 0; talk.say([['hero', 'А'], ['girl', 'Б']], () => done++); ok(talk.on && shown[0] === 'А', 'разговор: первая реплика сразу');
clock = 100; ok(!talk.tap(), 'разговор: тап раньше 260 мс не листает'); clock = 400; talk.tap(); ok(shown[1] === 'Б', 'разговор: тап — следующая реплика');
clock = 800; talk.tap(); ok(!talk.on && done === 1, 'разговор: кончился — вызван конец');
let upd = 0; talk.say([['hero', 'В']]); R.worldStep(talk, () => upd++, 0.1); ok(upd === 0, 'разговор: мир стоит, пока говорят'); talk.skip(); R.worldStep(talk, () => upd++, 0.1); ok(upd === 1 && !talk.on, '⏭: весь разговор пропущен, мир пошёл');
ok(R.bubbleClass('boss', 'Где деньги!', false, { boss: 'boss' }) === 'bub boss shout phone' && R.bubbleClass('girl', 'Да.', true, { girl: 'love' }) === 'bub love', 'пузырь: босс по телефону ☎ и крик; Лаура — свой цвет');
const sp = R.splitChunks([['hero', '1'], ['act', 'kiss'], ['girl', '2'], ['hero', 'бах', 'crash']]); ok(sp.chunks.length === 3 && sp.chunks[1][0] === 'act' && sp.wait.length === 1, 'сцена: разговор / действие / разговор; строка «crash» ждёт события');
const acts = [], scenes = [{ name: 'А', setup: () => {}, lines: c => [['hero', 'раз ' + c], ['act', 'kiss'], ['girl', 'два'], ['hero', 'бах', 'crash']] }, { name: 'Б', setup: () => {}, lines: c => [['hero', 'три']] }];
clock = 0; const talk2 = R.createTalk({ show: () => {}, hide: () => {} }, () => clock); const Dr = R.createDirector(scenes, talk2, { onAct: a => acts.push(a) }); Dr.start(0);
const tapAll = () => { let n = 0; while (talk2.on && n++ < 20) { clock += 300; talk2.tap(); } };
tapAll(); ok(Dr.phase === 'beat' && acts[0] === 'kiss', 'режиссёр: после реплик — действие (поцелуй), мир оживает');
step(dt => Dr.tick(dt), 2); tapAll(); ok(Dr.phase === 'action', 'режиссёр: разговор кончился — экшен');
Dr.event(); Dr.tick(0.1); ok(talk2.on, 'режиссёр: случилось крушение — звучит реплика про него'); tapAll();
step(dt => Dr.tick(dt), 13); ok(Dr.i === 1, 'режиссёр: 12 с экшена — следующая сцена'); tapAll(); step(dt => Dr.tick(dt), 13); tapAll(); ok(Dr.i === 0 && Dr.circle === 2, 'режиссёр: круг 2 начинается с первой сцены');
ok(R.variant(1) === 0 && R.variant(2) === 1 && R.variant(4) === 0, 'круги: 3 варианта каждой сцены по очереди');
const pil = R.pathPilot([[0, -100], [0, -300]]), stS = {}; ok(R.steer([1, 0, 1], pil, { x: 0, y: 0 }, 5, stS)[0] === 1, 'автопилот: палец игрока главнее');
ok(R.steer([0, 0, 0], pil, { x: 0, y: 0 }, 6, stS)[2] === 0 && R.steer([0, 0, 0], pil, { x: 0, y: 0 }, 9, stS)[2] > 0, 'автопилот: возвращается через 3 с после отпускания');
const TBL = { bad: [['o', 'плохо']], good: [['o', 'хорошо']], fear: [['o', 'страх']], none: [['o', 'кто ты']], bad2: [['o', 'ещё']] };
ok(R.legend({ passengers: 1 }, TBL).key === 'bad' && R.legend({ passengers: 1 }, TBL, 2).lines.length === 2, 'легенда: сбросил пассажирский — плохая слава, на 2-м круге обросла слухами');
ok(R.legend({ saved: 2 }, TBL).key === 'good' && R.legend({ sunk: 3 }, TBL).key === 'fear' && R.legend({}, TBL).key === 'none', 'легенда: спас — хорошая; топил — боятся; ничего — «кто ты»');

// 10. ГИБРИДНАЯ ГРАФИКА
ok(Gb.ih(3, 5) === Gb.ih(3, 5) && Gb.ih(3, 5) !== Gb.ih(5, 3) && Gb.ih(-7, 2) >= 0 && Gb.ih(-7, 2) < 1, 'хеш: стабильный, 0..1, и для отрицательных клеток');
const ref = (x, y) => { const M = 2n ** 32n, u = v => ((v % M) + M) % M; let h = u(BigInt(x + Gb.OFS) * 374761393n + BigInt(y + Gb.OFS) * 668265263n); h = u((h ^ (h >> 13n)) * 1274126177n); h ^= h >> 16n; return Number(h) / 4294967296; }; // как uint в GLSL
ok([[0, 0], [3, 5], [-7, 2], [1000, -999], [-32000, 31000]].every(([x, y]) => Gb.ih(x, y) === ref(x, y)), 'хеш: JS совпадает с uint-арифметикой шейдера до бита');
ok(Gb.GLSL_NOISE.includes('374761393u') && Gb.GLSL_NOISE.includes('668265263u') && Gb.GLSL_NOISE.includes('1274126177u'), 'хеш: в шейдере те же константы, что в JS');
ok(Math.abs(Gb.vnoise(2, 3) - Gb.ih(2, 3)) < 1e-12, 'шум: в узле сетки равен хешу');
ok(Gb.fieldMask(0, 0, 0) === 0, 'поле: у дороги цветов нет (машины не по клумбе)');
const ad = Gb.createAdapt(); for (let i = 0; i < 130; i++) ad.tick(1 / 30, 33); ok(ad.q < 1, 'качество: тормозит — разрешение ниже');
const q0 = ad.q; for (let i = 0; i < 125; i++) ad.tick(1 / 60, 10); ok(ad.q === q0, 'качество: одно хорошее окно — не дёргается');
for (let i = 0; i < 400; i++) ad.tick(1 / 60, 10); ok(ad.q > q0, 'качество: 3 хороших окна — поднялось');
ok(Gb.OFS === 32768 && Gb.TRAIL === 512 && Gb.SPAN / Gb.TRAIL === 8, 'след: 512² на 4096² мира, сдвиг хеша как в шейдере');
ok(Gb.SPRITE_FLOATS === 12 && Gb.SPRITE_MAX >= 900, 'спрайты B: 12 float на экземпляр, до 900 за вызов');
ok(Gb.layerScale(3, 0.55).ui === 1.5 && Gb.layerScale(3, 0.55).gl < 1.2, '2D-слой: машины и люди чёткие даже при просадке');
ok(Gb.chooseMode({ glOK: false, lostAt: 0, now: 3000 }) === 'C' && Gb.chooseMode({ glOK: false, lostAt: 0, now: 1000 }) === 'A' && Gb.chooseMode({ glOK: true }) === 'A', 'режимы: потеря видеокарты — ждём 2,5 с, потом без неё');
const k = Gb.decayK(1, 0), ks = Gb.decayK(1, 1); ok(k[0] < 1 && ks[0] < k[0], 'след: трава выпрямляется, в метель следы заметает быстрее');
ok([Gb.FS_DECAY, Gb.VS_STAMP, Gb.FS_STAMP].every(s => s.startsWith('#version 300 es') && (s.match(/\{/g) || []).length === (s.match(/\}/g) || []).length), 'шейдеры следа: WebGL2, скобки парные');

console.log(fails ? `ИТОГ: FAIL (${fails})` : 'ИТОГ: PASS'); process.exit(fails ? 1 : 0);
