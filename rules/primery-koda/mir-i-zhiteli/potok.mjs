// ПОТОКИ: транспорт едет по своей полосе и поворачивает на перекрёстках, пешеходы ходят по тротуарам; рождаются и исчезают вне экрана.
// Правило: ../../02-igrovye-mekhaniki/MIR_I_ZHITELI.md §2. Проверка: node test-mir.mjs. Нужны: generator-mira.mjs (W) и ../dvizhok-sverhu/fizika.mjs (Vehicle).
import { TL } from './generator-mira.mjs';
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // 0 →, 1 ↓, 2 ←, 3 ↑
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function makeDriver(dir, road, mode = 'traffic', rnd = Math.random) { return { mode, dir, road, plan: null, stuckT: 0, reverseT: 0, cruise: mode === 'chase' ? 9999 : 170 + rnd() * 70 }; }
// точка, к которой рулить: вдоль своей полосы; у перекрёстка — план поворота (случайно или к цели)
export function followRoad(W, car, ai, vf, target, rnd = Math.random) {
  const d = ai.dir, dv = DIRS[d], sign = dv[0] + dv[1], horiz = dv[0] !== 0, along = horiz ? car.x : car.y, T = W.T, P = W.P, NB = W.NB;
  const cross = W.laneCoord(d, ai.road); let maxSpeed = 1e9;
  if (!ai.plan) {
    const j = sign > 0 ? Math.floor((along / T - W.margin) / P) + 1 : Math.floor((along / T - W.margin - W.road) / P);
    if (j < 0 || j > NB) { ai.dir = (d + 2) % 4; return { tx: car.x - dv[0] * 80, ty: car.y - dv[1] * 80, maxSpeed: 80 }; } // край — разворот
    const opts = []; if (j + sign >= 0 && j + sign <= NB) opts.push(d);
    for (const nd of [(d + 1) % 4, (d + 3) % 4]) { const ns = DIRS[nd][0] + DIRS[nd][1]; if (ai.road + ns >= 0 && ai.road + ns <= NB) opts.push(nd); }
    let nd = d;
    if (target) { const ix = horiz ? W.roadStart(j) + 2 * T : W.roadStart(ai.road) + 2 * T, iy = horiz ? W.roadStart(ai.road) + 2 * T : W.roadStart(j) + 2 * T, tx = target.x - ix, ty = target.y - iy, tl = Math.hypot(tx, ty) || 1;
      let bs = -9; for (const o of opts) { const sc = (DIRS[o][0] * tx + DIRS[o][1] * ty) / tl + rnd() * 0.25; if (sc > bs) { bs = sc; nd = o; } } }
    else nd = opts.includes(d) && rnd() < 0.5 ? d : opts[Math.floor(rnd() * opts.length)];
    const js = W.roadStart(j); ai.plan = { j, nd, at: nd === d ? (sign > 0 ? js + W.road * T : js) : W.laneCoord(nd, j) };
  }
  const pl = ai.plan;
  if (pl.nd === d) { if (sign * (along - pl.at) > 0) ai.plan = null; }
  else { const rem = sign * (pl.at - along), lead = clamp(Math.abs(vf) * 0.1, 6, 36); if (rem < lead) { ai.dir = pl.nd; ai.road = pl.j; ai.plan = null; } else if (rem < 170) maxSpeed = pl.nd === (d + 1) % 4 ? 105 : 140; }
  return { tx: horiz ? car.x + sign * 90 : cross, ty: horiz ? cross : car.y + sign * 90, maxSpeed };
}
// расстояние до ближайшей помехи впереди (другой транспорт или пешеход) или null
export function obstacleAhead(car, others, walkers = []) {
  const c = Math.cos(car.angle), s = Math.sin(car.angle), hw = car.t.w / 2, hh = car.t.h / 2, look = hw + 30 + Math.max(0, car.fwdSpeed()) * 0.6; let best = null;
  for (const o of others) { if (o === car) continue; const dx = o.x - car.x, dy = o.y - car.y; if (Math.abs(dx) > look + 60 || Math.abs(dy) > look + 60) continue; const al = dx * c + dy * s; if (al <= 0) continue;
    if (Math.abs(-dx * s + dy * c) > hh + o.t.h / 2 + 4) continue; const gap = al - hw - o.t.w / 2; if (best === null || gap < best) best = gap; }
  for (const p of walkers) { if (p.dead) continue; const dx = p.x - car.x, dy = p.y - car.y; if (Math.abs(dx) > look || Math.abs(dy) > look) continue; const al = dx * c + dy * s; if (al <= 0 || Math.abs(-dx * s + dy * c) > hh + 12) continue; const gap = al - hw - 8; if (best === null || gap < best) best = gap; }
  return best;
}
// мозг водителя: курс на точку полосы, тормоз перед помехой, застрял — сдаёт назад; возвращает input для Vehicle.update
export function drive(W, car, dt, others, walkers, target = null, rnd = Math.random) {
  const ai = car.ai, vf = car.fwdSpeed();
  if (ai.reverseT > 0) { ai.reverseT -= dt; return { throttle: -0.7, steer: ai.revSteer || 0, handbrake: false }; }
  const goal = followRoad(W, car, ai, vf, ai.mode === 'chase' ? target : null, rnd);
  const want = Math.atan2(goal.ty - car.y, goal.tx - car.x); let da = want - car.angle; da = Math.atan2(Math.sin(da), Math.cos(da));
  let speed = Math.min(ai.cruise, goal.maxSpeed); const gap = obstacleAhead(car, others, walkers);
  if (gap !== null) speed = Math.min(speed, Math.max(0, gap * 1.6 - 10));
  const throttle = vf < speed - 10 ? 1 : vf > speed + 20 ? -0.6 : 0.15;
  ai.stuckT = Math.abs(vf) < 8 && speed > 40 ? ai.stuckT + dt : 0;
  if (ai.stuckT > 1.6) { ai.stuckT = 0; ai.reverseT = 0.9; ai.revSteer = da > 0 ? -1 : 1; ai.plan = null; }
  return { throttle, steer: clamp(da * 2.2, -1, 1), handbrake: false };
}
// пешеход по тротуару: идёт прямо, на краю тротуара поворачивает; паника — убегает
export function walker(W, p, dt, rnd = Math.random) {
  if (p.fleeT > 0) { p.fleeT -= dt; const a = Math.atan2(p.y - p.fromY, p.x - p.fromX), nx = p.x + Math.cos(a) * 110 * dt, ny = p.y + Math.sin(a) * 110 * dt; if (!W.solid(nx, ny)) { p.x = nx; p.y = ny; } return; }
  p.turnT = (p.turnT ?? 0) - dt; if (p.turnT <= 0 || p.ang === undefined) { p.turnT = 2 + rnd() * 3; p.ang = Math.floor(rnd() * 4) * Math.PI / 2; }
  const nx = p.x + Math.cos(p.ang) * 50 * dt, ny = p.y + Math.sin(p.ang) * 50 * dt, t = W.at(nx, ny);
  if (t === TL.WALK || t === TL.PLAZA || t === TL.GRASS) { p.x = nx; p.y = ny; } else { p.ang += Math.PI / 2 * (rnd() < 0.5 ? 1 : -1); p.turnT = 1; }
}
// наполнение мира: держать N жителей вокруг камеры, рождать только за экраном, убирать далёких (keep = сюжетные)
export function populate(list, want, cam, inView, spawn, { born = [750, 1400], far = 1700, tries = 25, rnd = Math.random } = {}) {
  for (let i = list.length - 1; i >= 0; i--) { const q = list[i]; if (!q.keep && Math.hypot(q.x - cam.x, q.y - cam.y) > far) list.splice(i, 1); }
  for (let t = 0; list.length < want && t < tries; t++) { const a = rnd() * Math.PI * 2, r = born[0] + rnd() * (born[1] - born[0]), x = cam.x + Math.cos(a) * r, y = cam.y + Math.sin(a) * r; if (inView(x, y, 60)) continue; const q = spawn(x, y); if (q) list.push(q); }
}
