// Бесконечные тайны: память, реплики без повтора, возвращение людей, тайна из трёх частей, сломанный факт. Для любой игры.
// Состояние — простой объект, его можно сохранить через JSON.
export const newStory = (seed = 1) => ({ seed, round: 1, said: [], deeds: [], secrets: [], known: {}, met: {} });
// Перемешивание mulberry32: у соседних seed (1, 2, 3…) разные истории уже с первого выбора
const rnd = s => { s.seed = (s.seed + 0x6D2B79F5) >>> 0; let t = s.seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = (s, a) => a.length ? a[Math.floor(rnd(s) * a.length)] : null;

export const nextRound = s => { s.round++; };
export const meet = (s, id) => { s.met[id] = s.round; };
export const remember = (s, deed, who) => { s.deeds.push({ deed, who, round: s.round }); };
export const did = (s, deed, who) => s.deeds.some(d => d.deed === deed && (!who || d.who === who));
export const learn = (s, fact) => { s.known[fact] ??= s.round; };

// lines: [{ id, need?: s => bool }]. Свежих нет — null: молчание лучше повтора
export function say(s, lines) {
  const l = pick(s, lines.filter(l => !s.said.includes(l.id) && (!l.need || l.need(s))));
  if (l) s.said.push(l.id);
  return l;
}
// people: [{ id, roles: [{ id, deed }] }]. Человек возвращается через gap кругов и только из-за поступка игрока
export function comeBack(s, people, gap = 3) {
  const all = people.flatMap(p => p.roles.filter(r => s.met[p.id] && s.round - s.met[p.id] >= gap && did(s, r.deed, p.id) && !s.said.includes('роль:' + p.id + ':' + r.id)).map(r => ({ who: p.id, role: r.id, because: r.deed })));
  const c = pick(s, all);
  if (c) { s.said.push('роль:' + c.who + ':' + c.role); meet(s, c.who); }
  return c;
}
// hidden: [{ id, fits?: (person, deed) => bool }]. Тройка «кто, что скрыл, поступок» не повторяется
export function secret(s, people, hidden) {
  const all = [];
  for (const p of people) if (s.met[p.id]) for (const h of hidden) for (const deed of new Set(s.deeds.map(d => d.deed))) {
    const key = [p.id, h.id, deed].join('|');
    if (!s.secrets.includes(key) && (!h.fits || h.fits(p, deed))) all.push({ key, who: p.id, hid: h.id, deed });
  }
  const c = pick(s, all);
  if (c) s.secrets.push(c.key);
  return c;
}
// facts: [{ was, now }]. Ломается только то, что игрок слышал раньше, чем в этом круге
export function flip(s, facts, gap = 1) {
  const f = pick(s, facts.filter(f => s.known[f.was] && s.round - s.known[f.was] >= gap && !s.known[f.now]));
  if (f) { delete s.known[f.was]; learn(s, f.now); }
  return f;
}
// На сколько кругов хватит свежих реплик
export const stock = (s, lines, perRound) => Math.floor(lines.filter(l => !s.said.includes(l.id)).length / perRound);

// ===== Непредсказуемость =====
// Выбор без повтора последних keep вариантов: вид круга, вид удара, роль. items: строки
export function fresh(s, name, items, keep = 2) {
  const h = (s.last ??= {})[name] ??= [];
  const c = pick(s, items.filter(i => !h.slice(-Math.min(keep, items.length - 1)).includes(i)));
  h.push(c); if (h.length > 20) h.shift();
  return c;
}
// Ответ на загадку: один из нескольких, выбирается один раз. versions: [{ id, not?: ['факт, который его опровергает'] }]
export function truth(s, riddle, versions) {
  const t = (s.truths ??= {});
  if (!t[riddle]) { const c = pick(s, versions.filter(v => !(v.not || []).some(f => s.known[f]))); if (c) t[riddle] = c.id; }
  return t[riddle] ?? null;
}
// Большая перемена через случайный срок от min до max кругов. Вызывать один раз за круг
export function turnDue(s, min = 5, max = 9) {
  s.turnAt ??= s.round + min + Math.floor(rnd(s) * (max - min + 1));
  if (s.round < s.turnAt) return false;
  s.turnAt = s.round + min + Math.floor(rnd(s) * (max - min + 1));
  return true;
}
