// ПОГОДА НА ЭКРАНЕ: ночь (тьма + свет вокруг героя + фары), туман, дождь — дёшево: градиенты кэшируются, капли в одном пути.
// Правило: ../../02-igrovye-mekhaniki/MIR_I_ZHITELI.md §5. Проверка: node test-mir.mjs. Погоду меняет сюжет (SYUZHET_ZHIVOY_MIR п.20).
export function createWeather(rnd = Math.random) {
  const S = { night: 0, fog: 0, rain: 0, target: { night: 0, fog: 0, rain: 0 }, drops: [], cache: new Map(), made: 0 };
  // плавный переход: сюжет ставит цель, значения подтягиваются за ~3 с (никаких резких смен)
  S.set = (o) => Object.assign(S.target, o);
  S.update = (dt, W, H) => {
    for (const k of ['night', 'fog', 'rain']) S[k] += (S.target[k] - S[k]) * Math.min(1, dt * 0.8);
    const want = Math.round(70 * S.rain);                                                // ≤70 капель на экран — потолок
    while (S.drops.length < want) S.drops.push({ x: rnd() * W, y: rnd() * H, v: 900 + rnd() * 500, l: 10 + rnd() * 14 });
    S.drops.length = Math.min(S.drops.length, want);
    for (const p of S.drops) { p.y += p.v * dt; p.x -= p.v * 0.18 * dt; if (p.y > H) { p.y = -p.l; p.x = rnd() * (W + 100); } }
  };
  // градиент создаётся один раз на размер/цвет (ключ), а не каждый кадр
  S.grad = (ctx, key, make) => { let g = S.cache.get(key); if (!g) { g = make(); S.cache.set(key, g); S.made++; if (S.cache.size > 16) S.cache.delete(S.cache.keys().next().value); } return g; };
  // hero: экранные координаты героя; car: {angle} если в машине (конус фар)
  S.draw = (ctx, W, H, hero, car = null) => {
    if (S.night > 0.02) {
      const r = Math.round(Math.min(W, H) * 0.45 / 8) * 8; // квантованный радиус — кэш не разрастается
      ctx.save(); ctx.translate(hero.x, hero.y); ctx.globalAlpha = S.night * 0.85;
      ctx.fillStyle = S.grad(ctx, 'n' + r, () => { const g = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 2.2); g.addColorStop(0, 'rgba(8,10,30,0)'); g.addColorStop(1, 'rgba(8,10,30,1)'); return g; });
      ctx.fillRect(-hero.x, -hero.y, W, H);
      if (car) { ctx.rotate(car.angle); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = S.night * 0.35; ctx.fillStyle = 'rgba(255,230,170,1)'; ctx.beginPath(); ctx.moveTo(20, -10); ctx.lineTo(r * 1.4, -r * 0.5); ctx.lineTo(r * 1.4, r * 0.5); ctx.lineTo(20, 10); ctx.fill(); }
      ctx.restore();
    }
    if (S.fog > 0.02) { const r = Math.round(Math.min(W, H) * 0.3 / 8) * 8; ctx.save(); ctx.translate(hero.x, hero.y); ctx.globalAlpha = S.fog * 0.8;
      ctx.fillStyle = S.grad(ctx, 'f' + r, () => { const g = ctx.createRadialGradient(0, 0, r, 0, 0, r * 3); g.addColorStop(0, 'rgba(170,180,190,0)'); g.addColorStop(1, 'rgba(170,180,190,1)'); return g; }); ctx.fillRect(-hero.x, -hero.y, W, H); ctx.restore(); }
    if (S.drops.length) { ctx.save(); ctx.strokeStyle = 'rgba(170,190,230,.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (const p of S.drops) { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.l * 0.18, p.y - p.l); } ctx.stroke(); ctx.restore(); } // ОДИН stroke на все капли
  };
  return S;
}
// расписание погоды по сюжету: перед предательством дождь, где потеряли — туман, к финалу ночь (подставьте свои события)
export const STORY_WEATHER = { betrayalSoon: { rain: 0.8, night: 0.3 }, lostHere: { fog: 0.7 }, finale: { night: 0.9 }, calm: { rain: 0, fog: 0, night: 0 } };
