// ЗНАЧКИ, МЕТКИ, МИНИКАРТА — узнаваемые иконки вместо квадратиков; метка за краем экрана превращается в стрелку на краю.
// Правило: ../../01-stil-i-grafika/BEZ_PRIMITIVOV.md + ../../02-igrovye-mekhaniki/DVIZHOK_VID_SVERHU.md §7
// Пути SVG 24×24 (в браузере: new Path2D(ICONS.heart)). Свою тему — своими значками.
export const ICONS = {
  heart: 'M12 21 3 12a5.5 5.5 0 0 1 9-7 5.5 5.5 0 0 1 9 7z', star: 'M12 1l3 8h8l-6 5 2 9-7-5-7 5 2-9-6-5h8z',
  key: 'M7 7a5 5 0 1 1 0 10A5 5 0 0 1 7 7zM7 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 11h11v5h-3v-3h-2v3h-2v-3h-4z',
  flag: 'M4 2h2v20H4zM7 3h14l-4 5 4 5H7z', hat: 'M6 13 8 5q4-3 8 0l2 8 5 1q-2 5-11 5T1 14z', bag: 'M8 7q0-5 4-5t4 5h4l1 14H3L4 7zM10 7h4q0-3-2-3t-2 3z',
  anchor: 'M12 1a3 3 0 0 1 1.5 5.5V9H17v2h-3.5v8q5-1 6-6h2q-1 8-9.5 9-8.5-1-9.5-9h2q1 5 6 6v-8H7V9h3.5V6.5A3 3 0 0 1 12 1z',
  car: 'M2 16v-4l3-1.5L7 6h9l3.5 4.5L22 12v4h-2a2.5 2.5 0 0 1-5 0H9a2.5 2.5 0 0 1-5 0z', bomb: 'M10 8a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM13 8l3-4 3 1 2-3 1 1-2 4-4-1-2 4z',
  phone: 'M6 2h4l2 5-3 2q2 4 6 6l2-3 5 2v4q0 3-3 3Q4 20 3 5q0-3 3-3z', crate: 'M3 7h18v13H3zM5 9v9h14V9zM5 9h3l11 9h-3zM9 3h6v3H9z',
};
// Метка в мире → куда рисовать на экране: внутри — сам значок над целью; снаружи — стрелка на краю, повёрнутая к цели
export function markerPlace(camera, mark, pad = 34) {
  const [sx, sy] = camera.toScreen(mark.x, mark.y), W = camera.W, H = camera.H;
  if (sx > pad && sx < W - pad && sy > pad && sy < H - pad) return { inside: true, x: sx, y: sy - 26, ang: 0 };
  const cx = W / 2, cy = H / 2, dx = sx - cx, dy = sy - cy, k = Math.min((W / 2 - pad) / Math.abs(dx || 1e-6), (H / 2 - pad) / Math.abs(dy || 1e-6));
  return { inside: false, x: cx + dx * k, y: cy + dy * k, ang: Math.atan2(dy, dx) };
}
// в браузере
export function drawMarker(ctx, place, iconPath, color = '#ffd23a', s = 1) {
  ctx.save(); ctx.translate(place.x, place.y);
  if (!place.inside) { ctx.save(); ctx.rotate(place.ang); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(22 * s, 0); ctx.lineTo(10 * s, -8 * s); ctx.lineTo(10 * s, 8 * s); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.arc(0, 0, 16 * s, 0, Math.PI * 2); ctx.fill();
  ctx.scale(s, s); ctx.translate(-12, -12); ctx.fillStyle = color; ctx.fill(iconPath); ctx.restore();
}
// миникарта: готовая картинка мира + значки целей и стрелка героя
export function drawMinimap(ctx, img, x, y, size, world, hero, marks, icons) {
  const k = size / world.size; ctx.save(); ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(img, x, y, size, size);
  for (const m of marks) { ctx.save(); ctx.translate(x + m.x * k, y + m.y * k); ctx.scale(0.45, 0.45); ctx.translate(-12, -12); ctx.fillStyle = m.c || '#ffd23a'; ctx.fill(icons[m.ic]); ctx.restore(); }
  ctx.translate(x + hero.x * k, y + hero.y * k); ctx.rotate(hero.ang || 0); ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -4); ctx.lineTo(-4, 4); ctx.fill(); ctx.restore();
}
