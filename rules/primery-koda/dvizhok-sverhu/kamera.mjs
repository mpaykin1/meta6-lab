// КАМЕРА ВИД СВЕРХУ: плавно следует за героем, смотрит вперёд по скорости, отдаляется на скорости и высоте, трясётся от ударов.
// Правило: ../../02-igrovye-mekhaniki/DVIZHOK_VID_SVERHU.md §4 + ../../01-stil-i-grafika/graf-mobile-follow-camera.md
export class Camera {
  constructor(x = 0, y = 0) { Object.assign(this, { x, y, zoom: 1, shake: 0, base: 1, W: 800, H: 600 }); }
  // target: {x,y, vx?,vy?, speed?, z?} ; maxSpeed — при какой скорости камера отдалится до 0,6
  follow(dt, target, { lead = 0.45, maxSpeed = 1300, maxZ = 750 } = {}) {
    let tx = target.x, ty = target.y, zt = 1;
    if (target.vx !== undefined) { tx += target.vx * lead; ty += target.vy * lead; zt = Math.max(0.6, 1 - Math.hypot(target.vx, target.vy) / maxSpeed); }
    if (target.z) zt = Math.min(zt, Math.max(0.5, 1 - target.z / maxZ));
    const k = Math.min(1, dt * 4); this.x += (tx - this.x) * k; this.y += (ty - this.y) * k;       // плавно, с запаздыванием
    this.zoom += (zt - this.zoom) * Math.min(1, dt * 1.5); this.shake = Math.min(30, this.shake) * Math.exp(-6 * dt);
  }
  hit(power) { this.shake += power; }
  get scale() { return this.base * this.zoom; }
  view() { const s = this.scale; return { x0: this.x - this.W / 2 / s, y0: this.y - this.H / 2 / s, x1: this.x + this.W / 2 / s, y1: this.y + this.H / 2 / s }; }
  toScreen(x, y) { const s = this.scale; return [this.W / 2 + (x - this.x) * s, this.H / 2 + (y - this.y) * s]; }
  toWorld(sx, sy) { const s = this.scale; return [(sx - this.W / 2) / s + this.x, (sy - this.H / 2) / s + this.y]; }
  apply(ctx) { const s = this.scale, a = Math.random() * Math.PI * 2, d = this.shake * 0.4; ctx.setTransform(s, 0, 0, s, this.W / 2 - this.x * s + Math.cos(a) * d, this.H / 2 - this.y * s + Math.sin(a) * d); }
}
