import assert from 'node:assert/strict';
import { newStory, nextRound, meet, remember, learn, say, comeBack, secret, flip, stock, fresh, truth, turnDue } from './tajny.mjs';
const names = ['Лёня', 'Хирург', 'Отец', 'Ася', 'Эдуард', 'Тамара', 'Марина'], deeds = ['нанял', 'довёз', 'соврал', 'продал'];
const people = names.map(id => ({ id, roles: deeds.map(deed => ({ id: 'после «' + deed + '»', deed })) }));
const hidden = ['привёз', 'подписал', 'взял деньги', 'спрятал живого', 'подменил', 'промолчал', 'выдал себя', 'вернул не то'].map(id => ({ id }));
const facts = Array.from({ length: 8 }, (_, i) => ({ was: 'факт ' + i, now: 'правда ' + i }));
const lines = Array.from({ length: 400 }, (_, i) => ({ id: 'р' + i }));
for (let seed = 1; seed <= 20; seed++) {
  let s = newStory(seed); const said = [], trio = [], turns = [];
  for (let r = 0; r < 100; r++) {
    const who = names[r % names.length], heard = { ...s.known }, met = { ...s.met };
    const back = comeBack(s, people);
    if (back) { assert.ok(s.round - met[back.who] >= 3, 'вернулся слишком рано'); assert.ok(s.deeds.some(d => d.who === back.who && d.deed === back.because), 'вернулся без причины'); }
    if (!s.met[who]) meet(s, who); remember(s, deeds[(r + seed) % 4], who);
    if (r < 8) learn(s, 'факт ' + r);
    for (let k = 0; k < 5; k++) { const l = say(s, lines); if (l) said.push(l.id); }
    const x = secret(s, people, hidden); if (x) trio.push(x.key);
    const f = flip(s, facts); if (f) { assert.ok(heard[f.was], 'сломан факт, которого игрок не слышал'); turns.push(f.was); }
    nextRound(s); s = JSON.parse(JSON.stringify(s)); // сохранение и загрузка
  }
  assert.equal(new Set(said).size, said.length, 'реплика повторилась'); assert.equal(said.length, 400);
  assert.equal(say(s, lines), null, 'вместо повтора должно быть молчание'); assert.equal(stock(s, lines, 5), 0);
  assert.equal(new Set(trio).size, trio.length, 'тайна повторилась'); assert.equal(trio.length, 100);
  assert.equal(new Set(turns).size, 8);
}
console.log('OK: 20 историй по 100 кругов, повторов реплик и тайн нет, возвращения объяснены, сломаны только известные факты');

// Непредсказуемость
const kinds = Array.from({ length: 10 }, (_, i) => 'вид ' + i), versions = [{ id: 'живой', not: ['видели могилу'] }, { id: 'голос' }, { id: 'не один' }];
const answers = new Set(), gaps = new Set();
for (let seed = 1; seed <= 200; seed++) {
  let s = newStory(seed); const seen = []; let prev = s.round, first = truth(s, 'Гена', versions); answers.add(first);
  for (let r = 0; r < 100; r++) {
    const k = fresh(s, 'вид круга', kinds, 3); assert.ok(k && !seen.slice(-3).includes(k), 'вид круга повторился'); seen.push(k);
    if (turnDue(s)) { const g = s.round - prev; assert.ok(g >= 5 && g <= 9, 'перемена не в срок: ' + g); gaps.add(g); prev = s.round; }
    assert.equal(truth(s, 'Гена', versions), first, 'ответ поменялся'); nextRound(s); s = JSON.parse(JSON.stringify(s));
  }
  assert.equal(new Set(seen).size, 10, 'какой-то вид не встретился');
  const z = newStory(seed); learn(z, 'видели могилу'); assert.notEqual(truth(z, 'Гена', versions), 'живой', 'ответ спорит с увиденным');
}
assert.equal(answers.size, 3); assert.equal(gaps.size, 5);
console.log('OK: 200 историй, вид круга не повторяется, все три ответа встречаются, срок перемены от 5 до 9 кругов');
