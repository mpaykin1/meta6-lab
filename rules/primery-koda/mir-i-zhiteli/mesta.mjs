// МЕСТА С УСЛУГАМИ: бар/лекарь/лавка/ювелир лечат и продают за деньги; хозяин ПОМНИТ злодейство рядом и не пускает (бан), прощает за плату или со временем.
// Правило: ../../02-igrovye-mekhaniki/MIR_I_ZHITELI.md §6. Проверка: node test-mir.mjs. Город: бар/аптека; фэнтези: таверна/травница; космос: медотсек/торговец.
export const SERVICES = {
  heal: (hero, s) => { const need = hero.hpMax - hero.hp; if (need <= 0) return null; hero.hp = hero.hpMax; return { cost: Math.ceil(s.price * need / hero.hpMax) }; },
  armor: (hero, s) => hero.armor >= 100 ? null : (hero.armor = 100, { cost: s.price }),
  sell: (hero, s) => { const n = hero.loot | 0; if (!n) return null; hero.loot = 0; return { cost: -n * s.price }; }, // отрицательная цена — герою платят
  rumor: (hero, s, ctx) => ({ cost: s.price, line: ctx.rumor ? ctx.rumor() : null }),                               // слух о сюжете (лор)
};
// places: [{id,x,y,name,kind,service,price}], memory: сохраняемый объект {bans:{id:{until,why}}, visits:{id:n}}
export function createPlaces(places, memory = { bans: {}, visits: {} }, { near = 240, banTime = 300, forgivePrice = 3 } = {}) {
  const P = { list: places, mem: memory, near };
  P.placeNear = (x, y, r = near) => { let best = null, bd = r; for (const p of places) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } } return best; };
  P.banned = (p, now) => { const b = memory.bans[p.id]; if (b && now >= b.until) { delete memory.bans[p.id]; return null; } return b || null; };
  // злодейство рядом (убийство, удар, взрыв): хозяин видел — бан; возвращает место для новости/звонка
  P.crime = (x, y, why, now) => { const p = P.placeNear(x, y); if (!p) return null; memory.bans[p.id] = { until: now + banTime, why }; return p; };
  // визит: бан → отказ (можно откупиться), нет денег → отказ, иначе услуга
  P.use = (p, hero, now, ctx = {}) => {
    const b = P.banned(p, now);
    if (b) return { ok: false, reason: 'banned', why: b.why, forgive: p.price * forgivePrice };
    const fn = SERVICES[p.service]; if (!fn) return { ok: false, reason: 'closed' };
    const before = { hp: hero.hp, armor: hero.armor, loot: hero.loot };
    const r = fn(hero, p, ctx); if (!r) return { ok: false, reason: 'notNeeded' };
    if (r.cost > hero.money) { Object.assign(hero, before); return { ok: false, reason: 'noMoney', need: r.cost }; }
    hero.money -= r.cost; memory.visits[p.id] = (memory.visits[p.id] || 0) + 1;
    return { ok: true, cost: r.cost, regular: memory.visits[p.id] >= 3, line: r.line };   // завсегдатай — повод для особой реплики/скидки
  };
  P.forgive = (p, hero) => { const price = p.price * forgivePrice; if (hero.money < price) return false; hero.money -= price; delete memory.bans[p.id]; return true; };
  // новость для радио/глашатая: мир пересказывает поступок у места
  P.news = (p, why) => `${p.name}: ${why === 'blast' ? 'взрыв у входа' : why === 'kill' ? 'убийство на пороге' : 'драка у дверей'}. Хозяин закрыл двери для виновника.`;
  return P;
}
