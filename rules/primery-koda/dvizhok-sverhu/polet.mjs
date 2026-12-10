// ПОЛЁТ: катапульта → крыло → парение на восходящих потоках → посадка (планер, крылья феи, реактивный ранец, скат под водой).
// Правило: ../../02-igrovye-mekhaniki/DVIZHOK_VID_SVERHU.md §6. Проверка: node test-dvizhok.mjs
export const AIR = { gravity: 700, ceiling: 900 };
// старт из транспорта: вверх и с частью его скорости
export function launch(from, vx = 0, vy = 0, head = 0) { return { mode: 'launch', x: from.x, y: from.y, z: 0, vz: 680, vx: vx * 0.85, vy: vy * 0.85, head, bank: 0, speed: 0, stall: false, lift: 0, holes: 0 }; }
// восходящий поток: над взрывами, кострами, гейзерами, горящим транспортом
export function liftAt(x, y, thermals) { let l = 0; for (const t of thermals) { const d = Math.hypot(x - t.x, y - t.y); if (d < t.r) l += t.power * (1 - d / t.r) * Math.min(1, t.life / 2); } return Math.min(l, 420); }
// input: steer -1..1, dive, flare (тянуть вверх), cut (отцепить крыло); heightAt(x,y) — высота крыши/скалы; события: onLand({water, damage}), onRoof, onWall
export function airStep(a, dt, input, { thermals = [], heightAt = () => 0, isWater = () => false, events = {} } = {}) {
  const px = a.x, py = a.y, pz = a.z;
  if (input.cut && a.mode === 'glide') { a.mode = 'fall'; a.vx = Math.cos(a.head) * a.speed * 0.7; a.vy = Math.sin(a.head) * a.speed * 0.7; }
  if (a.mode === 'glide') {
    a.bank += (input.steer * 0.65 - a.bank) * Math.min(1, dt * 4); a.head += a.bank * 2.1 * dt;
    let sink = 32 + a.holes * 14, climb = 0;                                   // каждая дыра в крыле — тонет быстрее
    if (input.dive) { a.speed += 240 * dt; sink = 150; } else if (input.flare && a.speed > 150) { a.speed -= 190 * dt; climb = 95; sink = 0; } else a.speed += (a.speed > 230 ? -45 : 30) * dt;
    a.speed = Math.max(120, Math.min(520, a.speed)); a.stall = a.speed < 150; if (a.stall) sink = 170;   // сваливание: надо нырнуть
    a.lift = liftAt(a.x, a.y, thermals); a.vz = climb - sink + a.lift; a.vx = Math.cos(a.head) * a.speed; a.vy = Math.sin(a.head) * a.speed;
  } else {
    a.vz -= AIR.gravity * dt; const drag = Math.exp(-(a.mode === 'fall' ? 0.4 : 0.8) * dt); a.vx *= drag; a.vy *= drag; a.lift = 0;
    if (a.mode === 'launch' && a.vz < 0) { const hs = Math.hypot(a.vx, a.vy); a.mode = 'glide'; if (hs > 60) a.head = Math.atan2(a.vy, a.vx); a.speed = Math.max(hs, 220); } // на вершине раскрывается
  }
  a.z = Math.min(AIR.ceiling, a.z + a.vz * dt); a.x += a.vx * dt; a.y += a.vy * dt;
  const h = heightAt(a.x, a.y);
  if (h > 0 && a.z < h) {
    if (pz >= h - 1 || heightAt(px, py) >= h) { a.z = h; a.vz = Math.max(0, a.vz); a.onRoof = true; events.onRoof && events.onRoof(a); } // крыша ловит
    else { a.x = px; a.y = py; a.vx = -a.vx; a.vy = -a.vy; if (a.mode === 'glide') { a.head = Math.atan2(a.vy, a.vx); a.speed *= 0.55; } events.onWall && events.onWall(a); } // стена отбрасывает
  } else a.onRoof = false;
  if (a.z <= 0) { const hv = Math.hypot(a.vx, a.vy), dmg = a.mode === 'glide' ? Math.max(0, hv - 360) * 0.25 + Math.max(0, -a.vz - 160) * 0.3 : Math.max(0, -a.vz - 330) * 0.28;
    a.landed = { water: isWater(a.x, a.y), damage: dmg }; events.onLand && events.onLand(a.landed); }
  return a;
}
