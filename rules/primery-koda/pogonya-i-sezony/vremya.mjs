// ВРЕМЯ: времена года плавно перетекают цепочкой, сутки идут (сумерки, ночь), замедление ×2 на зрелищном событии.
// Правило: ../../02-igrovye-mekhaniki/POGONYA_I_SEZONY.md §1. Проверка: node test-pogonya.mjs.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = k => k * k * (3 - 2 * k);

// Сезоны — вектор весов [лето, осень, зима, весна]; шейдеры и логика смешивают по весам, а не переключают «рывком».
// chain: [[сезон, секунды], ...] — «Прошёл год»: лето → осень → зима прямо на глазах игрока.
export function createSeasons(count = 4, start = 0) {
  const vec = i => Array.from({ length: count }, (_, k) => (k === i ? 1 : 0));
  const S = { w: vec(start), from: vec(start), to: vec(start), k: 1, dur: 1, cur: start, chain: [] };
  S.set = (i, dur = 0) => { S.from = S.w.slice(); S.to = vec(i); S.k = dur ? 0 : 1; S.dur = dur || 1; S.cur = i; if (!dur) S.w = S.to.slice(); };
  S.play = chain => { S.chain = chain.map(x => x.slice()); };
  S.tick = dt => {
    if (S.k >= 1 && S.chain.length) { const [i, d] = S.chain.shift(); S.set(i, d); }
    if (S.k < 1) { S.k = Math.min(1, S.k + dt / S.dur); const e = smooth(S.k); S.w = S.from.map((v, i) => v + (S.to[i] - v) * e); }
    return S.w;
  };
  S.is = i => S.w[i] > 0.5; // «сейчас зима?» — для логики (лёд держит, огонь не горит)
  return S;
}

// Сутки: tod 0..1 (0 — полдень, 0.5 — полночь). nightF — сила ночи 0..1, dusk — пик сумерек (тёплый закат).
export function createDay(tod = 0.1, speed = 0) {
  const D = { tod, speed, nightF: 0, dusk: 0, night: false };
  D.tick = dt => {
    D.tod = ((D.tod + D.speed * dt) % 1 + 1) % 1; const dn = Math.abs(D.tod - 0.5);
    D.nightF = clamp((0.27 - dn) / 0.06, 0, 1);
    D.dusk = clamp(1 - Math.abs(dn - 0.27) / 0.06, 0, 1) * 0.9;
    D.night = D.nightF > 0.5; return D;
  };
  return D.tick(0);
}

// Замедление: зрелищное событие на экране (падает вагон, кит выпрыгивает) → время ×0,5 на 3 с, потом 10 с перерыв,
// чтобы не превратить игру в слайд-шоу. Время меняется плавно (не рывком). Разговоры и режиссёр идут в реальном времени.
export function createSlowMo({ factor = 0.5, dur = 3, cooldown = 10, ease = 6 } = {}) {
  const M = { ts: 1, t: 0, cd: 0 };
  M.tick = (dt, eventVisible) => {
    if (eventVisible && M.cd <= 0 && M.t <= 0) M.t = dur;
    M.cd -= dt; if (M.t > 0) { M.t -= dt; if (M.t <= 0) M.cd = cooldown; }
    M.ts += ((M.t > 0 ? factor : 1) - M.ts) * Math.min(1, dt * ease); return M.ts;
  };
  return M;
}
