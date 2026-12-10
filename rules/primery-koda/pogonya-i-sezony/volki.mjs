// ВОЛЧЬИ СТАИ: ночью стаи по 6–9 каждые 6 с, днём стая бежит рядом с поездом 12 с (красивый кадр), потом охотится.
// Вожак крупнее и крепче; стая окружает добычу веером, а не толпится в точке. Дыхание-пар — только на экране.
// Правило: ../../02-igrovye-mekhaniki/POGONYA_I_SEZONY.md §5. Проверка: node test-pogonya.mjs.
const dist = (a, b, c, d) => Math.hypot(a - c, b - d), noop = () => {};
export function addPack(wolves, x, y, n, run, rnd = Math.random, id = wolves.length) { const pk = { id, run, t0: null };
  for (let i = 0; i < n; i++) wolves.push({ x: x + (rnd() - 0.5) * 100, y: y + (rnd() - 0.5) * 100, ang: 0, hp: i ? 30 : 45, dead: false, cd: 0, moving: true, pk, rank: i, sc: i ? 0.9 + rnd() * 0.22 : 1.28, breathT: rnd() });
  return pk; }
// env: { night, time, trains:[{head:[x,y], wagon(i)→[x,y,a], v}], prey:[{x,y,hp,type}], cam:{x,y}, inView(x,y,m) }
export function spawnPacks(W, env, dt, rnd = Math.random) { W.t = (W.t || 0) - dt; const alive = W.list.filter(w => !w.dead).length; if (W.t > 0 || alive >= 24) return null;
  W.t = env.night ? 6 : 14; const tr = env.trains.find(t => env.inView(t.head[0], t.head[1], 300));
  if (tr && !W.list.some(w => !w.dead && w.pk.run === tr)) { const [sx, sy] = tr.wagon(3); return addPack(W.list, sx - tr.dir * 300, sy + (rnd() < 0.5 ? 70 : -70), 6 + Math.floor(rnd() * 3), tr, rnd); }
  if (env.night) { const a = rnd() * Math.PI * 2; return addPack(W.list, env.cam.x + Math.cos(a) * 900, env.cam.y + Math.sin(a) * 900, 6 + Math.floor(rnd() * 4), null, rnd); }
  return null; }
export function updateWolves(W, env, dt, hooks = {}) {
  for (const w of W.list) { if (w.dead) continue; w.cd -= dt; let tx, ty, sp = 150, tgt = null;
    if (w.pk.t0 === null) w.pk.t0 = env.time; const run = w.pk.run && env.trains.includes(w.pk.run) && env.time - w.pk.t0 < 12 ? w.pk.run : null;
    if (run) { const [sx, sy, a] = run.wagon(2 + (w.rank % 4)), side = Math.sign(w.y - sy) || 1; tx = sx - Math.cos(a) * w.rank * 22; ty = sy + side * (60 + (w.rank % 3) * 18); sp = Math.min(run.v * 0.95, 290); }
    else { let bd = 800; for (const p of env.prey) if (!p.dead) { const d = dist(p.x, p.y, w.x, w.y); if (d < bd) { bd = d; tgt = p; } }
      if (!tgt) { w.moving = false; continue; } const off = w.rank * 2.4, ring = bd > 80 ? 30 * Math.min(w.rank, 3) : 0; tx = tgt.x + Math.cos(off) * ring; ty = tgt.y + Math.sin(off) * ring; } // веер вокруг добычи
    w.tx = tx; w.ty = ty; const d = dist(w.x, w.y, tx, ty); w.ang = Math.atan2(ty - w.y, tx - w.x); w.moving = d > 14;
    if (w.moving) { const v = Math.min(sp, d * 4); w.x += Math.cos(w.ang) * v * dt; w.y += Math.sin(w.ang) * v * dt; (hooks.tread || noop)(w); }
    else if (tgt && w.cd <= 0 && dist(w.x, w.y, tgt.x, tgt.y) < 20) { w.cd = 0.9; (hooks.bite || noop)(tgt, tgt.type === 'hero' ? 6 : 14); }
    if ((w.breathT -= dt) <= 0 && env.inView(w.x, w.y, 40)) { w.breathT = 0.5 + Math.random() * 0.4; (hooks.breath || noop)(w); } }
  W.list = W.list.filter(w => !w.dead || dist(w.x, w.y, env.cam.x, env.cam.y) < 900);
}
