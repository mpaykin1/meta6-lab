// ОРУЖИЕ И ДОБЫЧА ЗА ГОРОДОМ: патронов нет в магазине — их выбивают из машин врагов и упавших вагонов.
// Ракета, граната, коктейль, огнемёт; огонь по летнему полю идёт стеной, огнемёт по льду плавит прорубь.
// Правило: ../../02-igrovye-mekhaniki/POGONYA_I_SEZONY.md §6. Проверка: node test-pogonya.mjs.
const TAU = Math.PI * 2, dist = (a, b, c, d) => Math.hypot(a - c, b - d), noop = () => {};
// Каждое оружие даёт понятную пользу (ПОНЯТНАЯ ПОЛЬЗА): ammo — сколько даёт подбор, cd — пауза, что делает
export const WEAPONS = {
  pistol: { ammo: Infinity, cd: 0.25, use: 'по людям' },
  rocket: { ammo: 3, cd: 0.8, speed: 620, life: 1.1, use: 'машины, опоры моста, лёд (прорубь), льдина (раскол)' },
  grenade: { ammo: 3, cd: 0.7, range: 260, flight: 0.75, use: 'группа людей, бочки' },
  molotov: { ammo: 3, cd: 0.7, range: 260, flight: 0.75, use: 'поджечь летнее поле — стена огня отрезает погоню' },
  flame: { ammo: 60, cd: 0.04, reach: 130, use: 'вплотную; по льду — плавит прорубь, по полю — поджигает' },
};
// Что выпадает из подбитой машины / утонувшей / вагона (poezda.mjs → WAGON_LOOT)
export const LOOT = { enemyCar: ['rocket', 'grenade'], sunkCar: ['money', 'med'], van: ['flame', 'fuel'] };
export function dropItems(items, x, y, kinds, rnd = Math.random) { for (const k of kinds) { const a = rnd() * TAU, v = 60 + rnd() * 100; items.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, kind: k, t: 0 }); } }
// Подбор: через 0,4 с после выпадения (успеть увидеть разлёт), радиус 40 в машине, 24 пешком; живут 40 с.
// Летом купюры уносит ветром — «деньги на ветер» видно без слов.
export function updateItems(items, dt, P, st, { wind = 0, inCar = false } = {}) {
  for (const it of items) { it.t += dt; it.x += it.vx * dt; it.y += it.vy * dt; const f = Math.exp(-2.5 * dt); it.vx *= f; it.vy *= f; if (it.kind === 'money') it.vx += wind * dt;
    if (it.t > 0.4 && dist(it.x, it.y, P.x, P.y) < (inCar ? 40 : 24)) { it.got = true; pickUp(st, it.kind); } }
  return items.filter(i => !i.got && i.t < 40); }
export function pickUp(st, kind) {
  if (WEAPONS[kind] && kind !== 'pistol') { st.ammo[kind] = (st.ammo[kind] || 0) + WEAPONS[kind].ammo; st.weapon = kind; }  // сразу в руки — польза видна
  else if (kind === 'fuel') { st.ammo.flame = (st.ammo.flame || 0) + 40; if (!st.ammo.molotov) st.ammo.molotov = 2; }
  else if (kind === 'med') st.hp = Math.min(100, st.hp + 40);
  else st.deeds[kind] = (st.deeds[kind] || 0) + 1; // деньги, компромат — в легенду и разговоры
}
// Выстрел. Возвращает снаряд/событие. Нет патронов — само переключается на пистолет (игрок не застревает).
export function fire(st, from, a, aimDist, env = {}, rnd = Math.random) { const w = st.weapon;
  if (w !== 'pistol' && !st.ammo[w]) { st.weapon = 'pistol'; return { kind: 'empty' }; }
  if (w === 'pistol') return { kind: 'bullet', x: from.x, y: from.y, a };
  st.ammo[w]--; const W = WEAPONS[w];
  if (w === 'rocket') return { kind: 'rocket', x: from.x, y: from.y, vx: Math.cos(a) * W.speed, vy: Math.sin(a) * W.speed, life: W.life };
  if (w === 'grenade' || w === 'molotov') { const d = Math.min(W.range, aimDist ?? 200); return { kind: 'throw', boom: w, x0: from.x, y0: from.y, x1: from.x + Math.cos(a) * d, y1: from.y + Math.sin(a) * d, dur: W.flight }; }
  const ex = from.x + Math.cos(a) * W.reach, ey = from.y + Math.sin(a) * W.reach, out = { kind: 'flame', x: ex, y: ey }; // огнемёт: что под струёй
  if (env.water && env.water(ex, ey)) { if (env.winter && rnd() < 0.2) out.melt = 30 + rnd() * 20; } else if (rnd() < 0.15) out.ignite = true;
  return out; }
// Огонь: зимой не горит; летом на поле маков (field > 0.3) перекидывается на 45 px — стена огня. Не больше 40 очагов.
export function addFire(fires, x, y, winter, rnd = Math.random) { if (fires.length > 40 || winter) return null; const f = { x, y, r: 26, t: 0, life: 6 + rnd() * 4 }; fires.push(f); return f; }
export function updateFires(fires, dt, env, hooks = {}, rnd = Math.random) { const n0 = fires.length;
  for (let i = 0; i < n0; i++) { const f = fires[i]; f.t += dt; if (rnd() < dt * 0.6) (hooks.burn || noop)(f.x, f.y);
    if (env.summer && rnd() < dt * 0.7 && env.field(f.x, f.y) > 0.3) { const a = rnd() * TAU; addFire(fires, f.x + Math.cos(a) * 45, f.y + Math.sin(a) * 45, false, rnd); }
    for (const p of env.bodies) if (dist(p.x, p.y, f.x, f.y) < f.r + (p.car ? 10 : 0)) (hooks.hurt || noop)(p, dt * (p.car ? 6 : p.hero ? 6 : 20)); }
  return fires.filter(f => f.t < f.life); }
// Взрыв: радиусы урона (люди 90, машины 110, опоры 130 с затуханием, бочка рядом — цепной взрыв через 0,12 с)
export const BLAST = { people: 90, cars: 110, pillars: 130, chainBarrel: 100, chainDelay: 0.12 };
export function explode(x, y, world, hooks = {}) { const hit = { people: [], cars: [], pillars: [] };
  for (const p of world.people || []) if (!p.dead && dist(p.x, p.y, x, y) < BLAST.people) hit.people.push(p);
  for (const c of world.cars || []) if (!c.dead && dist(c.x, c.y, x, y) < BLAST.cars) hit.cars.push(c);
  for (const q of world.pillars || []) { const d = dist(q.x, q.y, x, y); if (!q.dead && d < BLAST.pillars) { q.hp -= 160 * (1 - d / BLAST.pillars); if (q.hp <= 0) q.dead = true; hit.pillars.push(q); if (q.barrel && d < BLAST.chainBarrel) { q.barrel = false; (hooks.later || noop)(BLAST.chainDelay, () => explode(q.x, q.y, world, hooks)); } } }
  (hooks.fx || noop)(x, y); return hit; }
