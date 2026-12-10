// ГОРОД И СВЕТ: неровные кварталы (не сетка одинаковых коробок), дома с крышами, фонари РАЗНЫХ типов не по сетке,
// часть разбита и мигает; гирлянды, неон бара, витрины, бочки-костры. Свет влияет на игру: под фонарём героя видно ×2,2.
// Правило: ../../01-stil-i-grafika/GIBRID_GPU_2D.md §5 и ../../02-igrovye-mekhaniki/POGONYA_I_SEZONY.md §7.
// hash(a,b,c) → 0..1 — один и тот же город при том же seed (БЕЗ ПОВТОРОВ — другой seed, другой город).

// Цвет света по типу — тёплый газ, оранжевый натрий, холодная ртуть на окраине, неон, огонь, витрина
export const LIGHT = { gas: [255, 196, 120], sodium: [255, 150, 60], mercury: [190, 220, 255], neon: [255, 60, 90], neon2: [80, 255, 170], fire: [255, 140, 50], shop: [255, 220, 160] };
export const BLOCK = 300, STREET = 70;
export function makeTown(x0, y0, n, hash) {
  const T = { box: [x0, y0, x0 + n * BLOCK + STREET, y0 + n * BLOCK + STREET], houses: [], lamps: [], garlands: [], barrels: [], yards: [] };
  const mk = (x, y, w, h, kind, by) => T.houses.push({ x, y, w, h, kind, hgt: kind === 'tall' ? 120 + hash(x | 0, y | 0, 2) * 80 : 40 + hash(x | 0, y | 0, 2) * 60, ridgeX: w > h,
    roof: [[120, 60, 50], [70, 80, 96], [96, 72, 58], [64, 70, 76], [110, 96, 70]][Math.floor(hash(x | 0, by, 9) * 5)], chim: hash(x | 0, y | 0, 12) > 0.4, seed: hash(x | 0, y | 0, 11) * 99 });
  for (let by = 0; by < n; by++) for (let bx = 0; bx < n; bx++) { const X = x0 + bx * BLOCK + STREET, Y = y0 + by * BLOCK + STREET, r = hash(bx, by, 4);
    if (r < 0.14) { T.yards.push({ x: X, y: Y, w: 230, h: 230, fence: hash(bx, by, 6) > 0.4 }); if (hash(bx, by, 7) > 0.3) T.barrels.push({ x: X + 60 + hash(bx, by, 8) * 110, y: Y + 60 + hash(bx, by, 9) * 110, seed: hash(bx, by, 10) * 99 }); continue; } // пустырь + костёр
    if (r < 0.4) { mk(X + 8, Y + 8, 100 + hash(bx, by, 1) * 30, 100 + hash(bx, by, 2) * 40, 'house', by); mk(X + 150, Y + 20, 72, 90, 'house', by); mk(X + 30, Y + 160, 180, 62, 'house', by); }   // три разных дома
    else if (r < 0.72) { const cut = 90 + hash(bx, by, 3) * 60; mk(X + 6, Y + 6, cut, 218, 'house', by); mk(X + cut + 18, Y + 6, 206 - cut, 150, 'house', by); }        // два, разрез случайный
    else mk(X + 12, Y + 12, 206, 206, 'tall', by); }                                                                                                                  // высотка
  // Фонари: на улицах с ПРОПУСКАМИ (35% мест пусто), сторона улицы и сдвиг вдоль случайны; 7% разбиты; у края — ртутные
  for (let i = 0; i <= n; i++) for (let k = 0; k < n; k++) for (const vert of [0, 1]) {
    const x = vert ? x0 + i * BLOCK + 35 : x0 + k * BLOCK + 185, y = vert ? y0 + k * BLOCK + 185 : y0 + i * BLOCK + 35, h = hash(i * 7 + vert, k, 21); if (h < 0.35) continue;
    const side = hash(i, k, 22) > 0.5 ? 1 : -1, type = h > 0.93 ? 'broken' : y > y0 + n * BLOCK - 320 ? 'mercury' : hash(i, k, 23) > 0.55 ? 'gas' : 'sodium';
    T.lamps.push({ x: x + (vert ? side * 30 : (hash(i, k, 24) - 0.5) * 90), y: y + (vert ? (hash(i, k, 25) - 0.5) * 90 : side * 30), type, along: vert ? Math.PI / 2 : 0, seed: hash(i, k, 26) * 99, dead: type === 'broken' }); }
  for (let i = 1; i < n; i++) if (hash(i, 3, 31) > 0.35) { const x = x0 + i * BLOCK + 35, y = y0 + Math.floor(hash(i, 4, 32) * n) * BLOCK + 150; T.garlands.push({ x1: x - 34, y1: y, x2: x + 34, y2: y + 40 + hash(i, 5, 33) * 40, seed: i }); }
  for (const h of T.houses) if (hash(h.x | 0, h.y | 0, 40) > 0.72) h.shop = 1;
  const bar = T.houses[Math.min(6, T.houses.length - 1)]; if (bar) { bar.neon = 1; bar.shop = 1; } // один неоновый бар — ориентир
  return T; }
// Яркость фонаря в момент time: газ дышит ±12%, разбитый вспыхивает редко (sin > 0,97), ночью × nightF
export function lampOn(l, time) { return !l.dead || Math.sin(time * 0.7 + l.seed) > 0.97; }
export function lampBright(l, time, nightF) { if (!lampOn(l, time)) return 0; return (l.type === 'gas' ? 0.88 + 0.12 * Math.sin(time * 1.3 + l.seed) : 1) * nightF; }
// Игровой смысл света: стоишь в пятне фонаря или у костра ночью — тебя видно (sledy.mjs → visibility lit:true)
export function inLight(T, x, y, nightF, time = 0) { if (nightF < 0.3) return false; for (const l of T.lamps) if (lampOn(l, time) && Math.abs(l.x - x) < 70 && Math.abs(l.y - y) < 70 && Math.hypot(l.x - x, l.y - y) < 62) return true;
  for (const b of T.barrels) if (Math.hypot(b.x - x, b.y - y) < 60) return true; return false; }
export function inHouse(T, x, y, m = 0) { const B = T.box; if (!T.houses.length || x < B[0] - 300 || x > B[2] + 300 || y < B[1] - 300 || y > B[3] + 300) return null; // сначала рамка города — быстро
  for (const h of T.houses) if (x > h.x - m && x < h.x + h.w + m && y > h.y - m && y < h.y + h.h + m) return h; return null; }
// ПОРЯДОК ОТРИСОВКИ СВЕТА (иначе свет «гаснет» под ночным затемнением и картинка плоская):
export const LIGHT_ORDER = [
  '1 земля, дома, машины, люди (обычное смешение)',
  '2 пятна света на земле ПОД машинами и людьми: destination-over (люди стоят в свете, а не под ним)',
  '3 ночное затемнение: source-atop rgba(16,22,56,0.55·nightF) — темнеет только нарисованное',
  '4 настоящий свет ПОСЛЕ затемнения: lighter — окна, головы фонарей, конусы, костры, гирлянды, неон',
  '5 снежинки в луче фонаря (зимой) и фары машин — тоже lighter',
];
// Спрайт пятна света — один раз на тип (кэш), не градиент в каждом кадре
export function poolSprites(makeCanvas) { const cache = {}; return type => cache[type] || (cache[type] = makeCanvas(LIGHT[type] || LIGHT.gas)); }
