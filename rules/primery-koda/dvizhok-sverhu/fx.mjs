// ЭФФЕКТЫ: частицы, следы на земле, вспышки, всплывающие надписи — с потолками, чтобы цепочка взрывов не роняла FPS.
// Правило: ../../02-igrovye-mekhaniki/DVIZHOK_VID_SVERHU.md §3. Проверка: node test-dvizhok.mjs
// Для любой темы: дым/пар/пыль, огонь/магия, искры/звёзды, обломки/щепки/чешуя, кровь/чернила/сок.
const rand = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
export class FX {
  constructor(limits = { parts: 1800, decals: 700, skids: 6000, lights: 14 }) { this.L = limits; this.parts = []; this.decals = []; this.skids = []; this.lights = []; this.popups = []; }
  add(p) { if (this.parts.length < this.L.parts) { p.max = p.life; this.parts.push(p); } } // потолок: лишнее не рождается
  smoke(x, y, g = 0.45, size = 1, life = 1.8) { this.add({ k: 'smoke', x, y, vx: rand(-12, 12), vy: rand(-12, 12) - 8, life: rand(0.7, 1.2) * life, r: rand(6, 10) * size, grow: 16 * size, g, drag: 1 }); }
  fire(x, y, s = 1) { this.add({ k: 'fire', x, y, vx: rand(-25, 25), vy: rand(-25, 25) - 10, life: rand(0.25, 0.6), r: rand(5, 9) * s, grow: 5 * s, drag: 2 }); }
  sparks(x, y, a, n = 6, sp = 260, spread = 0.9) { for (let i = 0; i < n; i++) { const aa = a + rand(-spread, spread), v = rand(0.3, 1) * sp; this.add({ k: 'spark', x, y, vx: Math.cos(aa) * v, vy: Math.sin(aa) * v, life: rand(0.12, 0.35), drag: 4 }); } }
  debris(x, y, n, col = [40, 40, 40], sp = 320) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(0.3, 1) * sp; this.add({ k: 'debris', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.6, 1.4), r: rand(2, 5), rot: rand(0, TAU), vr: rand(-12, 12), col, drag: 3 }); } }
  explosion(x, y, pw = 1) {
    pw *= this.parts.length > this.L.parts / 2 ? 0.6 : 1; // много взрывов сразу — каждый скромнее
    this.light(x, y, 380 * pw, 0.5, [255, 170, 80]); this.add({ k: 'ring', x, y, vx: 0, vy: 0, life: 0.35, r: 10, grow: 520 * pw, drag: 0 });
    for (let i = 0; i < 26 * pw; i++) { const a = rand(0, TAU), v = rand(20, 260) * pw; this.add({ k: 'fire', x: x + rand(-10, 10), y: y + rand(-10, 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.35, 0.9), r: rand(10, 22) * pw, grow: 18, drag: 3.5 }); }
    for (let i = 0; i < 15 * pw; i++) { const a = rand(0, TAU), v = rand(20, 160) * pw; this.add({ k: 'smoke', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(1.5, 3.2), r: rand(12, 22) * pw, grow: 26, g: rand(0.12, 0.3), drag: 2.2, delay: rand(0.05, 0.3) }); }
    this.sparks(x, y, 0, 26, 520, Math.PI); this.debris(x, y, 16, [30, 28, 26], 420); this.decal({ k: 'scorch', x, y, r: rand(55, 75) * pw });
  }
  decal(d) { this.decals.push(d); if (this.decals.length > this.L.decals) this.decals.shift(); }       // следы на земле: старые уходят
  skid(x0, y0, x1, y1) { this.skids.push(x0, y0, x1, y1); if (this.skids.length > this.L.skids) this.skids.splice(0, 4); }
  light(x, y, r, life, col) { if (this.lights.length < this.L.lights) this.lights.push({ x, y, r, life, max: life, col }); }
  popup(x, y, text, col = '#ffd23a') { this.popups.push({ x, y, text, col, life: 1.4 }); }
  update(dt) {
    const ps = this.parts;
    for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; if (p.delay > 0) { p.delay -= dt; continue; }
      if ((p.life -= dt) <= 0) { ps[i] = ps[ps.length - 1]; ps.pop(); continue; }                   // удаление без сдвига массива
      p.x += p.vx * dt; p.y += p.vy * dt; if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; } if (p.grow) p.r += p.grow * dt; if (p.vr) p.rot += p.vr * dt; }
    for (let i = this.lights.length - 1; i >= 0; i--) if ((this.lights[i].life -= dt) <= 0) this.lights.splice(i, 1);
    for (let i = this.popups.length - 1; i >= 0; i--) { const p = this.popups[i]; p.life -= dt; p.y -= 30 * dt; if (p.life <= 0) this.popups.splice(i, 1); }
  }
  // Рисование: только видимое (view = {x0,y0,x1,y1}), следы одной линией, огонь и свет «сложением» (lighter)
  draw(ctx, view, m = 40) {
    const vis = p => p.x > view.x0 - m && p.x < view.x1 + m && p.y > view.y0 - m && p.y < view.y1 + m;
    const s = this.skids; ctx.strokeStyle = 'rgba(15,15,15,0.4)'; ctx.lineWidth = 4; ctx.beginPath();
    for (let i = 0; i < s.length; i += 4) if (vis({ x: s[i], y: s[i + 1] })) { ctx.moveTo(s[i], s[i + 1]); ctx.lineTo(s[i + 2], s[i + 3]); } ctx.stroke();
    for (const p of this.parts) { if (p.delay > 0 || !vis(p)) continue; const a = Math.max(0, p.life / p.max);
      if (p.k === 'fire' || p.k === 'spark' || p.k === 'ring') ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = p.k === 'smoke' ? a * 0.5 : a; ctx.fillStyle = p.k === 'fire' ? '#ff9a3a' : p.k === 'spark' ? '#ffe08a' : p.k === 'smoke' ? `rgb(${p.g * 255 | 0},${p.g * 255 | 0},${p.g * 255 | 0})` : '#2a2826';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r || 1.5, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
    ctx.globalAlpha = 1;
  }
}
