// РОЗЫСК / ТРЕВОГА: поступки поднимают тревогу, стража видит — подтверждает, спрятался — гаснет; звёзды решают, сколько погони.
// Правило: ../../02-igrovye-mekhaniki/MIR_I_ZHITELI.md §3. Проверка: node test-mir.mjs. Полиция/стража/патрули/хищники — любая тема.
export function createWanted({ onStar, onLost, onDispatch } = {}) {
  const A = { heat: 0, seen: false, lastSeen: -99, seenT: 0, dispT: 0, lastStars: 0 };
  A.stars = () => Math.min(5, Math.floor(A.heat));
  A.add = (v, now) => { A.heat = Math.min(5.99, A.heat + v * (A.seen ? 1.5 : 1)); A.lastSeen = now; }; // на глазах стражи — в 1,5 раза больше
  // guards: [{x,y, kind:'car'|'foot', chasing, dead}], los(a,b), hero
  A.tick = (dt, now, hero, guards, los) => {
    if ((A.seenT -= dt) <= 0) { A.seenT = 0.3; A.seen = false;
      for (const g of guards) { if (g.dead) continue; const d = Math.hypot(g.x - hero.x, g.y - hero.y); if (d < (g.kind === 'foot' ? 550 : 650) && los(g, hero)) { A.seen = true; if (A.stars() > 0) g.chasing = true; } }
      if (A.seen && A.heat >= 1) A.lastSeen = now; }
    if (A.heat > 0 && now - A.lastSeen > 6) A.heat = Math.max(0, A.heat - 0.14 * dt);                 // спрятался 6 с — тревога гаснет
    const st = A.stars();
    if (st > A.lastStars && onStar) onStar(st);
    if (st === 0 && A.lastStars > 0) { for (const g of guards) g.chasing = false; onLost && onLost(); }
    A.lastStars = st;
    if (st > 0 && (A.dispT -= dt) <= 0) { A.dispT = 1.5; const want = [0, 1, 2, 3, 5, 7][st], have = guards.filter(g => g.chasing && !g.dead && g.kind === 'car').length; if (have < want && onDispatch) onDispatch(st); } // вызвать ещё, за экраном
  };
  // стража выходит из машины, когда герой пешком рядом и машина почти стоит
  A.shouldExit = (g, hero, heroOnFoot) => heroOnFoot && g.kind === 'car' && g.chasing && (g.speed || 0) < 70 && Math.hypot(g.x - hero.x, g.y - hero.y) < 200;
  return A;
}
export const HEAT = { hitCivilian: 0.3, hitGuard: 0.5, blast: 0.15, stealGuardCar: 1.2, stealCar: 0.2, damageGuardCar: 0.08 }; // числа Mayhem City
