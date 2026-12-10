// УДАЧА И КУРАЖ — экшен тот же, опасность промахивается. Отдельный модуль для любой игры. Без библиотек.
// Правило: ../../02-igrovye-mekhaniki/LEGKAYA_SLOZHNOST_UDACHA.md. Проверка: node test-udacha.mjs
// diff(): 0 самая лёгкая … 4 безумие. Числа — из Mayhem City.
export function createLuck(diff, { onNerve } = {}) {
  const L = { kur: 0, kurT: 0, rose: null, used: {}, invT: 0 };
  const D = () => Math.max(0, Math.min(4, diff())), EZ = () => D() <= 1, K = () => L.kurT > 0;
  const spend = n => { if (L.kur >= n) { L.kur -= n; return true; } return false; };
  const RW = [99, 99, 3, 1, 0];
  Object.assign(L, {
    easy: EZ, nerve: K,
    hitP: () => [0.2, 0.3, K() ? 0.25 : 0.6, K() ? 0.35 : 1, K() ? 0.5 : 1][D()],      // доля вражеских пуль, которые попадают
    aim: () => [0.35, 0.28, K() ? 0.22 : 0.1, K() ? 0.18 : 0, K() ? 0.12 : 0][D()],      // доворот выстрела героя, рад
    oneShot: () => EZ() || K(), spare: () => EZ() || K(), carFloor: () => EZ() || K(),
    ffSafe: () => EZ() || (D() === 2 && K()), showyChase: stars => EZ() || K() || (D() === 2 && stars >= 3),
    timer: () => [1.6, 1.35, K() ? 1.25 : 1, K() ? 1.15 : 1, 1][D()],
    // Кураж: красивая игра наполняет монетку; полная — 12 с удачи
    gain(n) { if (EZ() || K()) return; L.kur = Math.min(100, L.kur + n * [1, 1, 1, 0.6, 0.4][D()]); if (L.kur >= 100) { L.kur = 0; L.kurT = 12; onNerve && onNerve(); } },
    tick(dt) { if (L.kurT > 0) L.kurT = Math.max(0, L.kurT - dt); if (L.invT > 0) L.invT -= dt; },
    // спасения: можно ли сейчас (и списать цену)
    lastChance: () => EZ() || K() || (D() === 2 && spend(50)) || (D() >= 3 && spend(100)),
    rise(job) { const v = D(); if (v <= 1 || K()) return true; if (v === 2) { if (job && L.rose !== job) { L.rose = job; return true; } return spend(50); } return v === 3 && spend(100); },
    wound(distToHero, shotByHero) { const v = D(); if (v <= 1 || K()) return true; if (v === 2) return distToHero < 300 || spend(50); return v === 3 && distToHero < 150 && !shotByHero; },
    helper(n, hp) { const v = D(); if (v <= 1) return n >= 3 || hp < 45; if (v === 2) return n >= 3 && (K() || L.kur >= 70); return n >= 3 && K() && (v === 3 || hp < 30); },
    rewindsLeft(job) { const v = D(); if (v <= 1) return 99; const n = RW[v] - (L.used[job] || 0); return n > 0 ? n : L.kur >= 100 ? 1 : 0; },
    useRewind(job) { const v = D(); if (v <= 1) return; const u = L.used[job] || 0; if (u < RW[v]) L.used[job] = u + 1; else L.kur = 0; },
  });
  return L;
}
// Пуля в миллиметре (вектор): поворачивает вражескую пулю так, чтобы она прошла рядом с целью, кроме доли hitP
export function dodgeBullet(b, target, radius, hitP) {
  const s = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / s, uy = b.vy / s, rx = target.x - b.x, ry = target.y - b.y, al = rx * ux + ry * uy;
  if (al <= 0 || al > 700) return false; const pe = ux * ry - uy * rx; if (Math.abs(pe) > radius + 14 || Math.random() < hitP) return false;
  const want = (pe >= 0 ? 1 : -1) * (radius + 10 + Math.random() * 14), f = Math.atan2(pe, al) - Math.atan2(want, al), c = Math.cos(f), sn = Math.sin(f), vx = b.vx;
  b.vx = vx * c - b.vy * sn; b.vy = vx * sn + b.vy * c; b.nearMiss = true; return true;
}
// Твёрдая рука: доворот выстрела на ближайшего врага в конусе
export function aimAssist(from, ang, enemies, cone, range = 460) {
  if (cone <= 0) return ang; let best = null, bs = Infinity;
  for (const q of enemies) { if (q.dead) continue; const d = Math.hypot(q.x - from.x, q.y - from.y); if (d > range) continue;
    let df = Math.atan2(q.y - from.y, q.x - from.x) - ang; df = Math.atan2(Math.sin(df), Math.cos(df)); const sc = Math.abs(df) / cone + d / 1500; if (Math.abs(df) < cone && sc < bs) { bs = sc; best = df; } }
  return best === null ? ang : ang + best;
}
// Перемотка: снимок раз в секунду (до 14), откат к снимку старше 8 с; capture/restore — свои для игры
export function createRewind(capture, restore, { every = 1, keep = 14, back = 8 } = {}) {
  const R = { list: [], t: 0, job: null };
  return {
    tick(dt, now, job, okToSnap) { if (R.job !== job) { R.job = job; R.list = []; } if ((R.t -= dt) > 0 || !okToSnap) return; R.t = every; R.list.push({ t: now, s: capture() }); if (R.list.length > keep) R.list.shift(); },
    can: job => R.job === job && R.list.length > 0,
    go(now) { for (let i = R.list.length - 1; i >= 0; i--) if (R.list[i].t <= now - back) { restore(R.list[i].s); return R.list[i].t; } if (R.list[0]) { restore(R.list[0].s); return R.list[0].t; } return null; },
  };
}
// Тексты для меню ☰ «Удача» — только для выбранной сложности
export function luckRules(d) {
  if (d <= 1) return ['На этой сложности удача всегда с тобой.', `Пули врагов чаще свистят мимо: попадает одна из ${d ? 3 : 5}.`, 'Почти без здоровья — время замедляется, и пока здоровье не вернётся, тебя не ранить.', 'Упал — встаёшь сам, сколько угодно раз.', 'Взрывы только отбрасывают своих. Твой транспорт не взорвётся под тобой.', 'Спутника не убить случайно: если ранен — постой рядом 2 секунды.', 'Выстрелы чуть доворачивают на врага, враг падает с одного выстрела.', 'Когда трудно — приходит помощник.', 'Погоня бьётся сама. Таймеры идут медленнее.', 'Провалил — можно отмотать 10 секунд сколько угодно раз.'];
  return ['Монетка у полоски здоровья — Кураж. Растёт от красивого боя: враги, трюки, пули у самого уха.', 'Полная монетка — КУРАЖ на 12 секунд: пули мимо, рука точная, враги с одного выстрела, взрывы не ранят своих.',
    ['Последний шанс — за половину монетки.', 'Последний шанс — только с полной монеткой.', 'Последний шанс — только с полной монеткой.'][d - 2],
    ['Один раз за задание встаёшь бесплатно, дальше — за половину монетки.', 'Встать после падения — только с полной монеткой.', 'Встать после падения — только во время Куража.'][d - 2],
    [`Отмотать 10 секунд — 3 раза за задание, потом за полную монетку.`, 'Отмотать 10 секунд — 1 раз за задание, потом за полную монетку.', 'Отмотать 10 секунд — только с полной монеткой.'][d - 2]];
}
