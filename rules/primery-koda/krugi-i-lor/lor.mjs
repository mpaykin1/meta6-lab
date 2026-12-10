// ДИАЛОГИ, РАСКРЫВАЮЩИЕ ЛОР — банк разговоров для любой игры. Без библиотек.
// Правило: ../../04-syuzhet-i-scenarii/DIALOGI_RASKRYVAYUT_LOR.md. Проверка: node test-krugi.mjs
//
// Каждая запись банка — маленькая сцена, которая ОБЯЗАТЕЛЬНО что-то раскрывает:
//   { id, at: 'object:бочка' | 'event:засада' | 'quest:3' | 'call:2' | 'booth' | 'death',   — где/когда звучит
//     reveals: ['яд'],          — какие кусочки лора она открывает (минимум один)
//     needs:   ['повар'],       — что игрок уже должен знать (улика раньше ответа)
//     when:    s => bool,       — условие: круг, предатель, флаги поступков, мёртв ли спутник
//     once:    'ever' | 'circle',
//     lines:   s => [['love', '…'], ['me', '…']],
//     diary:   s => 'Строка дневника от первого лица — с вопросом, который тянет дальше?' }
// plan: { secrets: { 'главная тайна': ['улика1', 'улика2', 'улика3'] } } — ответ не раньше трёх улик.
export class LoreTalk {
  constructor(story, bank, plan = { secrets: {} }) {
    this.s = story; this.bank = bank; this.plan = plan;
    const st = story.state; st.known = st.known || []; st.heard = st.heard || {}; st.diary = st.diary || [];
  }
  known(id) { return this.s.state.known.includes(id); }
  // Что сказать в этом месте/событии. null — сказать нечего (лучше молчать, чем повторять пустое).
  trigger(at) {
    const st = this.s.state, circle = st.circle;
    const ok = e => e.at === at && (!e.when || e.when(this.s)) && (e.needs || []).every(n => this.known(n))
      && !(e.once === 'ever' ? st.heard[e.id] : st.heard[e.id] === circle);
    const fresh = e => e.reveals.filter(r => !this.known(r)).length;
    const list = this.bank.filter(ok).sort((a, b) => fresh(b) - fresh(a));
    const e = list[0]; if (!e) return null;
    st.heard[e.id] = e.once === 'ever' ? true : circle;
    for (const r of e.reveals) if (!this.known(r)) st.known.push(r);
    if (e.diary) st.diary.push({ circle, text: e.diary(this.s) });
    return e.lines(this.s);
  }
  // Проверка банка перед сдачей: пустых сцен нет, улики раньше ответов, реплики короткие, говорящих видно.
  static check(bank, plan = { secrets: {} }) {
    const errors = [], ids = new Set();
    for (const e of bank) {
      if (ids.has(e.id)) errors.push(`${e.id}: повтор id`); ids.add(e.id);
      if (!e.reveals || !e.reveals.length) errors.push(`${e.id}: сцена ничего не раскрывает`);
      if (!e.at) errors.push(`${e.id}: нет места/события`);
    }
    for (const [secret, clues] of Object.entries(plan.secrets)) {
      if (clues.length < 3) errors.push(`${secret}: меньше трёх улик`);
      for (const c of clues) if (!bank.some(e => e.reveals.includes(c))) errors.push(`${secret}: улику «${c}» никто не раскрывает`);
      for (const e of bank.filter(x => x.reveals.includes(secret))) if (!clues.every(c => (e.needs || []).includes(c))) errors.push(`${e.id}: ответ «${secret}» звучит раньше улик`);
    }
    return errors;
  }
  // Проверка самих реплик на живом состоянии: длина и что говорят люди, а не служебный голос.
  static checkLines(lines) {
    const errors = [];
    for (const [who, text] of lines) { if (text.length > 150) errors.push(`длинная реплика: ${text.slice(0, 40)}…`); if (/^(иди|езжай|нажми|собери)\b/i.test(text)) errors.push(`служебная реплика: ${text}`); }
    return errors;
  }
}
