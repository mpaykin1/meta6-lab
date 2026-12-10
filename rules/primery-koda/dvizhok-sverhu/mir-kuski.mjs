// МИР КУСКАМИ: земля рисуется один раз в кэш-полотна (LRU), подгрузка по одному куску за спокойный кадр, дома — псевдо-3D.
// Правило: ../../02-igrovye-mekhaniki/DVIZHOK_VID_SVERHU.md §5. Для любой темы: улицы, лес, дно, палуба станции.
export class ChunkCache {
  // make(cx, cy) → полотно куска (в браузере — canvas с нарисованными клетками); size — кусок в единицах мира; max — сколько держать
  constructor(make, size, max = 56) { this.make = make; this.size = size; this.max = max; this.map = new Map(); this.built = 0; }
  get(cx, cy) { const k = cx * 100000 + cy; let c = this.map.get(k);
    if (c) { this.map.delete(k); this.map.set(k, c); return c; }                                  // свежий — в конец очереди
    c = this.make(cx, cy); this.built++; this.map.set(k, c); if (this.map.size > this.max) this.map.delete(this.map.keys().next().value); return c; }
  has(cx, cy) { return this.map.has(cx * 100000 + cy); }
  // видимые куски: (cx, cy) для отрисовки
  visible(view) { const S = this.size, out = []; for (let j = Math.floor(view.y0 / S); j <= Math.floor(view.y1 / S); j++) for (let i = Math.floor(view.x0 / S); i <= Math.floor(view.x1 / S); i++) out.push([i, j]); return out; }
  // один кусок впрок по направлению движения, только если кадр был лёгким (renderMs < 8)
  prefetch(view, vx, vy, renderMs) {
    if (renderMs >= 8) return false; const S = this.size, lx = vx * 1.2, ly = vy * 1.2;
    const v = { x0: Math.min(view.x0, view.x0 + lx) - S * 0.6, x1: Math.max(view.x1, view.x1 + lx) + S * 0.6, y0: Math.min(view.y0, view.y0 + ly) - S * 0.6, y1: Math.max(view.y1, view.y1 + ly) + S * 0.6 };
    for (const [i, j] of this.visible(v)) if (!this.has(i, j)) { this.get(i, j); return true; } return false;
  }
}
// Псевдо-3D здание/скала/башня: крыша смещена от центра экрана пропорционально высоте; стены — четырёхугольники между основанием и крышей.
export function roofOf(b, cx, cy, k = 0.0012) { const s = 1 + b.height * k, X = x => cx + (x - cx) * s, Y = y => cy + (y - cy) * s; return { x0: X(b.x), y0: Y(b.y), x1: X(b.x + b.w), y1: Y(b.y + b.h), s }; }
export function drawBlock(ctx, b, cx, cy, shade = f => `rgba(0,0,0,${1 - f})`) {
  const r = roofOf(b, cx, cy), x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h;
  const face = (ax, ay, bx, by, arx, ary, brx, bry, f) => { ctx.fillStyle = shade(f); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(brx, bry); ctx.lineTo(arx, ary); ctx.closePath(); ctx.fill(); };
  if (cy > y1) face(x0, y1, x1, y1, r.x0, r.y1, r.x1, r.y1, 0.75); if (cy < y0) face(x0, y0, x1, y0, r.x0, r.y0, r.x1, r.y0, 0.6);    // видимые стены — только со стороны камеры
  if (cx > x1) face(x1, y0, x1, y1, r.x1, r.y0, r.x1, r.y1, 0.85); if (cx < x0) face(x0, y0, x0, y1, r.x0, r.y0, r.x0, r.y1, 0.65);
  ctx.fillStyle = shade(1); ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0); return r;
}
// в кадре: только видимые, от низких к высоким (высокие перекрывают)
export const blocksInView = (blocks, view) => blocks.filter(b => { const m = 40 + b.height * 0.5; return !(b.x > view.x1 + m || b.x + b.w < view.x0 - m || b.y > view.y1 + m || b.y + b.h < view.y0 - m); }).sort((a, b) => a.height - b.height);
