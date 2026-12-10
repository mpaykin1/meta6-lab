// ПОЕЗДА НА ВИАДУКАХ: составы идут по линиям, у каждой линии своя пауза; крушение имеет понятную ПРИЧИНУ,
// вагоны падают с моста по физике, горят, из них выпадает добыча по типу вагона, на экране — замедление.
// Правило: ../../02-igrovye-mekhaniki/POGONYA_I_SEZONY.md §4. Проверка: node test-pogonya.mjs.
// rail = { y(k,x), dy(k,x), ddy(k,x), gapAt(k,x) → {x}|null, deckH } — форма линии k (любой мир: мост, канатка, конвейер).
const noop = () => {};
export const WAGON = { L: 'локомотив', p: 'пассажирский', t: 'цистерна', f: 'платформа', b: 'товарный' };
export const WAGON_LEN = 76;
// Состав: локомотив + 5–9 вагонов; пассажирских 40% — падение пассажирского = плохой поступок (легенда)
export function makeTrain(k, x, dir, rnd = Math.random) { const n = 6 + Math.floor(rnd() * 5), kinds = ['L'];
  for (let i = 1; i < n; i++) kinds.push(rnd() < 0.4 ? 'p' : rnd() < 0.3 ? 't' : rnd() < 0.45 ? 'f' : 'b');
  return { k, dir, x, v: 230 + rnd() * 90, kinds, derailX: null, sparks: 0, crashed: false, why: null }; }
export function wagonPos(t, i, rail) { const sx = t.x - t.dir * i * WAGON_LEN; return [sx, rail.y(t.k, sx), Math.atan2(rail.dy(t.k, sx) * t.dir, t.dir)]; }
// Расписание: на линии один состав; после ухода/крушения — пауза 4–10 с (не «конвейер», и не пусто)
export function spawnTrains(trains, lines, camX, now, cd, rnd = Math.random) { const made = [];
  for (const k of lines) { if (trains.some(t => t.k === k) || (cd[k] || 0) > now) continue; const dir = rnd() < 0.5 ? 1 : -1, t = makeTrain(k, camX - dir * 1500, dir, rnd); trains.push(t); made.push(t); } return made; }
export function retire(trains, camX, now, cd, rnd = Math.random) { return trains.filter(t => { const alive = t.kinds.some(Boolean), far = (t.x - camX) * t.dir > 1800 + t.kinds.length * WAGON_LEN;
  if (!alive || far) { cd[t.k] = now + 4 + rnd() * 6; return false; } return true; }); }

// ПРИЧИНЫ КРУШЕНИЯ (каждая видна игроку заранее): 'опора' — взорвана опора, в мосту дыра; 'стрелка' — красная стрелка;
// 'метель' — в метель на крутом повороте быстрый поезд 2,2 с искрит и срывает хвост; 'цистерна' — подорвана цистерна.
export const CAUSES = ['опора', 'стрелка', 'метель', 'цистерна'];
export function updateTrain(t, dt, rail, env, hooks = {}) {
  const fall = i => fallWagon(t, i, rail, env, hooks);
  if (t.derailX !== null) t.v = Math.max(0, t.v - 55 * dt); t.x += t.dir * t.v * dt;
  const [lx] = wagonPos(t, 0, rail), curve = Math.abs(rail.ddy(t.k, lx));
  if (env.storm > 0.5 && t.v > 270 && curve > 0.00026 && t.derailX === null) { t.sparks += dt; if (t.sparks > 2.2) { const n = t.kinds.length; for (let i = Math.max(1, n - 3); i < n; i++) if (t.kinds[i]) fall(i); t.derailX = wagonPos(t, n - 4, rail)[0]; t.why = 'метель'; } }
  else t.sparks = Math.max(0, t.sparks - dt);
  t.kinds.forEach((k, i) => { if (!k) return; const [sx] = wagonPos(t, i, rail);
    const gap = rail.gapAt(t.k, sx); if (gap) { if (t.derailX === null) { t.derailX = gap.x; t.why = 'опора'; } fall(i); return; }
    if (t.derailX !== null && (sx - t.derailX) * t.dir > 0) { fall(i); return; }   // всё, что за точкой схода, тоже летит
    if (i === 0 && t.derailX === null && env.redSwitch && env.redSwitch(t.k, sx)) { t.derailX = sx; t.why = 'стрелка'; } });
}
export function derailFrom(t, i, why, rail, env, hooks = {}) { const [sx] = wagonPos(t, i, rail); (hooks.explode || noop)(sx, rail.y(t.k, sx)); fallWagon(t, i, rail, env, hooks); if (t.derailX === null) t.derailX = sx; t.why = why; }
// Падение: вагон летит с высоты моста вбок и вперёд (75% скорости поезда), крутится; первое падение состава = +1 крушение
export function fallWagon(t, i, rail, env, hooks = {}, rnd = Math.random) { const [sx, sy, a] = wagonPos(t, i, rail), side = rnd() < 0.5 ? 1 : -1;
  if (!t.crashed) { t.crashed = true; (hooks.onCrash || noop)(t); }
  env.fallers.push({ x: sx, y: sy, a, z: rail.deckH, vz: 20 + rnd() * 60, vx: Math.cos(a) * t.v * 0.75 - Math.sin(a) * side * (40 + rnd() * 70), vy: Math.sin(a) * t.v * 0.75 + Math.cos(a) * side * (40 + rnd() * 70), spin: (rnd() - 0.5) * 3.2, kind: t.kinds[i] });
  t.kinds[i] = null; }
// Что выпадает из вагона при ударе о землю (см. oruzhie.mjs): цистерна — горючее и огнемёт, пассажирский — деньги/аптечка/компромат
export const WAGON_LOOT = { t: ['fuel', 'flame'], p: ['money', 'med', 'docs'], b: ['grenade', 'rocket'], f: ['molotov'], L: ['fuel'] };
export function updateFallers(fallers, dt, hooks = {}) { for (const f of fallers) { f.vz -= 650 * dt; f.z += f.vz * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.spin * dt; f.vx *= 0.995; f.vy *= 0.995;
    if (f.z <= 0) { f.done = true; (hooks.land || noop)(f, WAGON_LOOT[f.kind] || [], f.kind === 't' ? 2 : 1); } } return fallers.filter(f => !f.done); }
