// ЛЁД, ВОДА, КИТЫ, ЛЬДИНЫ: зимой озеро держит, но кит проламывает прорубь перед машиной; весной — плавучие льдины
// с честной физикой (крен от груза, переворот, утопление от перегруза, толчки, прыжок машины с края, раскол ракетой).
// Правило: ../../02-igrovye-mekhaniki/POGONYA_I_SEZONY.md §3. Проверка: node test-pogonya.mjs.
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
const noop = () => {};

// Озеро с природным берегом (БЕЗ РОВНЫХ КРАЁВ): радиус дрожит по двум шумам. < 0 — внутри.
export const lakeDist = (lake, x, y, noise) => (lake.r < 1 ? 1e5 : Math.hypot(x - lake.x, y - lake.y) - lake.r * (1 + 0.16 * (noise(x / 120, y / 120) - 0.5) + 0.06 * (noise(x / 30, y / 30) - 0.5)));

// Проруби: соседняя (ближе 0,6 R) растёт, а не плодится; не больше max — старая затягивается. Шейдеру — массив uHole[max].
export function addHole(holes, x, y, r, max = 8, maxR = 140) { const h = holes.find(h => dist(h.x, h.y, x, y) < h.r * 0.6); if (h) { h.r = Math.min(maxR, Math.max(h.r, r)); return h; } const n = { x, y, r }; holes.push(n); if (holes.length > max) holes.shift(); return n; }
export const inHole = (holes, x, y) => holes.some(h => dist(x, y, h.x, h.y) < h.r * 0.92);
// Глубокая вода = прорубь, или открытое озеро без льдины под ногами (не зима)
export function deepWater(W, x, y) { if (inHole(W.holes, x, y)) return true; if (lakeDist(W.lake, x, y, W.noise) < 0 && !W.winter) return !floeAt(W.floes, x, y); return false; }
// Тонет: машина замедляется 3 с и исчезает, экипаж всплывает и плывёт; из машины выпадает добыча (oruzhie.mjs → LOOT).
export function sink(car, hooks = {}) { if (car.sinkT !== undefined) return false; car.sinkT = 0; (hooks.fx || noop)('splash', car.x, car.y, 1.6); (hooks.onSink || noop)(car); return true; }
export function updateSinking(cars, dt) { for (const c of cars) if (c.sinkT !== undefined) { c.sinkT += dt; c.vx *= 0.92; c.vy *= 0.92; } return cars.filter(c => c.sinkT === undefined || c.sinkT < 3); }

// ---------- КИТ: засада ВПЕРЕДИ машины (не под ней — иначе игрок не успевает увидеть) ----------
// swim → (цель ближе 170 и глубже 40 px от берега) → crack (1,1 с трещины, видно тень) → breach (2,2 с прыжок) → swim
export function makeWhale(lake, kind = 'whale', rnd = Math.random) { const a = rnd() * TAU; return { kind, x: lake.x + Math.cos(a) * lake.r * 0.15, y: lake.y + Math.sin(a) * lake.r * 0.15, ang: a, st: 'swim', t: 0, z: 0, size: kind === 'orca' ? 0.65 : 1 }; }
export function updateWhale(w, dt, W, hooks = {}) {
  w.t += dt; const L = W.lake;
  if (w.st === 'swim') {
    let tgt = null, bd = 1e9; for (const c of W.targets) if (!c.dead && c.sinkT === undefined && lakeDist(L, c.x, c.y, W.noise) < 0) { const d = dist(c.x, c.y, w.x, w.y); if (d < bd) { bd = d; tgt = c; } }
    const tx = tgt ? tgt.x + tgt.vx * 1.6 : L.x + Math.cos(W.time * 0.3 + w.size) * L.r * 0.5, ty = tgt ? tgt.y + tgt.vy * 1.6 : L.y + Math.sin(W.time * 0.3) * L.r * 0.5; // упреждение 1,6 с
    w.ang += clamp(angDiff(w.ang, Math.atan2(ty - w.y, tx - w.x)), -1.2 * dt, 1.2 * dt);
    const sp = (w.kind === 'orca' ? 300 : 240) * (tgt ? 1 : 0.6); w.x += Math.cos(w.ang) * sp * dt; w.y += Math.sin(w.ang) * sp * dt;
    const ld = lakeDist(L, w.x, w.y, W.noise); if (ld > -70) { const d = Math.hypot(w.x - L.x, w.y - L.y) || 1; w.x -= (w.x - L.x) / d * (ld + 70); w.y -= (w.y - L.y) / d * (ld + 70); } // не выплывает к берегу
    if (tgt && bd < 170 && w.t > 1.5 && lakeDist(L, tgt.x, tgt.y, W.noise) < -40) { w.st = W.winter ? 'crack' : 'breach'; w.t = 0; const k = W.winter ? 1.1 : 0.2; w.bx = tgt.x + tgt.vx * k; w.by = tgt.y + tgt.vy * k; }
  } else if (w.st === 'crack') { if (w.t > 1.1) { w.st = 'breach'; w.t = 0; } }
  else if (w.st === 'breach') {
    if (!w.made) { w.made = true; if (W.winter) addHole(W.holes, w.bx, w.by, 75 * w.size + 25); else for (const f of W.floes) if (dist(f.x, f.y, w.bx, w.by) < f.R + 60) { f.vx += (f.x - w.bx) * 2; f.vy += (f.y - w.by) * 2; f.tiltV = 2; }
      (hooks.fx || noop)('breach', w.bx, w.by, 2.2); (hooks.shake || noop)(12); for (const c of W.targets) if (dist(c.x, c.y, w.bx, w.by) < 70 * w.size + 30) { c.av = (c.av || 0) + 2; c.vx += 60; } }
    const dur = 2.2; w.z = Math.sin(Math.min(1, w.t / dur) * Math.PI) * 120 * w.size; w.x = w.bx + Math.cos(w.ang) * w.t * 60; w.y = w.by + Math.sin(w.ang) * w.t * 60;
    if (w.t > dur) { w.st = 'swim'; w.t = -3; w.made = false; w.z = 0; } // 3 с отдыха перед следующей засадой
  }
  return w.st;
}

// ---------- ЛЬДИНЫ ----------
// Форма: 14 точек по шуму + сколы — каждая льдина своя (БЕЗ ПОВТОРОВ). area — масса; cap = area/260 — сколько выдержит.
export function makeFloe(x, y, R, rnd = Math.random, noise = () => 0.5) { const n = 14, pts = [], sd = rnd() * 50;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, r = R * (0.78 + 0.3 * noise(Math.cos(a) * 1.6 + sd, Math.sin(a) * 1.6) + (i % 3 === 0 ? -0.12 + rnd() * 0.16 : 0)); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return { x, y, a: rnd() * TAU, vx: 0, vy: 0, va: (rnd() - 0.5) * 0.4, pts, R, area: Math.PI * R * R * 0.8, tilt: [0, 0], tiltV: 0, flip: 0, sink: 0, load: 0, seed: rnd() * 99 }; }
export const capacity = f => f.area / 260;
export function floeLocal(f, x, y) { const c = Math.cos(-f.a), s = Math.sin(-f.a), dx = x - f.x, dy = y - f.y; return [dx * c - dy * s, dx * s + dy * c]; }
export function inPoly(pts, x, y) { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; } return inside; }
export function floeAt(floes, x, y) { for (const f of floes) { if (f.flip > 0.3 || f.sink > 0.9) continue; if (Math.abs(x - f.x) > f.R * 1.2 || Math.abs(y - f.y) > f.R * 1.2) continue; const [lx, ly] = floeLocal(f, x, y); if (inPoly(f.pts, lx, ly)) return f; } return null; }

// loads: [[объект, масса]] — машина 15, человек 1. Каждый кадр:
// 1) груз едет вместе с льдиной (скорость + вращение); 2) крен к центру масс груза, маленькая кренится сильнее;
// 3) крен = 2,5·момент груза / (R·cap): машина на краю средней льдины — крен > 1 → переворот 0,9 с, всё с неё в воду; 4) груз > cap → тонет (sink растёт плавно); 5) льдины толкаются импульсом.
export function updateFloes(floes, loads, dt, current = [40, 8], hooks = {}) {
  if (!floes.length) return; const onWater = hooks.onWater || noop;
  for (const f of floes) { f.load = 0; f.tx = 0; f.ty = 0; }
  for (const [o, m] of loads) { const prev = o.floe, f = floeAt(floes, o.x, o.y); o.floe = f; if (!f) { if (prev && prev.sink > 0.85) onWater(o, 'sink'); continue; } const [lx, ly] = floeLocal(f, o.x, o.y); f.load += m; f.tx += lx * m; f.ty += ly * m;
    const rx = o.x - f.x, ry = o.y - f.y; o.x += (f.vx - f.va * ry) * dt; o.y += (f.vy + f.va * rx) * dt; if (o.angle !== undefined) o.angle += f.va * dt; }
  for (const f of floes) {
    f.vx += (current[0] - f.vx) * 0.25 * dt; f.vy += (current[1] - f.vy) * 0.25 * dt; f.va *= Math.exp(-0.6 * dt); f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.va * dt;
    const cap = capacity(f), k = 2.5 / (f.R * cap), gx = f.tx * k, gy = f.ty * k, e = Math.min(1, dt * 4);
    f.tilt[0] += (gx - f.tilt[0]) * e; f.tilt[1] += (gy - f.tilt[1]) * e; f.tiltV = Math.max(0, f.tiltV - dt * 2);
    f.sink += ((f.load > cap ? (f.load - cap) / cap : 0) - f.sink) * Math.min(1, dt * 1.5);
    if (f.flip === 0 && Math.hypot(f.tilt[0], f.tilt[1]) > 1) { f.flip = 0.001; f.flipAx = Math.atan2(f.tilt[1], f.tilt[0]); (hooks.fx || noop)('flip', f.x, f.y, 1.4); for (const [o] of loads) if (o.floe === f) { o.floe = null; onWater(o, 'flip'); } }
    if (f.flip > 0) { f.flip += dt / 0.9; if (f.flip >= 1) { f.flip = 0; f.tilt = [0, 0]; f.pts = f.pts.map(([x, y]) => [-x, y]); f.dirty = true; } } // перевернулась — другой стороной (грязной)
  }
  for (let i = 0; i < floes.length; i++) for (let j = i + 1; j < floes.length; j++) { const a = floes[i], b = floes[j], d = dist(a.x, a.y, b.x, b.y), r = (a.R + b.R) * 0.85;
    if (d < r && d > 0) { const nx = (b.x - a.x) / d, ny = (b.y - a.y) / d, o = (r - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (vn < 0) { const J = -1.2 * vn / (1 / a.area + 1 / b.area); a.vx -= J * nx / a.area; a.vy -= J * ny / a.area; b.vx += J * nx / b.area; b.vy += J * ny / b.area; } } }
}
// Машина на льдине: разгон толкает льдину назад (третий закон Ньютона); съехала с края быстрее 220 — летит над водой
// (air ≤ 0,55 с, высота по синусу), приземлилась на льдину — передаёт ей импульс, промахнулась — тонет.
export function carOnFloes(car, floes, dt, hooks = {}) {
  if (car.air > 0) { car.air -= dt; car.z = Math.sin(Math.max(0, car.air) / car.air0 * Math.PI) * 18;
    if (car.air <= 0) { car.air = 0; car.z = 0; const f = floeAt(floes, car.x, car.y); if (f) { const mf = capacity(f) * 40, K = 15 / (mf + 15); f.vx += car.vx * K; f.vy += car.vy * K; f.tiltV = 1; (hooks.fx || noop)('land', car.x, car.y, 0.8); } else (hooks.onWater || noop)(car, 'miss'); } return 'air'; }
  if (!floes.length || car.sinkT !== undefined) return 'none'; const was = car.floeLast, f = floeAt(floes, car.x, car.y);
  if (was && !f && car.speed > 220) { car.air0 = car.air = Math.min(0.55, car.speed / 650); car.floeLast = null; return 'jump'; }
  car.floeLast = f;
  if (f && car.throttle) { const K = 15 / (capacity(f) * 40 + 15) * 0.4; f.vx -= Math.cos(car.angle) * car.throttle * car.acc * K * dt * 0.1; f.vy -= Math.sin(car.angle) * car.throttle * car.acc * K * dt * 0.1; }
  return f ? 'floe' : 'none';
}
// Ракета в льдину: раскол на две по 0,62 R, разлетаются в стороны. Мелкие (R < 34) не колются.
export function splitFloe(floes, x, y, rnd = Math.random, noise) { const f = floes.find(f => dist(f.x, f.y, x, y) < f.R); if (!f || f.R < 34) return null; floes.splice(floes.indexOf(f), 1); const out = [];
  for (const s of [-1, 1]) { const n = makeFloe(f.x + Math.cos(f.a) * s * f.R * 0.45, f.y + Math.sin(f.a) * s * f.R * 0.45, f.R * 0.62, rnd, noise); n.vx = f.vx + Math.cos(f.a) * s * 60; n.vy = f.vy + Math.sin(f.a) * s * 60; floes.push(n); out.push(n); } return out; }
