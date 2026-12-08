// node rules/primery-koda/test.mjs — проверяет кнопки и проходит три игры по 8 кругов ботом.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const folder = process.argv[2] ? path.resolve(process.argv[2]) : import.meta.dirname;
const load = file => import(pathToFileURL(path.join(folder, file)).href);
const K = await load('knopki.mjs');
const { Story, random } = await load('syuzhet.mjs');
const { THEMES, makePlot } = await load('primer-tri-igry.mjs');
const { Mir } = await load('mir.mjs');
const { playStory } = await load('bot.mjs');

// Умная кнопка и удержание
let cut = 0;
const slots = [{ when: g => g.fly, hold: 0.5, run: () => cut++ }, { when: g => g.ride, run: () => {} }];
assert.equal(K.pickAction(slots, { fly: true, ride: true }), slots[0]);
assert.equal(K.pickAction(slots, {}), null, 'лишняя кнопка прячется');
const guard = new K.HoldGuard();
guard.press(slots[0]); guard.update(0.3, slots[0]);
assert.equal(cut, 0, 'короткий тап не запускает опасное');
guard.update(0.3, slots[0]); guard.update(0.3, slots[0]);
assert.equal(cut, 1, 'удержание запускает один раз');
guard.press(slots[0]); guard.update(0.1, slots[0]); guard.update(1, slots[1]); guard.update(1, slots[0]);
assert.equal(cut, 1, 'палец с прошлой ситуации не переносится');

let jumps = 0;
const jump = { when: () => true, run: () => jumps++ };
guard.press(jump); guard.release(); guard.update(0.01, jump); guard.update(0.01, jump);
assert.equal(jumps, 1, 'тап короче кадра срабатывает ровно один раз');
guard.press(slots[0]); guard.release(); guard.update(1, slots[0]);
assert.equal(cut, 1, 'отпустил раньше времени — опасное не сработало');

// Движется туда, куда тянешь: для любого носа и любой стороны джойстика
for (let h = 0; h < 12; h++) {
  for (let a = 0; a < 12; a++) {
    let heading = h * Math.PI / 6;
    const want = a * Math.PI / 6 + 0.01;
    for (let i = 0; i < 300; i++) heading += K.steerTo(heading, { x: Math.cos(want), y: Math.sin(want) }).turn * 0.05;
    assert.ok(Math.abs(K.angleDiff(heading, want)) < 0.05, `нос ${h} не повернулся к ${a}`);
  }
}
assert.ok(K.steerTo(0, { x: 0, y: 0 }).brake);
const stick = K.moveStick({ cx: 0, cy: 0 }, 300, 0);
assert.ok(stick.x > 0.99 && stick.cx > 200, 'центр джойстика тянется за пальцем');

// Автоприцел и кнопка атаки
const hero = { x: 0, y: 0, facing: 0 };
const friend = { x: 10, y: 0 }, enemy = { x: -200, y: 0, hostile: true };
assert.equal(K.chooseTarget(hero, [friend, enemy]), enemy, 'сначала нападающий');
assert.equal(K.chooseTarget(hero, [{ x: -10, y: 0 }]), null, 'мирного за спиной не берём');
const attack = new K.AttackButton();
attack.down(0, 0); attack.move(0, -40);
assert.equal(attack.update(0.1, true), null, 'медленное ждёт отпускания');
attack.up();
assert.ok(Math.abs(attack.update(0.1, true).angle + Math.PI / 2) < 0.01, 'летит туда, куда целились');
attack.down(0, 0);
assert.deepEqual(attack.update(0.1, false), { angle: null }, 'быстрое бьёт сразу');
attack.down(0, 0); attack.up(false);
assert.equal(attack.update(0.1, false), null, 'отменённое касание не стреляет');
attack.down(0, 0); attack.up();
assert.deepEqual(attack.update(0.1, false), { angle: null }, 'очень быстрый тап не теряется');

// Сюжет: три игры, случайные решения, 8 кругов подряд
for (const [key, theme] of Object.entries(THEMES)) {
  const endings = {}, quests = [];
  for (let seed = 1; seed <= 4; seed++) {
    const world = new Mir(seed * 31), story = new Story(makePlot(theme), world), rnd = random(seed);
    const seen = { traitor: new Set(), conditions: [], bosses: new Set() };
    story.onSave = state => {
      JSON.parse(JSON.stringify(state)); // сохранение обязано быть простыми данными
      seen.traitor.add(story.traitor()); seen.bosses.add(state.cast.boss);
      seen.conditions[state.circle] = story.conditions();
      assert.equal(new Set(Object.values(state.cast)).size, 4, 'один человек не может быть в двух ролях');
    };
    const first = story.plot.quests[0], start = first.start, homes = new Set();
    first.start = (s, d) => { start(s, d); homes.add(`${d.close.x},${d.close.y},${d.home.x},${d.home.y}`); };
    const report = playStory({ story, world, circles: 8, choose: list => list[Math.floor(rnd() * list.length)] });
    assert.equal(report.stuck, null, `${key}: застрял ${JSON.stringify(report.stuck)}`);
    assert.equal(report.quests, 32);
    assert.equal(seen.traitor.size, 4, 'предатель меняется');
    assert.ok(seen.bosses.size >= 2, 'приказывают разные люди');
    assert.equal(seen.conditions[2].length, 1);
    assert.equal(new Set(seen.conditions[6]).size, 2, 'условия складываются по два');
    assert.equal(homes.size, 8, 'в каждом круге новые места');
    for (const [name, count] of Object.entries(report.endings)) endings[name] = (endings[name] || 0) + count;
    quests.push(report.quests);
  }
  assert.deepEqual(Object.keys(endings).sort(), ['A', 'B', 'C', 'D'], `${key}: есть все финалы`);
  console.log(`OK ${theme.title}: заданий ${quests.reduce((a, b) => a + b)}, финалы ${JSON.stringify(endings)}`);
}
console.log('ВСЁ ПРОШЛО');
