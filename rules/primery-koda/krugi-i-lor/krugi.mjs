// БЕСКОНЕЧНЫЕ КРУГИ — надстройка над движком сюжета (../syuzhet.mjs, класс Story). Без библиотек, для любой темы.
// Правило: ../../04-syuzhet-i-scenarii/BESKONECHNYE_KRUGI.md. Пример тем: primer-temy.mjs. Проверка: node test-krugi.mjs
// Что добавляет к Story (всё взято из Mayhem City, 09.12.2026):
//   тон приказов меняется по тому, кто победил в прошлом круге; спутник мёртв с самого начала в каждом 3-м круге;
//   правда о предателе в финале; провал голосом персонажа (свой текст на задание + шутка про сложность);
//   приказ = звонок с ответом героя; главы на повтор; непредсказуемое начало каждого повтора.

// knobs — содержание темы:
//   tones     { first: [''], A: ['…'], B: […], C: […], D: […] } — приставки к приказам по ключу прошлого финала
//   truth     { роль: s => 'Кто на самом деле предал' }
//   dead      { every: 3, at: 2 } — круг, где спутник уже погиб (circle % every === at)
//   fails     [ (s, busted) => 'текст провала задания q' ], jokes: ['…'] — чем пригрозить вместо понижения сложности
//   calls     [ s => [[кто, реплика], …] ] — ответ героя и второй реплики на приказ задания q
//   entry     { how, where, sit, wx, snag: [...варианты], lines: { where: {вариант: ['…']}, sit: {…}, how: {…}, wx: {…}, snag: {…} }, ban: (q, e, s) => bool }
export function addCircles(story, knobs) {
  const s = story, st = s.state, k = knobs;
  st.tone = st.tone || 'first'; st.log = st.log || []; st.chapters = st.chapters || {}; st.entries = st.entries || {};

  // кто победил — тот задаёт тон. В первом круге тон «первый», потом — по ключу финала.
  const finish0 = s.finish.bind(s);
  s.finish = () => {
    const key = s.plot.ending(s), before = sign();
    finish0();
    st.tone = key; st.log.push({ ...before, ending: key });
    if (st.log.length > 40) st.log.shift();
  };
  const sign = () => ({ circle: st.circle, boss: s.name('boss'), close: s.name('close'), traitor: s.traitor(), conditions: s.conditions().join('+'), dead: dead() });
  const dead = () => !!k.dead && st.circle % k.dead.every === k.dead.at;
  const pick = (a, n) => a[((n % a.length) + a.length) % a.length];

  return {
    signature: sign,
    companionDead: dead,
    // приказ с приставкой тона нового главного (в первом круге — без неё)
    order(q = st.quest) { const t = k.tones[st.tone] || k.tones.first; return pick(t, q + st.circle) + s.plot.quests[q].text(s); },
    // приказ — звонок: сам приказ + ответ героя + ещё реплика; разговор зависит от флагов прошлых поступков
    call(q = st.quest) { return [['boss', this.order(q)], ...(k.calls[q] ? k.calls[q](s) : [])]; },
    // правда в финале: кто предавал в этом круге
    truth() { return k.truth[s.traitor()](s); },
    // провал голосом персонажа: свой текст на каждое задание + шутка-подсказка про сложность
    failText(q = st.quest, busted = false, easiest = false) {
      const head = k.fails[q % k.fails.length](s, busted);
      return head + (easiest ? ' Ниже сложности уже нет. Соберись и попробуй ещё раз.' : ` Понизь сложность, пока тебе не поручили ${pick(k.jokes, q + st.circle)}.`);
    },
    // главы: снимок при старте задания, повтор из меню
    snap(extra = {}) {
      const key = st.circle + '-' + st.quest, replay = !!st.chapters[key];
      if (!replay) st.chapters[key] = { circle: st.circle, quest: st.quest, state: JSON.stringify({ circle: st.circle, quest: st.quest, flags: st.flags, cast: st.cast, tone: st.tone, ...extra }) };
      return replay;
    },
    chapters() { return Object.entries(st.chapters).map(([key, c]) => ({ key, circle: c.circle, quest: c.quest })); },
    load(key) {
      const c = st.chapters[key]; if (!c) return false;
      const saved = JSON.parse(c.state); Object.assign(st, { circle: saved.circle, quest: saved.quest, flags: saved.flags, cast: saved.cast, tone: saved.tone });
      s.data = null; s.attempt = 0; s.final = null; return true;
    },
    // непредсказуемое начало повтора: тот же смысл, но не похоже на 5 последних начал этого задания
    pickEntry(q = st.quest, rnd = Math.random) {
      const E = k.entry, keys = ['how', 'where', 'sit', 'wx', 'snag'], prev = st.entries[q] = st.entries[q] || [];
      let best = null, bs = Infinity;
      for (let i = 0; i < 40; i++) {
        const e = {}; for (const key of keys) e[key] = E[key][Math.floor(rnd() * E[key].length)]; e.line = Math.floor(rnd() * 99);
        if (E.ban && E.ban(q, e, s)) continue;
        const sim = prev.reduce((a, o, j) => a + keys.filter(key => o[key] === e[key]).length * (j + 1), 0) + rnd();
        if (sim < bs) { bs = sim; best = e; }
      }
      if (!best) return null;
      prev.push(best); while (prev.length > 5) prev.shift();
      const say = [], L = E.lines;
      const head = [L.wx && L.wx[best.wx], L.where && pick(L.where[best.where] || [''], best.line)].filter(Boolean).join(' ');
      if (head) say.push(['', head]);
      if (L.sit && L.sit[best.sit]) say.push(['me', pick(L.sit[best.sit], best.line)]);
      if (L.snag && L.snag[best.snag]) say.push(['me', L.snag[best.snag]]);
      if (L.how && L.how[best.how]) say.push(...L.how[best.how](s));
      return { entry: best, lines: say };
    },
  };
}
