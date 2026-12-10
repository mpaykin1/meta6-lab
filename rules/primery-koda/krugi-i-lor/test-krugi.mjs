// node rules/primery-koda/krugi-i-lor/test-krugi.mjs — четыре темы, 12 кругов каждая: круги меняются, лор открывается по уликам, повторы глав не похожи.
import assert from 'node:assert/strict';
import { Story } from '../syuzhet.mjs';
import { makePlot } from '../primer-tri-igry.mjs';
import { addCircles } from './krugi.mjs';
import { LoreTalk } from './lor.mjs';
import { ALL, KNOBS } from './primer-temy.mjs';

const world = { hero: { x: 0, y: 0 }, freePlace: rnd => ({ x: rnd() * 40, y: rnd() * 40 }) };
const choices = [[true, true], [true, false], [false, true], [false, false]]; // ведут к финалам A, B, C, D

for (const [name, theme] of Object.entries(ALL)) {
  const k = KNOBS[name];
  assert.deepEqual(LoreTalk.check(k.bank, k.plan), [], `${name}: банк лора без ошибок`);
  const story = new Story(makePlot(theme), world), C = addCircles(story, k), talk = new LoreTalk(story, k.bank, k.plan);
  const seen = [];
  for (let n = 0; n < 12; n++) {
    const sig = C.signature(); seen.push(sig);
    // по кругу: приказ с тоном, звонок с ответом, провалы разные, начало повтора
    const call = C.call(0); assert.ok(call.length >= 2, 'приказ — это разговор, а не одна строка');
    if (n > 0) assert.notEqual(C.order(0), story.plot.quests[0].text(story), `${name}: после круга 1 у приказа есть голос нового главного`);
    const fails = story.plot.quests.map((_, q) => C.failText(q)); assert.equal(new Set(fails).size, fails.length, `${name}: свой текст провала на каждое задание`);
    assert.equal(sig.dead, story.state.circle % 3 === 2, `${name}: спутник мёртв в кругах 2, 5, 8, 11`);
    // лор: в поездке и у предмета что-то раскрывается, ответ — только после трёх улик
    for (const at of ['event:ride', 'object:гараж', 'object:якорь', 'object:пень', 'object:антенна', 'booth', 'quest:2', 'death']) {
      const lines = talk.trigger(at); if (lines) assert.deepEqual(LoreTalk.checkLines(lines), [], `${name}: реплики живые и короткие`);
    }
    // поступки этого круга → финал → новый круг
    const [close, witness] = choices[n % 4]; story.state.flags = { close, witness };
    const truth = C.truth(); assert.ok(truth.length > 5, 'правда о предателе есть');
    story.finish(); story.nextCircle();
  }
  // круги не повторяются подряд: главный, предатель, условия мира или смерть спутника — хоть что-то другое
  for (let i = 1; i < seen.length; i++) {
    const a = seen[i - 1], b = seen[i];
    assert.ok(a.boss !== b.boss || a.traitor !== b.traitor || a.conditions !== b.conditions || a.dead !== b.dead, `${name}: круг ${b.circle} отличается от прошлого`);
  }
  assert.equal(new Set(seen.map(x => x.traitor)).size, 4, `${name}: каждый из четырёх побывал предателем`);
  const [secret] = Object.keys(k.plan.secrets);
  assert.ok(story.state.known.includes(secret), `${name}: главная тайна открыта`);
  assert.ok(story.state.diary.length >= 1 || name !== 'city', `${name}: дневник пишется`);
  // повтор главы: пять повторов задания 1 — пять разных начал
  story.state.entries = {}; const starts = [];
  for (let i = 0; i < 5; i++) { const e = C.pickEntry(0); assert.ok(e && e.lines.length, 'начало есть и рассказано'); starts.push(JSON.stringify({ ...e.entry, line: 0 })); }
  assert.ok(new Set(starts).size >= 4, `${name}: повторы начинаются по-разному`);
  // главы: снимок и загрузка
  C.snap(); const ch = C.chapters(); assert.ok(ch.length >= 1); assert.ok(C.load(ch[0].key));
  console.log(`OK ${name}: 12 кругов, предателей ${new Set(seen.map(x => x.traitor)).size}, тайна «${secret}» открыта, известно ${story.state.known.length} кусков лора`);
}
console.log('ИТОГ: PASS');
