// ВРАГИ И СПУТНИЦА В ПОГОНЕ: люди босса ищут героя по виду, по следам и по крику; машины подъезжают и высаживают
// людей; спутница идёт за героем, садится в его машину, её можно утащить — тогда стреляй в того, кто несёт.
// Правило: ../../02-igrovye-mekhaniki/POGONYA_I_SEZONY.md §8. Проверка: node test-pogonya.mjs.
const TAU = Math.PI * 2, dist = (a, b, c, d) => Math.hypot(a - c, b - d), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };

// Руль к точке: застрял 1,2 с → сдать назад 0,8 с; на крутом развороте на скорости — тормоз; рядом с целью — стоп.
export function seekCar(car, tx, ty, dt, slowR = 0) {
  const da = angDiff(car.angle, Math.atan2(ty - car.y, tx - car.x)), d = dist(car.x, car.y, tx, ty), vf = car.fwd, ai = car.ai;
  ai.stuck = Math.abs(vf) < 20 ? (ai.stuck || 0) + dt : 0; if (ai.stuck > 1.2) { ai.rev = 0.8; ai.stuck = 0; }
  if (ai.rev > 0) { ai.rev -= dt; return { throttle: -1, steer: -Math.sign(da), handbrake: false }; }
  let thr = Math.abs(da) > 1.6 && vf > 200 ? -0.6 : 1; if (slowR && d < slowR) thr = vf > 60 ? -1 : 0;
  return { throttle: thr, steer: clamp(da * 2.5, -1, 1), handbrake: Math.abs(da) > 1.2 && vf > 260 };
}
// Машина врагов: герой за рулём — гонится с упреждением 0,4 с и стреляет с 420 px; герой пешком — едет к месту,
// где его видели последний раз, и высаживает людей по сторонам (они прочёсывают местность).
export function enemyCarAI(car, hero, seen, dt) { const ai = car.ai; ai.t = (ai.t || 0) + dt; const P = hero.car || hero;
  if (!car.crewIn) return { input: { throttle: 0, steer: 0, handbrake: true }, drop: false };
  if (seen) { ai.lx = P.x; ai.ly = P.y; } const tx = ai.lx ?? P.x, ty = ai.ly ?? P.y;
  if (hero.car) return { input: seekCar(car, tx + (P.vx || 0) * 0.4, ty + (P.vy || 0) * 0.4, dt), shoot: seen && dist(car.x, car.y, P.x, P.y) < 420 };
  if (dist(car.x, car.y, tx, ty) < 230 || ai.t > 18) return { input: { throttle: car.fwd > 20 ? -1 : 0, steer: 0, handbrake: true }, drop: car.speed < 60, at: [tx, ty] };
  return { input: seekCar(car, tx, ty, dt, 260) };
}
// Человек босса — состояния: shoot (видит), go (идёт к точке), sweep (прочёсывает кругами 14 с), track (по следам),
// carry (несёт спутницу к машине), return (герой уехал далеко — бегом к своей машине).
// env: { vis — дальность видимости героя (sledy.visibility), hx, hy, heroInCar, girl:{x,y,speed,cover,free}, girlVis(speed,cover), track(p)→bool, rnd }
export function henchStep(p, dt, env) { p.cd = (p.cd || 0) - dt; p.t = (p.t || 0) + dt; const dh = dist(p.x, p.y, env.hx, env.hy), rnd = env.rnd || Math.random; const out = { speed: 0, fire: false, alert: false, grab: false, board: false };
  const sees = p.st !== 'return' && (dh < env.vis || dh < 26);
  if (sees) { p.st = 'shoot'; p.tx = env.hx; p.ty = env.hy; p.t = 0; out.alert = true; } // крикнуть своим в радиусе 700
  if (env.heroInCar && dh > 450 && p.st !== 'carry' && p.hasCar) p.st = 'return';
  const g = env.girl; if (g && g.free && p.st !== 'shoot' && !p.carry) { const dg = dist(p.x, p.y, g.x, g.y), gv = env.girlVis(g.speed, g.cover);
    if (dg < 24) { p.st = 'carry'; p.carry = true; out.grab = true; } else if (dg < gv) { p.st = 'go'; p.tx = g.x; p.ty = g.y; } }
  if (p.st === 'carry') { out.speed = 95; }
  else if (p.st === 'return') { out.speed = 120; out.board = true; }
  else if (p.st === 'shoot') { if (p.cd <= 0 && dh < 480) { p.cd = 0.55 + rnd() * 0.55; out.fire = true; } if (!sees) { p.st = 'go'; p.tx = env.hx; p.ty = env.hy; } else if (dh > 260) { out.speed = 90; p.tx = env.hx; p.ty = env.hy; } }
  else if ((p.st === 'go' || p.st === 'sweep') && env.track && env.track(p)) { out.speed = 72; out.tracking = true; }
  else if (p.st === 'go') { out.speed = 90; if (dist(p.x, p.y, p.tx, p.ty) < 20 || p.t > 9) { p.st = 'sweep'; p.t = 0; p.sweepA = rnd() * TAU; } }
  else if (p.st === 'sweep') { out.speed = 46; p.sweepA += dt * 0.6 * (p.sweep || 1); p.tx = p.x + Math.cos(p.sweepA) * 40; p.ty = p.y + Math.sin(p.sweepA) * 40; if (p.t > 14) { p.st = 'go'; p.tx = env.hx + (rnd() - 0.5) * 600; p.ty = env.hy + (rnd() - 0.5) * 600; p.t = 0; } }
  else { p.st = 'go'; p.tx = env.hx; p.ty = env.hy; }
  return out; }
// Как далеко видно спутницу: бежит по открытому — 380, тихо в маках — 45
export const girlVis = (speed, cover) => (speed > 60 ? lerp(380, 260, cover) : lerp(380, 45, cover));
// Спутница: за героем на 22 px сзади-сбоку, скорость = скорость героя + 30 (не отстаёт и не обгоняет);
// герой в машине и она ближе 50 при скорости < 90 — садится сама. Здоровье спутницы не падает ниже 1 (не умирает от шальной пули).
export function companionStep(g, hero, dt) { if (g.inCar || g.carried) return 'skip';
  if (hero.car) { const c = hero.car; if (dist(g.x, g.y, c.x, c.y) < 50 && c.speed < 90) { g.inCar = c; return 'board'; } g.tx = c.x; g.ty = c.y; }
  else { const away = dist(g.x, g.y, hero.x, hero.y) > 34; g.tx = away ? hero.x - Math.cos(hero.ang) * 22 + Math.cos(hero.ang + 1.6) * 14 : g.x; g.ty = away ? hero.y - Math.sin(hero.ang) * 22 + Math.sin(hero.ang + 1.6) * 14 : g.y; }
  const d = dist(g.x, g.y, g.tx, g.ty), want = d < 6 ? 0 : hero.car ? 150 : Math.min(hero.speed + 30, 165); g.speed = (g.speed || 0) + (want - (g.speed || 0)) * Math.min(1, dt * 6);
  if (g.speed > 5) { g.ang = Math.atan2(g.ty - g.y, g.tx - g.x); g.x += Math.cos(g.ang) * g.speed * dt; g.y += Math.sin(g.ang) * g.speed * dt; } return g.speed > 8 ? 'walk' : 'stand'; }
export const companionHurt = (g, d) => { g.hp = Math.max(1, g.hp - d); };
// Волны погони: 1, 2, 3, 4 машины по 2 человека; не больше 10 машин; 70% — сзади, рождаются за экраном (1100–1500 px)
export const WAVES = [1, 2, 3, 4];
export function waveSize(wave, alive, max = 10) { return Math.max(0, Math.min(WAVES[Math.min(wave, WAVES.length - 1)], max - alive)); }
