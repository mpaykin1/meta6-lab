// РАСКЛАДКА HUD: где стоят полоска здоровья, броня, деньги, звёзды тревоги, миникарта, удача — на любом экране и вырезе телефона.
// Правило: ../../02-igrovye-mekhaniki/MIR_I_ZHITELI.md §4. Проверка: node test-mir.mjs.
// Принцип ЧИСТЫЙ ЭКРАН: только графика (полоски, значки), без подписей; ☰ в правом верхнем углу; нижняя треть — пальцам (джойстик, кнопки).
// W,H — пиксели холста; dpr — плотность; safe {t,r,b,l} — вырезы (CSS px). Возвращает прямоугольники в пикселях холста.
export function hudLayout(W, H, dpr = 1, safe = { t: 0, r: 0, b: 0, l: 0 }, { minimap = true, stars = 5 } = {}) {
  const d = dpr, top = (10 + safe.t) * d, left = (10 + safe.l) * d, right = W - (10 + safe.r) * d, s = Math.min(1.25, Math.max(0.8, Math.min(W, H) / d / 390)); // масштаб от узкой стороны
  const L = {};
  L.menu = { x: right - 40 * d * s, y: top, w: 40 * d * s, h: 40 * d * s };                                            // ☰ всегда правый верх
  L.money = { x: L.menu.x - 8 * d - 96 * d * s, y: top + 6 * d, w: 96 * d * s, h: 22 * d * s, align: 'right' };       // деньги — слева от меню
  const sw = 14 * d * s; L.stars = []; for (let i = 0; i < stars; i++) L.stars.push({ x: L.money.x + L.money.w - (i + 1) * (sw + 3 * d), y: L.money.y + L.money.h + 4 * d, w: sw, h: sw });
  L.hp = { x: left, y: top + 6 * d, w: 118 * d * s, h: 7 * d * s };                                                      // здоровье — левый верх
  L.armor = { x: left, y: L.hp.y + L.hp.h + 3 * d, w: L.hp.w, h: 5 * d * s };
  L.luck = { x: left + L.hp.w + 8 * d, y: top + 2 * d, w: 18 * d * s, h: 18 * d * s };                                    // монета удачи рядом со здоровьем
  const mm = Math.min(84 * d * s, W * 0.23); if (minimap) L.minimap = { x: left, y: L.armor.y + L.armor.h + 8 * d, w: mm, h: mm };
  L.fingers = { x: 0, y: H * 0.62, w: W, h: H * 0.38 };                                                                   // зона пальцев — HUD туда не кладём
  return L;
}
export const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
// правила мигания: мало здоровья — мигает, новая звезда — вспышка 0.6 с, звёзды при погоне без видимости — тусклые
export function hudBlink(now, { hp, hpMax, starGainAt = -9, seen = true }) {
  return { hp: hp / hpMax < 0.3 ? (Math.sin(now * 10) > 0 ? 1 : 0.35) : 1, starFlash: now - starGainAt < 0.6 ? 1 - (now - starGainAt) / 0.6 : 0, stars: seen ? 1 : 0.45 };
}
// рисование одной полоски: подложка, заливка, «тающий» хвост урона (показ потери графикой, не текстом)
export function drawBar(ctx, r, frac, ghost, fill, back = 'rgba(0,0,0,.55)') {
  ctx.fillStyle = back; ctx.fillRect(r.x, r.y, r.w, r.h);
  if (ghost > frac) { ctx.fillStyle = 'rgba(255,240,200,.6)'; ctx.fillRect(r.x + r.w * frac, r.y, r.w * (ghost - frac), r.h); }
  ctx.fillStyle = fill; ctx.fillRect(r.x, r.y, r.w * Math.max(0, frac), r.h);
}
export const ghostFollow = (ghost, frac, dt) => ghost > frac ? Math.max(frac, ghost - dt * 0.5) : frac; // хвост догоняет за ~1 с
