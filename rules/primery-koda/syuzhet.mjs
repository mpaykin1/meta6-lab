// СЮЖЕТ ИЗ ОТНОШЕНИЙ — движок заданий и бесконечных кругов для любой игры. Без библиотек.
// Правило: ../04-syuzhet-i-scenarii/SYUZHET_IZ_OTNOSHENIY.md. Три готовые игры на нём: primer-tri-igry.mjs

// Случайность с номером: одинаковый номер даёт одинаковые места, новый круг — новые.
export function random(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Место не ближе min и не дальше max. Не нашлось — условия сами смягчаются, игрок не остаётся без цели.
export function pickPlace(generate, from, min, max) {
  let fallback = null;
  for (let i = 0; i < 2000; i++) {
    if (i % 100 === 99) { min *= 0.8; max *= 1.2; }
    const place = generate();
    if (!place) continue;
    fallback = place;
    const distance = Math.hypot(place.x - from.x, place.y - from.y);
    if (distance >= min && distance <= max) return place;
  }
  return fallback;
}

// plot — всё содержание игры (см. primer-tri-igry.mjs):
//   cast        роли первого круга: { boss, close, witness, helper }
//   names       запас имён для новых людей: { close: [...], witness: [...] }
//   quests      [{ text(s), start(s, d), tick(s, d, dt) }]
//   ending(s)   какой финал получился из поступков: 'A' | 'B' | ...
//   endings     { A: { text(s), boss: роль, которая займёт место главного, или 'hero' } }
//   traitors    кто предатель в круге 1, 2, 3… (по очереди)
//   conditions  что меняется в мире с круга 2
//   lore        куски прошлого героя, по одному за круг
export class Story {
  constructor(plot, world, saved = null) {
    this.plot = plot;
    this.world = world;
    this.state = saved || { circle: 1, quest: 0, flags: {}, cast: { ...plot.cast }, endings: {}, lore: 0 };
    this.data = null;       // память текущего задания
    this.attempt = 0;       // номер попытки: после проигрыша место другое
    this.messages = [];     // тексты для меню ☰
    this.marks = [];        // метки в мире: { x, y, icon, choice }
    this.glow = false;      // сияет ли кнопка ☰
    this.final = null;      // экран финала
    this.onSave = () => {};
  }
  name(role) { return this.state.cast[role]; }
  traitor() { return this.plot.traitors[(this.state.circle - 1) % this.plot.traitors.length]; }
  // Круг 1 чистый, дальше по одному условию, потом по два сразу.
  conditions() {
    const all = this.plot.conditions, n = this.state.circle - 2;
    if (n < 0) return [];
    if (n < all.length) return [all[n]];
    const first = n % all.length, shift = 1 + Math.floor(n / all.length - 1) % (all.length - 1);
    return [all[first], all[(first + shift) % all.length]];
  }
  has(condition) { return this.conditions().includes(condition); }
  // Сложность растёт медленно и имеет потолок.
  hard() { return Math.min(3, Math.floor((this.state.circle - 1) / 2)); }

  say(role, text) { this.messages.push({ role, text }); this.glow = true; }
  openMenu() {
    this.glow = false;
    return { task: this.plot.quests[this.state.quest].text(this), messages: this.messages };
  }
  mark(place, icon, choice = null) { this.marks.push({ x: place.x, y: place.y, icon, choice }); }
  place(min, max, from = this.world.hero) { return pickPlace(() => this.world.freePlace(this.rnd), from, min, max); }

  done() { this.state.quest++; this.data = null; this.attempt = 0; this.onSave(this.state); }
  fail(text) { this.data = null; this.attempt++; if (text) this.say('boss', text); }

  tick(dt) {
    if (this.final) return; // игра ждёт, пока игрок прочитает финал
    this.marks = [];
    const quest = this.plot.quests[this.state.quest];
    if (!this.data) {
      this.rnd = random(this.state.circle * 7919 + this.state.quest * 131 + this.attempt * 17);
      this.data = {};
      quest.start(this, this.data);
      this.say('task', quest.text(this));
    }
    quest.tick(this, this.data, dt);
  }

  // Последнее задание вызывает finish(): финал складывается из поступков и запускает новый круг.
  finish() {
    const s = this.state, key = this.plot.ending(this), ending = this.plot.endings[key];
    const lore = this.plot.lore[s.lore % this.plot.lore.length];
    this.final = { key, text: ending.text(this), traitor: this.name(this.traitor()), lore };
    s.endings[key] = (s.endings[key] || 0) + 1;
    s.lore++;
    const old = { ...s.cast };
    // Кто победил, тот теперь приказывает. Его прежнюю роль занимает новый человек.
    s.cast.boss = ending.boss === 'hero' ? this.plot.heroAsBoss : old[ending.boss];
    for (const role of ['close', 'witness']) {
      const busy = Object.values(s.cast);
      if (ending.boss !== role && !(role === 'witness' && !s.flags.witness)) continue;
      const free = this.plot.names[role].filter(name => !busy.includes(name));
      s.cast[role] = free[s.circle % free.length];
    }
    s.circle++; s.quest = 0; s.flags = {};
    this.data = null; this.attempt = 0; this.messages = [];
    this.onSave(s);
  }
  nextCircle() { this.final = null; } // кнопка «Круг N» на экране финала
}
