// Проверка правила ЛОР В ДИАЛОГАХ: node test-lor.mjs [папка-копия] → «ИТОГ: PASS». Примеры из трёх разных игр.
import path from 'node:path';
const dir = process.argv[2] ? path.resolve(process.argv[2], 'lor-v-dialogah') : import.meta.dirname;
const { hasDetail, isService, touchesMystery, lintLore, diary, DEFAULTS } = await import('file://' + path.join(dir, 'podrobnosti.mjs'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

// 1. Подробность и служебная реплика
ok(!hasDetail('Ты в порядке?') && !hasDetail('Иди туда.'), 'пустые реплики — без подробности');
ok(hasDetail('Отравилась в ресторане у Лиона.') && hasDetail('Вчера опять трясло.') && hasDetail('Держусь третий год.') && hasDetail('He left in 1999.'), 'имя, время, порядковое, число — подробность (рус/англ)');
ok(!hasDetail('Он был у казначея.') && hasDetail('Он был у казначея.', { world: /казначе/i }), 'словарь мира игры: «казначей» в замке — подробность');
ok(hasDetail('Отравилась в ресторане.') && hasDetail('Повар на дне залива.'), 'общий словарь мест и предметов: ресторан, залив');
ok(!hasDetail('Ты втравил меня в это.') && !hasDetail('Птица мелькнула пролетом.'), 'буквы внутри слова не путаются («втравил» ≠ «втор…», «пролетом» ≠ «летом»)');
ok(isService('— Иди к машине.') && isService('Hurry up!') && !isService('Иван, пошли отсюда, пока он спит.'), 'служебная реплика — только если начинается с приказа');
ok(touchesMystery('Шляпа отца лежала за бочкой.', /шляп|маяк/i) && !touchesMystery('Холодно.', /шляп|маяк/i), 'тайна: слово тайны в тексте');

// 2. Три игры: город, замок, подводный мир — хорошие сцены проходят
const city = [
  { id: 'город-1', chapter: 1, lines: [['hero', 'За что тебя положили в больницу?'], ['girl', 'Отравилась в его любимом ресторане. Повар теперь на дне залива.']] },
  { id: 'город-2', chapter: 2, lines: [['hero', 'Чья это шляпа за бочкой?'], ['girl', 'Не знаю. Пахнет табаком, как у отца.']] },
  { id: 'город-3', chapter: 3, lines: [['boss', 'Красную машину видели у причала в 4 утра.']] },
  { id: 'город-4', chapter: 4, lines: [['girl', 'Эта шляпа — отцовская. Он носил её в день, когда пропал.']] },
];
const r1 = lintLore(city, { mystery: /шляп|красн|больниц|отц|отец/i }); ok(r1.ok, 'город: хорошие сцены проходят ' + r1.errors.join('; '));
ok(r1.callbacks >= 1 && city[3].callback.includes('шляп'), 'город: «шляпа» из 2-й главы вернулась в 4-й — возврат засчитан');
const castle = [
  { id: 'замок-1', chapter: 1, lines: [['maid', 'Ключ от башни был у казначея.'], ['hero', 'И что?'], ['maid', 'С весны он носит перчатки. Даже за ужином.']] },
  { id: 'замок-2', chapter: 2, lines: [['guard', 'Перчатки ему подарила королева. Говорит, на свадьбу.']] },
];
ok(lintLore(castle, { mystery: /ключ|перчат/i, world: /казначе|башн/i }).ok, 'замок: свои слова мира и тайны — проходит');
const sea = [{ id: 'море-1', chapter: 1, lines: [['diver', 'Отец выключил маяк в ту ночь.'], ['diver', 'Сказал, берёг батареи. Батареи потом нашли полными.']] }];
ok(lintLore(sea, { mystery: /маяк|батаре/i }).ok, 'подводный мир: проходит');

// 3. Плохие сцены ловятся
const bad = lintLore([{ id: 'п1', chapter: 1, lines: [['a', 'Иди туда.'], ['b', 'Быстрее!']] }, { id: 'п2', chapter: 1, lines: [['a', 'Ты в порядке?'], ['b', 'Да.']] }], { mystery: /шляп/i });
ok(bad.errors.some(e => e.includes('п1: только служебные')) && bad.errors.some(e => e.includes('п2: нет конкретной')), 'пустые и служебные сцены — ошибка');
ok(bad.errors.some(e => e.includes('с тайной только 0%')), 'сцен с тайной меньше половины — ошибка');
const long = lintLore([{ id: 'д', chapter: 1, lines: [['a', 'В 1999 году ' + 'очень '.repeat(40)]] }]); ok(long.errors.some(e => e.includes('длиннее 150')), 'реплика длиннее 150 знаков — ошибка');
const clues = ['нож', 'перо', 'плащ', 'лампа', 'кольцо', 'монета']; const noCb = lintLore(clues.map((w, i) => ({ id: 'г' + i, chapter: i + 1, lines: [['a', `Нашли ${w} у двери в ${i + 1}-й раз.`]] })), { mystery: /нож|перо|плащ|лампа|кольц|монет/i });
ok(noCb.errors.some(e => e.includes('возвратов')), '6 глав без возврата к ранней детали — ошибка');

// 4. Версии одного события и варианты повтора
const two = [{ id: 'в1', chapter: 1, about: 'ночь пожара', lines: [['вдова', 'Он ушёл в полночь, взял фонарь и ключи от склада.']] }, { id: 'в2', chapter: 2, about: 'ночь пожара', lines: [['сторож', 'Он не уходил. В полночь горел свет в его кабинете на втором этаже.']] }];
const rv = lintLore(two); ok(rv.ok && rv.contradictions === 1, 'две разные версии одного события — засчитано');
const same = lintLore([{ ...two[0] }, { ...two[0], id: 'в3', lines: [['сторож', 'Он ушёл в полночь, взял фонарь и ключи от склада.']] }]); ok(same.errors.some(e => e.includes('не отличаются')), 'версии одинаковы — ошибка');
const vars = lintLore([{ id: 'бар', chapter: 1, variant: 0, lines: [['b', 'Вчера тут сидел Марко.']] }, { id: 'бар', chapter: 1, variant: 1, lines: [['b', 'Вчера тут сидел Марко.']] }]); ok(vars.errors.some(e => e.includes('повторяет')), 'вариант повтора сцены с теми же словами — ошибка');

// 5. Дневник
const d = []; diary(d, 'город-1', city[0].lines); const n = diary(d, 'город-2', city[1].lines, true); ok(d.length === 2 && d[1].skipped && n >= 2, 'дневник: пропущенная сцена тоже записана, подробности считаются');
ok(DEFAULTS.time.flags.includes('u'), 'словари — с поддержкой любых букв (флаг u)');

console.log(fails ? `ИТОГ: FAIL (${fails})` : 'ИТОГ: PASS'); process.exit(fails ? 1 : 0);
