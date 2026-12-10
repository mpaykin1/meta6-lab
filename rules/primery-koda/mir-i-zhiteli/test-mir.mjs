// Проверка мира и жителей: node test-mir.mjs → «ИТОГ: PASS». Без браузера, без библиотек.
import { generateWorld, TL, random } from './generator-mira.mjs';
import { makeDriver, drive, walker, populate } from './potok.mjs';
import { createWanted } from './rozysk.mjs';
import { hudLayout, overlaps, hudBlink, ghostFollow } from './hud.mjs';
import { createWeather } from './pogoda.mjs';
import { createPlaces } from './mesta.mjs';
import { makeType, Vehicle, wallCollision } from '../dvizhok-sverhu/fizika.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

// 1. генератор мира
const W = generateWorld(42), W2 = generateWorld(42), W3 = generateWorld(43);
ok(W.tiles.every((v, i) => v === W2.tiles[i]), 'мир: тот же seed — тот же мир');
ok(W.tiles.some((v, i) => v !== W3.tiles[i]), 'мир: другой seed — другой мир');
const count = t => W.tiles.reduce((a, v) => a + (v === t), 0);
ok(count(TL.ROAD) > 0 && count(TL.WALK) > 0 && count(TL.WATER) > 0 && count(TL.SOLID) > 0, 'мир: есть дороги, тротуары, вода, здания');
const types = new Set(W.blocks.map(b => b.type)); ok(types.size >= 3, 'мир: кварталы разных типов: ' + [...types].join(','));
ok(W.tile(0, 0) === TL.WATER && W.tile(W.MW - 1, W.MW - 1) === TL.WATER, 'мир: края — вода');
// берег неровный: граница вода/суша по строкам меняет координату
const edgeX = []; for (let y = W.margin + 2; y < W.MW - W.margin - 2; y += 3) { let x = 0; while (W.tile(x, y) === TL.WATER) x++; edgeX.push(x); }
ok(new Set(edgeX).size >= 3, 'мир: берег природный, не ровная линия (' + new Set(edgeX).size + ' разных отступов)');
// дорожная сеть связна: BFS по дорогам
const roads = []; for (let i = 0; i < W.tiles.length; i++) if (W.tiles[i] === TL.ROAD) roads.push(i);
const seen = new Uint8Array(W.tiles.length), q = [roads[0]]; seen[roads[0]] = 1; let n = 0;
while (q.length) { const i = q.pop(); n++; const x = i % W.MW, y = (i / W.MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (y + dy) * W.MW + x + dx; if (!seen[j] && W.tiles[j] === TL.ROAD) { seen[j] = 1; q.push(j); } } }
ok(n === roads.length, 'мир: все дороги связаны в одну сеть');
ok(W.buildings.every(b => b.height > 0), 'мир: у зданий есть высота (объём)');
const R = random(7), sp = W.freeRoad(R, { x: 0, y: 0 }, 0, 1e9); ok(sp && W.at(sp.x, sp.y) === TL.ROAD, 'мир: точка на полосе дороги найдена');
const wp = W.walkPoint(R, { x: 0, y: 0 }, 0, 1e9); ok(wp && [TL.WALK, TL.PLAZA].includes(W.at(wp.x, wp.y)), 'мир: точка на тротуаре найдена');

// 2. транспорт по полосам: 6 машин едут 60 с, не застревают в домах и почти всё время на дороге
const type = makeType({ w: 44, h: 22, max: 260, acc: 260, turn: 2.6, grip: 6, hp: 100 }), cars = [];
for (let i = 0; i < 6; i++) { const s = W.freeRoad(R, { x: 0, y: 0 }, 0, 1e9); const c = new Vehicle(type, s.x, s.y, [0, Math.PI / 2, Math.PI, -Math.PI / 2][s.dir]); c.ai = makeDriver(s.dir, s.k, 'traffic', R); cars.push(c); }
let onRoad = 0, total = 0, moved = 0; const start = cars.map(c => [c.x, c.y]);
for (let f = 0; f < 3600; f++) for (const c of cars) { c.update(1 / 60, drive(W, c, 1 / 60, cars, [], null, R)); wallCollision(c, W.solidTile, W.T); total++; if (W.at(c.x, c.y) === TL.ROAD) onRoad++; }
cars.forEach((c, i) => { if (Math.hypot(c.x - start[i][0], c.y - start[i][1]) > 300) moved++; });
ok(onRoad / total > 0.9, 'потоки: машины на дороге ' + Math.round(onRoad / total * 100) + '% времени');
ok(moved >= 5, 'потоки: машины уехали далеко (' + moved + '/6), не стоят');
// погоня: машина в режиме chase приближается к цели
const ch = new Vehicle(type, sp.x, sp.y, [0, Math.PI / 2, Math.PI, -Math.PI / 2][sp.dir]); ch.ai = makeDriver(sp.dir, sp.k, 'chase', R);
const tgt = W.freeRoad(R, sp, 1500, 2500); const d0 = Math.hypot(tgt.x - ch.x, tgt.y - ch.y); let dmin = d0;
for (let f = 0; f < 2400; f++) { ch.update(1 / 60, drive(W, ch, 1 / 60, [ch], [], tgt, R)); wallCollision(ch, W.solidTile, W.T); dmin = Math.min(dmin, Math.hypot(tgt.x - ch.x, tgt.y - ch.y)); }
ok(dmin < d0 * 0.3, 'потоки: погоня доезжает до цели по дорогам (' + Math.round(d0) + ' → ' + Math.round(dmin) + ')');
// пешеходы только по тротуарам
const peds = []; for (let i = 0; i < 20; i++) { const p = W.walkPoint(R, { x: 0, y: 0 }, 0, 1e9); peds.push({ x: p.x, y: p.y }); }
let bad = 0; for (let f = 0; f < 1800; f++) for (const p of peds) { walker(W, p, 1 / 60, R); if (![TL.WALK, TL.PLAZA, TL.GRASS].includes(W.at(p.x, p.y))) bad++; }
ok(bad === 0, 'потоки: пешеходы не выходят на дорогу и в дома');
const list = [{ x: 9e9, y: 0 }, { x: 9e9, y: 0, keep: true }]; populate(list, 10, { x: 0, y: 0 }, (x, y) => Math.hypot(x, y) < 500, (x, y) => ({ x, y }), { tries: 200, rnd: R });
ok(list.length === 10 && list.some(q => q.keep) && list.filter(q => !q.keep).every(q => Math.hypot(q.x, q.y) > 500), 'потоки: рождаются за экраном, сюжетные не исчезают');

// 3. розыск
let disp = 0, lost = 0; const A = createWanted({ onDispatch: () => disp++, onLost: () => lost++ });
const hero = { x: 0, y: 0 }, guards = [{ x: 100, y: 0, kind: 'car', chasing: false }];
A.add(2.5, 0); ok(A.stars() === 2, 'розыск: поступки → 2 звезды');
A.tick(0.4, 0.4, hero, guards, () => true); ok(A.seen && guards[0].chasing, 'розыск: стража видит → погоня');
A.add(0.5, 0.5); ok(A.heat > 3, 'розыск: на глазах стражи тревога растёт в 1,5 раза');
for (let t = 0; t < 4; t += 0.1) A.tick(0.1, 0.5 + t, hero, guards, () => true); ok(disp > 0, 'розыск: не хватает погони → вызов подкрепления');
guards[0].dead = true; let tm = 5; while (A.stars() > 0 && tm < 200) { A.tick(0.1, tm, hero, guards, () => false); tm += 0.1; }
ok(A.stars() === 0 && lost === 1 && tm > 20, 'розыск: спрятался — тревога погасла за ' + Math.round(tm) + ' с');
ok(A.shouldExit({ x: 50, y: 0, kind: 'car', chasing: true, speed: 20 }, hero, true) && !A.shouldExit({ x: 50, y: 0, kind: 'car', chasing: true, speed: 20 }, hero, false), 'розыск: стража выходит из машины к пешему герою');

// 4. HUD на разных экранах: ничего не пересекается, в зону пальцев не залезает, ☰ в правом верху
for (const [w, h, dpr, safe] of [[390, 844, 3, { t: 47, r: 0, b: 34, l: 0 }], [320, 568, 2, { t: 20, r: 0, b: 0, l: 0 }], [844, 390, 3, { t: 0, r: 47, b: 21, l: 47 }], [1920, 1080, 1, { t: 0, r: 0, b: 0, l: 0 }]]) {
  const Wp = w * dpr, Hp = h * dpr, L = hudLayout(Wp, Hp, dpr, safe), parts = [L.menu, L.money, L.hp, L.armor, L.luck, L.minimap, ...L.stars];
  let clash = 0; for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) if (overlaps(parts[i], parts[j])) clash++;
  const inside = parts.every(r => r.x >= 0 && r.y >= safe.t * dpr && r.x + r.w <= Wp - safe.r * dpr + 1);
  ok(clash === 0 && inside && parts.every(r => !overlaps(r, L.fingers)) && L.menu.x > Wp / 2 && L.menu.y < Hp * 0.1, `HUD ${w}×${h}: без наложений, в безопасной зоне, ☰ справа сверху`);
}
const B = hudBlink(1, { hp: 10, hpMax: 100, starGainAt: 0.8, seen: false }); ok(B.starFlash > 0 && B.stars < 1, 'HUD: вспышка новой звезды, тусклые звёзды без видимости');
let g = 1; for (let i = 0; i < 120; i++) g = ghostFollow(g, 0.4, 1 / 60); ok(Math.abs(g - 0.4) < 0.01, 'HUD: хвост урона догоняет полоску');

// 5. погода: плавно, потолок капель, градиенты из кэша, один stroke
const calls = { stroke: 0, grad: 0 }, ctx = new Proxy({}, { get: (o, k) => k === 'createRadialGradient' ? () => (calls.grad++, { addColorStop() {} }) : k === 'stroke' ? () => calls.stroke++ : (k in o ? o[k] : () => {}), set: (o, k, v) => (o[k] = v, true) });
const S = createWeather(R); S.set({ rain: 1, night: 1, fog: 0.5 });
S.update(0.1, 390, 844); ok(S.night < 0.2, 'погода: переход плавный, не скачком');
for (let i = 0; i < 300; i++) { S.update(1 / 60, 390, 844); S.draw(ctx, 390, 844, { x: 195, y: 420 }, { angle: 0 }); }
ok(S.drops.length <= 70 && S.drops.length > 50, 'погода: капель не больше потолка (' + S.drops.length + ')');
ok(calls.grad <= 4, 'погода: градиенты созданы ' + calls.grad + ' раз(а) за 300 кадров, не каждый кадр');
ok(calls.stroke === 300, 'погода: дождь рисуется одним stroke на кадр');

// 6. места с услугами
const hero2 = { hp: 30, hpMax: 100, armor: 0, money: 100, loot: 0 };
const Pl = createPlaces([{ id: 'bar', x: 0, y: 0, name: 'Бар «Сова»', service: 'heal', price: 40 }]);
let r = Pl.use(Pl.list[0], hero2, 0); ok(r.ok && hero2.hp === 100 && hero2.money === 72, 'места: бар лечит за деньги по нужде (28 из 40)');
ok(Pl.use(Pl.list[0], hero2, 1).reason === 'notNeeded', 'места: здоровому лечение не продают');
hero2.hp = 10; hero2.money = 5; ok(Pl.use(Pl.list[0], hero2, 2).reason === 'noMoney' && hero2.hp === 10, 'места: нет денег — отказ, ничего не меняется');
ok(Pl.crime(100, 50, 'blast', 10) === Pl.list[0] && Pl.crime(900, 900, 'kill', 10) === null, 'места: злодейство рядом замечено, далеко — нет');
hero2.money = 500; r = Pl.use(Pl.list[0], hero2, 20); ok(!r.ok && r.reason === 'banned' && r.forgive === 120, 'места: хозяин помнит и не пускает, предлагает откупиться');
ok(Pl.news(Pl.list[0], 'blast').includes('Сова'), 'места: новость для радио');
ok(Pl.forgive(Pl.list[0], hero2) && Pl.use(Pl.list[0], hero2, 21).ok, 'места: откупился — снова пускают');
Pl.crime(0, 0, 'hit', 30); ok(Pl.banned(Pl.list[0], 31) && !Pl.banned(Pl.list[0], 400), 'места: бан проходит со временем');
const saved = JSON.parse(JSON.stringify(Pl.mem)); ok(saved.visits.bar === 2, 'места: память сохраняется в JSON');

console.log(fails ? `ИТОГ: FAIL (${fails})` : 'ИТОГ: PASS'); process.exit(fails ? 1 : 0);
