// ФИЗИКА ТРАНСПОРТА ВИД СВЕРХУ — машина, сани, лодка, корабль, звездолёт: одна аркадная модель. Без библиотек.
// Правило: ../../02-igrovye-mekhaniki/DVIZHOK_VID_SVERHU.md §1. Проверка: node test-dvizhok.mjs
// Транспорт — вытянутая «капсула» из нескольких кругов: так столкновения точные и дешёвые.
export function makeType({ w, h, max, acc, turn, grip, hp, mass = 1 }) {
  const t = { w, h, max, acc, turn, grip, hp, mass, cr: h / 2, circ: [] };
  const n = Math.max(2, Math.ceil(w / h));
  for (let i = 0; i < n; i++) t.circ.push(-(w / 2 - t.cr) + i * (w - 2 * t.cr) / (n - 1));
  return t;
}
export const NO_INPUT = Object.freeze({ throttle: 0, steer: 0, handbrake: false });

export class Vehicle {
  constructor(type, x, y, angle = 0) { Object.assign(this, { t: type, x, y, angle, vx: 0, vy: 0, av: 0, hp: type.hp, dead: false, brake: false, sliding: false }); }
  get speed() { return Math.hypot(this.vx, this.vy); }
  fwdSpeed() { return this.vx * Math.cos(this.angle) + this.vy * Math.sin(this.angle); }
  toWorld(lx, ly) { const c = Math.cos(this.angle), s = Math.sin(this.angle); return [this.x + lx * c - ly * s, this.y + lx * s + ly * c]; }
  toLocal(x, y) { const c = Math.cos(this.angle), s = Math.sin(this.angle), dx = x - this.x, dy = y - this.y; return [dx * c + dy * s, -dx * s + dy * c]; }
  contains(x, y, pad = 0) { const [lx, ly] = this.toLocal(x, y); return Math.abs(lx) < this.t.w / 2 + pad && Math.abs(ly) < this.t.h / 2 + pad; }
  // input: throttle -1..1, steer -1..1, handbrake; gripK < 1 — скользко (дождь, лёд, течение)
  update(dt, input = NO_INPUT, gripK = 1, powerK = 1) {
    const t = this.t, inp = this.dead ? NO_INPUT : input, c = Math.cos(this.angle), s = Math.sin(this.angle);
    let vf = this.vx * c + this.vy * s, vr = -this.vx * s + this.vy * c; this.brake = false;
    if (inp.throttle > 0) { if (vf < -10) { vf += t.acc * 2.2 * dt; this.brake = true; } else vf += t.acc * powerK * inp.throttle * dt * Math.max(0, 1 - vf / (t.max * powerK)); }
    else if (inp.throttle < 0) { if (vf > 10) { vf -= t.acc * 2.4 * dt; this.brake = true; } else vf -= t.acc * 0.7 * dt * Math.max(0, 1 + vf / (t.max * 0.35)); }
    else vf -= Math.sign(vf) * Math.min(Math.abs(vf), 90 * dt);       // катится и останавливается
    vf -= vf * 0.25 * dt;                                                // сопротивление
    vr *= Math.exp(-(this.dead ? 4 : inp.handbrake ? 1.4 : t.grip * gripK) * dt); // сцепление гасит боковое скольжение
    if (inp.handbrake) { vf -= Math.sign(vf) * Math.min(Math.abs(vf), 150 * dt); this.brake = true; }
    this.angle += inp.steer * t.turn * dt * Math.max(-1, Math.min(1, vf / 140)) * (inp.handbrake ? 1.35 : 1); // поворачивает только на ходу
    this.angle += this.av * dt; this.av *= Math.exp(-3.5 * dt);
    this.vx = c * vf - s * vr; this.vy = s * vf + c * vr; this.x += this.vx * dt; this.y += this.vy * dt;
    this.sliding = !this.dead && (Math.abs(vr) > 110 || (inp.handbrake && Math.abs(vf) > 80)); // дрифт → следы шин/борозды/пена
  }
  damage(a) { if (this.dead) return; this.hp -= a; if (this.hp <= 0) { this.hp = 0; this.dead = true; } }
}

// Два транспорта: ищем самое глубокое пересечение кругов, разводим и даём импульс; onImpact(a, b, сила, точка) — урон, искры, звук.
export function collideVehicles(a, b, onImpact) {
  const R = (a.t.w + b.t.w) / 2; if (Math.abs(a.x - b.x) > R || Math.abs(a.y - b.y) > R) return false; // дешёвый отсев
  let best = null; const ca = Math.cos(a.angle), sa = Math.sin(a.angle), cb = Math.cos(b.angle), sb = Math.sin(b.angle);
  for (const oa of a.t.circ) { const ax = a.x + ca * oa, ay = a.y + sa * oa;
    for (const ob of b.t.circ) { const bx = b.x + cb * ob, by = b.y + sb * ob, d = Math.hypot(bx - ax, by - ay), o = a.t.cr + b.t.cr - d;
      if (o > 0 && (!best || o > best.o)) best = { o, nx: d > 0 ? (bx - ax) / d : 1, ny: d > 0 ? (by - ay) / d : 0, px: (ax + bx) / 2, py: (ay + by) / 2 }; } }
  if (!best) return false;
  const ia = 1 / a.t.mass, ib = 1 / b.t.mass, { nx, ny } = best, sep = best.o / (ia + ib);
  a.x -= nx * sep * ia; a.y -= ny * sep * ia; b.x += nx * sep * ib; b.y += ny * sep * ib;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (vn >= 0) return true;
  const j = -1.3 * vn / (ia + ib);
  a.vx -= j * nx * ia; a.vy -= j * ny * ia; b.vx += j * nx * ib; b.vy += j * ny * ib;
  a.av += ((best.px - a.x) * -ny - (best.py - a.y) * -nx) * j * ia * 0.00035; b.av += ((best.px - b.x) * ny - (best.py - b.y) * nx) * j * ib * 0.00035;
  if (-vn > 70 && onImpact) onImpact(a, b, -vn, best);
  return true;
}

// Транспорт и стены на клетках: 12 точек корпуса выталкиваются из твёрдых клеток, отскок с потерей скорости и вращением.
export function wallCollision(v, solidTile, T, onImpact) {
  const hw = v.t.w / 2, hh = v.t.h / 2, pts = [[hw, hh], [hw, -hh], [-hw, hh], [-hw, -hh], [hw, 0], [-hw, 0], [0, hh], [0, -hh], [hw / 2, hh], [hw / 2, -hh], [-hw / 2, hh], [-hw / 2, -hh]];
  for (let iter = 0; iter < 3; iter++) {
    let best = null;
    for (const [lx, ly] of pts) {
      const [wx, wy] = v.toWorld(lx, ly), tx = Math.floor(wx / T), ty = Math.floor(wy / T); if (!solidTile(tx, ty)) continue;
      let m = null, mm = 1e9; const tryPush = (dx, dy) => { const a = Math.abs(dx) + Math.abs(dy); if (a < mm) { mm = a; m = [dx, dy]; } };
      if (!solidTile(tx - 1, ty)) tryPush(tx * T - wx, 0); if (!solidTile(tx + 1, ty)) tryPush((tx + 1) * T - wx, 0);
      if (!solidTile(tx, ty - 1)) tryPush(0, ty * T - wy); if (!solidTile(tx, ty + 1)) tryPush(0, (ty + 1) * T - wy);
      if (m && (!best || mm > best.mag)) best = { dx: m[0] + Math.sign(m[0]) * 0.3, dy: m[1] + Math.sign(m[1]) * 0.3, mag: mm, wx, wy };
    }
    if (!best) return;
    v.x += best.dx; v.y += best.dy;
    const nl = Math.hypot(best.dx, best.dy) || 1, nx = best.dx / nl, ny = best.dy / nl, vn = v.vx * nx + v.vy * ny;
    if (vn < 0) { v.vx -= 1.3 * vn * nx; v.vy -= 1.3 * vn * ny; v.vx *= 0.92; v.vy *= 0.92; v.av += ((best.wx - v.x) * ny - (best.wy - v.y) * nx) * -vn * 0.0004; if (-vn > 90 && onImpact) onImpact(v, -vn, best); }
  }
}
