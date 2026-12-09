// Пример из Mayhem City (09.12.2026): спутник, засада, смерть-сцена, экран провала со сложностью, круг с погибшим спутником.
// Слой-обёртка поверх рабочего кода игры (update, talk, Q, S, ST, G…). В другой игре заменить имена на свои; приёмы универсальные.
// Правило: rules/04-syuzhet-i-scenarii/SYUZHET_ZHIVOY_MIR.md
// ===== Laura layer (09.12.2026): comic talks, ambush, escort, her death, difficulty =====
// Built only as a layer over working code: old functions are wrapped, not rewritten.
const DIFF = [
  { n: 'Золотая рыбка', foes: 0.5, acc: 0.45, dmg: 0.45, aim: 0.35, cop: 0.72, run: 1.15, car: 1.1, lhp: 1.9, heat: 0.65, pay: 0.7 },
  { n: 'Легко', foes: 0.75, acc: 0.7, dmg: 0.7, aim: 0.6, cop: 0.86, run: 1.07, car: 1.05, lhp: 1.4, heat: 0.85, pay: 0.85 },
  { n: 'Нормально', foes: 1, acc: 1, dmg: 1, aim: 1, cop: 1, run: 1, car: 1, lhp: 1, heat: 1, pay: 1 },
  { n: 'Жёстко', foes: 1.35, acc: 1.35, dmg: 1.3, aim: 1.3, cop: 1.08, run: 0.96, car: 0.97, lhp: 0.8, heat: 1.2, pay: 1.3 },
  { n: 'Безумие', foes: 1.75, acc: 1.75, dmg: 1.65, aim: 1.65, cop: 1.16, run: 0.92, car: 0.94, lhp: 0.6, heat: 1.45, pay: 1.7 },
];
const DK = () => DIFF[clamp(ST.diff ?? 2, 0, 4)];
const DSTAT = [['Сколько врагов', 'foes', 0.5, 1.75], ['Меткость врагов', 'acc', 0.45, 1.75], ['Урон по тебе', 'dmg', 0.45, 1.65], ['Твоя меткость', 'aim', 1.65, 0.35],
  ['Скорость полиции', 'cop', 0.72, 1.16], ['Твоя скорость', 'run', 0.92, 1.15], ['Живучесть напарницы', 'lhp', 0.6, 1.9], ['Розыск растёт', 'heat', 0.65, 1.45], ['Награда', 'pay', 0.7, 1.7]];
Object.assign(S, { foes: [], grds: [], tr: [], lau: null, grd: null, med: null, sht: null, failOn: false });
const deadCircle = () => ST.circle % 3 === 2; // circles 2, 5, 8…: she is already dead when the hero arrives
const hs = (m, f) => (she() ? f : m);

// ---------- comic talk: tap to go on, the world waits ----------
const TALK = { on: false, q: [], ent: null, end: null, t0: 0 };
const npcOf = r => S.ents.find(q => q.role === r && !q.dead && !q.inCar) || null;
const SPEAK = { me: () => G.player, love: () => (S.lau && !S.lau.dead ? S.lau : npcOf('love')), guard: () => S.grd, medic: () => S.med, shoot: () => S.sht, debt: () => npcOf('debt'), mech: () => npcOf('mech') };
function talk(lines, end) {
  if (TALK.on) { TALK.q.push(...lines); const e0 = TALK.end; TALK.end = () => { if (e0) e0(); if (end) end(); }; return; }
  TALK.on = true; TALK.q = lines.slice(); TALK.end = end || null; releaseTouch(); mouse.down = false;
  document.body.classList.add('talk'); $('talk').hidden = false; nextLine();
}
function nextLine() {
  const L = TALK.q.shift();
  if (!L) {
    TALK.on = false; $('talk').hidden = true; if (!S.failOn) document.body.classList.remove('talk');
    for (const k in pressed) delete pressed[k]; for (const k in keys) keys[k] = false; mouse.down = false;
    const e = TALK.end; TALK.end = null; if (e) e(); return;
  }
  const [who, text] = L, b = $('bub'); TALK.t0 = performance.now(); TALK.ent = SPEAK[who] ? SPEAK[who]() : null;
  b.className = 'bub ' + (who || 'cap') + (who && text.includes('!') ? ' shout' : '') + ((who === 'boss' || who === 'anon' || who === 'voice') && !TALK.ent ? ' phone' : '');
  $('bubN').textContent = who ? whoName(who) : ''; $('bubT').textContent = text;
  b.style.setProperty('--rot', rand(-2, 2).toFixed(2) + 'deg'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  if (who) { S.msgs.push({ who, text }); if (S.msgs.length > 14) S.msgs.shift(); }
  Warm.chime([who === 'me' ? 293.66 : who === 'love' ? 440 : 349.23], 0.1, 0.035);
  talkPos();
}
function talkPos() {
  const b = $('bub'), e = TALK.ent, W = innerWidth, H = innerHeight, bw = b.offsetWidth, bh = b.offsetHeight, top = 64;
  let x = W / 2, y = H * 0.17, up = false, tx = -1;
  if (e && !(e.dead && !e.down)) {
    const sx = (G.W / 2 + (e.x - G.cam.x) * G.S) / G.dpr, sy = (G.H / 2 + (e.y - G.cam.y) * G.S) / G.dpr;
    x = sx; y = sy - 34 * G.S / G.dpr - bh / 2 - 20;
    if (y - bh / 2 < top) { y = sy + 30 * G.S / G.dpr + bh / 2 + 20; up = true; }
    tx = sx;
  }
  x = clamp(x, bw / 2 + 10, W - bw / 2 - 10); y = clamp(y, top + bh / 2, H - bh / 2 - 12);
  b.style.left = (x - bw / 2) + 'px'; b.style.top = (y - bh / 2) + 'px'; b.classList.toggle('up', up); b.classList.toggle('notail', tx < 0);
  if (tx >= 0) b.style.setProperty('--tx', clamp(tx - (x - bw / 2), 22, bw - 22) + 'px');
}
function talkTap() { if (TALK.on && !G.paused && performance.now() - TALK.t0 > 260) nextLine(); }

// ---------- sad piano: an elegy written by the music skill (Piano Music Generator, elegy, D minor, 58 bpm, seed 777) ----------
const ELEGY = [0,83,38,54,22,61,50,33,42,40,53,32,63,20,38,44,84,82,38,50,83,10,77,45,94,8,81,41,105,60,50,33,105,8,74,39,115,5,81,43,120,5,77,42,126,40,53,34,125,21,74,44,146,19,38,50,146,18,76,42,167,80,41,56,166,10,81,53,176,8,84,53,187,60,48,37,187,8,77,45,197,5,84,55,202,5,81,50,207,39,53,38,207,21,77,52,228,19,41,53,227,19,79,48,248,80,31,58,248,38,79,55,268,60,50,38,288,39,55,39,288,20,74,51,308,19,31,51,308,8,70,43,318,10,79,49,329,81,33,57,328,82,76,52,349,60,49,40,369,40,52,38,389,20,33,55,410,40,38,62,410,10,77,56,420,8,81,50,431,19,50,38,431,8,74,45,441,5,81,48,446,5,77,46,452,40,34,60,451,20,74,47,472,20,50,38,472,18,77,46,493,82,31,59,492,9,82,58,503,10,82,51,513,61,50,38,513,10,79,47,524,4,82,49,529,5,82,48,534,41,55,36,534,20,79,49,555,20,31,50,555,22,79,45,576,84,33,59,576,11,81,54,586,11,82,48,597,63,49,37,597,6,81,48,602,6,79,45,607,6,81,47,612,6,79,47,618,41,52,39,618,22,81,52,639,20,33,49,639,19,79,46,661,86,38,54,660,41,69,44,682,65,50,35,704,44,53,35,703,39,74,38,725,22,38,47,748,82,34,46,748,10,74,39,759,9,77,36,770,60,50,31,769,42,77,37,790,40,53,32,811,19,34,43,811,11,79,38,821,9,77,37,831,80,33,49,831,10,77,42,841,11,81,39,852,60,48,30,851,41,82,40,872,39,51,30,892,19,33,43,892,11,84,47,902,9,82,44,912,80,34,53,912,38,82,50,933,60,50,34,953,39,53,31,952,9,74,40,963,11,74,37,973,19,34,45,973,11,72,38,983,5,70,36,988,3,74,38,993,81,33,54,993,20,69,42,1014,60,49,34,1013,61,73,37,1034,40,52,31,1054,20,33,43,1075,82,34,52,1074,10,70,41,1085,11,74,36,1096,61,50,33,1095,42,76,37,1116,40,53,33,1137,20,34,44,1136,11,77,38,1147,11,76,38,1157,82,31,50,1157,8,74,43,1167,9,79,40,1178,61,50,32,1178,41,79,40,1199,41,55,33,1220,20,31,44,1219,10,82,41,1230,3,79,39,1235,6,74,36,1241,84,33,50,1240,41,76,44,1262,63,49,33,1283,41,52,30,1282,11,76,40,1293,11,77,36,1304,20,33,43,1303,11,76,35,1314,6,77,35,1319,5,76,34,1325,86,33,44,1325,82,79,40,1347,65,49,29,1368,44,52,28,1390,22,33,41,1413,82,38,55,1413,10,77,47,1423,8,81,43,1434,60,50,35,1434,8,74,39,1444,5,81,45,1449,5,77,43,1455,40,53,37,1455,21,74,46,1475,19,38,48,1475,18,76,44,1496,80,41,58,1495,10,81,53,1506,8,84,51,1516,60,48,37,1516,8,77,46,1526,5,84,54,1531,5,81,48,1537,39,53,36,1536,21,77,50,1557,19,41,52,1556,19,79,47,1577,80,31,57,1576,38,79,54,1597,60,50,37,1617,39,55,37,1617,20,74,51,1638,19,31,52,1637,8,70,44,1647,10,79,51,1658,81,33,61,1657,82,76,54,1678,60,49,40,1698,40,52,38,1719,20,33,53,1739,40,38,59,1739,10,77,55,1749,8,81,50,1760,19,50,37,1760,8,74,45,1770,5,81,50,1775,5,77,47,1781,40,34,58,1780,20,74,49,1801,20,50,38,1801,18,77,49,1822,82,31,61,1822,9,82,60,1832,10,82,51];
const Elegy = {
  on: false,
  play() {
    const a = Sfx.ctx; if (!a || this.on) return; this.on = true;
    const g = this.g = a.createGain(), f = a.createBiquadFilter(), dl = a.createDelay(1), fb = a.createGain(), wet = a.createGain();
    g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.linearRampToValueAtTime(1, a.currentTime + 2.5);
    f.type = 'lowpass'; f.frequency.value = 2600; dl.delayTime.value = 0.31; fb.gain.value = 0.32; wet.gain.value = 0.28;
    g.connect(f); f.connect(Sfx.master); f.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(Sfx.master);
    this.t0 = a.currentTime + 0.2; this.i = 0; this.tick(); this.timer = setInterval(() => this.tick(), 250);
  },
  tick() {
    const a = Sfx.ctx, now = a.currentTime;
    for (;;) {
      if (this.i * 4 >= ELEGY.length) { this.i = 0; this.t0 += 93; }
      const j = this.i * 4, st = this.t0 + ELEGY[j] / 20; if (st > now + 1.2) break;
      if (st >= now - 0.05) this.note(st, ELEGY[j + 1] / 20, ELEGY[j + 2], ELEGY[j + 3] / 99);
      this.i++;
    }
  },
  note(t, dur, pitch, vel) {
    const a = Sfx.ctx, f = 440 * Math.pow(2, (pitch - 69) / 12), g = a.createGain(), h = a.createGain(), o = a.createOscillator(), o2 = a.createOscillator();
    const L = Math.min(5, dur + 1.4), v = 0.2 * vel; o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2; h.gain.value = 0.22;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + L);
    o.connect(g); o2.connect(h); h.connect(g); g.connect(this.g); o.start(t); o2.start(t); o.stop(t + L + 0.05); o2.stop(t + L + 0.05);
  },
  stop() {
    if (!this.on) return; this.on = false; clearInterval(this.timer); const a = Sfx.ctx, g = this.g;
    g.gain.cancelScheduledValues(a.currentTime); g.gain.setValueAtTime(g.gain.value, a.currentTime); g.gain.linearRampToValueAtTime(0, a.currentTime + 1.6); setTimeout(() => g.disconnect(), 6000);
  },
};

// ---------- lines: short, dry, noir; every line tells something about people ----------
const LL = {
  meet: () => [['me', 'Ты девушка босса?'], ['love', `А ты, видимо, ${hs('его', 'её')} новый мальчик на побегушках?`], ['me', `${hs('Он попросил', 'Она попросила')} отвезти тебя домой.`],
    ['love', `Как мило. ${hs('Вспомнил', 'Вспомнила')}, где меня оставил${hs('', 'а')}.`], ['me', 'Машина за углом. Пошли.']],
  ambush: () => [['me', 'Чёрт! Пригнись!'], ['love', 'Дай мне свой второй пистолет.'], ['me', 'Ты серьёзно?!'], ['love', 'Нет, шучу. Просто хочу поправить им макияж. Давай сюда!']],
  escape: () => [['me', 'Ого. Ты отлично стреляешь.'], ['love', 'Милый, когда живёшь с человеком, которого хочет убить полгорода, приходится осваивать дополнительные навыки.'],
    ['me', 'Босс знает?'], ['love', 'Босс слишком много знает о себе и слишком мало обо мне. Заводи машину. Пока копы не приехали.']],
  cops: () => [['love', 'А вот и копы. Как всегда — когда самое интересное уже кончилось.'], ['me', 'Держись крепче.'],
    ['love', `Милый, я держусь за ${hs('этого мужчину', 'эту женщину')} третий год. За ручку двери как-нибудь удержусь.`], ['love', 'Не тормози. Гони к дому босса — он отмечен шляпой.']],
  lore: () => [['me', 'За что тебя положили в больницу?'], ['love', `Отравилась. В ${hs('его', 'её')} любимом ресторане. Повар теперь работает в другом месте — на дне залива.`],
    ['me', 'Думаешь, это был не повар?'], ['love', 'Думаю, кто-то знал, что я буду там в тот вечер. Как кто-то знал, во сколько меня сегодня выпишут.'], ['love', 'В этом городе все беды начинаются с одного телефонного звонка.']],
  carhit: () => [['love', 'Ты водишь так же, как стреляешь?'], ['me', 'Хуже.'], ['love', 'Чудесно. Значит, умрём красиво.']],
  hurt: () => [['love', 'Меня задело.'], ['me', 'Сильно?'], ['love', 'Платье жалко. Остальное заживёт. Наверное.']],
  ff1: () => [['love', 'Ты в кого стреляешь, придурок?!'], ['me', 'Прости! Рука дрогнула!'], ['love', 'Ещё раз дрогнет — я тебе её сломаю.']],
  ff2: () => [['love', 'Опять?! Тебе враги приплачивают или ты просто бездарь?'], ['me', 'Второе.'], ['love', 'Утешил.']],
  arrive: () => [['guard', 'Выходите. Мы прикроем.'], ['love', 'Как трогательно. В прошлый раз вы так же «прикрывали» меня в ресторане.'], ['guard', 'В прошлый раз нам не доплачивали.'], ['love', 'Иди к двери, красавчик. Не оглядывайся.']],
  arrive2: () => [['me', 'Они и тут!'], ['love', 'Конечно. Кто-то сообщает им мой маршрут. Кто знал, куда ты меня везёшь?'], ['me', 'Только босс… и я.'], ['love', 'Вот и я об этом думаю.']],
  ffg: () => [['guard', 'Эй! Свои! Ты ослеп?'], ['me', 'Он выглядел подозрительно.'], ['guard', 'Мы все тут выглядим подозрительно. Стреляй в тех, кто в белых рубашках.']],
  gquit: () => [['guard', 'Двое наших лежат из-за тебя. Сам себя прикрывай.'], ['love', 'Браво. Ты умеешь заводить друзей.']],
  home: () => [['love', 'Дошли. Живая. Почти целая.'], ['me', 'Скажешь боссу, что я был хорош?'], ['love', 'Скажу, что ты не помешал. Для мужчины это высшая похвала.'],
    ['boss', `${N('love')} дома и цела. Неожиданно. Может, из тебя и выйдет толк.`]],
  death: (ff, nearH) => [
    ...(ff ? [['love', 'Ты… в меня… попал?'], ['me', 'Я не хотел! Ты выскочила прямо под выстрел!'], ['love', 'Ну хоть не враги… От них было бы обиднее.']] : []),
    ['me', nearH ? 'Чёрт… Держись! Мы рядом с больницей!' : 'Чёрт… Держись! Я довезу тебя до больницы!'], ['love', 'Забавно… Только выписалась.'],
    ['me', 'Не разговаривай. Я тебя вытащу.'], ['love', 'Не суетись, красавчик. Я знаю, как выглядят смертельные раны.'], ['me', 'Босс меня прикончит…'],
    ['love', 'Ну ты и гад… Я умираю, а ты думаешь о своём начальнике.'], ['me', `Что ${hs('ему', 'ей')} передать?`],
    ['love', `Скажи, что я ${hs('его', 'её')} любила. Хотя ${hs('он этого не заслуживал', 'она этого не заслуживала')}.`], ['me', 'Сама скажешь. Держись!'],
    ['love', 'И ещё… Пистолет у тебя паршивый. Купи себе нормальный.'], ['me', 'Эй… Эй!'], ['', 'Молчание.'], ['me', 'Твою мать…']],
  dead1: () => [['medic', 'Ты от босса? Опоздал минут на пять.'], ['me', 'Что здесь было?'],
    ['medic', `Чёрная машина. Три выстрела. Она успела сказать только: «Передай ${hs('ему', 'ей')} — я всё знала».`], ['me', 'Что знала?'],
    ['medic', 'Я санитар, а не гадалка. Вон они, кстати. Не уехали — любуются своей работой.'], ['', 'Догони чёрную машину и останови её.']],
  shoot: () => [['me', 'Кто вас послал?'], ['shoot', 'Тот… кто знал, во сколько её выпишут.'], ['me', 'Это знали двое.'], ['shoot', 'Вот и думай… кто из двоих… сейчас держит пистолет.'], ['', 'Он больше ничего не скажет.']],
  boss1: sis => [['boss', 'Где она?'], ['me', 'В морге. Повезло — больница рядом.'], ['boss', 'Не смешно.'], ['boss', `Её сестра, ${sis}, займёт её место. Береги её лучше, чем сестру. Работай.`]],
};

// ---------- people of this order ----------
function nearFoe(s, r) {
  let b = null, bd = r;
  for (const q of S.foes) { if (q.dead || q.calm) continue; const d = dist(q.x, q.y, s.x, s.y); if (d < bd && hasLOS(s.x, s.y, q.x, q.y)) { bd = d; b = q; } }
  return b;
}
function allyShot(s, t, acc) {
  const a = Math.atan2(t.y - s.y, t.x - s.x), hit = Math.random() < acc;
  s.ang = a; S.tr.push({ x: s.x + Math.cos(a) * 12, y: s.y + Math.sin(a) * 12, x2: hit ? t.x : t.x + rand(-24, 24), y2: hit ? t.y : t.y + rand(-24, 24), l: 0.09 });
  Sfx.shot('pistol', s.x, s.y); FX.sparks(s.x + Math.cos(a) * 13, s.y + Math.sin(a) * 13, a, 2);
  if (hit) t.damage(16, { player: true, ally: true, x: s.x, y: s.y, kind: 'bullet' });
}
function foe(x, y, d) { const q = gang(x, y, true); q.civLogic = dt => foeLogic(q, dt, d); S.foes.push(q); return q; }
function foeLogic(q, dt, d) {
  const p = G.player; q.moving = false; if (p.dead || G.overT > 0 || q.calm) return;
  if ((q.tgT = (q.tgT || 0) - dt) <= 0) { // pick the closest of the hero, Laura and the guards
    q.tgT = 1.4; let b = p, bd = dist(q.x, q.y, p.x, p.y); const L = S.lau;
    if (L && !L.down && !L.dead && !L.inCar && dist(q.x, q.y, L.x, L.y) * 0.9 < bd) { b = L; bd = dist(q.x, q.y, L.x, L.y) * 0.9; }
    for (const g of S.grds) if (!g.dead && !g.quit && dist(q.x, q.y, g.x, g.y) < bd) { b = g; bd = dist(q.x, q.y, g.x, g.y); }
    q.tg = b;
  }
  let o = q.tg; if (!o || o.dead || o.down || (o !== p && o.inCar)) o = p; if (o === p && p.inCar) o = p.inCar;
  const dd = dist(q.x, q.y, o.x, o.y), a = Math.atan2(o.y - q.y, o.x - q.x);
  q.losT -= dt; if (q.losT <= 0) { q.losT = 0.25; q.los = dd < 600 && hasLOS(q.x, q.y, o.x, o.y); }
  q.ang = a;
  if (dd > (q.los ? 210 : 40) && q.moveDir(a, 105, dt)) { if (!(q.slideT > G.time)) { q.slide = chance(0.5) ? 1 : -1; q.slideT = G.time + 1.5; } q.moveDir(a + q.slide * Math.PI / 2, 85, dt); }
  q.fireCd -= dt;
  if (q.los && dd < 370 && q.fireCd <= 0) {
    const n = G.proj.length; fireWeapon(q, 'pistol', a + rand(-0.17, 0.17) / DK().acc);
    for (let i = n; i < G.proj.length; i++) { G.proj[i].team = 'gang'; G.proj[i].dmg *= 0.32; }
    q.fireCd = rand(1.1, 1.8) / Math.sqrt(DK().acc); if (d) d.shot = G.time;
  }
}
const foesLeft = (o, r = 520) => S.foes.some(q => !q.dead && !q.calm && dist(q.x, q.y, o.x, o.y) < r);
function calmFoes() { for (const q of S.foes) if (!q.dead) { q.calm = true; q.civLogic = Ped.prototype.civLogic; q.state = 'flee'; q.fleeT = 10; } for (const c of G.cars) if (c.ai && c.ai.gang) c.ai.gang = false; }

function laura(x, y, d) {
  const L = S.lau = npc(x, y, 'love'); collideCircle(L, 8);
  L.max = L.hp = Math.round(100 * DK().lhp); L.cd = 1; L.sT = 0;
  L.damage = (a, s) => hurtLaura(d, a, s); L.ignite = s => { if (s && s.player) hurtLaura(d, 25, s); };
  L.brain = dt => lauraBrain(d, L, dt); return L;
}
function lauraBrain(d, L, dt) {
  if (L.down || L.inCar) return;
  const p = G.player, o = d.f === 'meet' ? null : p.inCar || p;
  if (L.armed) { L.cd -= dt; if ((L.sT -= dt) <= 0) { L.sT = 0.3; L.tg = nearFoe(L, 340); } }
  const tg = L.armed && L.tg && !L.tg.dead && !L.tg.calm ? L.tg : null;
  if (o) {
    const dd = dist(L.x, L.y, o.x, o.y);
    if (dd > (p.inCar ? 26 : 46)) runTo(L, o, (dd > 150 ? 205 : 160) * DK().run, dt);
    if (dd > 380 && !inView(L.x, L.y, 20)) { L.x = o.x - 18; L.y = o.y + 18; collideCircle(L, 8); }
  }
  if (tg) { L.ang = Math.atan2(tg.y - L.y, tg.x - L.x); if (L.cd <= 0) { allyShot(L, tg, 0.55); L.cd = rand(0.55, 0.85); } }
  else if (!L.moving) L.ang += angDiff(L.ang, Math.atan2(p.y - L.y, p.x - L.x)) * Math.min(1, dt * 4);
}
function hurtLaura(d, a, s) {
  const L = S.lau; if (!L || L.down || L.dead || TALK.on || S.failOn || d.f === 'meet' || d.f === 'home') return;
  if (s && s.ally) return;
  const ff = !!(s && s.player);
  L.hp -= a * (ff ? 1 : DK().dmg); L.hitT = 0.12; FX.blood(L.x, L.y, 4, s ? Math.atan2(L.y - s.y, L.x - s.x) : undefined);
  if (L.hp <= 0) return lauraDown(d, ff);
  if (ff) { d.ff = (d.ff || 0) + 1; if (d.ff === 1) talk(LL.ff1()); else if (d.ff === 4) talk(LL.ff2()); }
  else if (!d.hurt && L.hp < L.max * 0.55) { d.hurt = 1; talk(LL.hurt()); }
}
function lauraDown(d, ff) {
  const L = S.lau, p = G.player; if (!L || L.down) return;
  L.hp = 0; L.down = true; L.armed = false; L.weapon = null; L.brain = null; L.moving = false; L.lieA = rand(0, TAU);
  if (S.pass === L) { S.pass = null; L.inCar = null; if (p.inCar) { const e = exitPos(p.inCar, 1); L.x = e[0]; L.y = e[1]; } }
  if (p.inCar && !p.inCar.dead) { p.inCar.vx = p.inCar.vy = p.inCar.av = 0; toggleCar(); }
  if (!p.air && dist(p.x, p.y, L.x, L.y) < 260) { const a = Math.atan2(p.y - L.y, p.x - L.x); p.x = L.x + Math.cos(a) * 20; p.y = L.y + Math.sin(a) * 20; collideCircle(p, 8); p.ang = a + Math.PI; }
  FX.bloodPool(L.x, L.y); d.f = 'dead'; calmFoes(); G.heat = 0; S.marks = []; S.gauge = null;
  Elegy.play();
  talk(LL.death(ff, dist(L.x, L.y, World.hospital.x, World.hospital.y) < 900), () => {
    L.dead = true; L.down = false; FX.decal({ k: 'corpse', x: L.x, y: L.y, ang: L.lieA, shirt: L.shirt, pants: L.pants, skin: L.skin, hair: L.hair });
    showFail();
  });
}
function guard(x, y, d) {
  const g = npc(x, y, 'guard'); collideCircle(g, 8); g.weapon = 'pistol'; g.tie = 1; g.hp = 70; g.cd = rand(0.3, 1); g.sT = 0;
  g.damage = (a, s) => {
    if (g.dead || TALK.on || (s && s.ally)) return;
    const ff = !!(s && s.player); g.hp -= a * (ff ? 1 : DK().dmg * 0.8); g.hitT = 0.12; FX.blood(g.x, g.y, 4);
    if (ff && !d.gff) { d.gff = 1; S.grd = g; talk(LL.ffg()); }
    if (g.hp <= 0) {
      Ped.prototype.die.call(g, s);
      if (ff) { d.gk = (d.gk || 0) + 1; G.money = Math.max(0, G.money - 150); message('-$150', '#ff5a3c', 2); if (d.gk === 2) { S.grd = S.grds.find(x => !x.dead) || g; talk(LL.gquit(), () => { for (const x of S.grds) if (!x.dead) { x.quit = true; x.civLogic = Ped.prototype.civLogic; x.state = 'flee'; x.fleeT = 12; } }); } }
    }
  };
  g.brain = dt => {
    g.cd -= dt; if ((g.sT -= dt) <= 0) { g.sT = 0.3; g.tg = nearFoe(g, 380); }
    if (g.tg && !g.tg.dead && !g.tg.calm) { g.ang = Math.atan2(g.tg.y - g.y, g.tg.x - g.x); if (g.cd <= 0) { allyShot(g, g.tg, 0.38); g.cd = rand(0.7, 1.2); } }
    else g.ang += angDiff(g.ang, Math.atan2(G.player.y - g.y, G.player.x - g.x)) * Math.min(1, dt * 3);
  };
  S.grds.push(g); return g;
}
const spots = (n, o, a, b) => { const r = []; for (let i = 0; i < n; i++) r.push(near(curbG, a, b, o)); return r; };
const nFoes = base => Math.max(1, Math.round((base + hard()) * DK().foes));

// ---------- the order itself ----------
const LQ = {
  ic: 'heart',
  t: () => order(`Забери ${N('love', 1)} из больницы и привези ко мне домой. Целой. Это не просьба.`),
  start(d) {
    const h = World.hospital, p = G.player; d.t = 0; d.f = 'meet';
    if (!p.air && dist(p.x, p.y, h.x, h.y) < 2200) { // the hospital is about a minute's drive away
      const c = p.inCar;
      if (c) { const s = freeRoad(2600, 3500, h); c.x = p.x = s.x; c.y = p.y = s.y; c.angle = s.dir * Math.PI / 2; c.vx = c.vy = c.av = 0; p.ang = c.angle; }
      else { const s = near(curbG, 2600, 3500, h); p.x = s.x; p.y = s.y; collideCircle(p, 8); if (S.red) S.red.keep = false; S.red = null; ensureCar(); }
      G.cam.x = p.x; G.cam.y = p.y; computeView();
    }
    if (deadCircle() && !ST.fl.dead) return deadStart(d);
    laura(h.x + 24, h.y - 12, d);
    G.cars = G.cars.filter(c => c.driver || c.keep || dist(c.x, c.y, h.x, h.y) > 215 || inView(c.x, c.y, 0) && G.started && G.time > 2);
    d.car = parked('sports', near(() => { const s = roadG(); return !hasLOS(s.x, s.y, h.x, h.y) && !G.cars.some(c => Math.abs(c.x - s.x) < 80 && Math.abs(c.y - s.y) < 80) ? s : null; }, 260, 560, h), [230, 60, 30]);
    fence(h.x + 24, h.y - 12, d);
    d.home = near(curbG, 1600, 2700, h);
  },
  tick(d, dt) { if (d.mode === 'dead') return deadTick(d, dt); lauraTick(d, dt); },
};
function board(d, L) { const p = G.player; if (p.inCar && !L.down && dist(L.x, L.y, p.inCar.x, p.inCar.y) < 62 && p.inCar.speed < 90) { S.pass = L; L.inCar = p; d.cc = null; } }
function lauraTick(d, dt) {
  const p = G.player, L = S.lau; d.t += dt;
  if (!L || L.down || L.dead || d.f === 'dead') return;
  if (d.f !== 'meet') S.gauge = { who: 'love', f: clamp(L.hp / L.max, 0, 1), c: L.hp < L.max * 0.4 ? RED : PINK };
  if (S.pass === L) {
    if (!p.inCar && !p.air) { S.pass = null; L.inCar = null; L.brain = t => lauraBrain(d, L, t); }
    else if (p.inCar) { const c = p.inCar; if (d.cc !== c) { d.cc = c; d.chp = c.hp; } if (c.hp < d.chp) { hurtLaura(d, (d.chp - c.hp) * 0.09, null); d.chp = c.hp; } if (c.dead && !L.down) return lauraDown(d, false); }
  }
  if (L.down) return;
  const inCar = S.pass === L;
  if (inCar && (d.f === 'walk' || d.f === 'fight' || d.f === 'drive')) mark(d.home, 'hat'); // she is in: the heart goes out, the hat leads home
  else if (!inCar && d.f !== 'meet' && d.f !== 'door') { board(d, L); if (!p.inCar) { if (usable(d.car)) mark(d.car, 'car', BLUE); } else mark(L, 'heart', PINK); }
  if (d.f === 'walk' && S.pass === L) d.p0 = { x: -1e5, y: -1e5 }; // got in before the ambush: it starts now
  switch (d.f) {
    case 'meet':
      mark(L, 'heart', PINK);
      if (p.inCar) d.lastCar = p.inCar;
      if (p.inCar && dist(p.x, p.y, L.x, L.y) < 330) toast('park', 'Возле больницы парковка запрещена. Не привлекай внимание копов. Оставь машину за углом и подойди к ней пешком.');
      else if (d.t > 0.8 && !p.inCar && !p.air && dist(p.x, p.y, L.x, L.y) < 95) {
        const c = d.lastCar, seen = c && !c.dead && G.cars.includes(c) && dist(c.x, c.y, L.x, L.y) < 300 && hasLOS(c.x, c.y, L.x, L.y);
        if (seen) toast('seen', 'Твою машину видно от больницы. Отгони её за угол, чтобы её не было видно, и вернись пешком.');
        else { d.f = 'walk'; d.t = 0; d.p0 = { x: p.x, y: p.y }; talk(LL.meet()); }
      }
      break;
    case 'walk':
      if (d.t > 3.2 || dist(p.x, p.y, d.p0.x, d.p0.y) > 120) {
        d.f = 'fight'; d.at = G.time; d.shot = 0;
        for (const s of spots(nFoes(3), p, 190, 330)) foe(s.x, s.y, d);
        if ((ST.diff ?? 2) >= 2) gcar(freeRoad(500, 850));
      }
      break;
    case 'fight':
      if (!d.saidB && ((d.shot && G.time - d.shot > 0.12) || G.time - d.at > 1.7)) { d.saidB = 1; talk(LL.ambush(), () => { L.armed = true; L.weapon = 'pistol'; }); }
      if (d.saidB && !TALK.on && !foesLeft(p) && (inCar || (usable(d.car) && dist(p.x, p.y, d.car.x, d.car.y) < 80 && dist(L.x, L.y, d.car.x, d.car.y) < 90))) {
        d.f = 'drive'; d.dt0 = d.t; L.armed = true; L.weapon = 'pistol';
        talk(LL.escape(), () => { ambushCops(2); if ((ST.diff ?? 2) >= 1) gcar(freeRoad(600, 950)); });
      }
      break;
    case 'drive':
      if (!inCar) break;
      if (!d.e1 && G.cars.some(c => c.kind === 'police' && c.ai && c.ai.mode === 'chase' && dist(c.x, c.y, p.x, p.y) < 480)) { d.e1 = 1; talk(LL.cops()); }
      else if (!d.e2 && d.t - d.dt0 > 16) { d.e2 = 1; talk(LL.lore()); }
      else if (!d.e3 && p.inCar && p.inCar.hp < p.inCar.t.hp * 0.45) { d.e3 = 1; talk(LL.carhit()); }
      if (p.inCar && at(d.home, 150, 75)) {
        d.f = 'door'; G.heat = 0; d.door = near(curbG, 120, 240, d.home);
        const n = clamp(Math.round(3 / DK().foes), 1, 4); for (let i = 0; i < n; i++) guard(d.door.x + (i - (n - 1) / 2) * 30, d.door.y + 16, d);
        S.grd = S.grds[0];
        talk(LL.arrive(), () => { d.at = G.time; d.shot = 0; for (const s of spots(nFoes(2), d.door, 260, 400)) foe(s.x, s.y, d); if ((ST.diff ?? 2) >= 1) gcar(freeRoad(450, 800, d.door)); });
      }
      break;
    case 'door':
      mark(d.door, 'hat');
      if (inCar) break;
      if (!d.saidA2 && d.shot > d.at) { d.saidA2 = 1; talk(LL.arrive2()); }
      if (!p.inCar && !p.air && dist(p.x, p.y, d.door.x, d.door.y) < 60 && dist(L.x, L.y, d.door.x, d.door.y) < 80) {
        d.f = 'home'; calmFoes();
        talk(LL.home(), () => { L.dead = true; G.peds = G.peds.filter(q => q !== L); ST.fl.laura = 1; done(350); });
      }
      break;
  }
}

// ---------- the circle where she is already dead ----------
function deadStart(d) {
  const h = World.hospital; d.mode = 'dead'; d.f = 'come';
  const L = S.lau = npc(h.x + 30, h.y + 6, 'love'); L.down = true; L.lieA = 2.4; L.brain = () => {}; FX.bloodPool(L.x, L.y);
  S.med = npc(h.x - 26, h.y + 30, 'medic');
  d.c = gcar(freeRoad(260, 460, h), 'sedan', false); d.c.ai.cruise = 0; d.c.hp = Math.round((240 + hard() * 50) * DK().foes); d.hp = d.c.hp;
}
function deadTick(d, dt) {
  const p = G.player, h = World.hospital; d.t += dt;
  if (d.f === 'come') {
    mark(S.lau, 'heart', PINK);
    if (d.t > 0.8 && !p.air && dist(p.x, p.y, h.x, h.y) < 230) { d.f = 'chase'; talk(LL.dead1(), () => { if (d.c.ai) { d.c.ai.cruise = 245 * DK().cop; d.c.ai.panicT = 1; } }); }
  } else if (d.f === 'chase') {
    const c = d.c;
    if (c.ai && dist(c.x, c.y, p.x, p.y) < 420) c.ai.panicT = 0.4;
    mark(c, 'run', RED); S.gauge = { ic: 'run', f: clamp(c.hp / d.hp, 0, 1), c: RED };
    if (c.dead || c.driver !== 'ai' || !G.cars.includes(c)) {
      d.f = 'shooter'; let s = { x: c.x, y: c.y }; const e = !c.dead && G.cars.includes(c) ? exitPos(c, 1) : null; if (e) s = { x: e[0], y: e[1] }; if (World.solid(s.x, s.y)) s = near(curbG, 20, 200, s);
      S.sht = npc(s.x, s.y, 'shoot'); S.sht.down = true; S.sht.lieA = rand(0, TAU);
    }
  } else if (d.f === 'shooter') {
    const q = S.sht; mark(q, 'run', RED);
    if (!p.air && dist(p.x, p.y, q.x, q.y) < (p.inCar ? 90 : 60)) {
      d.f = 'talk'; const w = WOMEN.filter(x => x[0] !== ST.cast.love[0] && x[0] !== ST.cast.boss[0]), sis = w[ST.circle % w.length];
      talk([...LL.shoot(), ...LL.boss1(sis[0])], () => { q.down = false; q.dead = true; FX.decal({ k: 'corpse', x: q.x, y: q.y, ang: q.lieA, shirt: q.shirt, pants: q.pants, skin: q.skin, hair: q.hair }); ST.fl.dead = 1; ST.cast.love = sis; done(300); });
    }
  }
}

// ---------- failure screen + difficulty slider ----------
function showFail() {
  S.failOn = true; document.body.classList.add('talk'); releaseTouch();
  $('failT').textContent = 'Ты угробил любовницу босса, кретин. Понизь уровень сложности, пока тебе не поручили охранять золотую рыбку.';
  diffUI($('failD')); $('fail').hidden = false; Warm.chime([146.83, 174.61, 220], 0.18, 0.07);
}
function diffUI(el) {
  if (!el.firstChild) {
    el.innerHTML = `<div class="dn"></div><input type="range" min="0" max="4" step="1" aria-label="Сложность"><div class="db">${DSTAT.map(s => `<span>${s[0]}</span><i><b></b></i>`).join('')}</div>`;
    el.querySelector('input').addEventListener('input', e => { ST.diff = +e.target.value; save(); diffUI(el); });
  }
  const v = clamp(ST.diff ?? 2, 0, 4), k = DIFF[v]; el.querySelector('input').value = v; el.querySelector('.dn').textContent = k.n; el.dataset.v = v;
  el.querySelectorAll('.db b').forEach((b, i) => { const [, key, lo, hi] = DSTAT[i]; b.style.width = Math.round(clamp((k[key] - lo) / (hi - lo), 0.06, 1) * 100) + '%'; });
}
function again() {
  $('fail').hidden = true; S.failOn = false; document.body.classList.remove('talk'); Elegy.stop();
  const p = G.player, h = World.hospital; if (p.inCar) toggleCar();
  p.air = null; p.dead = false; p.hp = 100; p.burnT = 0; p.x = h.x; p.y = h.y; G.cam.x = p.x; G.cam.y = p.y; G.heat = 0;
  for (const c of G.cars) if (c.ai && c.ai.mode === 'chase') { c.ai.mode = 'traffic'; c.ai.cruise = rand(170, 240); }
  fail(); S.wait = 0.6; for (const k in pressed) delete pressed[k];
}

{ // wrappers: new layer over working functions
  Q[0] = LQ;
  const ce0 = clearEnts; clearEnts = () => { ce0(); S.foes = []; S.grds = []; S.lau = S.grd = S.med = S.sht = null; };
  const upd1 = update; update = dt => { if (TALK.on || S.failOn) return; upd1(dt); for (const t of S.tr) t.l -= dt; if (S.tr.length) S.tr = S.tr.filter(t => t.l > 0); };
  const hud1 = drawHUD; drawHUD = ctx => { hud1(ctx); if (TALK.on) talkPos(); };
  const bar1 = drawBarrels; drawBarrels = ctx => {
    bar1(ctx); if (!S.tr.length) return;
    ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 2;
    for (const t of S.tr) { ctx.strokeStyle = `rgba(255,230,160,${t.l * 9})`; ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(t.x2, t.y2); ctx.stroke(); ctx.fillStyle = `rgba(255,200,90,${t.l * 7})`; circle(ctx, t.x, t.y, 5); }
    ctx.globalCompositeOperation = 'source-over';
  };
  const ped1 = drawPed; drawPed = (ctx, p) => {
    if (p.down) { // lying on the asphalt
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.lieA);
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ellipse(ctx, 2, 3, 16, 8);
      ctx.fillStyle = rgb(p.pants, 0.85); ellipse(ctx, -10, -2.6, 6.5, 2.6); ellipse(ctx, -10, 2.6, 6.5, 2.6);
      ctx.fillStyle = rgb(p.skin); ellipse(ctx, 1, -8.5, 4, 2); ellipse(ctx, 3, 8, 4, 2);
      ctx.fillStyle = rgb(p.shirt); ellipse(ctx, 0, 0, 7, 6);
      ctx.fillStyle = rgb(p.skin); circle(ctx, 9, 0, 4.2);
      ctx.fillStyle = rgb(p.hair); ellipse(ctx, p.role === 'love' ? 12 : 10.5, 0, p.role === 'love' ? 6 : 3.6, p.role === 'love' ? 6.5 : 4.4);
      ctx.restore(); return;
    }
    ped1(ctx, p);
    if (p.tie) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); ctx.fillStyle = '#c8151c'; ctx.fillRect(1, -1.2, 6, 2.4); ctx.restore(); }
  };
  const look1 = look; look = role => role === 'medic' ? { shirt: [232, 240, 240], pants: [214, 226, 230], hair: [70, 52, 36], skin: [232, 192, 160] }
    : role === 'shoot' ? { shirt: [235, 235, 235], pants: [20, 20, 24], hair: [16, 14, 14], skin: [224, 180, 150] } : look1(role);
  // difficulty touches every system it names
  const ph1 = playerHurt; playerHurt = (amt, src) => ph1(amt * DK().dmg, src);
  const fire2 = fireWeapon; fireWeapon = (sh, wk, a) => {
    const n = G.proj.length; fire2(sh, wk, a); if (sh !== G.player) return; const k = DK().aim; if (k === 1) return;
    for (let i = n; i < G.proj.length; i++) { const b = G.proj[i], sp = Math.hypot(b.vx, b.vy), na = a + angDiff(a, Math.atan2(b.vy, b.vx)) * k; b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
  };
  const heat1 = addHeat; addHeat = v => heat1(v * DK().heat);
  const ai1 = aiDrive; aiDrive = (car, dt) => { const inp = ai1(car, dt); if (car.driver === 'cop' && car.speed > car.t.max * DK().cop) inp.throttle = Math.min(inp.throttle, 0); return inp; };
  pay = n => reward(G.player.x, G.player.y, Math.round(n * DK().pay));
  const rm1 = renderMenu; renderMenu = () => { rm1(); diffUI($('diffM')); };
  $('talk').addEventListener('pointerup', e => { e.preventDefault(); e.stopPropagation(); talkTap(); });
  addEventListener('keydown', e => { if ((TALK.on || S.failOn) && !G.paused && ['Space', 'Enter', 'KeyF', 'NumpadEnter', 'KeyX'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (TALK.on && !e.repeat) talkTap(); } }, true);
  $('again').addEventListener('click', () => again());
}

