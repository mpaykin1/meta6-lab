// ОРУЖИЕ, СНАРЯДЫ, ВЗРЫВЫ — пистолет/лук/заклинание, дробовик/веер игл, граната/бомба, ракета/огненный шар, огнемёт/дыхание дракона.
// Правило: ../../02-igrovye-mekhaniki/DVIZHOK_VID_SVERHU.md §2. Проверка: node test-dvizhok.mjs
export const WEAPON_KINDS = ['melee', 'bullet', 'grenade', 'rocket', 'flame'];
// пример таблицы (свои названия и числа в своей игре): урон, скорость, дробин, разброс (рад), перезарядка (с), дальность/жизнь
export const WEAPONS = {
  fist:    { kind: 'melee',   dmg: 12, range: 18, cd: 0.35 },
  pistol:  { kind: 'bullet',  dmg: 34, speed: 1400, pellets: 1, spread: 0.03, cd: 0.28, life: 0.8 },
  shotgun: { kind: 'bullet',  dmg: 22, speed: 1200, pellets: 7, spread: 0.22, cd: 0.8,  life: 0.45 },
  grenade: { kind: 'grenade', dmg: 0,  speed: 520,  pellets: 1, spread: 0,    cd: 0.9,  life: 1.6 },
  rocket:  { kind: 'rocket',  dmg: 0,  speed: 700,  pellets: 1, spread: 0,    cd: 1.2,  life: 2.2 },
  flamer:  { kind: 'flame',   dmg: 4,  speed: 380,  pellets: 2, spread: 0.2,  cd: 0.05, life: 0.45 },
};
const rand = (a, b) => a + Math.random() * (b - a);

export class Projectiles {
  constructor(max = 600) { this.list = []; this.max = max; }
  // team: 'hero' | 'enemy' | 'guard' — свои не попадают в своих; owner не попадает в себя
  fire(shooter, w, ang, team, offset = 12) {
    if (w.kind === 'melee') return null;
    const out = [];
    for (let i = 0; i < (w.pellets || 1) && this.list.length < this.max; i++) {
      const a = ang + rand(-(w.spread || 0), w.spread || 0), sp = w.speed * rand(0.9, 1.1);
      const b = { kind: w.kind, x: shooter.x + Math.cos(ang) * offset, y: shooter.y + Math.sin(ang) * offset, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: w.dmg, life: w.life, owner: shooter, team };
      this.list.push(b); out.push(b);
    }
    return out;
  }
  // world: { solid(x,y), targets: [{x,y,r?, team, hit(dmg, b), contains?(x,y)}], explode(x,y,power,b), spark(x,y,ang), ignite(t,b) }
  update(dt, world) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const b = L[i]; let dead = false; b.life -= dt;
      if (b.life <= 0) { if (b.kind === 'grenade' || b.kind === 'rocket') world.explode(b.x, b.y, b.kind === 'rocket' ? 1 : 0.9, b); L[i] = L[L.length - 1]; L.pop(); continue; }
      if (b.kind === 'grenade') { b.vx *= Math.exp(-1.2 * dt); b.vy *= Math.exp(-1.2 * dt); }
      const steps = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 8)), sdt = dt / steps; // быстрые пули не пролетают сквозь стены
      for (let s = 0; s < steps && !dead; s++) {
        const nx = b.x + b.vx * sdt, ny = b.y + b.vy * sdt;
        if (world.solid(nx, ny)) {
          if (b.kind === 'grenade') { if (world.solid(nx, b.y)) b.vx *= -0.5; if (world.solid(b.x, ny)) b.vy *= -0.5; break; } // отскок
          if (b.kind === 'rocket') world.explode(b.x, b.y, 1, b); else if (b.kind === 'bullet' && world.spark) world.spark(b.x, b.y, Math.atan2(-b.vy, -b.vx));
          dead = true; break;
        }
        b.x = nx; b.y = ny; if (b.kind === 'grenade') continue;
        for (const t of world.targets) {
          if (t === b.owner || t.dead || (t.team && t.team === b.team)) continue;
          const hit = t.contains ? t.contains(b.x, b.y) : (t.x - b.x) ** 2 + (t.y - b.y) ** 2 < (t.r || 10) ** 2; if (!hit) continue;
          if (b.kind === 'rocket') world.explode(b.x, b.y, 1, b); else if (b.kind === 'flame') world.ignite && world.ignite(t, b); else t.hit(b.dmg, b);
          dead = true; break;
        }
      }
      if (dead) { L[i] = L[L.length - 1]; L.pop(); }
    }
  }
}
// Взрыв: урон по расстоянию, отбрасывание, поджог ближних; spare(t) → true — своих только толкает (удача)
export function explode(x, y, power, { units = [], vehicles = [], spare = () => false, onUnit, onVehicle } = {}) {
  const R = 140 * power, hits = [];
  for (const v of vehicles) { const d = Math.max(0, Math.hypot(x - v.x, y - v.y) - v.t.w * 0.3); if (d >= R) continue; const f = 1 - d / R, a = Math.atan2(v.y - y, v.x - x);
    if (!spare(v)) v.damage(380 * f * power); v.vx += Math.cos(a) * 520 * f / v.t.mass; v.vy += Math.sin(a) * 520 * f / v.t.mass; v.av += (Math.random() * 10 - 5) * f; onVehicle && onVehicle(v, f); hits.push(v); }
  for (const u of units) { if (u.dead) continue; const d = Math.hypot(x - u.x, y - u.y); if (d >= R * 0.9) continue; const f = 1 - d / (R * 0.9), a = Math.atan2(u.y - y, u.x - x);
    if (!spare(u)) u.hit(240 * f, { kind: 'explosion', x, y }); u.x += Math.cos(a) * 30 * f; u.y += Math.sin(a) * 30 * f; onUnit && onUnit(u, f); hits.push(u); }
  return { radius: R, hits, thermal: { x, y, r: 240 * power, power: 280, life: 9 } }; // восходящий поток для полёта
}
