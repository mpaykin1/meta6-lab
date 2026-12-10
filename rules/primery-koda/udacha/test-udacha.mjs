// node rules/primery-koda/udacha/test-udacha.mjs — правила удачи по пяти сложностям.
import assert from 'node:assert/strict';
import { createLuck, dodgeBullet, aimAssist, createRewind, luckRules } from './udacha.mjs';
let diff = 0, nerves = 0; const L = createLuck(() => diff, { onNerve: () => nerves++ });
// попадания по сложностям
const rate = () => { let hit = 0; for (let i = 0; i < 6000; i++) { const b = { x: 0, y: 0, vx: 1000, vy: 0 }; if (!dodgeBullet(b, { x: 300, y: 0 }, 9, L.hitP())) hit++; } return hit / 6000; };
diff = 0; assert.ok(Math.abs(rate() - 0.2) < 0.03, 'самая лёгкая: 1 из 5'); diff = 4; assert.equal(rate(), 1, 'безумие без Куража: все');
// Кураж: на лёгких не копится, на «Нормально» копится, полная — 12 с
diff = 1; L.gain(200); assert.equal(L.kurT, 0); diff = 2; for (let i = 0; i < 9; i++) L.gain(12); assert.equal(L.kurT, 12); assert.equal(nerves, 1);
assert.ok(Math.abs(rate() - 0.25) < 0.03, 'в Кураже на «Нормально» — 25 %'); L.tick(13); assert.equal(L.kurT, 0, 'Кураж гаснет');
// спасения и цены
diff = 2; L.kur = 0; assert.ok(L.rise('job1'), 'раз за задание бесплатно'); assert.ok(!L.rise('job1'), 'второй — платный'); L.kur = 60; assert.ok(L.rise('job1') && L.kur === 10);
assert.ok(!L.lastChance()); L.kur = 50; assert.ok(L.lastChance() && L.kur === 0);
diff = 3; assert.ok(!L.wound(100, true) && L.wound(100, false) && !L.wound(200, false), 'жёстко: рядом и не стрелял сам');
// перемотки по сложностям
diff = 2; L.kur = 0; for (let i = 0; i < 3; i++) { assert.ok(L.rewindsLeft('q1') > 0); L.useRewind('q1'); } assert.equal(L.rewindsLeft('q1'), 0); L.kur = 100; assert.equal(L.rewindsLeft('q1'), 1);
diff = 4; L.kur = 0; assert.equal(L.rewindsLeft('q9'), 0); diff = 0; assert.equal(L.rewindsLeft('q9'), 99);
// твёрдая рука
assert.ok(Math.abs(aimAssist({ x: 0, y: 0 }, 0, [{ x: 100, y: 20 }], 0.35) - Math.atan2(20, 100)) < 1e-9, 'доворот на врага в конусе');
assert.equal(aimAssist({ x: 0, y: 0 }, 0, [{ x: 0, y: 100 }], 0.35), 0, 'вне конуса — без помощи');
// перемотка: снимок старше 8 с
let state = 0; const R = createRewind(() => state, s => { state = s; });
for (let t = 0; t <= 20; t += 0.5) { state = t; R.tick(0.5, t, 'jobA', true); }
assert.ok(R.can('jobA') && R.go(20) <= 12 && state <= 12, `откат на 8+ с назад: ${state}`);
assert.ok(luckRules(0).length >= 8 && luckRules(4).length === 5, 'правила в меню для каждой сложности');
console.log('ИТОГ: PASS — удача, Кураж, спасения, перемотка, правила меню');
