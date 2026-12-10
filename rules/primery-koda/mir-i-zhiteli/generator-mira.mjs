// ГЕНЕРАТОР МИРА НА СЕТКЕ — кварталы и дороги (город), поляны и тропы (лес), отсеки и коридоры (станция), гроты и течения (море).
// Правило: ../../02-igrovye-mekhaniki/MIR_I_ZHITELI.md §1. Проверка: node test-mir.mjs. Без библиотек.
// Мир = сетка клеток T×T. Дороги (ROAD) — сетка полос между кварталами; вокруг квартала — тротуар (WALK); внутри — застройка/парк/пустырь/площадь.
// Край мира — вода с ПРИРОДНЫМ берегом (мысы и бухты по шуму), а не ровной рамкой (правило БЕЗ РОВНЫХ КРАЁВ).
export const TL = { WATER: 0, ROAD: 1, WALK: 2, GRASS: 3, SOLID: 4, LOT: 5, PLAZA: 6 };
export function random(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// opts: T (клетка), NB (кварталов по стороне), road (ширина дороги в клетках), block (квартал в клетках), margin (вода), mix {park, lot, plaza} доли
export function generateWorld(seed, { T = 64, NB = 7, road = 4, block = 10, margin = 4, mix = { park: 0.13, lot: 0.14, plaza: 0.1 } } = {}) {
  const R = random(seed), P = road + block, MW = margin * 2 + NB * P + road, tiles = new Uint8Array(MW * MW), heights = new Float32Array(MW * MW);
  const W = { T, NB, P, road, block, margin, MW, tiles, heights, blocks: [], buildings: [], trees: [], parking: [], walk: [], landmarks: {} };
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < MW && y < MW) tiles[y * MW + x] = v; };
  W.tile = (tx, ty) => (tx < 0 || ty < 0 || tx >= MW || ty >= MW) ? TL.WATER : tiles[ty * MW + tx];
  W.at = (x, y) => W.tile(Math.floor(x / T), Math.floor(y / T));
  W.solidTile = (tx, ty) => { const t = W.tile(tx, ty); return t === TL.SOLID || t === TL.WATER; };
  W.solid = (x, y) => W.solidTile(Math.floor(x / T), Math.floor(y / T));
  W.heightAt = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); return tx < 0 || ty < 0 || tx >= MW || ty >= MW ? 0 : heights[ty * MW + tx]; };
  W.roadStart = k => (margin + k * P) * T;                                          // левый/верхний край дороги k
  W.laneCoord = (dir, k) => W.roadStart(k) + ((dir === 0 || dir === 3) ? (road - 1) * T : T); // своя полоса: правостороннее движение
  // природный берег: суша = квадрат с краем, сдвинутым гладким шумом на ±2 клетки
  const lo = margin - 1, hi = margin + NB * P + road, n1 = R() * 10, n2 = R() * 10, wob = (a, s) => Math.round(1.6 * Math.sin(a * 0.31 + s) + 0.9 * Math.sin(a * 0.73 + s * 2));
  for (let y = 0; y < MW; y++) for (let x = 0; x < MW; x++) { const inX = x >= lo - wob(y, n1) && x <= hi + wob(y, n2), inY = y >= lo - wob(x, n2) && y <= hi + wob(x, n1); set(x, y, inX && inY ? TL.WALK : TL.WATER); }
  const inRoad = c => c >= margin && c < margin + NB * P + road && (c - margin) % P < road;
  for (let y = margin; y < hi; y++) for (let x = margin; x < hi; x++) if (inRoad(x) || inRoad(y)) set(x, y, TL.ROAD);
  const mid = NB / 2;
  for (let by = 0; by < NB; by++) for (let bx = 0; bx < NB; bx++) {
    const x0 = margin + bx * P + road + 1, y0 = margin + by * P + road + 1, w = block - 2, dc = Math.hypot(bx + 0.5 - mid, by + 0.5 - mid) / mid, q = R();
    const type = q < mix.park ? 'park' : q < mix.park + mix.lot ? 'lot' : (q < mix.park + mix.lot + mix.plaza && dc < 0.75) ? 'plaza' : 'built';
    W.blocks.push({ bx, by, x0, y0, w, type, dc });
    for (let y = y0; y < y0 + w; y++) for (let x = x0; x < x0 + w; x++) set(x, y, type === 'park' ? TL.GRASS : type === 'lot' ? TL.LOT : type === 'plaza' ? TL.PLAZA : TL.SOLID);
    if (type === 'built') { // 1–4 здания на квартал, в центре выше
      const cut = 2 + Math.floor(R() * (w - 3)), parts = R() < 0.5 ? [[x0, y0, cut, w], [x0 + cut, y0, w - cut, w]] : [[x0, y0, w, w]];
      for (const [x, y, ww, hh] of parts) { const h = Math.round((60 + R() * 160) * (1.6 - dc)); W.buildings.push({ x: x * T, y: y * T, w: ww * T, h: hh * T, height: h }); for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) heights[j * MW + i] = h; }
    }
    if (type === 'park') for (let i = 0; i < 6; i++) W.trees.push({ x: (x0 + 0.5 + R() * (w - 1)) * T, y: (y0 + 0.5 + R() * (w - 1)) * T, r: 18 + R() * 16 });
    if (type === 'lot') for (let i = 0; i < 3; i++) W.parking.push({ x: (x0 + 1 + i * 2) * T + T / 2, y: (y0 + 1) * T + T / 2, ang: Math.PI / 2 });
  }
  for (let y = 0; y < MW; y++) for (let x = 0; x < MW; x++) { const t = W.tile(x, y); if (t === TL.WALK || t === TL.PLAZA) W.walk.push([x, y]); }
  // ориентиры (больница/храм/шлюз/грот): крайние кварталы разных типов, вход — ближайшая клетка тротуара
  const pickBlock = f => W.blocks.filter(f).sort((a, b) => b.dc - a.dc)[0] || W.blocks[0];
  for (const [name, f] of [['home', b => b.type === 'built'], ['help', b => b.type !== 'built'], ['guards', b => b.type === 'built' && b.bx !== W.blocks[0].bx]]) {
    const b = pickBlock(f); W.landmarks[name] = { x: (b.x0 - 1.5) * T, y: (b.y0 + b.w / 2) * T, block: b };
  }
  // случайная точка на своей полосе дороги в кольце [min,max] от from
  W.freeRoad = (rnd, from, min, max) => { for (let i = 0; i < 400; i++) { const dir = Math.floor(rnd() * 4), k = Math.floor(rnd() * (NB + 1)), along = (margin + Math.floor(rnd() * NB) * P + road + 2 + rnd() * (block - 4)) * T, c = W.laneCoord(dir, k), v = dir % 2;
    const s = { x: v ? c : along, y: v ? along : c, dir, k }; const d = Math.hypot(s.x - from.x, s.y - from.y); if (d > min && d < max && W.at(s.x, s.y) === TL.ROAD) return s; } return null; };
  W.walkPoint = (rnd, from, min, max) => { for (let i = 0; i < 400; i++) { const [x, y] = W.walk[Math.floor(rnd() * W.walk.length)], p = { x: (x + 0.5) * T, y: (y + 0.5) * T }, d = Math.hypot(p.x - from.x, p.y - from.y); if (d > min && d < max) return p; } return null; };
  return W;
}
