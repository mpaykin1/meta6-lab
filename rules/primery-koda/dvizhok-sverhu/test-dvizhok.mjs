// node rules/primery-koda/dvizhok-sverhu/test-dvizhok.mjs — движок вид сверху без браузера: физика, оружие, взрывы, эффекты, камера, куски мира, полёт, значки, интерфейс.
import assert from 'node:assert/strict';
import { makeType, Vehicle, collideVehicles, wallCollision, NO_INPUT } from './fizika.mjs';
import { WEAPONS, Projectiles, explode } from './oruzhie.mjs';
import { FX } from './fx.mjs';
import { Camera } from './kamera.mjs';
import { ChunkCache, roofOf, blocksInView } from './mir-kuski.mjs';
import { launch, airStep } from './polet.mjs';
import { ICONS, markerPlace } from './znachki.mjs';
import { menuHTML, diaryHTML, failHTML, makeToast, splashModel } from './ui.mjs';
const dt = 1 / 60;

// 1. физика: разгон до потолка, без газа — остановка, поворот только на ходу, дрифт на ручнике, скользко — заносит сильнее
const sedan = makeType({ w: 58, h: 28, max: 430, acc: 360, turn: 2.7, grip: 8, hp: 220 }), truck = makeType({ w: 98, h: 36, max: 320, acc: 230, turn: 1.9, grip: 7, hp: 460, mass: 2.4 });
const car = new Vehicle(sedan, 0, 0, 0);
car.update(dt, { throttle: 0, steer: 1 }); assert.equal(car.angle, 0, 'стоя не поворачивает');
for (let i = 0; i < 600; i++) car.update(dt, { throttle: 1, steer: 0 });
assert.ok(car.speed > 300 && car.speed <= 432, `разгон до потолка: ${car.speed | 0}`);
for (let i = 0; i < 900; i++) car.update(dt, NO_INPUT); assert.ok(car.speed < 5, 'без газа останавливается');
const d1 = new Vehicle(sedan, 0, 0, 0), d2 = new Vehicle(sedan, 0, 0, 0); let slide1 = 0, slide2 = 0;
for (let i = 0; i < 400; i++) { d1.update(dt, { throttle: 1, steer: i > 200 ? 1 : 0, handbrake: i > 200 }); d2.update(dt, { throttle: 1, steer: i > 200 ? 1 : 0, handbrake: i > 200 }, 0.3); slide1 += d1.sliding; slide2 += d2.sliding; }
assert.ok(slide1 > 10 && slide2 >= slide1, 'ручник даёт дрифт, на льду/в дождь — дольше');
// столкновения: лоб в лоб — разлетаются, тяжёлый толкает лёгкого, удар считается
const a = new Vehicle(sedan, 0, 0, 0), b = new Vehicle(truck, 70, 0, Math.PI); a.vx = 300; b.vx = -100; let hits = 0;
for (let i = 0; i < 60; i++) { a.update(dt, NO_INPUT); b.update(dt, NO_INPUT); collideVehicles(a, b, () => hits++); }
assert.ok(hits >= 1 && a.vx < b.vx + 1e-6 && Math.abs(a.vx) > Math.abs(b.vx) * 0.5, 'удар, тяжёлый грузовик почти не сдвинулся');
// стены на клетках: въезд в стену — выталкивает наружу и гасит скорость
const T = 64, solid = (tx, ty) => tx >= 3; const w = new Vehicle(sedan, 150, 32, 0); w.vx = 400; let wallHits = 0;
for (let i = 0; i < 60; i++) { w.update(dt, { throttle: 1, steer: 0 }); wallCollision(w, solid, T, () => wallHits++); }
assert.ok(w.x + sedan.w / 2 <= 3 * T + 1 && wallHits >= 1, 'не проходит сквозь стену');

// 2. оружие: пули попадают по своим? нет; стена останавливает; граната отскакивает и взрывается; ракета взрывается о цель
const P = new Projectiles(), hero = { x: 0, y: 0, team: 'hero' }, ally = { x: 60, y: 0, team: 'hero', r: 10, hit() { this.hp--; }, hp: 0 }, foe = { x: 120, y: 0, team: 'enemy', r: 10, hp: 100, hit(d) { this.hp -= d; } };
let booms = 0; const W = { solid: (x, y) => x > 300, targets: [ally, foe], explode: () => booms++, spark() {} };
P.fire(hero, WEAPONS.pistol, 0, 'hero'); for (let i = 0; i < 60; i++) P.update(dt, W);
assert.equal(ally.hp, 0, 'свой не ранен'); assert.equal(foe.hp, 66, 'враг ранен ровно на урон пистолета');
P.fire(hero, WEAPONS.pistol, Math.PI / 2, 'hero'); for (let i = 0; i < 60; i++) P.update(dt, W); assert.equal(P.list.length, 0, 'промах улетает и исчезает');
P.fire({ x: 280, y: 0 }, WEAPONS.grenade, 0, 'hero'); for (let i = 0; i < 120; i++) P.update(dt, W); assert.equal(booms, 1, 'граната отскочила и взорвалась по таймеру');
P.fire(hero, WEAPONS.rocket, 0, 'hero'); for (let i = 0; i < 60; i++) P.update(dt, W); assert.equal(booms, 2, 'ракета взорвалась о врага');
// взрыв: ближнего бьёт сильнее, своих (spare) только толкает, транспорт отлетает
const u1 = { x: 20, y: 0, hp: 300, hit(d) { this.hp -= d; } }, u2 = { x: 100, y: 0, hp: 300, hit(d) { this.hp -= d; } }, mine = { x: 20, y: 5, hp: 300, hit(d) { this.hp -= d; } }, v = new Vehicle(sedan, 50, 0, 0);
const r = explode(0, 0, 1, { units: [u1, u2, mine], vehicles: [v], spare: t => t === mine });
assert.ok(300 - u1.hp > 300 - u2.hp && u2.hp < 300, 'урон падает с расстоянием'); assert.equal(mine.hp, 300, 'своего не ранило'); assert.ok(mine.x > 20, 'но отбросило');
assert.ok(v.vx > 0 && v.hp < sedan.hp && r.thermal.r > 0, 'машину отбросило, есть восходящий поток');

// 3. эффекты: потолки держатся при цепочке из 40 взрывов, всё гаснет
const fx = new FX(); for (let i = 0; i < 40; i++) fx.explosion(i * 10, 0, 1.5);
assert.ok(fx.parts.length <= 1800 && fx.decals.length <= 700 && fx.lights.length <= 14, 'потолки частиц, следов и вспышек');
for (let i = 0; i < 600; i++) fx.update(dt); assert.equal(fx.parts.length, 0, 'всё догорело');
for (let i = 0; i < 4000; i++) fx.skid(i, 0, i + 1, 0); assert.ok(fx.skids.length <= 6000, 'следов шин не больше потолка');

// 4. камера: догоняет, смотрит вперёд по скорости, отдаляется на скорости, тряска гаснет
const cam = new Camera(0, 0); cam.hit(20);
for (let i = 0; i < 240; i++) cam.follow(dt, { x: 500, y: 0, vx: 600, vy: 0 });
assert.ok(cam.x > 500 && cam.x < 800, `смотрит вперёд по скорости: ${cam.x | 0}`); assert.ok(cam.zoom < 1 && cam.zoom >= 0.6, 'на скорости отдалилась'); assert.ok(cam.shake < 0.1, 'тряска погасла');
const [sx, sy] = cam.toScreen(cam.x, cam.y); assert.deepEqual([Math.round(sx), Math.round(sy)], [400, 300], 'центр камеры — центр экрана');

// 5. куски мира: LRU держит не больше max, повторный кусок не перерисовывается, подгрузка только в лёгкий кадр
const cc = new ChunkCache((x, y) => ({ x, y }), 512, 8); for (let i = 0; i < 20; i++) cc.get(i, 0);
assert.ok(cc.map.size === 8 && cc.built === 20, 'не больше 8 кусков'); cc.get(19, 0); assert.equal(cc.built, 20, 'свежий кусок не перестраивается');
const view = { x0: 0, y0: 0, x1: 800, y1: 600 }; assert.equal(cc.prefetch(view, 300, 0, 12), false, 'в тяжёлый кадр не грузит'); assert.equal(cc.prefetch(view, 300, 0, 3), true, 'в лёгкий — один кусок');
const blocks = [{ x: 100, y: 100, w: 50, h: 50, height: 300 }, { x: 5000, y: 0, w: 50, h: 50, height: 10 }, { x: 0, y: 0, w: 50, h: 50, height: 50 }];
const vis = blocksInView(blocks, view); assert.equal(vis.length, 2, 'дальний дом не рисуется'); assert.ok(vis[0].height <= vis[1].height, 'низкие раньше высоких');
assert.ok(roofOf(blocks[0], 400, 300).s > 1, 'крыша больше основания — объём');

// 6. полёт: взлёт → раскрылось крыло → поток поднимает → дыры тянут вниз → посадка в воду замечена
const air = launch({ x: 0, y: 0 }, 300, 0, 0); let landed = null;
for (let i = 0; i < 120 && air.mode === 'launch'; i++) airStep(air, dt, { steer: 0 }); assert.equal(air.mode, 'glide', 'на вершине раскрылось');
const z0 = air.z; for (let i = 0; i < 60; i++) airStep(air, dt, { steer: 0 }, { thermals: [{ x: air.x, y: air.y, r: 2000, power: 300, life: 9 }] }); assert.ok(air.z > z0, 'поток поднимает');
const hole = launch({ x: 0, y: 0 }, 300, 0, 0), clean = launch({ x: 0, y: 0 }, 300, 0, 0); hole.holes = 4;
for (let i = 0; i < 300; i++) { airStep(hole, dt, { steer: 0 }); airStep(clean, dt, { steer: 0 }); } assert.ok(hole.z < clean.z, 'с дырами тонет быстрее');
for (let i = 0; i < 3000 && !landed; i++) airStep(hole, dt, { steer: 0, dive: true }, { isWater: () => true, events: { onLand: l => { landed = l; } } }); assert.ok(landed && landed.water, 'посадка в воду замечена');

// 7. значки: метка на экране — над целью, за экраном — стрелка на краю
assert.ok(Object.keys(ICONS).length >= 10 && Object.values(ICONS).every(p => p.startsWith('M')), 'значки — фигуры, не квадраты');
const in1 = markerPlace(cam, { x: cam.x, y: cam.y }), out1 = markerPlace(cam, { x: cam.x + 99999, y: cam.y });
assert.ok(in1.inside && !out1.inside && out1.x > 700, 'за экраном — стрелка у правого края');

// 8. интерфейс: меню прячет пустые разделы, дневник по кругам, провал с выбором, облачко не спамит, заставка готовится
assert.ok(!menuHTML([{ title: 'Пусто', items: [] }, { title: 'Задание', items: ['Забери её'] }]).includes('Пусто'));
assert.ok(diaryHTML([{ circle: 1, text: 'а' }, { circle: 2, text: 'б' }]).indexOf('Круг 2') < diaryHTML([{ circle: 1, text: 'а' }, { circle: 2, text: 'б' }]).indexOf('Круг 1'), 'новый круг сверху');
const f = failHTML({ text: 'Ты <опоздал>', rewindLeft: 0, difficulty: 0, levels: ['Золотая рыбка', 'Легко'] }); assert.ok(!f.includes('rewind') && f.includes('&lt;опоздал&gt;') && f.includes('restart'), 'без перемоток — кнопки нет, текст экранирован');
let shown = 0, t = 0; const toast = makeToast(() => shown++, () => t); toast('park', 'x'); toast('park', 'x'); t = 9000; toast('park', 'x'); assert.equal(shown, 2, 'облачко не чаще раза в 8,5 с');
const sp = splashModel(['Крути руль', 'Скоро начнём'], 'Готово, сопляк'); for (let i = 0; i < 100; i++) sp.tick(0.1); assert.ok(sp.tick(0).prog <= 0.92 && !sp.isReady, 'до готовности полоса не доходит до конца');
assert.equal(sp.ready(), 'Готово, сопляк');
console.log('ИТОГ: PASS — физика, оружие, взрывы, эффекты, камера, куски мира, полёт, значки, интерфейс');
