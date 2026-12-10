// ИИ ПЕРСОНАЖЕЙ БЕЗ НЕЙРОСЕТЕЙ — «мозги» на простых правилах для любой игры. Без библиотек, работают в браузере игрока.
// Правило: ../../02-igrovye-mekhaniki/II_PERSONAZHEY.md. Проверка: node test-mozgi.mjs
// Всё взято из Mayhem City (спутник, враги, прохожие-свидетели, помощник, погоня, удача, скорость) и переписано без привязки к жанру.
//
// Мир даёт мозгам 6 функций (в своей игре — свои):
//   world.hero                         — герой {x, y}
//   world.los(a, b)                    — видно ли b из a (нет стены между)
//   world.field(goal) / world.walk(unit, field, speed, dt) → true, когда дошёл — путь без упора в стены
//   world.shoot(from, to, accuracy)    — выстрел (попал или нет решает мир/удача)
//   world.inView(x, y, margin)         — на экране ли точка
//   world.say(unit, text)              — облачко над персонажем (короткая реплика, не останавливает игру)
// Единицы расстояния — твои (клетки, пиксели): все числа ниже задаются через R (радиусы) при создании.

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const step = (u, to, speed, dt) => { const d = dist(u, to) || 1; u.x += (to.x - u.x) / d * speed * dt; u.y += (to.y - u.y) / d * speed * dt; };

// ── 1. Думать реже, когда не видно: далёкое решает 10 раз в секунду с накопленным временем ──
export function thinkRarely(unit, dt, world, think, margin = 6) {
  if (unit.important || world.inView(unit.x, unit.y, margin)) { const a = (unit.acc || 0) + dt; unit.acc = 0; return think(a); }
  unit.acc = (unit.acc || 0) + dt; if (unit.acc < 0.0999) return;
  const a = Math.min(0.25, unit.acc); unit.acc = 0; return think(a);
}

// ── 2. Спутник: идёт рядом, догоняет вне экрана, прячется при стрельбе, отстреливается, ругается, ранен — ждёт героя ──
export function companion(unit, R = { near: 1.5, far: 12, cover: 5 }, lines = []) {
  Object.assign(unit, { kind: 'companion', duck: 0, cd: 1, quipT: 2, wound: null, armed: unit.armed ?? false });
  unit.brain = (world, dt, enemies) => {
    const hero = world.hero;
    if (unit.wound) { // ранен: лежит, пока герой не постоит рядом 2 с
      unit.wound.t = dist(hero, unit) < R.near * 1.4 ? unit.wound.t + dt : Math.max(0, unit.wound.t - dt * 0.5);
      if (unit.wound.t >= 2) { unit.wound = null; unit.hp = Math.round(unit.max * 0.35); unit.revived = (unit.revived || 0) + 1; }
      return;
    }
    const foe = nearestVisible(world, unit, enemies, R.cover * 1.6), d = dist(unit, hero);
    unit.duck = Math.max(0, unit.duck - dt);
    if (foe && unit.cover && d < R.cover * 2) { if (world.walk(unit, unit.coverField, 4, dt)) unit.duck = 0.5; } // к укрытию
    else if (d > R.near) { if (unit.goalHero !== `${hero.x | 0},${hero.y | 0}`) { unit.goalHero = `${hero.x | 0},${hero.y | 0}`; unit.heroField = world.field(hero); } world.walk(unit, unit.heroField, d > R.far / 3 ? 6.5 : 5, dt); }
    if (d > R.far && !world.inView(unit.x, unit.y, 1)) { unit.x = hero.x; unit.y = hero.y; } // отстала за кадром — догнала
    if (foe && unit.armed && (unit.cd -= dt) <= 0) { world.shoot(unit, foe, 0.55); unit.cd = 0.55 + Math.random() * 0.3; }
    if (foe && lines.length && (unit.quipT -= dt) <= 0) { unit.quipT = 7 + Math.random() * 4; world.say(unit, lines[Math.floor(Math.random() * lines.length)]); }
  };
  unit.setCover = (world, spot) => { unit.cover = spot; unit.coverField = spot ? world.field(spot) : null; };
  unit.hurt = (amount, allowWound) => { if (unit.wound) return; unit.hp -= amount; if (unit.hp <= 0) { if (allowWound) { unit.hp = 1; unit.wound = { t: 0 }; } else unit.dead = true; } };
  return unit;
}

// ── 3. Враг: выбирает цель раз в 1,4 с (герой, спутник ×0,9, охрана), проверяет видимость раз в 0,25 с,
//        держит дистанцию, обходит сбоку, стреляет, когда видит; меткость и темп — от сложности ──
export function enemy(unit, R = { keep: 4, fire: 7, sight: 12 }, diff = { acc: 1 }) {
  Object.assign(unit, { kind: 'enemy', tgT: 0, losT: 0, fireCd: 1 + Math.random(), slide: 1, slideT: 0 });
  unit.brain = (world, dt, targets) => {
    if (unit.calm || unit.dead) return;
    if ((unit.tgT -= dt) <= 0) { // цель: ближайший, спутник чуть «ближе» — его тоже бьют
      unit.tgT = 1.4; let best = world.hero, bd = dist(unit, world.hero);
      for (const t of targets) { if (t.dead || t.wound) continue; const k = t.kind === 'companion' ? 0.9 : 1, d = dist(unit, t) * k; if (d < bd) { bd = d; best = t; } }
      unit.target = best;
    }
    const t = unit.target || world.hero, d = dist(unit, t);
    if ((unit.losT -= dt) <= 0) { unit.losT = 0.25; unit.sees = d < R.sight && world.los(unit, t); }
    if (d > (unit.sees ? R.keep : 0.6)) {
      if (unit.goal !== `${t.x | 0},${t.y | 0}`) { unit.goal = `${t.x | 0},${t.y | 0}`; unit.goalField = world.field(t); }
      const x0 = unit.x, y0 = unit.y; world.walk(unit, unit.goalField, 3.5, dt);
      if (Math.hypot(unit.x - x0, unit.y - y0) < 0.01) { if (unit.slideT < world.time) { unit.slide = Math.random() < 0.5 ? 1 : -1; unit.slideT = world.time + 1.5; } } // упёрся — обходит
    }
    if (unit.sees && d < R.fire && (unit.fireCd -= dt) <= 0) { world.shoot(unit, t, Math.min(0.95, 0.5 * diff.acc)); unit.fireCd = (1.1 + Math.random() * 0.7) / Math.sqrt(diff.acc); unit.shots = (unit.shots || 0) + 1; }
  };
  return unit;
}

// ── 4. Прохожий: гуляет, убегает от опасности, свидетель бежит к ближайшей будке и зовёт стражу ──
export function civilian(unit, R = { panic: 8, witness: 9 }) {
  Object.assign(unit, { kind: 'civilian', state: 'walk', turnT: 0, fleeT: 0 });
  unit.brain = (world, dt) => {
    if (unit.state === 'witness') { if (world.walk(unit, unit.toBooth, 4, dt)) { unit.state = 'walk'; unit.called = true; world.onCall && world.onCall(unit); } return; }
    if (unit.state === 'flee') { if ((unit.fleeT -= dt) <= 0) unit.state = 'walk'; step(unit, { x: unit.x + (unit.x - unit.from.x), y: unit.y + (unit.y - unit.from.y) }, 4.5, dt); return; }
    if ((unit.turnT -= dt) <= 0) { unit.turnT = 0.4 + Math.random() * 0.6; unit.ang = (unit.ang || 0) + (Math.random() - 0.5) * 1.2; }
    const nx = unit.x + Math.cos(unit.ang) * 1.2 * dt, ny = unit.y + Math.sin(unit.ang) * 1.2 * dt;
    if (world.solid && world.solid(nx, ny)) unit.ang += Math.PI; else { unit.x = nx; unit.y = ny; }
  };
  return unit;
}
export function panic(world, civilians, at, R = 8) { for (const c of civilians) if (dist(c, at) < R && c.state === 'walk') { c.state = 'flee'; c.fleeT = 8; c.from = { ...at }; } }
// преступление: ближайший видящий прохожий становится свидетелем, если будка достижима
export function crimeSeen(world, civilians, at, booths, R = { see: 9, booth: [2, 40] }) {
  let w = null, wd = R.see; for (const c of civilians) { const d = dist(c, at); if (d < wd && world.los(c, at)) { wd = d; w = c; } }
  if (!w) return null;
  const b = booths.map(x => [x, dist(x, w)]).filter(x => x[1] > R.booth[0] && x[1] < R.booth[1]).sort((a, c) => a[1] - c[1])[0]; if (!b) return null;
  w.state = 'witness'; w.toBooth = world.field(b[0]); w.booth = b[0]; return w;
}

// ── 5. Помощник: приходит в трудный момент, бьёт до 3 врагов или 10 с, прощается и уходит с экрана ──
export function helper(unit, R = { arrive: [5, 8] }, lines = { hello: 'Держись! Я рядом.', bye: 'Дальше сам.' }) {
  Object.assign(unit, { kind: 'helper', t: 0, kills: 0, cd: 0.6, bye: false });
  unit.brain = (world, dt, enemies) => {
    unit.t += dt; unit.cd -= dt;
    if (!unit.hi) { unit.hi = true; world.say(unit, lines.hello); }
    const foe = unit.t < 10 && unit.kills < 3 ? nearestVisible(world, unit, enemies, 10) : null;
    if (foe) { if (dist(unit, foe) > 4) step(unit, foe, 4, dt); if (unit.cd <= 0) { if (world.shoot(unit, foe, 0.85)) unit.kills++; unit.cd = 0.4; } return; }
    if (!unit.bye) { unit.bye = true; world.say(unit, lines.bye); }
    step(unit, { x: unit.x + (unit.x - world.hero.x), y: unit.y + (unit.y - world.hero.y) }, 4, dt);
    if (unit.t > 16 || (unit.t > 11 && !world.inView(unit.x, unit.y, 1))) unit.gone = true;
  };
  return unit;
}
// когда звать: правило задаёт игра (см. LEGKAYA_SLOZHNOST_UDACHA): много врагов рядом или герою плохо, и перезарядка прошла
export const helperNeeded = (world, enemies, hp, rule) => { const n = enemies.filter(e => !e.dead && !e.calm && dist(e, world.hero) < 8).length; return n > 0 && rule(n, hp); };

// ── 6. Погоня: преследователь едет к герою; в режиме «шоу» иногда эффектно заносит (с уроном себе) ──
export function pursuer(unit, showy = () => false) {
  Object.assign(unit, { kind: 'pursuer', spinT: 0 });
  unit.brain = (world, dt) => {
    if (unit.spinT > 0) { unit.spinT -= dt; unit.ang = (unit.ang || 0) + 9 * dt; return; } // занесло: крутится, теряет время
    if (showy() && world.inView(unit.x, unit.y, 0) && Math.random() < 0.06 * dt * 2) { unit.spinT = 0.8; unit.hp = (unit.hp ?? 100) - 35; unit.spins = (unit.spins || 0) + 1; return; }
    step(unit, world.hero, 5.2, dt);
  };
  return unit;
}

// ── 7. Удача: пуля в миллиметре — повернуть выстрел мимо цели, кроме доли hitP ──
export function dodge(from, to, hitP, radius = 0.5) {
  if (Math.random() < hitP) return { x: to.x, y: to.y, hit: true };
  const a = Math.atan2(to.y - from.y, to.x - from.x) + Math.PI / 2, off = (radius + 0.6 + Math.random() * 0.7) * (Math.random() < 0.5 ? 1 : -1);
  return { x: to.x + Math.cos(a) * off, y: to.y + Math.sin(a) * off, hit: false, nearMiss: true };
}

// ── 8. Скорость: медиана 60 кадров; медленно 2 раза подряд — качество ×0,85 (не ниже 0,6), быстро 8 раз — +0,1 ──
export class Quality {
  constructor() { this.q = 1; this.ft = []; this.cool = 3; this.slow = 0; this.fast = 0; this.changes = 0; }
  frame(dtSec, apply) {
    const f = this.ft; f.push(dtSec * 1000); if (f.length > 60) f.shift(); this.cool -= dtSec;
    if (this.cool > 0 || f.length < 60) return this.q;
    const med = f.slice().sort((a, b) => a - b)[30];
    this.slow = med > 24 ? this.slow + 1 : 0; this.fast = med < 17.5 ? this.fast + 1 : 0; this.cool = 1;
    if (this.slow >= 2 && this.q > 0.6) { this.q = Math.max(0.6, Math.round(this.q * 85) / 100); this.retune(apply); }
    else if (this.fast >= 8 && this.q < 1) { this.q = Math.min(1, Math.round(this.q * 100 + 10) / 100); this.retune(apply); }
    return this.q;
  }
  retune(apply) { this.slow = this.fast = 0; this.ft.length = 0; this.cool = 2.5; this.changes++; apply && apply(this.q); }
}

function nearestVisible(world, from, list, r) { let b = null, bd = r; for (const q of list) { if (q.dead || q.calm) continue; const d = dist(q, from); if (d < bd && world.los(from, q)) { bd = d; b = q; } } return b; }
