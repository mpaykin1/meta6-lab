// node rules/primery-koda/ii-personazhey/test-mozgi.mjs — мозги персонажей в маленьком мире на клетках (../mir.mjs), 0 ошибок.
import assert from 'node:assert/strict';
import { Mir } from '../mir.mjs';
import { companion, enemy, civilian, panic, crimeSeen, helper, helperNeeded, pursuer, dodge, Quality, thinkRarely } from './mozgi.mjs';

const mir = new Mir(7, 40, 30), says = [], shots = { all: 0, hit: 0 };
const W = Object.assign(mir, {
  time: 0, view: { x0: 0, y0: 0, x1: 20, y1: 15 },
  los(a, b) { const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 3); for (let i = 1; i < n; i++) { const t = i / n; if (this.solid(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false; } return true; },
  inView(x, y, m) { const v = this.view; return x > v.x0 - m && x < v.x1 + m && y > v.y0 - m && y < v.y1 + m; },
  say(u, text) { says.push([u.kind, text]); },
  shoot(from, to, acc) { shots.all++; const hit = Math.random() < acc; if (hit) { shots.hit++; if (to.kind === 'enemy') { to.hp -= 50; if (to.hp <= 0) to.dead = true; } } return hit && !!to.dead; },
});
const free = () => { for (;;) { const p = mir.freePlace(Math.random); if (p) return p; } };
const nearFree = (o, r) => { for (let i = 0; i < 5000; i++) { const p = free(); const d = Math.hypot(p.x - o.x, p.y - o.y); if (d > r[0] && d < r[1] && mir.field(o)[Math.floor(p.y) * mir.width + Math.floor(p.x)] >= 0) return p; } return free(); };

// спутник идёт рядом с героем, который сам ходит по миру
const hero = mir.hero, L = companion({ ...nearFree(hero, [1, 3]), hp: 100, max: 100, armed: true }, { near: 1.5, far: 12, cover: 5 }, ['Чёрт, моя причёска!']);
let close = 0, N = 0, goal = free(), gf = mir.field(goal);
for (let i = 0; i < 1800; i++) { const dt = 1 / 30; W.time += dt; if (mir.walk(hero, gf, 4, dt)) { goal = free(); gf = mir.field(goal); } L.brain(W, dt, []); N++; if (Math.hypot(L.x - hero.x, L.y - hero.y) < 4) close++; }
assert.ok(close / N > 0.7, `спутник держится рядом: ${(close / N * 100).toFixed(0)}%`);
// ранение: стоять рядом 2 с — встаёт
L.hurt(999, true); assert.ok(L.wound && !L.dead, 'ранен, не мёртв');
L.x = hero.x; L.y = hero.y; for (let i = 0; i < 70; i++) L.brain(W, 1 / 30, []);
assert.ok(!L.wound && L.hp > 0 && L.revived === 1, 'поднялся');
L.hurt(999, false); assert.ok(L.dead, 'без удачи погибает');

// враги подходят, стреляют только когда видят
L.dead = false; L.hp = 100;
const foes = [0, 1, 2].map(() => enemy({ ...nearFree(hero, [6, 12]), hp: 100 }, { keep: 4, fire: 7, sight: 12 }, { acc: 1 }));
const d0 = foes.map(f => Math.hypot(f.x - hero.x, f.y - hero.y));
for (let i = 0; i < 600; i++) { W.time += 1 / 30; for (const f of foes) f.brain(W, 1 / 30, [L]); }
assert.ok(foes.some((f, i) => Math.hypot(f.x - hero.x, f.y - hero.y) < d0[i]), 'враги подходят');
assert.ok(foes.reduce((a, f) => a + (f.shots || 0), 0) > 0, 'враги стреляют');

// спутник отстреливается и ругается
for (let i = 0; i < 300; i++) { W.time += 1 / 30; L.brain(W, 1 / 30, foes); }
assert.ok(says.some(s => s[0] === 'companion'), 'спутник ругается в бою');

// помощник приходит, бьёт и уходит
const H = helper({ ...nearFree(hero, [3, 6]) });
assert.ok(helperNeeded(W, foes.map(() => ({ x: hero.x + 1, y: hero.y })), 30, (n, hp) => n >= 3 || hp < 45), 'помощника зовут, когда трудно');
for (let i = 0; i < 900 && !H.gone; i++) { W.time += 1 / 30; H.brain(W, 1 / 30, foes); }
assert.ok(H.gone && says.some(s => s[0] === 'helper'), 'помощник поздоровался и ушёл');

// свидетель бежит к будке и звонит
let called = 0; W.onCall = () => called++;
const civs = [0, 1, 2, 3, 4].map(() => civilian({ ...nearFree(hero, [1, 6]) }));
const booth = nearFree(hero, [6, 15]), crime = { x: hero.x, y: hero.y };
civs[0].x = hero.x + 0.4; civs[0].y = hero.y;
const wit = crimeSeen(W, civs, crime, [booth], { see: 9, booth: [2, 40] });
assert.ok(wit, 'свидетель нашёлся');
{ for (let i = 0; i < 3000 && !wit.called; i++) wit.brain(W, 1 / 30); assert.ok(called === 1, 'свидетель дозвонился'); }
panic(W, civs, crime, 8); assert.ok(civs.some(c => c.state === 'flee' || c.state === 'witness'), 'прохожие убегают');

// погоня-шоу: заносы случаются только в режиме шоу
W.view = { x0: 0, y0: 0, x1: 40, y1: 30 };
const P1 = pursuer({ x: 2, y: 2, hp: 100 }, () => true), P2 = pursuer({ x: 2, y: 2, hp: 100 }, () => false);
for (let i = 0; i < 3000; i++) { P1.brain(W, 1 / 30); P2.brain(W, 1 / 30); }
assert.ok((P1.spins || 0) > 0 && !P2.spins, 'заносы — только в шоу');

// пуля в миллиметре: доля попаданий ≈ hitP
let hits = 0; for (let i = 0; i < 4000; i++) if (dodge({ x: 0, y: 0 }, { x: 5, y: 0 }, 0.2).hit) hits++;
assert.ok(Math.abs(hits / 4000 - 0.2) < 0.03, 'попадает около 20%');

// скорость: медленные кадры понижают качество, быстрые возвращают
const Q = new Quality(); let q = 1;
for (let i = 0; i < 600; i++) q = Q.frame(0.04);
assert.ok(q < 1 && q >= 0.6, 'медленно → качество ниже');
for (let i = 0; i < 8000; i++) q = Q.frame(0.012);
assert.equal(q, 1, 'быстро → качество вернулось');

// далёкое думает реже
let thinks = 0; const far = { x: 100, y: 100 };
for (let i = 0; i < 60; i++) thinkRarely(far, 1 / 60, W, () => thinks++);
assert.ok(thinks <= 11 && thinks >= 9, `за секунду далёкий подумал ${thinks} раз`);
console.log('ИТОГ: PASS', { companionNear: (close / N).toFixed(2), enemyShots: foes.reduce((a, f) => a + (f.shots || 0), 0), witness: !!wit, says: says.length });
