// Один движок — три разные игры: подводный город, сказочный лес, космическая станция.
// Меняются люди, желания, слова и значки. Код заданий общий. Чтобы сделать свою игру, добавь тему в THEMES.

export const THEMES = {
  sea: {
    title: 'Подводный город', hero: '🐠', boss: 'Мурена', close: 'Ундина', witness: 'Краб-счетовод', helper: 'Скат',
    closeNames: ['Ундина', 'Медуза Ия', 'Русалка Ло'], witnessNames: ['Краб-счетовод', 'Старый Сом', 'Рак Тихон'],
    heroAsBoss: 'Прежний посыльный', icons: { close: '🧜', witness: '🦀', home: '🐚', side: '⚓', boss: '🐍' },
    q1: s => `${s.name('close')} поёт в гроте. Привези её ко мне. И не слушай, что она поёт.`,
    ask: s => `Сверни к якорю, там мой гребень. ${s.name('boss')} подождёт.`,
    q2: s => `${s.name('witness')} считал мой жемчуг и сбежал. Догони. Он не должен доплыть до стражи.`,
    beg: 'Не надо! Жемчуг краденый, я всё записал. Спрячь меня у якоря!',
    q3: s => `Пожалуйста, забери меня от скал. Это ${s.name('close')}.`, counter: 'Не слушай её. Плыви ко мне.',
    q4: s => `${s.name('boss')} уходит в открытое море. Догони.`,
    lore: ['Меня вырастил грот, где никто не пел.', 'Первую жемчужину я украл для неё.',
      'Стража пришла, потому что я позвал.'],
  },
  forest: {
    title: 'Сказочный лес', hero: '🦊', boss: 'Старая Ель', close: 'Веснянка', witness: 'Ёж-писарь', helper: 'Филин',
    closeNames: ['Веснянка', 'Зимава', 'Листвяна'], witnessNames: ['Ёж-писарь', 'Крот Савва', 'Барсук Прохор'],
    heroAsBoss: 'Прежний лис', icons: { close: '🧚', witness: '🦔', home: '🌲', side: '🔥', boss: '🐻' },
    q1: s => `${s.name('close')} греется у чужих. Приведи её под мои ветви, пока снег не сошёл.`,
    ask: 'Сначала к костру. Я оставила там своё имя.',
    q2: s => `${s.name('witness')} унёс список срубленных деревьев. Поймай его. Лес не должен это прочесть.`,
    beg: 'Стой! Она сама продала рощу. Вот список. Спрячь меня у костра!',
    q3: s => `Забери меня, прошу. Здесь холодно. ${s.name('close')}.`, counter: 'Она замёрзнет сама. Иди ко мне.',
    q4: s => `${s.name('boss')} уводит лес за собой. Останови.`,
    lore: ['Я родился под срубленным деревом.', 'Топор был отцовский.', 'Я показал дровосекам дорогу.'],
  },
  space: {
    title: 'Космическая станция', hero: '🚀', boss: 'Комендант', close: 'Ая', witness: 'Бортинженер', helper: 'Дроид',
    closeNames: ['Ая', 'Вега', 'Лира'], witnessNames: ['Бортинженер', 'Связист', 'Врач смены'],
    heroAsBoss: 'Прежний пилот', icons: { close: '👩‍🚀', witness: '👨‍🔧', home: '🛰️', side: '📡', boss: '🛸' },
    q1: s => `${s.name('close')} в медотсеке. Доставь её на мостик. Разговоры запрещены.`,
    ask: 'Сначала к антенне. Я должна услышать, что Земля отвечает.',
    q2: s => `${s.name('witness')} отключил камеры и бежит к шлюпкам. Останови его.`,
    beg: 'Земля отвечает уже год! Комендант стирает сигналы. Спрячь меня у антенны!',
    q3: s => `Меня заперли у шлюза. Пожалуйста, успей. ${s.name('close')}.`,
    counter: 'Шлюз закрыт приказом. Вернись на мостик.',
    q4: s => `${s.name('boss')} уводит последнюю шлюпку. Догони.`,
    lore: ['Я вырос на записях голосов с Земли.', 'Один голос звал меня по имени.', 'Это был мой голос.'],
  },
};
const word = (value, s) => (typeof value === 'function' ? value(s) : value);

export function makePlot(t) {
  const near = (s, place, r = 1.2) => Math.hypot(s.world.hero.x - place.x, s.world.hero.y - place.y) < r;
  return {
    cast: { boss: t.boss, close: t.close, witness: t.witness, helper: t.helper },
    names: { close: t.closeNames, witness: t.witnessNames }, heroAsBoss: t.heroAsBoss,
    traitors: ['boss', 'close', 'helper', 'witness'], conditions: ['dark', 'slow', 'patrol'], lore: t.lore,
    quests: [
      { // 1. Везём близкого человека главного. Он просит свернуть. Выбор: куда поехал.
        text: t.q1,
        start(s, d) { d.close = s.place(6, 14); d.home = s.place(10, 20, d.close); d.side = s.place(8, 20, d.close); },
        tick(s, d) {
          if (!d.with) {
            s.mark(d.close, t.icons.close);
            if (near(s, d.close)) { d.with = true; s.say('close', word(t.ask, s)); }
            return;
          }
          s.mark(d.home, t.icons.home, 'obey');
          if (!s.state.flags.detour) s.mark(d.side, t.icons.side, 'help');
          if (!s.state.flags.detour && near(s, d.side)) {
            s.state.flags.detour = true;
            if (s.traitor() === 'close') s.world.alarm(); // в этом круге доброта стала ловушкой
          }
          if (near(s, d.home)) s.done();
        },
      },
      { // 2. Погоня. Догнал — он просит пощады. Выбор: ударил или довёл до убежища.
        text: t.q2,
        start(s, d) {
          d.man = { ...s.place(5, 10) }; d.goal = s.place(14, 26, d.man); d.path = s.world.field(d.goal);
          d.side = s.place(6, 16); d.begs = false;
        },
        tick(s, d, dt) {
          if (!d.begs) {
            s.mark(d.man, t.icons.witness);
            const escaped = s.world.walk(d.man, d.path, 2.4 + s.hard() * 0.2, dt);
            if (escaped) return s.fail('Ушёл! Он снова показался. Догони.');
            if (near(s, d.man, 1.5)) { d.begs = true; s.say('witness', t.beg); }
            return;
          }
          if (!d.with) s.mark(d.man, t.icons.witness, 'obey');
          s.mark(d.side, t.icons.side, 'help');
          if (s.world.input.hit && near(s, d.man, 1.8)) { s.state.flags.witness = false; return s.done(); }
          d.with = true; d.man.x = s.world.hero.x; d.man.y = s.world.hero.y; // идёт рядом с героем
          if (near(s, d.side)) {
            s.state.flags.witness = true;
            if (s.traitor() === 'witness') s.world.alarm();
            s.done();
          }
        },
      },
      { // 3. Два письма с одного номера. Выбор: к кому пошёл.
        text: t.q3,
        start(s, d) { d.close = s.place(8, 18); d.home = s.place(8, 20, d.close); s.say('boss', t.counter); },
        tick(s, d) {
          s.mark(d.close, t.icons.close, 'help');
          s.mark(d.home, t.icons.home, 'obey');
          for (const [place, saved] of [[d.close, true], [d.home, false]]) {
            if (near(s, place)) { s.state.flags.close = saved; return s.done(); }
          }
        },
      },
      { // 4. Финал. Итог складывается из двух поступков.
        text: t.q4,
        start(s, d) { d.boss = { ...s.place(6, 12) }; d.path = s.world.field(s.place(16, 30, d.boss)); },
        tick(s, d, dt) {
          s.mark(d.boss, t.icons.boss);
          if (s.world.walk(d.boss, d.path, 2, dt)) d.path = s.world.field(s.place(12, 30, d.boss));
          if (near(s, d.boss, 1.5)) s.finish();
        },
      },
    ],
    ending: s => (s.state.flags.close ? (s.state.flags.witness ? 'A' : 'B') : s.state.flags.witness ? 'C' : 'D'),
    endings: {
      A: { boss: 'close', text: s => `${s.name('close')} свободна, правда открыта. Теперь решает она.` },
      B: { boss: 'close', text: s => `${s.name('close')} спасена, но доказательств нет. Виноватым назвали тебя.` },
      C: { boss: 'witness', text: s => `${s.name('witness')} выжил и занял место главного. Теперь ты должен ему.` },
      D: { boss: 'hero', text: () => 'Рядом никого. Ты садишься на место главного и пишешь первый приказ.' },
    },
  };
}
