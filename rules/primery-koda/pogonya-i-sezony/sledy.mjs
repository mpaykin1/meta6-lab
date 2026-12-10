// СЛЕДЫ И УКРЫТИЕ: всё, что проехало и прошло, оставляет след на земле (примятая трава, гарь, следы на снегу).
// По свежим следам враги идут за героем; в высокой траве / ельнике / темноте героя видно хуже, под фонарём — лучше.
// Правило: ../../02-igrovye-mekhaniki/POGONYA_I_SEZONY.md §2. Графика следа: ../../01-stil-i-grafika/GIBRID_GPU_2D.md §3.
const lerp = (a, b, k) => a + (b - a) * k;

// Буфер штампов на кадр: x, y, радиус, сила (1 — примять, 2 — скосить, отрицательная по каналу — гарь).
// Один Float32Array, без новых объектов в кадре; видеокарта рисует все штампы одним вызовом (MAX-смешение).
export function createStamps(max = 700) {
  const S = { buf: new Float32Array(max * 4), n: 0, max, lost: 0 };
  S.push = (x, y, r, amt) => { if (S.n >= max) { S.lost++; return false; } const o = S.n++ * 4; S.buf[o] = x; S.buf[o + 1] = y; S.buf[o + 2] = r; S.buf[o + 3] = amt; return true; };
  S.drain = () => { const n = S.n; S.n = 0; return n; }; // вызвать после отрисовки кадра
  return S;
}
// Кто какой след оставляет (радиус, сила): машина шире, волк легче
export const TREAD = { car: [16, 1], hero: [8, 0.7], walker: [9, 0.8], wolf: [6, 0.55], explosion: [120, 1], mow: [11, 2] };

// Следы ног на снегу/в траве: точка каждые 16 px, не больше max (старые стираются).
export function createPrints(max = 400, step = 16) {
  const P = { list: [] };
  P.add = (who, t) => { const l = who.lastPr; if (l && Math.hypot(who.x - l.x, who.y - l.y) <= step) return null; const pr = { x: who.x, y: who.y, t, who: who.type }; who.lastPr = pr; P.list.push(pr); if (P.list.length > max) P.list.shift(); return pr; };
  // Преследователь берёт САМЫЙ СВЕЖИЙ след в радиусе 150, который новее уже пройденного → идёт по цепочке к герою.
  P.track = (f, radius = 150) => { let best = null; for (const q of P.list) { if (q.t <= (f.prT ?? -1)) continue; if (Math.hypot(q.x - f.x, q.y - f.y) < radius && (!best || q.t > best.t)) best = q; }
    if (!best) return null; f.tx = best.x; f.ty = best.y; if (Math.hypot(best.x - f.x, best.y - f.y) < 18) f.prT = best.t; return best; };
  return P;
}

// Насколько далеко видно героя (px). cover 0..1 — укрытие под ногами (маки, ельник, кусты).
// Стоит тихо в укрытии — почти невидим; бежит — видно; в машине — видно всегда.
export function visibility({ inCar = false, cover = 0, speed = 0, night = false, storm = 0, lit = false } = {}) {
  if (inCar) return 1000;
  const base = speed < 15 ? lerp(420, 55, cover) : speed < 60 ? lerp(420, 140, cover) : lerp(440, 300, cover);
  return base * (night ? 0.7 : 1) * (1 - storm * 0.35) * (lit ? 2.2 : 1);
}

// Птицы/стаи на земле: шум (выстрел, взрыв, машина) поднимает их — живой сигнал игроку «враги близко».
export function scareFlocks(flocks, x, y, r, now) { let n = 0; for (const f of flocks) if (f.t0 < 0 && Math.hypot(f.x - x, f.y - y) < r) { f.t0 = now; f.ang = Math.atan2(f.y - y, f.x - x); n++; } return n; }
