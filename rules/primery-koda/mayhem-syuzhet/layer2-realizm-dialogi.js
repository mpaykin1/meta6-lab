// Пример из Mayhem City (09.12.2026): реализм мира (забор, предупреждения-облачка, дыры в крыле), диалог на каждом повороте.
// Слой-обёртка поверх рабочего кода игры (update, talk, Q, S, ST, G…). В другой игре заменить имена на свои; приёмы универсальные.
// Правило: rules/04-syuzhet-i-scenarii/SYUZHET_ZHIVOY_MIR.md
// ===== Laura layer 2 (09.12.2026): hospital fence, comic toast, bullet holes in the glider, a talk for every story turn =====
// ---------- comic toast: a caption that does not stop the game ----------
const TOAST = { last: {} };
function toast(key, text, sec = 4.5) {
  const now = performance.now(); if (TOAST.last[key] && now - TOAST.last[key] < (sec + 4) * 1000) return; TOAST.last[key] = now;
  const t = $('toast'); $('toastT').textContent = text; $('tPark').style.display = key === 'park' || key === 'seen' ? '' : 'none'; $('tHole').style.display = key === 'hole' ? '' : 'none'; t.hidden = false; t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop');
  Warm.chime([392, 493.88], 0.09, 0.04); clearTimeout(TOAST.h); TOAST.h = setTimeout(() => { t.hidden = true; }, sec * 1000);
}

// ---------- police fence around the hospital entrance ----------
S.bars = [];
function fence(x, y, d) {
  S.bars = []; d.bar0 = 0; const road = (px, py) => World.tile(Math.floor(px / T), Math.floor(py / T)) === TL.ROAD;
  for (const [ux, uy] of DIRS) { // the curb between the entrance and every road next to it
    let k = 0; while (k < 140 && !road(x + ux * k, y + uy * k)) k += 4; if (k >= 140) continue;
    const ox = x + ux * (k - 9), oy = y + uy * (k - 9);
    for (let t = -200; t <= 200; t += 27) {
      const bx = ox - uy * t, by = oy + ux * t; if (World.solid(bx, by) || road(bx, by) || World.tile(Math.floor(bx / T), Math.floor(by / T)) === TL.WATER) continue;
      S.bars.push({ x: bx, y: by, a: Math.atan2(ux, -uy), hit: false, vx: 0, vy: 0, va: 0, t: 0 });
    }
  }
}
function fenceTick(dt) {
  if (!S.bars.length) return;
  const p = G.player, c = p.inCar;
  for (const b of S.bars) {
    if (b.hit) { if (b.t < 0.7) { b.t += dt; const f = Math.exp(-3 * dt); b.vx *= f; b.vy *= f; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.va *= f; } continue; }
    if (!c || c.speed < 25 || Math.abs(c.x - b.x) > 40 || Math.abs(c.y - b.y) > 40 || !c.contains(b.x, b.y, 9)) continue;
    b.hit = true; b.vx = c.vx * 0.9 + rand(-60, 60); b.vy = c.vy * 0.9 + rand(-60, 60); b.va = rand(-9, 9); c.vx *= 0.88; c.vy *= 0.88;
    FX.debris(b.x, b.y, 6, [230, 230, 230], 260); FX.debris(b.x, b.y, 4, [210, 40, 30], 260); Sfx.crash(b.x, b.y, 0.5); G.cam.shake += 2;
    const d = S.d; if (!d || d.mode === 'dead') continue;
    G.heat = Math.max(G.heat, 3 + ((ST.diff ?? 2) >= 3 ? 1 : 0)); G.lastSeen = G.time; G.dispT = 0;
    if (!d.bar0) { d.bar0 = 1; talk([['love', 'Браво. Ты снёс полицейское ограждение у больницы.'], ['love', 'Его поставили после того, как меня отравили. Тут дежурит весь участок.'], ['me', 'Тогда быстро уходим.'], ['', 'Полиция уже едет. Три звезды — оторваться будет очень трудно.']]); }
  }
}
function drawFence(ctx) {
  for (const b of S.bars) {
    if (!inView(b.x, b.y, 30)) continue;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.scale(1.45, 1.6); const down = b.hit && b.t >= 0.7;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-12, down ? -2 : 0, 26, down ? 9 : 7);
    if (!down) { ctx.fillStyle = '#3a3e44'; ctx.fillRect(-11, -6, 3, 12); ctx.fillRect(8, -6, 3, 12); }
    ctx.fillStyle = down ? '#b8b8b8' : '#f4f1ea'; ctx.fillRect(-13, -3, 26, 6);
    ctx.fillStyle = down ? '#8e2a22' : '#d8261c'; for (let k = -13; k < 13; k += 7) { ctx.beginPath(); ctx.moveTo(k, 3); ctx.lineTo(k + 3.5, -3); ctx.lineTo(k + 6, -3); ctx.lineTo(k + 2.5, 3); ctx.fill(); }
    if (!down && (G.time * 2 + b.x) % 2 < 1) { ctx.fillStyle = 'rgba(255,170,40,.9)'; circle(ctx, -12, -3, 1.6); }
    ctx.restore();
  }
}

// ---------- the glider gets shot: every hole makes it sink faster ----------
function gliderFire(dt) {
  const p = G.player, a = p.air; if (!a || a.mode !== 'glide') return;
  a.holes = a.holes || [];
  for (const q of G.peds) {
    if (q.dead || q.calm || !(q.type === 'gang' && (q.alert || S.foes.includes(q)) || q.type === 'cop' && G.stars() > 0)) continue;
    if (Math.abs(q.x - p.x) > 460 || Math.abs(q.y - p.y) > 460) continue;
    if ((q.aaT = (q.aaT ?? rand(0.4, 1.4)) - dt) > 0) continue;
    q.aaT = rand(1.3, 2.2) / DK().acc;
    const s = 1 + a.z * 0.0012, cx = G.cam.x, cy = G.cam.y, gx = cx + (p.x - cx) * s, gy = cy + (p.y - cy) * s, hit = Math.random() < 0.42 * DK().acc;
    q.ang = Math.atan2(gy - q.y, gx - q.x); Sfx.shot('pistol', q.x, q.y);
    S.tr.push({ x: q.x + Math.cos(q.ang) * 12, y: q.y + Math.sin(q.ang) * 12, x2: gx + (hit ? 0 : rand(-40, 40)), y2: gy + (hit ? 0 : rand(-40, 40)), l: 0.1 });
    if (!hit) continue;
    if (a.holes.length < 14) { const u = rand(0.08, 0.85), sd = chance(0.5) ? 1 : -1; a.holes.push([rand(-6 - 10 * u + 2, 20 - 36 * u - 2), sd * u * 46, rand(1.6, 2.8)]); }
    Sfx.ricochet(p.x, p.y); G.cam.shake += 1.5;
    if (chance(0.25)) playerHurt(5, { x: q.x, y: q.y, kind: 'bullet' });
    const L = S.lau, d = S.d; if (L && S.pass === L && d && !d.mode && chance(0.3)) hurtLaura(d, 6, null);
    if (a.holes.length === 1) toast('hole', 'В крыле дыра от пули! Чем больше дыр — тем быстрее ты падаешь. Уходи от стрелков.');
  }
}
function storyAir() {
  const p = G.player, a = p.air, L = S.lau, d = S.d; if (!a || a.mode !== 'glide' || !L || S.pass !== L || !d || d.mode || TALK.on) return;
  if (!d.g1) { d.g1 = 1; talk([['love', 'Ты серьёзно?! Мы летим?!'], ['me', 'Копы не умеют смотреть вверх.'], ['love', 'Зато бандиты умеют стрелять вверх. Держи нас ровно, красавчик.']]); }
  else if (!d.g2 && (a.holes || []).length >= 3) { d.g2 = 1; talk([['love', 'У нас в крыле дыры!'], ['me', 'Вижу. Мы снижаемся.'], ['love', 'Только не на крышу участка. Я там уже бывала. Кофе ужасный.']]); }
}

// ---------- every story turn opens a comic talk that tells a bit more ----------
const MORE = [
  ['Якудза грузят мой ящик', () => [['me', 'Откуда они узнали, где ящик?'], ['boss', 'Вот и я хочу знать. Про ящик знали трое. Двое из них сейчас разговаривают по телефону.']]],
  ['Откуда якудза знали про ящик', () => [['me', 'Может, совпадение?'], ['boss', 'В этом городе совпадений не бывает. Бывают люди, которым хорошо заплатили.']]],
  ['Охрана крутит головами', () => [['me', 'Почему бочка, а не весь склад?'], ['boss', 'Склад — это война. Бочка — это письмо. Якудза умеют читать.']]],
  ['Красиво горит', () => [['me', 'С каких пор ты платишь за мои машины?'], ['boss', 'С тех пор, как ты стал полезен. Не привыкай.']]],
  ['трое детей и долги', () => [['me', 'Ты сдал меня, Марио?'], ['mech', 'Я сдал цвет. Тебя сдали раньше. Копы пришли ко мне уже с номером твоей машины.']]],
  ['Копы знали цвет твоей машины', () => [['me', 'Кто им сказал?'], ['mech', 'Тот, кто видел машину до взрыва. Посчитай, сколько таких людей. Немного, правда?']]],
  ['На заброшку? Мило', () => [['me', 'Говорят, ты должен боссу много денег.'], ['debt', 'Я должен ему одну правду. Деньги — просто предлог.']]],
  ['Стой! Я тебя знаю', () => [['me', 'Сиди тихо.'], ['debt', 'Я был врачом в той больнице. Двадцать лет назад, ночью, я видел, кто звонил из автомата у входа. Это был ребёнок.']]],
  ['Тихо стало', () => [['me', 'Он говорил про ребёнка у телефона.'], ['boss', 'Мёртвые много говорят. Обычно неправду. Забудь.']]],
  ['Не стреляй!', () => [['me', 'Почему я должен тебе верить?'], ['debt', 'Потому что я последний, кто помнит ту ночь. Убьёшь меня — и никогда не узнаешь, кто ты.']]],
  ['Сюрприз! Стучал я', () => [['me', 'Ты же говорил, что знаешь, кто стучит.'], ['debt', 'Знаю. Я. Видишь — не соврал.']]],
  ['Ты спас мне жизнь', () => [['me', 'Расскажи сейчас.'], ['debt', 'Сейчас ты не готов. Сначала посмотри, кто подписал твоё дело.']]],
  ['Ключ? Отдам', () => [['me', 'Что в фургоне, Марио?'], ['mech', 'Я не открываю чужие подарки. Особенно те, что тикают.']]],
  ['Ключ твой. И совет', () => [['me', 'Ты знал про таймер?'], ['mech', 'Я его ставил. Мне сказали — шестьдесят секунд, я поставил честно. Кто-то потом подкрутил.']]],
  ['Ты ещё жив?', () => [['me', 'Ты знал, что фургон рванёт раньше?'], ['boss', 'Я знал, что ты справишься. Это почти одно и то же.']]],
  ['Участок цел?!', () => [['me', 'Там были люди.'], ['boss', 'Там были копы. Это не одно и то же.']]],
  ['Теперь у тебя есть всё', () => [['me', 'Это не голос босса. Кто ты?'], ['boss', 'Тот, кто хочет, чтобы ты дожил до утра. Пока тебе этого хватит.']]],
  ['Не лезь! Я', () => [['me', 'Ты продал её якудза?'], ['boss', 'Я продал проблему. Она слишком много знала о той ночи у больницы.']]],
  ['Это я писала тебе', () => [['me', 'Зачем ты мне помогаешь?'], ['love', 'Потому что ты — тот мальчик из красной машины. Двадцать лет назад я была медсестрой в той больнице. Я помню твоё лицо.']]],
  ['Правильный выбор', () => [['me', 'А если бы я её спас?'], ['boss', 'Тогда мы бы сейчас разговаривали по-другому. Или не разговаривали бы вовсе.']]],
  ['Найди своё дело', () => [['me', 'Что там?'], ['love', 'Имя того, кто решил, что ты больше не нужен. И номер, с которого звонили в ту ночь.']]],
  ['В полицейской машине копы примут', () => [['me', 'С каких пор ты мне помогаешь, Марио?'], ['mech', 'С тех пор, как понял, что следующий фургон поставят под моё окно.']]],
  ['Тебя собирались убрать', () => [['me', 'Двадцать лет я возил чужих людей.'], ['me', 'Пора узнать, кто всё это время возил меня.']]],
  ['Я отнёс бумаги', () => [['me', 'Ты всё-таки рассказал.'], ['debt', 'Я обещал. Врачи иногда держат слово. Даже бывшие.']]],
  ['Прости. Доказательств нет', () => [['me', 'Я спас тебе жизнь.'], ['love', 'Знаю. Поэтому я назвала тебя, а не убила.']]],
  ['Приезжай. Кресло свободно', () => [['me', 'Ты же был должником.'], ['debt', 'Был. А теперь все должны мне.']]],
  ['Кабинет пуст', () => [['me', 'Никого не осталось.'], ['me', 'Значит, звонить теперь буду я.']]],
  ['Всё кончилось. Приезжай ко мне', () => [['me', 'Ты теперь главная?'], ['love', 'Я всегда была главной. Просто раньше об этом знала только я.']]],
];

{ // wrappers for layer 2
  const say1 = say; say = (who, text) => {
    if (who === 'task' || !G.started) return say1(who, text);
    const m = MORE.find(x => text.includes(x[0])); talk([[who, text], ...(m ? m[1]() : [])]);
  };
  const upd2 = update; update = dt => { if (TALK.on || S.failOn) return; upd2(dt); fenceTick(dt); gliderFire(dt); storyAir(); };
  const air2 = updateAir; updateAir = dt => { air2(dt); const a = G.player.air; if (a && a.mode === 'glide' && a.holes && a.holes.length) { a.z -= a.holes.length * 9 * dt; a.speed -= a.holes.length * 3 * dt; } };
  const dg1 = deployGlider; deployGlider = a => { dg1(a); a.holes = []; };
  const gl1 = drawGlider; drawGlider = (ctx, a, p) => {
    gl1(ctx, a, p); if (!a.holes || !a.holes.length) return;
    ctx.save(); ctx.scale(1, Math.cos(a.bank * 0.9));
    for (const [x, y, r] of a.holes) { ctx.fillStyle = 'rgba(255,214,170,.55)'; circle(ctx, x, y, r + 1.1); ctx.fillStyle = 'rgba(18,12,10,.92)'; circle(ctx, x, y, r); ctx.strokeStyle = 'rgba(30,18,10,.8)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x - r - 1.5, y + 0.6); ctx.lineTo(x + r + 1.2, y - 0.8); ctx.stroke(); }
    ctx.restore();
  };
  const bar2 = drawBarrels; drawBarrels = ctx => { drawFence(ctx); bar2(ctx); };
  const ce1 = clearEnts; clearEnts = () => { ce1(); S.bars = []; };
}

