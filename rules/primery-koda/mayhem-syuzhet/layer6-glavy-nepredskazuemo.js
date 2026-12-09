// Пример из Mayhem City (09.12.2026): главы на повтор, непредсказуемое начало каждого повтора, хуки платформы.
// Слой-обёртка поверх рабочего кода игры (update, talk, Q, S, ST, G…). В другой игре заменить имена на свои; приёмы универсальные.
// Правило: rules/04-syuzhet-i-scenarii/SYUZHET_ZHIVOY_MIR.md
// ===== Layer 6 (09.12.2026): chapters to replay, an unpredictable opening for every replay, platform hooks =====
const CH_T = ['Девушка босса', 'Ящик на тротуаре', 'Бочка у склада', 'Красная машина', 'Человек с фотографии', 'Погоня', 'Фургон Марио', 'Планер', 'Склад якудза', 'Моё дело', 'Финал'];
const chapters = () => STV().chaps || (ST.chaps = {});
function snapChapter() {
  const k = ST.circle + '-' + ST.q, C = chapters();
  ST.seenQ = ST.seenQ || {}; const replay = !!C[k] || (ST.seenQ[ST.q] || 0) > 0; ST.seenQ[ST.q] = (ST.seenQ[ST.q] || 0) + 1;
  if (!C[k]) C[k] = { c: ST.circle, q: ST.q, t: (ST.q === 0 && deadCircle() ? 'Опоздал' : CH_T[ST.q]), s: JSON.stringify({ circle: ST.circle, q: ST.q, fl: ST.fl, cast: ST.cast, tone: ST.tone, up: ST.up, money: G.money }) };
  const keys = Object.keys(C); if (keys.length > 44) delete C[keys.sort((a, b) => C[a].c - C[b].c || C[a].q - C[b].q)[0]];
  save(); PGE('progression_started', { step_id: 'c' + ST.circle + '_q' + ST.q }); return replay;
}
function loadChapter(k) {
  const ch = chapters()[k]; if (!ch) return;
  const s = JSON.parse(ch.s); clearEnts(); S.fin = S.fun = null; S.funPend = false; S.end = null; S.grave = null; S.ring = null; S.wit = null; encEnd();
  TALK.q = []; TALK.on = false; TALK.end = null; $('talk').hidden = true; $('fail').hidden = true; S.failOn = false; Elegy.stop(); document.body.classList.remove('talk');
  Object.assign(ST, { circle: s.circle, q: s.q, fl: JSON.parse(JSON.stringify(s.fl)), cast: JSON.parse(JSON.stringify(s.cast)), tone: s.tone, up: JSON.parse(JSON.stringify(s.up)) });
  G.money = Math.max(G.money, s.money | 0); S.d = null; S.att = 0; S.wait = 0.3; S.forceEntry = true; G.heat = 0;
  const p = G.player; if (p.inCar) toggleCar(); p.air = null; p.dead = false; p.hp = 100; G.overT = 0;
  save(); setPaused(false);
}

// ---------- the opening of a replayed chapter: same meaning, never the same start ----------
const EV = {
  how: ['boss', 'radio', 'note', 'mech', 'anon', 'paper'], where: ['car', 'street', 'bar', 'pier', 'cemetery', 'hospital'],
  sit: ['quiet', 'chase', 'gunfight', 'wake', 'tail'], wx: ['', 'night', 'rain', 'fog'], snag: ['none', 'ammo', 'wreck', 'cops'],
};
const EV_BAN = (q, e) => (q === 5) || (q === 0 && e.where !== 'car' && e.where !== 'street') || (q === 6 && e.how === 'mech') || (q === 4 && e.where === 'hospital') || (q === 3 && e.where !== 'car') ||
  (e.sit === 'gunfight' && e.snag === 'ammo') || (e.sit === 'wake' && e.where === 'car') || (q === 0 && e.sit === 'gunfight' && (ST.diff ?? 2) > 2);
function pickEntry(q) {
  const prev = (ST.entries = ST.entries || {})[q] || [], bag = k => EV[k][Math.floor(Math.random() * EV[k].length)];
  let best = null, bs = 1e9;
  for (let i = 0; i < 30; i++) {
    const e = { how: bag('how'), where: bag('where'), sit: bag('sit'), wx: bag('wx'), snag: bag('snag'), line: ri(0, 99) }; if (EV_BAN(q, e)) continue;
    const sim = prev.reduce((a, o, j) => a + Object.keys(EV).filter(k => o[k] === e[k]).length * (j + 1), 0) + Math.random(); // recent entries weigh more
    if (sim < bs) { bs = sim; best = e; }
  }
  if (best) { prev.push(best); while (prev.length > 5) prev.shift(); ST.entries[q] = prev; }
  return best;
}
const OPEN_W = {
  car: ['Я сижу в машине с выключенным мотором. Город шумит за стеклом.', 'Двигатель урчит, как сытый кот. Я никуда не тороплюсь. Пока.'],
  street: ['Я иду по улице. Никто не смотрит мне в глаза — значит, знают.', 'Сигарета кончилась раньше, чем терпение.'],
  bar: ['Бар «Последний звонок». Бармен делает вид, что меня не знает.', 'Третий стакан. Бармен считает их вслух — для меня.'],
  pier: ['Причал. Вода пахнет мазутом и чужими секретами.', 'У причала тихо. Здесь всегда тихо после того, как что-то утонуло.'],
  cemetery: ['Кладбище. Я пришёл к тем, кто мне уже ничего не скажет.', 'Между могил легче думать. Здесь никто не перебивает.'],
  hospital: ['Опять эта больница. Ноги сами приводят меня сюда.', 'Красная машина когда-то стояла вот здесь. Двадцать лет назад.'],
};
const OPEN_S = {
  quiet: ['', ''], chase: ['За мной уже едут копы. Ну конечно.', 'Сирены. Кто-то решил начать мой день раньше меня.'],
  gunfight: ['Из-за угла стреляют. Доброе утро.', 'Пули по асфальту. Кто-то очень меня ждал.'], wake: ['Голова раскалывается. Я не помню, как сюда попал.', 'Просыпаюсь. Во рту вкус чужой ночи.'],
  tail: ['Чёрная машина третий квартал едет за мной.', 'Хвост. Чёрный седан. Не отстаёт.'],
};
const HOW_PRE = {
  boss: () => [], radio: () => [['', 'По радио срочные новости — и сразу звонок.']], note: () => [['', 'Под дворником записка. Почерк босса — как удар ножом.']],
  mech: () => [['mech', 'Привет. Босс просил передать лично. Сказал — ты трубку не берёшь.']], anon: () => [['', 'Сообщение с номера босса. Только пишет так не босс.']],
  paper: () => [['', 'Мальчишка суёт мне газету. На первой полосе — моё задание, обведённое красным.']],
};
const WX_LINE = { night: 'Ночь. Фонари горят через один.', rain: 'Дождь. Опять дождь.', fog: 'Туман. Видно на два шага вперёд.' };
function applyEntry(e) {
  const p = G.player, h = World.hospital; if (p.inCar && e.where !== 'car') toggleCar();
  let s = null;
  if (e.where === 'car') s = freeRoad(400, 1400);
  else if (e.where === 'bar') { const b = S.places.find(x => x.id === 'bar'); if (b) b.cd = 90; s = b && { x: b.x + 40, y: b.y + 10 }; }
  else if (e.where === 'pier') s = near(pierG, 300, 2400);
  else if (e.where === 'hospital') s = near(curbG, 300, 600, h);
  else if (e.where === 'cemetery') { for (let i = 0; i < 3000 && !s; i++) { const tx = ri(2, MW - 3), ty = ri(2, MW - 3); if (World.tile(tx, ty) === TL.GRASS) s = { x: (tx + 0.5) * T, y: (ty + 0.5) * T }; } }
  s = s || near(curbG, 400, 1400);
  if (ST.q === 0) s = e.where === 'car' ? freeRoad(2600, 3500, h) : near(curbG, 2600, 3500, h);
  if (e.where === 'car') { if (!p.inCar) { ensureCar(); const c = S.red; if (c) { p.x = c.x; p.y = c.y; toggleCar(); } } const c = p.inCar; if (c) { c.x = p.x = s.x; c.y = p.y = s.y; c.angle = (s.dir || 0) * Math.PI / 2; c.vx = c.vy = c.av = 0; } }
  else { p.x = s.x; p.y = s.y; collideCircle(p, 8); if (S.red) S.red.keep = false; S.red = null; ensureCar(); }
  if (e.where === 'cemetery') S.grave = { x: p.x + 50, y: p.y - 40, stones: [...Array(7)].map(() => [rand(-80, 80), rand(-60, 60), rand(-0.15, 0.15)]) };
  G.cam.x = p.x; G.cam.y = p.y; computeView(); S.entryW = e.wx;
  if (e.sit === 'chase') ambushCops(2);
  else if (e.sit === 'gunfight') for (const t of spots(Math.max(1, Math.round(2 * DK().foes)), p, 200, 320)) gang(t.x, t.y, true);
  else if (e.sit === 'tail') gcar(freeRoad(450, 750));
  else if (e.sit === 'wake') S.wakeT = 3;
  if (e.snag === 'ammo') { p.weapons.pistol = 6; p.weapon = 'pistol'; } else if (e.snag === 'wreck' && p.inCar) p.inCar.hp = p.inCar.t.hp * 0.35; else if (e.snag === 'cops') G.heat = Math.max(G.heat, 1);
  if (e.how === 'mech') { const m = near(curbG, 30, 90); S.tmpNpc = npc(m.x, m.y, 'mech'); S.ents = S.ents.filter(x => x !== S.tmpNpc); S.tmpT = 25; }
  const ow = OPEN_W[e.where], os = OPEN_S[e.sit], lines = [['', [WX_LINE[e.wx], ow[e.line % ow.length]].filter(Boolean).join(' ')]];
  if (os[e.line % 2]) lines.push(['me', os[e.line % 2]]);
  const SN = { ammo: 'В пистолете шесть патронов. Придётся считать.', wreck: 'Машина помята так, будто её уже кто-то убивал.', cops: 'Где-то рядом крутится патрульная машина.' }[e.snag];
  if (SN) lines.push(['me', SN]);
  return [...lines, ...HOW_PRE[e.how]()];
}

{ // wrappers for layer 6
  const say6 = say; say = (who, text) => {
    if (who !== 'task' || !G.started) return say6(who, text);
    const replay = snapChapter() || S.forceEntry; S.forceEntry = false;
    const e = replay && ST.q !== 5 ? pickEntry(ST.q) : null; S.entryW = '';
    if (!e) return say6(who, text);
    const pre = applyEntry(e); talk(pre); S.orderWho = { boss: null, radio: null, note: '', paper: '', anon: 'anon', mech: 'mech' }[e.how]; say6(who, text); S.orderWho = null;
  };
  const upd6 = update; update = dt => {
    upd6(dt); if (TALK.on || S.failOn) return;
    if (S.wakeT > 0) { S.wakeT -= dt; S.dim = Math.max(S.fin ? S.dim : 0, clamp(S.wakeT / 3, 0, 0.85)); if (S.wakeT <= 0 && !S.fin) S.dim = 0; }
    if (S.tmpNpc && (S.tmpT -= dt) <= 0) { S.tmpNpc.dead = true; G.peds = G.peds.filter(x => x !== S.tmpNpc); S.tmpNpc = null; }
  };
  const sw6 = storyWeather; storyWeather = ctx => {
    sw6(ctx); const w = S.entryW, W = G.W, H = G.H; if (!w || !G.started) return;
    if (w === 'night') { const g = ctx.createRadialGradient(W / 2, H / 2, 60 * G.dpr, W / 2, H / 2, Math.hypot(W, H) * 0.6); g.addColorStop(0, 'rgba(6,8,30,.05)'); g.addColorStop(1, 'rgba(4,5,22,.72)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    else if (w === 'fog' && !(ST.q === 5 || ST.q === 8)) { ctx.fillStyle = 'rgba(190,200,208,.28)'; ctx.fillRect(0, 0, W, H); }
    else if (w === 'rain' && !RAINY(ST.q)) { ctx.fillStyle = 'rgba(20,36,60,.18)'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = 'rgba(190,215,240,.38)'; ctx.lineWidth = 1.3 * G.dpr; ctx.beginPath(); for (let i = 0; i < 60; i++) { const u = (hash(i, 1) + G.time * 1.4) % 1, xx = ((hash(i, 3) * W - G.cam.x * G.S * 0.2) % W + W) % W, yy = u * H * 1.1; ctx.moveTo(xx, yy); ctx.lineTo(xx - 4 * G.dpr, yy + 20 * G.dpr); } ctx.stroke(); }
  };
  const done6 = done; done = n => { const q = ST.q; done6(n); PGE('progression_completed', { step_id: 'c' + ST.circle + '_q' + q }); };
  const sf6 = showFail; showFail = t => { sf6(t); PGE('progression_failed', { step_id: 'c' + ST.circle + '_q' + ST.q }); };
  const ag6 = again; again = () => { try { window.__PG && window.__PG.interstitial && window.__PG.interstitial(); } catch (_) {} ag6(); };
  const rm6 = renderMenu; renderMenu = () => {
    rm6(); const C = chapters(), circ = [...new Set(Object.values(C).map(c => c.c))].sort((a, b) => b - a);
    $('chaps').innerHTML = circ.map(c => `<div class="chc">Круг ${c}</div>` + Q.map((_, q) => { const k = c + '-' + q, ch = C[k]; return ch ? `<button type="button" class="ch" data-k="${k}"><b>${q + 1}</b>${esc(ch.t)}</button>` : `<span class="ch lock"><b>${q + 1}</b>• • •</span>`; }).join('')).join('') || '<p>Пройди первую главу — она появится здесь.</p>';
  };
  $('chaps').addEventListener('click', ev => { const b = ev.target.closest('button.ch'); if (b) loadChapter(b.dataset.k); });
  const aud = () => { const a = Sfx.ctx; if (!a) return; const off = S.muteExt || S.hidden; if (Sfx.master) Sfx.master.gain.value = off || Sfx.muted ? 0 : 0.55; if (off) a.suspend().catch(() => {}); else a.resume().catch(() => {}); };
  window.__GAME = { pause: v => { if (G.started && v) setPaused(true); }, mute: v => { S.muteExt = !!v; aud(); } };
  const wake = () => { if (G.started && !S.muteExt && !S.hidden) { Sfx.init(); aud(); } };
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
  document.addEventListener('visibilitychange', () => { S.hidden = document.hidden; aud(); if (document.hidden && G.started && !G.paused) setPaused(true); });
  const si6 = Sfx.init.bind(Sfx); Sfx.init = () => { si6(); if (S.muteExt || S.hidden) aud(); };
  const st6 = start; start = () => { st6(); try { window.__READY && window.__READY(); } catch (_) {} };
}


