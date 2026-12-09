// Пример из Mayhem City (09.12.2026): живой город: память, свидетели и будки, звонки из прошлого, радио, дневник, встречи, плакаты, похороны, финальная поездка, погода.
// Слой-обёртка поверх рабочего кода игры (update, talk, Q, S, ST, G…). В другой игре заменить имена на свои; приёмы универсальные.
// Правило: rules/04-syuzhet-i-scenarii/SYUZHET_ZHIVOY_MIR.md
// ===== Layer 5 (09.12.2026): the living city — memory, boss, witnesses, phone booths, diary, radio, funeral, final ride =====
for (const [k, d] of Object.entries({
  phone: 'M6 2h4l2 5-3 2q2 4 6 6l2-3 5 2v4q0 3-3 3Q4 21 3 5q0-3 3-3z', radio: 'M3 9h18v12H3zM6 4l13 5H8zM6 12v6h7v-6zM17 13.500a2 2 0 1 1 0 .1zM15 18h4v1.500h-4z',
  glass: 'M4 3h16l-7 9v6h4v3H7v-3h4v-6z', fork: 'M5 2h1.500v6h1V2H9v6h1V2h1.500v7q0 2-2.500 2.500V22H7v-10.500Q5 11 5 9zM16 2q4 2 4 9h-2v11h-2z',
  gem: 'M6 3h12l4 6-10 12L2 9zM9 5 6.500 9h3zM15 5l2.500 4h-3zM11 5l-1.500 4h5L13 5z', cross: 'M9 2h6v7h7v6h-7v7H9v-7H2V9h7z',
  book: 'M3 4h7q2 0 2 2v15q0-2-2-2H3zM21 4h-7q-2 0-2 2v15q0-2 2-2h7z', dots: 'M5 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
})) IC[k] = new Path2D(d);
DIFF.forEach((x, i) => { x.n = ['Свежий как огурец', 'Трезвый', 'Уставший', 'Похмелье', 'Трое суток без сна'][i]; });
const STV = () => { for (const [k, v] of [['diary', []], ['ghost', 0], ['bans', {}], ['deaths', {}], ['posters', []], ['news', []], ['bc', 0]]) if (ST[k] == null) ST[k] = JSON.parse(JSON.stringify(v)); return ST; };
Object.assign(S, { places: [], booths: [], ring: null, wit: null, fun: null, fin: null, enc: null, hostEnt: null, hostName: '', bossT: -99, bossQ: null, ringT: 60, encT: 50, postSeen: {}, rained: {}, wantUntil: 0, knownCar: null, knownUntil: 0, dirty: 0, compT: 0 });
const pick7 = (a, k) => a[((ST.bc * 7 + k * 3) % a.length + a.length) % a.length];

// ---------- the hero's diary ----------
function diary(key, text, guess) {
  const D = STV().diary; if (D.some(e => e.k === key && e.c === ST.circle)) return;
  D.push({ k: key, t: text, c: ST.circle, g: guess }); if (D.length > 60) D.shift(); save(); glow(true);
  toast('diary', 'Новая запись в дневнике', 2.5);
}
const WHO_NAME = { boss: () => N('boss'), love: () => N('love'), mech: () => 'Марио', debt: () => N('debt') };
function guessTraitor(key, why) { const g = ['mech', 'boss', 'debt', 'love'][(ST.circle + STV().diary.length) % 4]; diary(key, `${why} Думаю, это ${WHO_NAME[g]()}. Пока это только догадка.`, g); }

// ---------- city places: bar, restaurant, jeweller, pharmacy ----------
const PL = [
  { id: 'bar', n: 'Последний звонок', g: 'бара «Последний звонок»', ic: 'glass', c: '#ff7ab8', host: 'Бармен', cost: 40, hi: ['Как обычно?', 'Двойной. И новости.'] },
  { id: 'rest', n: 'Лагуна', g: 'ресторана «Лагуна»', ic: 'fork', c: '#ffd23a', host: 'Официант', cost: 120, hi: ['Столик на одного?', 'На одного. Как всегда.'] },
  { id: 'gem', n: 'Карат', g: 'ювелирного «Карат»', ic: 'gem', c: '#6cc4ff', host: 'Ювелир', cost: 0, hi: ['Для дамы?', 'Для себя. Просто посмотреть.'] },
  { id: 'drug', n: 'Аптека 24', g: 'аптеки «24»', ic: 'cross', c: '#7dff9a', host: 'Аптекарь', cost: 30, hi: ['Опять вы. Бинты, как обычно?', 'И что-нибудь от снов.'] },
];
const BAN_LINE = { hit: 'Это ты сбил человека у нашего входа. Тебе здесь не нальют даже воды.', kill: 'Ты стрелял у нашей двери. Таких здесь не обслуживают.', blast: 'Это вы тогда устроили фейерверк на парковке? Столик у окна вам не дадим.' };
function genCity() {
  const R0 = R; R = mulberry32(90210); const ok = (s, arr, gap) => s && !World.solid(s.x, s.y) && arr.every(o => dist(o.x, o.y, s.x, s.y) > gap) && dist(s.x, s.y, World.hospital.x, World.hospital.y) > 500;
  for (const p of PL) for (let i = 0; i < 3000; i++) { const s = curbG(); if (ok(s, S.places, 900)) { S.places.push(Object.assign({}, p, { x: s.x, y: s.y, cd: 0 })); break; } }
  for (let i = 0; i < 9000 && S.booths.length < 40; i++) { const s = curbG(); if (ok(s, S.booths, 380) && S.places.every(o => dist(o.x, o.y, s.x, s.y) > 120)) S.booths.push({ x: s.x, y: s.y }); }
  R = R0;
}
const placeNear = (x, y, r = 260) => S.places.find(p => dist(p.x, p.y, x, y) < r);
const banOf = p => STV().bans[p.id];

// ---------- the boss: thousands of cynical remarks out of four pieces ----------
const B_OPEN = ['Слушай, гений.', 'Мне тут шепнули кое-что.', 'Угадай, кто мне сейчас звонил.', 'Я пью кофе, а ты портишь мне аппетит.', 'Знаешь, за что я тебе плачу?', 'Мой человек в полиции говорит…', 'Город маленький, новости быстрые.', 'Ну ты даёшь.', 'Скажи, ты это специально?', 'У меня для тебя две новости, и обе плохие.', 'Только что положил трубку и сразу вспомнил о тебе.', 'Я человек терпеливый. Был.'];
const B_EV = {
  hit: p => `Ты сбил человека прямо у ${p.g}.`, kill: p => `Ты застрелил человека у ${p.g}.`, blast: p => `Ты устроил фейерверк у ${p.g}.`,
  witness: () => 'Какой-то прохожий видел твои художества и бежит к таксофону.', called: () => 'Свидетель дозвонился. Копы знают твою машину.',
  caught: () => 'Свидетель передумал звонить. Видимо, ты умеешь убеждать.', report: () => 'На тебя написали заявление. Тот бедолага, которого ты обчистил, нарисовал копам твой портрет.',
  scars: () => 'Ты выглядишь как человек, которого убивали. Много раз.',
};
const B_INS = ['Ты стреляешь, как моя бабушка вяжет.', 'Даже мой попугай работает тише.', 'Тебя бы в цирк, но там тоже нужны мозги.', 'Я плачу тебе за голову, а ты пользуешься только ногами.', 'С таким талантом в этом городе долго не живут.',
  'Ты как дождь: всегда не вовремя.', 'Удивительно, что ты ещё дышишь.', 'Если бы глупость светилась, ты бы освещал весь порт.', 'Ещё одна такая выходка — будешь возить цветы. На кладбище.', 'Тебя видно с Луны, умник.', 'Даже копы над тобой смеются, а они не смеются никогда.', 'Я видел пьяных моряков аккуратнее тебя.'];
const B_ADV = {
  ban: ['Лечиться теперь ходи в другое место — там тебя запомнили.', 'Обходи это место стороной. Там тебе больше не рады.'],
  witness: ['Догони его, пока он не набрал номер. Будка отмечена.', 'Беги за ним. Звонок — это всегда начало конца.'],
  called: ['Брось эту машину или перекрась у Марио.', 'Пересядь в другую тачку, пока тебя не взяли.'],
  caught: ['Только не убивай его — будет новый свидетель.', 'Запомни: тишина дешевле пули.'],
  report: ['Сиди тихо пару минут: звёзды сейчас растут быстрее.', 'Не свети лицом, пока заявление не остыло.'],
  scars: ['Зайди в бар «Последний звонок», там лечат лучше, чем в больнице.', 'Сбавь обороты. Мёртвые водители мне не нужны.'],
};
const B_PLOT = ['В этом городе все беды начинаются со звонка.', 'Будь осторожен с будками. Они слишком много слышат.', 'Кто-то следит за тобой внимательнее, чем я.', 'Помни, кто вытащил тебя из той красной машины.', 'Я знаю про тебя больше, чем ты сам.', 'Дождь сегодня обещают. Плохая примета.'];
const ME_ANS = ['Понял.', 'Сам знаю.', 'Я работаю, а не позирую.', 'Записываю.', 'Это была не моя идея.', 'Спасибо за поддержку.'];
function bossLine(ev, p) {
  const n = ST.bc++, adv = B_ADV[ev === 'hit' || ev === 'kill' || ev === 'blast' ? 'ban' : ev];
  return [pick7(B_OPEN, n), B_EV[ev](p), pick7(B_INS, n + 1), adv[n % adv.length], n % 4 === 3 ? pick7(B_PLOT, n) : ''].filter(Boolean).join(' ');
}
function bossCall(ev, p) {
  if (TALK.on || S.failOn || S.fin || S.fun || G.time - S.bossT < 25) { S.bossQ = [ev, p]; return; }
  S.bossT = G.time; S.bossQ = null; const l = [['boss', bossLine(ev, p)]]; if (ST.bc % 3 === 0) l.push(['me', pick7(ME_ANS, ST.bc)]); talk(l);
}

// ---------- radio: news about your deeds + always one useful tip, warm lo-fi music ----------
const NEWSQ = [
  () => ST.fl.dead ? 'У больницы застрелена женщина. Полиция ищет чёрный седан.' : 'У больницы перестрелка. Свидетели видели красный спорткар и женщину с пистолетом.',
  () => 'С тротуара пропал ящик. Якудза ищут грузчика в белом фургоне.', () => 'Вчера неизвестный взорвал бочку у склада якудза. Полиция ищет красный спорткар. Дождь до утра.',
  () => 'Полиция потеряла след красной машины. Механики города разводят руками.', () => 'Пассажир такси выпрыгнул на ходу и убежал в сторону участка.',
  () => ST.fl.debt ? 'Бывший врач городской больницы исчез у причала.' : 'В переулке найден бывший врач городской больницы. Полиция молчит.',
  () => ST.fl.water ? 'У причала взорвался фургон. Рыбаки недовольны.' : 'У полицейского участка взорвался фургон. Начальник участка жив и очень зол.',
  () => 'Над портом видели человека на планере. Синоптики разводят руками.', () => ST.fl.love ? 'У склада якудза стрельба. Женщину увезли в сторону причала.' : 'Склад якудза закрыт на ночь. Изнутри слышали женский голос.',
  () => 'Угнана полицейская машина. Из неё пропала одна папка. Только одна.', () => 'Чёрный седан покинул город. Или не покинул.',
];
const DIRS8 = ['востоке', 'юго-востоке', 'юге', 'юго-западе', 'западе', 'северо-западе', 'севере', 'северо-востоке'];
const dirTo = o => DIRS8[(Math.round(Math.atan2(o.y - G.player.y, o.x - G.player.x) / (Math.PI / 4)) + 8) % 8];
const RAINY = q => q === 9 || (q === 3 && traitor() === 'mech') || (q === 8 && traitor() === 'love') || (q === 5 && traitor() === 'debt') || (q === 10 && traitor() === 'boss');
const TIPQ = [
  'У больницы дежурит полиция. Парковка у входа запрещена, ограждения лучше не трогать.', 'Якудза возят товар в белых фургонах. Их водители не любят, когда их вытаскивают за шиворот.',
  'Охрана у склада якудза смотрит на улицу. Со двора к бочкам подходят незамеченными.', 'Красных машин сегодня на дорогах много — среди них легко затеряться.',
  'Пассажиры не любят резких заносов и ударов. Езжайте плавно, если везёте кого-то нервного.', 'Беглецы бегают дворами, но на открытой улице быстро выдыхаются.',
  'Механик Марио хвастается, что его не обогнать на прямой. На поворотах он тормозит.', 'Над городом сильные восходящие потоки — у пожаров планеры поднимаются вверх.',
  'У склада якудза сегодня шумно. Говорят, внутри кого-то держат.', 'Полиция не трогает своих, пока свои не стреляют.', 'Чёрный седан бронирован. Понадобится много пуль или хороший таран.',
];
function radioTip() {
  const t = [], p = G.player;
  if (S.ring) t.push(`На ${dirTo(S.ring.b)} звонит таксофон. Никто не берёт трубку.`);
  if (S.wit && !S.wit.dead) t.push(`Прохожий на ${dirTo(S.wit)} бежит к таксофону. Говорят, хочет что-то сообщить полиции.`);
  if (G.time < S.knownUntil && S.knownCar) t.push('Полиция ищет машину, которую назвал свидетель. Лучше пересесть.');
  if (RAINY(ST.q) || RAINY(ST.q + 1)) t.push('Прогноз: дождь до утра. Старики говорят, в дождь в этом городе врут чаще.');
  const pl = S.places.filter(x => !banOf(x) && x.cost).sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0];
  if (pl && p.hp < 70) t.push(`В ${pl.g.replace(/^(\S+)/, m => ({ бара: 'баре', ресторана: 'ресторане', аптеки: 'аптеке' }[m] || m))} на ${dirTo(pl)} подлечат за $${pl.cost}.`);
  t.push(TIPQ[ST.q] || TIPQ[0]);
  return t[(ST.bc + Math.floor(G.time / 30)) % t.length];
}
function news(t) { const N2 = STV().news; N2.push(t); if (N2.length > 10) N2.shift(); }
const Radio = {
  on: false, i: 0,
  toggle() { this.on = !this.on; $('radioBtn').classList.toggle('on', this.on); Sfx.init(); if (this.on) { this.start(); this.say(); } else this.stop(); },
  say() { const N2 = STV().news, fresh = N2.length && this.i % 2 === 0 ? N2[N2.length - 1 - (this.i / 2 | 0) % N2.length] : radioTip(); this.i++; const r = $('radio'); $('radioT').textContent = fresh; r.hidden = false; r.classList.remove('pop'); void r.offsetWidth; r.classList.add('pop'); clearTimeout(this.h); this.h = setTimeout(() => { r.hidden = true; }, 9000); this.next = performance.now() + 32000; },
  start() {
    const a = Sfx.ctx; if (!a || this.bus) return; Warm.bus();
    const hp = a.createBiquadFilter(), lp = a.createBiquadFilter(), g = this.bus = a.createGain(); hp.type = 'highpass'; hp.frequency.value = 140; lp.type = 'lowpass'; lp.frequency.value = 2300; g.gain.value = 0.0001;
    g.connect(hp); hp.connect(lp); lp.connect(Sfx.master); g.gain.linearRampToValueAtTime(1, a.currentTime + 1.5); this.bar = 0; this.t0 = a.currentTime + 0.2; Warm.crackle(true);
    this.timer = setInterval(() => this.tick(), 200);
  },
  stop() { const a = Sfx.ctx, g = this.bus; if (!g) return; clearInterval(this.timer); this.bus = null; g.gain.linearRampToValueAtTime(0, a.currentTime + 1); setTimeout(() => g.disconnect(), 1500); if (!Elegy.on) Warm.crackle(false); $('radio').hidden = true; },
  tick() { // A minor lo-fi: Am7 – Dm9 – G7 – Cmaj7, soft kick, pentatonic melody
    const a = Sfx.ctx, bar = 3.4; if (!this.bus) return;
    if (this.on && performance.now() > this.next && !TALK.on) this.say();
    while (this.t0 + this.bar * bar < a.currentTime + 1) {
      const t = this.t0 + this.bar * bar, ch = [[57, 60, 64, 67], [50, 57, 60, 64], [55, 59, 62, 65], [48, 55, 59, 64]][this.bar % 4], f = m => 440 * Math.pow(2, (m - 69) / 12);
      ch.forEach((m, i) => Warm.note(t + i * 0.03, f(m), bar * 0.9, 0.045, this.bus)); Warm.note(t, f(ch[0] - 12), bar * 0.5, 0.07, this.bus); Warm.note(t + bar / 2, f(ch[0] - 12), bar * 0.4, 0.05, this.bus);
      for (let k = 0; k < 4; k++) { const o = a.createOscillator(), g2 = a.createGain(), tk = t + k * bar / 4; o.frequency.setValueAtTime(110, tk); o.frequency.exponentialRampToValueAtTime(45, tk + 0.15); g2.gain.setValueAtTime(k % 2 ? 0.03 : 0.09, tk); g2.gain.exponentialRampToValueAtTime(0.0001, tk + 0.2); o.connect(g2); g2.connect(this.bus); o.start(tk); o.stop(tk + 0.25); }
      const pen = [69, 72, 74, 76, 79, 81]; for (let k = 0; k < 4; k++) if (hash(this.bar, k, 3) < 0.55) Warm.note(t + (k + hash(this.bar, k, 5) * 0.5) * bar / 4, f(pen[Math.floor(hash(this.bar, k, 7) * pen.length)]), 0.5, 0.035, this.bus);
      this.bar++;
    }
  },
};

// ---------- phone booths: ghosts of that night ----------
const GHOST = [
  [['voice', 'Мальчик, ты ждёшь папу? Он скоро к тебе приедет. Скажи мне свой адрес — я ему передам.'], ['me', 'Кто это? Алло!'], ['me', 'Этот голос… Я слышал его двадцать лет назад. Или мне кажется.']],
  [['voice', 'Красная машина стоит на Портовой. Ключи в замке. Не смотри назад.'], ['me', 'Красная машина. Всю жизнь — красная машина.']],
  [['voice', 'Не плачь. Папа задерживается. В больнице очень много работы.'], ['me', 'Мама?..'], ['me', 'Нет. Мама тогда сама лежала в больнице. Значит, это был кто-то другой.']],
  [['voice', 'Ты был хорошим мальчиком. Ты сказал правильный адрес.'], ['me', 'Я сказал адрес. Это я сказал адрес…']],
  [['voice', 'Улица Пристаней, девять. Повтори, мальчик. Пристаней, девять.'], ['me', 'Пристани. Там, где я топлю чужие фургоны.']],
  [['voice', 'Того, кто звонил, ты знаешь. Ты разговариваешь с ним каждый день.'], ['me', 'Каждый день… Босс. Марио. Она. Или я сам.']],
  [['voice', 'Твой отец не доехал до больницы. Зато он доехал до кого-то другого.'], ['me', 'Что это значит? Он жив?']],
  [['voice', 'Алло? Папа? Это я. Я жду в машине. Мне тут позвонили…'], ['me', 'Это… мой голос. Я звоню сам себе.']],
];
const GHOST_D = ['В будке звонил телефон. Голос спрашивал адрес — как тогда. Либо я схожу с ума, либо кто-то знает про ту ночь.',
  'Голос в трубке знает про красную машину.', 'Женский голос сказал, что папа задерживается в больнице. Мама в ту ночь лежала там сама. Кто тогда успокаивал меня по телефону?',
  'Мне сказали, что я назвал правильный адрес. Значит, звонивший знал, куда ехал отец.', 'Пристаней, девять. Надо проверить этот адрес. Почему я не делал этого двадцать лет?',
  'Звонивший — кто-то из моих. Тех, с кем я говорю каждый день.', 'Отец доехал до кого-то другого. Может, его не убили? Может, он просто уехал?', 'Я услышал свой детский голос. Призраки звонят мне моим же голосом.'];
function ringStart() {
  const p = G.player, far = x => dist(x.x, x.y, p.x, p.y), b = S.booths.filter(x => far(x) > 220 && far(x) < 950).sort(() => Math.random() - 0.5)[0] || S.booths.filter(x => far(x) > 150).sort((a, c) => far(a) - far(c))[0];
  if (b) { S.ring = { b, t: 45, beep: 0 }; if (!ST.fl.ring1) { ST.fl.ring1 = 1; toast('ring', 'Где-то рядом звонит таксофон. Подойди пешком и сними трубку.', 5); } }
}
function ghostCall() {
  const n = STV().ghost, i = n % GHOST.length, lines = GHOST[i].slice(); ST.ghost++;
  if (n >= GHOST.length) lines.push(['me', 'Опять этот звонок. Я знаю его наизусть. Но каждый раз слышу что-то новое.']);
  talk(lines, () => { if (i === 5) guessTraitor('ghost5', 'Голос в трубке сказал, что звонивший — из моих.'); else if (i === 3) guessTraitor('ghost3', 'Кто-то знал, куда ехал отец.'); else diary('ghost' + i, GHOST_D[i]); });
}

// ---------- witnesses run to a booth ----------
function civKilled(q, src) {
  const k = src.kind === 'car' ? 'hit' : 'kill', pl = placeNear(q.x, q.y);
  if (pl && !banOf(pl)) { STV().bans[pl.id] = { k, q: ST.q }; save(); news(`Хозяин ${pl.g} больше не обслуживает людей босса.`); bossCall(k, pl); diary('ban' + pl.id, `Я натворил дел у ${pl.g}. Теперь меня там запомнили.`); }
  if (S.wit || !S.booths.length || G.time - (S.witT || -99) < 50) return;
  let w = null, wd = 260;
  for (const c of G.peds) { if (c === q || c.dead || c.type !== 'civ' || c.npc || c.inCar) continue; const d = dist(c.x, c.y, q.x, q.y); if (d < wd && hasLOS(c.x, c.y, q.x, q.y)) { wd = d; w = c; } }
  if (!w) return;
  const b = S.booths.map(x => [x, dist(x.x, x.y, w.x, w.y)]).filter(x => x[1] > 140 && x[1] < 1000).sort((a, c) => a[1] - c[1])[0]; if (!b) return;
  const wf = field(b[0].x, b[0].y); if (wf[Math.floor(w.y / T) * MW + Math.floor(w.x / T)] <= 0) return;
  S.witT = G.time; S.wit = w; w.keep = true; w.booth = b[0]; w.field = wf; w.civLogic = dt => { w.moving = false; if (follow(w, w.field, 118, dt)) witCalls(); };
  bossCall('witness');
}
function witCalls() {
  const w = S.wit; if (!w) return; S.wit = null; w.keep = false; w.civLogic = Ped.prototype.civLogic;
  const c = G.player.inCar || S.lastCar; S.knownCar = c; S.knownUntil = G.time + 150; G.heat = Math.max(G.heat, 2); G.lastSeen = G.time;
  news('Свидетель сообщил полиции приметы машины. Патрули предупреждены.'); bossCall('called');
  diary('call' + ST.q, 'Свидетель добежал до будки. Опять чей-то звонок решает мою судьбу — как в ту ночь.');
}

// ---------- characters live without you ----------
const ENC = [
  { id: 'M', ok: () => ST.q >= 1 && ST.q <= 5, where: () => near(curbG, 300, 560), role: 'mech', car: true,
    lines: () => [['mech', 'О, ты. Не смотри так, это не моя машина. Клиент платит втрое, чтобы я не спрашивал, куда он поедет.'], ['me', 'Чёрный седан. Красивый.'], ['mech', 'Красивый. И с двойным дном в багажнике. Забудь, что видел.']],
    d: 'Марио чинил чёрный седан с двойным дном. Клиент платит втрое за молчание. Кто этот клиент?' },
  { id: 'L', ok: () => ST.q >= 1 && ST.q <= 7 && ST.fl.laura && !ST.fl.dead, place: 'gem', role: 'love',
    lines: () => [['love', 'Ты меня видел у ювелира? Забудь.'], ['me', 'Красивое колье.'], ['love', 'Это подарок. Не тебе. И не от него.']],
    d: 'Она выходила из ювелирного с колье. «Не тебе и не от него». От кого тогда?' },
  { id: 'D', ok: () => ST.q >= 1 && ST.q <= 3, place: 'drug', role: 'debt',
    lines: () => [['debt', 'Не смотри на меня так. Я просто покупаю таблетки от бессонницы.'], ['me', 'Плохо спите?'], ['debt', 'С одной ночи. Двадцать лет назад. А ты, кстати, похож на одного мальчика.']],
    d: 'В аптеке старик сказал, что я похож на одного мальчика. Он не спит двадцать лет. С той ночи?' },
];
function encTick(dt) {
  const p = G.player, e = S.enc;
  if (e) {
    if (e.q.dead || dist(p.x, p.y, e.q.x, e.q.y) > 1300) { encEnd(); return; }
    if (!p.air && dist(p.x, p.y, e.q.x, e.q.y) < (p.inCar ? 70 : 52) && (!p.inCar || p.inCar.speed < 60)) { const E = e.e; ST.fl['enc' + E.id] = 1; talk(E.lines(), () => { diary('enc' + E.id, E.d); encEnd(); }); }
    return;
  }
  if ((S.encT -= dt) > 0 || TALK.on || (S.d && S.d.eng)) return; S.encT = 4;
  for (const E of ENC) {
    if (ST.fl['enc' + E.id] || !E.ok()) continue;
    let s; if (E.place) { const pl = S.places.find(x => x.id === E.place); if (!pl || dist(p.x, p.y, pl.x, pl.y) > 700) continue; s = { x: pl.x + 20, y: pl.y + 8 }; } else s = E.where();
    const q = npc(s.x, s.y, E.role); S.ents = S.ents.filter(x => x !== q); q.enc = 1; collideCircle(q, 8);
    S.enc = { q, e: E, car: E.car ? parked('sedan', Object.assign(freeRoad(0, 140, s), {}), [20, 20, 26]) : null }; S.encT = 140; return;
  }
}
function encEnd() { const e = S.enc; if (!e) return; S.enc = null; e.q.keep = false; e.q.dead = true; G.peds = G.peds.filter(x => x !== e.q); if (e.car) e.car.keep = false; }

// ---------- places: visiting ----------
function placeTick(dt) {
  const p = G.player;
  for (const pl of S.places) {
    pl.cd -= dt; const d = dist(p.x, p.y, pl.x, pl.y);
    if (d < 600 && !pl.hostQ) { pl.hostQ = npc(pl.x - 14, pl.y + 10, 'host'); S.ents = S.ents.filter(x => x !== pl.hostQ); collideCircle(pl.hostQ, 8); }
    else if (d > 900 && pl.hostQ) { pl.hostQ.dead = true; G.peds = G.peds.filter(x => x !== pl.hostQ); pl.hostQ = null; }
    if (pl.cd > 0 || p.inCar || p.air || d > 40 || TALK.on) continue;
    pl.cd = 50; S.hostEnt = pl.hostQ; S.hostName = pl.host; const ban = banOf(pl);
    if (ban) { talk([['host', BAN_LINE[ban.k]], ['me', 'Город маленький.']]); continue; }
    if (pl.cost && G.money < pl.cost) { talk([['host', pl.hi[0]], ['me', pl.hi[1]], ['host', `С тебя $${pl.cost}. А, у тебя столько нет. В долг не наливаем.`]]); continue; }
    const extra = [];
    if (pl.id === 'gem') { const g = chance(0.6) ? traitor() : ['mech', 'boss', 'debt', 'love'][ri(0, 3)]; extra.push(['host', `Вчера ${WHO_NAME[g]()} ${g === 'love' || (g === 'boss' && she()) ? 'покупала' : 'покупал'} у меня часы. Наличными. Откуда у людей такие деньги?`]); }
    else extra.push(['host', radioTip()]);
    if (pl.id === 'drug') extra.splice(0, 0, ['host', 'От снов не лечим. Только от боли.']);
    talk([['host', pl.hi[0]], ['me', pl.hi[1]], ...extra], () => {
      if (pl.cost) { G.money -= pl.cost; p.hp = 100; if (pl.id === 'rest') p.armor = Math.max(p.armor, 60); Warm.chime([523.25, 659.25, 783.99], 0.08, 0.06); toast('heal', pl.id === 'rest' ? 'Сыт и цел: здоровье полное, броня +60' : 'Здоровье восстановлено', 3); }
      if (pl.id === 'gem') { const g = extra[0][1].split(' ')[1]; diary('gem' + ST.q, `Ювелир сказал, что ${g} покупал часы за наличные. Если это правда — кто-то получает деньги не от босса.`, Object.keys(WHO_NAME).find(k => WHO_NAME[k]() === g)); }
    });
  }
}

// ---------- posters: the city answers a failure ----------
const POST = {
  missing: { head: 'ПРОПАЛ БЕЗ ВЕСТИ', face: 'debt', me: '«Пропал без вести». Он не пропал. Он просто бегает быстрее меня.', boss: 'Его ищут все, кроме тебя. Хотя нет — ты тоже ищешь. Плохо.',
    d: 'Повсюду листовки с должником. Под фото номер телефона — я видел его на будке у причала. Совпадение?' },
  wanted: { head: 'РАЗЫСКИВАЕТСЯ', face: 'me', me: 'Это я? Нос нарисовали неправильно.', boss: 'Нос как раз правильный. Неправильно, что твоё лицо висит на каждом столбе. Не свети им.',
    d: 'Моё лицо на столбах. Художник у копов хороший — нарисовал меня грустным. Я и правда такой?' },
  witness: { head: 'ИЩЕМ СВИДЕТЕЛЕЙ', face: 'love', me: 'Ищут свидетелей перестрелки у больницы. Свидетель — это я.', boss: 'Ищут того, кто её не уберёг. Это тоже ты.',
    d: 'Её лицо на листовках. Я смотрю на него чаще, чем следовало бы.' },
};
function postersFor(q, at) {
  const type = q === 4 || q === 5 ? 'missing' : q === 0 && !(S.d && S.d.mode) ? 'witness' : 'wanted', P = STV().posters;
  for (let i = 0; i < 4; i++) { const s = near(curbG, 120, 520, at); P.push({ x: s.x, y: s.y, type, c: ST.circle, r: rand(-0.2, 0.2) }); }
  while (P.length > 16) P.shift(); news(type === 'missing' ? 'Полиция ищет пропавшего бывшего врача. Листовки по всему городу.' : 'По городу развешаны портреты подозреваемого. Художник постарался.'); save();
}
function posterTick() {
  const p = G.player; if (TALK.on) return;
  for (const o of STV().posters) {
    if (o.c !== ST.circle || S.postSeen[o.type] || dist(p.x, p.y, o.x, o.y) > 70) continue;
    S.postSeen[o.type] = 1; const t = POST[o.type]; talk([['me', t.me], ['boss', t.boss]], () => diary('post' + o.type, t.d)); return;
  }
}

// ---------- funeral (circles where she dies before the story starts) ----------
function funeral() {
  const p = G.player; if (p.inCar) toggleCar();
  let s = null; for (let i = 0; i < 4000 && !s; i++) { const tx = ri(2, MW - 3), ty = ri(2, MW - 3); if (World.tile(tx, ty) !== TL.GRASS) continue; const x = (tx + 0.5) * T, y = (ty + 0.5) * T, d = dist(x, y, p.x, p.y); if (d > 300 && d < 1600 && !World.solid(x, y)) s = { x, y }; }
  s = s || near(curbG, 300, 900); S.grave = { x: s.x, y: s.y, stones: [...Array(9)].map((_, i) => [rand(-90, 90), rand(-70, 70), rand(-0.15, 0.15)]) };
  p.x = s.x; p.y = s.y + 60; collideCircle(p, 8); G.cam.x = p.x; G.cam.y = p.y; if (S.red) S.red.keep = false; S.red = null; ensureCar();
  const ppl = {}, black = q => { q.shirt = [18, 18, 22]; q.pants = [14, 14, 18]; };
  [['boss', -40, -30], ['mech', 40, -30], ['debt', -50, 20], ['love', 50, 20]].forEach(([r, dx, dy]) => { const q = npc(s.x + dx, s.y + dy, r); black(q); collideCircle(q, 8); ppl[r] = q; });
  S.fun = ppl; const tr = traitor(), dead = ST.fl.deadName || 'Она';
  const L = { boss: ['Она смеялась громче всех в моём доме. Теперь там тихо. Я не люблю тишину.', 'Она была единственной, кто меня не боялся. Я буду скучать по этому каждый день.'],
    mech: ['Она платила за ремонт наличными и всегда оставляла на чай. Странная была женщина.', 'Она однажды привезла мне лекарства для дочки. Ночью. Без звонка. Я ей должен больше, чем деньги.'],
    debt: ['Она навещала меня, когда я был никем. Я так и не сказал ей спасибо.', 'Она единственная знала, что я не виноват в той ночи. Теперь не знает никто.'],
    love: ['Она забирала у меня всё: платья, парней, папину любовь. А теперь забрала и себя.', 'Она заплетала мне косы, когда у нас не было мамы. Я бы отдала за неё всё.'] };
  talk([['', `Кладбище. Хоронят ${ST.fl.deadName || 'её'}.`], ...['boss', 'mech', 'debt', 'love'].map(r => [r, L[r][r === tr ? 1 : 0]]), ['me', 'Я её даже не довёз.'], ['boss', 'Похоронили. Теперь за работу.']], () => {
    for (const q of Object.values(ppl)) { q.dead = true; } G.peds = G.peds.filter(q => !Object.values(ppl).includes(q)); S.fun = null; ST.fl.fun = 1; S.wait = 1.5; save();
    diary('fun', 'Похороны. Каждый сказал о ней по одной фразе. Самую тёплую сказал тот, кому я верю меньше всех. Или мне показалось?');
  });
}

// ---------- final ride: the red car at the hospital ----------
const FIN = {
  A: () => ['debt', [['debt', 'Я знал, что найду тебя здесь. Все возвращаются на это место.'], ['me', 'Вы видели, кто звонил в ту ночь.'], ['debt', 'Видел. Мальчик в красной машине и мужчина в будке напротив. Мужчина держал трубку и смотрел на тебя.'], ['me', 'Кто он?'], ['debt', 'На нём было пальто твоего отца. Лица я не разглядел.'], ['', 'Он уходит. Пальто. Опять это пальто.']]],
  B: () => ['love', [['love', 'Ты всё-таки пришёл. Я двадцать лет хотела тебе сказать.'], ['me', 'Что?'], ['love', 'Твою мать привезли живой. Она умерла через час. Перед смертью она назвала одно имя.'], ['me', 'Какое?'], ['love', 'Я обещала его забыть. И почти забыла. Спроси меня в следующий раз.']]],
  C: () => ['coat', [['coat', 'Красивая машина. Я когда-то тоже в ней сидел.'], ['me', 'Кто вы?'], ['coat', 'Тот, кто дал тебе конфету. Помнишь?'], ['me', 'Вы… мой первый босс.'], ['coat', 'Я был вторым. Первым был тот, кто звонил. Подумай, кому выгодно, чтобы ты всю жизнь возил чужих женщин из больницы.']]],
  D: () => ['boy', [['boy', 'Дядя, вы ждёте папу?'], ['me', '…Да. Давно.'], ['boy', 'Мой тоже скоро приедет. Мне позвонили и спросили адрес. Я сказал.'], ['me', 'Не говори никому адрес! Слышишь?!'], ['', 'Мальчика уже нет. Только телефон в будке напротив звонит и звонит.']]],
};
function finTick(dt) {
  const F = S.fin, p = G.player; if (!F) return; S.wait = 1e9;
  if (F.f === 'go') { mark(F.car, 'car', RED); if (p.inCar === F.car && F.car.speed < 25) { F.f = 'sit'; F.t = 0; Elegy.play(); } return; }
  if (F.f === 'sit') {
    if (p.inCar !== F.car) { F.f = 'go'; Elegy.stop(); return; }
    F.t += dt; S.dim = Math.min(0.45, F.t * 0.08);
    if (F.t > 5 && !F.q) { const [role, lines] = FIN[F.e](), s = near(curbG, 160, 260, F.car); F.q = npc(s.x, s.y, role); if (role === 'boy') F.q.kid = 1; collideCircle(F.q, 8); F.lines = lines; F.q.brain = dt2 => runTo(F.q, F.car, 60, dt2); S.finNpc = F.q; }
    if (F.q && dist(F.q.x, F.q.y, F.car.x, F.car.y) < 50) {
      F.f = 'talk'; F.q.brain = () => {}; talk(F.lines, () => {
        F.q.dead = true; G.peds = G.peds.filter(q => q !== F.q); S.dim = 0; Elegy.stop(); const e = F.e; S.fin = null; S.wait = 0;
        diary('fin' + ST.circle, { A: 'У больницы старик-врач сказал: в будке напротив стоял мужчина в пальто моего отца.', B: 'Медсестра знает имя, которое назвала мама перед смертью. Она не сказала его. Пока.', C: 'Человек в пальто сказал, что был моим вторым боссом. Первым был тот, кто звонил.', D: 'Ко мне подошёл мальчик. Ему тоже позвонили и спросили адрес. Это был я?' }[e]);
        showEnd0(e);
      });
    }
  }
}
let showEnd0 = null;

// ---------- story weather: rain before a betrayal, fog where someone is lost ----------
function storyWeather(ctx) {
  const rain = RAINY(ST.q) && !has('rain') && G.started, fog = (ST.q === 5 || ST.q === 8) && !rain && !has('fog') && G.started, W = G.W, H = G.H;
  if (S.dim) { ctx.fillStyle = `rgba(0,0,0,${S.dim})`; ctx.fillRect(0, 0, W, H); }
  if (fog) { const p = G.player, x = W / 2 + (p.x - G.cam.x) * G.S, y = H / 2 + (p.y - G.cam.y) * G.S, g = ctx.createRadialGradient(x, y, 90 * G.dpr, x, y, Math.hypot(W, H) * 0.62); g.addColorStop(0, 'rgba(196,206,212,.03)'); g.addColorStop(0.55, 'rgba(190,200,208,.4)'); g.addColorStop(1, 'rgba(182,192,200,.7)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (rain) { ctx.fillStyle = 'rgba(20,36,60,.2)'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = 'rgba(190,215,240,.4)'; ctx.lineWidth = 1.3 * G.dpr; ctx.beginPath(); for (let i = 0; i < 70; i++) { const u = (hash(i, 1) + G.time * (1.3 + hash(i, 2) * 0.5)) % 1, X = ((hash(i, 3) * 1.2 - u * 0.12) * W - G.cam.x * G.S * 0.2) % W, xx = X < 0 ? X + W : X, yy = u * H * 1.1; ctx.moveTo(xx, yy); ctx.lineTo(xx - 4 * G.dpr, yy + 20 * G.dpr); } ctx.stroke(); }
  if (G.running() && !TALK.on && S.d) {
    const k = rain ? 'r' : fog ? 'f' : ''; if (k && S.rained[k + ST.circle] !== ST.q) { S.rained[k + ST.circle] = ST.q;
      if (!S.rained['said' + k + ST.circle]) { S.rained['said' + k + ST.circle] = 1; talk(rain ? [['me', 'Опять дождь. В этом городе дождь всегда начинается перед тем, как кто-то врёт.']] : [['me', 'Туман. В тумане я всегда кого-то теряю.']], () => diary('w' + k, rain ? 'Дождь. Я начинаю бояться дождя: каждый раз после него кто-то предаёт.' : 'Туман. В прошлый раз в тумане я потерял человека. Посмотрим, кого сейчас.')); }
    }
  }
}

// ---------- drawing ----------
function drawCity(ctx) {
  for (const b of S.booths) {
    if (!inView(b.x, b.y, 40)) continue; const r = S.ring && S.ring.b === b;
    ctx.save(); ctx.translate(b.x, b.y);
    if (r) { const k = (G.time * 1.4) % 1; ctx.strokeStyle = `rgba(255,210,58,${1 - k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 14 + k * 40, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-8, -6, 20, 20); ctx.fillStyle = '#1d3f6e'; rrect(ctx, -10, -10, 20, 20, 3); ctx.fill();
    ctx.fillStyle = 'rgba(150,210,255,.55)'; ctx.fillRect(-7, -7, 14, 14); ctx.fillStyle = '#d8261c'; ctx.fillRect(-10, -10, 20, 4);
    ctx.save(); ctx.translate(0, 1 + (r ? Math.sin(G.time * 40) * 1.2 : 0)); icon(ctx, 'phone', 0, 0, 10, '#141414'); ctx.restore(); ctx.restore();
  }
  for (const pl of S.places) {
    if (!inView(pl.x, pl.y, 60)) continue; const ban = banOf(pl);
    ctx.save(); ctx.translate(pl.x, pl.y);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#f4efe4' : pl.c; ctx.fillRect(-30 + i * 10, -26, 10, 12); }
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-30, -14, 60, 3);
    const gl = 0.75 + Math.sin(G.time * 3 + pl.x) * 0.15; ctx.fillStyle = '#0c1317'; circle(ctx, 0, -40, 13); ctx.lineWidth = 2.5; ctx.strokeStyle = ban ? '#555' : pl.c; ctx.globalAlpha = ban ? 0.6 : gl; ctx.beginPath(); ctx.arc(0, -40, 13, 0, TAU); ctx.stroke();
    icon(ctx, pl.ic, 0, -40, 15, ban ? '#666' : pl.c); ctx.globalAlpha = 1;
    if (ban) { ctx.strokeStyle = '#d8261c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-9, -49); ctx.lineTo(9, -31); ctx.stroke(); }
    ctx.restore();
  }
  for (const o of STV().posters) {
    if (o.c !== ST.circle || !inView(o.x, o.y, 30)) continue; const t = POST[o.type];
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.r); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-7, -8, 16, 20); ctx.fillStyle = '#f2ead6'; ctx.fillRect(-8, -10, 16, 20);
    ctx.fillStyle = t.face === 'me' ? '#222' : '#b3221c'; ctx.fillRect(-8, -10, 16, 4); const L = t.face === 'me' ? G.player : look(t.face);
    ctx.fillStyle = rgb(L.skin); circle(ctx, 0, 0, 3.6); ctx.fillStyle = rgb(L.hair); ctx.fillRect(-3.6, -3.8, 7.2, 2.4); ctx.fillStyle = '#555'; for (let i = 0; i < 3; i++) ctx.fillRect(-6, 5 + i * 1.6, 12, 0.7);
    ctx.fillStyle = '#c0392b'; circle(ctx, 0, -9.6, 1.1); ctx.restore();
  }
  const g = S.grave; if (g && inView(g.x, g.y, 140)) {
    for (const [dx, dy, r] of g.stones) { ctx.save(); ctx.translate(g.x + dx, g.y + dy); ctx.rotate(r); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-5, -2, 13, 9); ctx.fillStyle = '#8b8f94'; rrect(ctx, -6, -4, 12, 8, 3); ctx.fill(); ctx.fillStyle = '#6e7277'; ctx.fillRect(-4, -1, 8, 1.2); ctx.restore(); }
    ctx.fillStyle = '#4a3324'; ctx.fillRect(g.x - 10, g.y - 18, 20, 36); ctx.fillStyle = '#c9c4b8'; rrect(ctx, g.x - 9, g.y - 30, 18, 10, 3); ctx.fill();
    ctx.fillStyle = '#d6204a'; for (let i = 0; i < 5; i++) circle(ctx, g.x - 6 + i * 3, g.y - 15 + (i % 2) * 2, 1.8);
  }
}
function hudCity(ctx) {
  const d = G.dpr, toS = o => [G.W / 2 + (o.x - G.cam.x) * G.S, G.H / 2 + (o.y - G.cam.y) * G.S];
  const e = S.enc && S.enc.q; if (e && !e.dead && inView(e.x, e.y, 0) && !TALK.on) { const [x, y] = toS(e), b = Math.sin(G.time * 4) * 3 * d; ctx.fillStyle = '#fff'; rrect(ctx, x - 18 * d, y - 52 * d + b, 36 * d, 22 * d, 10 * d); ctx.fill(); icon(ctx, 'dots', x, y - 41 * d + b, 18 * d, '#222'); }
}

// ---------- the update of the living city ----------
function cityTick(dt) {
  const p = G.player; if (!G.started) return;
  if (p.inCar) S.lastCar = p.inCar;
  placeTick(dt); posterTick(); encTick(dt); finTick(dt);
  if (S.ring) {
    const r = S.ring; r.t -= dt; mark(r.b, 'phone', GOLD, true); if ((r.beep -= dt) <= 0) { r.beep = 2.2; const v = clamp(1 - dist(p.x, p.y, r.b.x, r.b.y) / 1300, 0, 1); if (v > 0.05) Warm.chime([783.99, 659.25, 783.99, 659.25], 0.09, 0.05 * v); }
    if (!p.inCar && !p.air && dist(p.x, p.y, r.b.x, r.b.y) < 30 && !TALK.on) { S.ring = null; ghostCall(); }
    else if (r.t <= 0) { S.ring = null; diary('miss' + ST.ghost, 'Где-то звонил таксофон. Я не успел. Может, оно и к лучшему.'); }
  } else if (!TALK.on && !(S.d && S.d.eng) && !S.fin && (S.ringT -= dt) <= 0) { S.ringT = 150; ringStart(); }
  if (S.wit) { const w = S.wit; if (w.dead) { S.wit = null; } else { mark(w, 'run', RED); if (w.booth) mark(w.booth, 'phone', RED, true);
    if (!p.air && dist(p.x, p.y, w.x, w.y) < (p.inCar ? 46 : 30) && (!p.inCar || p.inCar.speed < 140)) { S.wit = null; w.keep = false; w.civLogic = Ped.prototype.civLogic; w.state = 'flee'; w.fleeT = 6; S.witHero = w; talk([['wit', 'Я ничего не видел! Клянусь мамой, ничего!']], () => bossCall('caught')); } } }
  if (S.knownCar && G.time < S.knownUntil && p.inCar === S.knownCar && !S.disg) { G.heat = Math.max(G.heat, 1); G.lastSeen = G.time; }
  if (S.compT && G.time > S.compT) { S.compT = 0; S.wantUntil = G.time + 150; news('Ограбленный прохожий написал заявление. Полиция получила портрет грабителя.'); bossCall('report'); diary('rep' + ST.q, 'На меня написали заявление. Босс узнал раньше меня — у него в полиции свой человек. Интересно, что ещё этот человек рассказывает боссу.'); }
  if (S.bossQ && !TALK.on && G.time - S.bossT > 25) bossCall(...S.bossQ);
  if (S.funPend && !TALK.on && !S.failOn) { S.funPend = false; funeral(); }
  if (S.scarPend && !TALK.on && !S.failOn) { S.scarPend = false; ST.scar = 1; bossCall('scars'); diary('scar' + ST.q, 'Меня убивали трижды на одном задании. Босс говорит, что это видно по лицу. Зеркалам я давно не верю.'); }
}

const DIARYQ = [
  () => ST.fl.dead ? 'Я приехал к трупу. Её последние слова: «я всё знала». Что она знала?' : 'Довёз девушку босса. Стреляет лучше меня и знает больше, чем говорит. Кто-то сообщал бандитам наш маршрут.',
  () => 'Якудза знали про ящик. Кто-то из своих сливает.', () => 'Взорвал бочку у склада. Босс говорит, это письмо. По-моему, это приглашение на войну.',
  () => 'Марио перекрасил машину. Копы знали цвет заранее. Список тех, кто видел машину, очень короткий.',
  () => ST.fl.hosp ? 'Я привёз должника в больницу вместо заброшки. Не знаю зачем. Наверное, из-за той ночи. Он узнал меня.' : 'Должник — бывший врач из той больницы. Он узнал меня. Откуда?',
  () => ST.fl.debt ? 'Я спрятал его у причала. Он обещал рассказать всё, когда я буду готов.' : 'Он больше ничего не скажет. А хотел сказать про ребёнка у телефона.',
  () => 'Таймер шёл быстрее. Кто-то хотел, чтобы я взлетел вместе с фургоном.', () => 'Кто-то пишет мне с телефона босса и спасает мне жизнь.',
  () => ST.fl.love ? 'Я её вытащил. Она медсестра из той ночи. Она помнит моё лицо.' : 'Я поехал в гараж, а она осталась у якудза. Я выбрал работу. Опять.',
  () => { const D = STV().diary.filter(e => e.g && e.c === ST.circle), ok = D.filter(e => e.g === traitor()).length; D.forEach(e => { e.v = e.g === traitor(); }); return `Я прочитал своё дело. ${TRUTH[traitor()]()} Мои догадки: попал ${ok} из ${D.length}.`; },
];

{ // wrappers for layer 5
  const ws = whoName; // names of the new voices are resolved through SPEAK roles below
  Object.assign(SPEAK, { host: () => S.hostEnt, wit: () => S.witHero || S.wit, boss: () => (S.fun && S.fun.boss) || null, mech: () => (S.fun && S.fun.mech) || (S.enc && S.enc.q.role === 'mech' ? S.enc.q : npcOf('mech')), debt: () => (S.fun && S.fun.debt) || (S.enc && S.enc.q.role === 'debt' ? S.enc.q : npcOf('debt')), coat: () => S.finNpc, boy: () => S.finNpc });
  const love5 = SPEAK.love; SPEAK.love = () => (S.fun && S.fun.love) || (S.enc && S.enc.q.role === 'love' ? S.enc.q : null) || (S.fin && S.finNpc && S.finNpc.role === 'love' ? S.finNpc : null) || love5();
  const ds5 = deadStart; deadStart = d => { ST.fl.deadName = ST.cast.love[1]; ds5(d); };
  const init5 = initStory; initStory = () => { init5(); STV(); genCity(); };
  const upd5 = update; update = dt => { upd5(dt); if (!TALK.on && !S.failOn) cityTick(dt); };
  const die5 = Ped.prototype.die; Ped.prototype.die = function (src) {
    const n = G.pickups.length; die5.call(this, src);
    for (let i = n; i < G.pickups.length; i++) if (G.pickups[i].kind === 'money' && this.type === 'civ') G.pickups[i].dirty = 1;
    if (src && src.player && this.type === 'civ' && !this.npc && !this.enc && this !== S.wit) civKilled(this, src);
  };
  const ex5 = explode; explode = (x, y, by, pw, sc) => { ex5(x, y, by, pw, sc); if (by) { const pl = placeNear(x, y, 240); if (pl && !banOf(pl)) { STV().bans[pl.id] = { k: 'blast', q: ST.q }; save(); news(`У ${pl.g} взорвалась машина. Хозяин в ярости.`); bossCall('blast', pl); } } };
  const col5 = collect; collect = pk => { col5(pk); if (pk.dirty) { S.dirty += pk.amount; if (!S.compT && G.time > S.wantUntil) S.compT = G.time + 45; } };
  const heat5 = addHeat; addHeat = v => heat5(v * (G.time < S.wantUntil ? 1.6 : 1));
  const pc5 = paintCar; paintCar = c => { pc5(c); if (c === S.knownCar) S.knownCar = null; };
  const done5 = done; done = n => {
    const q = ST.q; if (q === 0 && S.lau && !ST.fl.dead) ST.fl.limp = S.lau.hp < S.lau.max * 0.7 ? 1 : 0;
    done5(n); news(NEWSQ[q] ? NEWSQ[q]() : ''); if (DIARYQ[q]) diary('q' + q, DIARYQ[q]());
    if (q === 1 || q === 2) guessTraitor('gq' + q, q === 1 ? 'Кто слил якудза ящик?' : 'Кто-то из своих работает на две стороны.');
    if ([0, 2, 4, 5, 7, 8].includes(q)) S.ringT = 18;
    if (q === 0 && ST.fl.dead && !ST.fl.fun) { S.wait = 1e9; S.funPend = true; }
  };
  const nc5 = nextCircle; nextCircle = e => { nc5(e); ST.bans = {}; ST.deaths = {}; S.postSeen = {}; S.rained = {}; };
  showEnd0 = showEnd; showEnd = e => { if (S.fin) return; clearEnts(); S.d = null; S.wait = 1e9; const c = parked('sports', freeRoad(40, 260, World.hospital), [230, 60, 30]); S.ents = S.ents.filter(x => x !== c); S.fin = { e, f: 'go', car: c };
    talk([['', 'Всё кончилось. Осталось одно место, куда я должен вернуться.'], ['me', 'Больница. Красная машина. Как тогда. Сяду и подожду.']]); };
  const sf5 = showFail; showFail = text => { sf5(text); postersFor(ST.q, S.deathAt || G.player); const k = ST.q; STV().deaths[k] = (ST.deaths[k] || 0) + 1; if (ST.deaths[k] === 3) S.scarPend = true; };
  const ped5 = drawPed; drawPed = (ctx, p) => {
    if (p.kid) { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(0.68, 0.68); ctx.translate(-p.x, -p.y); ped5(ctx, p); ctx.restore(); return; }
    ped5(ctx, p);
    if (p === G.player && ST.scar && !p.inCar) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); ctx.strokeStyle = '#f0c0b0'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(3, 1); ctx.stroke(); ctx.restore(); }
  };
  const look5 = look; look = role => role === 'host' ? { shirt: [238, 236, 230], pants: [30, 30, 34], hair: [40, 30, 24], skin: [228, 186, 150] } : role === 'coat' ? { shirt: [62, 52, 44], pants: [30, 28, 26], hair: [120, 112, 104], skin: [222, 182, 150] }
    : role === 'boy' ? { shirt: [200, 40, 34], pants: [40, 50, 90], hair: [70, 44, 26], skin: [240, 200, 170] } : look5(role);
  const bar5 = drawBarrels; drawBarrels = ctx => { drawCity(ctx); bar5(ctx); };
  const hud5 = drawHUD; drawHUD = ctx => { storyWeather(ctx); hud5(ctx); hudCity(ctx); };
  const map5 = drawMinimap; drawMinimap = (ctx, x, y, size) => { map5(ctx, x, y, size); const p = G.player, k = size / 44 / T; for (const pl of S.places) { const mx = x + size / 2 + (pl.x - p.x) * k, my = y + size / 2 + (pl.y - p.y) * k; if (mx < x + 6 * G.dpr || my < y + 6 * G.dpr || mx > x + size - 6 * G.dpr || my > y + size - 6 * G.dpr) continue; ctx.fillStyle = '#000b'; circle(ctx, mx, my, 6 * G.dpr); icon(ctx, pl.ic, mx, my, 9 * G.dpr, banOf(pl) ? '#666' : pl.c); } };
  // the hero's choice: the debtor taken to the hospital instead of the ruin
  const t4 = Q[4].tick; Q[4].tick = (d, dt) => {
    const p = G.player, h = World.hospital;
    if (d.f === 1 && p.inCar && p.inCar.speed < 70 && dist(p.x, p.y, h.x, h.y) < 230) { ST.fl.hosp = 1; ST.fl.early = 0; S.out = { x: p.x, y: p.y }; say('debt', 'Больница?.. Ты привёз меня к этой больнице? Стой! Я тебя знаю. Ты тот мальчик из красной машины!'); done(80); S.wait = 0.05; return; }
    t4(d, dt);
  };
  const rm5 = renderMenu; renderMenu = () => {
    rm5(); const D = STV().diary;
    $('diary').innerHTML = D.length ? D.slice().reverse().map(e => `<p class="di${e.g ? ' guess' : ''}"><i>Круг ${e.c}</i>${esc(e.t)}${e.v === true ? '<b class="ok">✓ Я был прав.</b>' : e.v === false ? '<b class="no">✗ Я ошибся.</b>' : ''}</p>`).join('') : '<p>Пока пусто.</p>';
  };
  $('radioBtn').addEventListener('click', () => Radio.toggle());
  // the lines that grow out of chance meetings and wounds
  const me8 = MORE.find(m => m[0] === 'Это я писала тебе'), f8 = me8[1]; me8[1] = () => [...f8(), ...(ST.fl.limp ? [['love', 'Помнишь ту засаду у больницы? Теперь я танцую только медленные.']] : []), ...(ST.fl.encL ? [['love', 'А колье от ювелира было для того, кто меня отсюда вытащит. Держи. Продашь — купишь нормальный пистолет.']] : [])];
  const me4 = MORE.find(m => m[0] === 'Стой! Я тебя знаю'), f4 = me4[1]; me4[1] = () => [...f4(), ...(ST.fl.encD ? [['debt', 'Мы виделись в аптеке. Я тогда сразу понял, чей ты сын.']] : [])];
  const r10 = REPLY[10]; REPLY[10] = () => [...(ST.fl.encM ? [['me', 'Чёрный седан с двойным дном. Его чинил Марио. Теперь я знаю, для кого.']] : []), ...r10()];
  const r5 = REPLY[5]; REPLY[5] = () => ST.fl.hosp ? [['boss', 'Мой человек видел тебя у больницы с должником. Ты водитель или сиделка?'], ['me', 'Он сам попросил.'], ['boss', 'Мёртвые не просят. Догони.']] : r5();
  const sayL = say; say = (w, t) => { if (w === 'love' && t.startsWith('Это я писала тебе') && ST.fl.encL) pay(300); sayL(w, t); };
}

