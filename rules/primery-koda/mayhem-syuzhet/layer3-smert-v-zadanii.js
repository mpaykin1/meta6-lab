// Пример из Mayhem City (09.12.2026): смерть в задании = провал с текстом задания, вне задания = пробуждение; кнопка пропуска.
// Слой-обёртка поверх рабочего кода игры (update, talk, Q, S, ST, G…). В другой игре заменить имена на свои; приёмы универсальные.
// Правило: rules/04-syuzhet-i-scenarii/SYUZHET_ZHIVOY_MIR.md
// ===== Layer 3 (09.12.2026): death on a mission = mission failed, skip a talk, warm lamp-like music =====
// ---------- is the hero really on the mission right now? (sticky once true) ----------
const nearP = (o, r) => o && dist(G.player.x, G.player.y, o.x, o.y) < r;
const ENG = [
  d => d.mode ? d.f === 'chase' || d.f === 'shooter' : d.f === 'fight' || d.f === 'drive' || d.f === 'door' || (!!S.lau && S.pass === S.lau), // Laura: in my car or shooting side by side
  d => d.f >= 1,                         // crate: the van chase began
  d => nearP(d.s, 700),                  // barrel: at the yakuza warehouse
  d => !!d.car && G.player.inCar === d.car, // repaint: driving the wanted red car
  d => d.f === 1,                        // taxi: the debtor is in the car
  () => true,                            // the chase starts at once
  d => d.f >= 1,                         // Mario: race or bomb van
  () => !!G.player.air,                  // roof: in the air
  d => S.pass === d.l || nearP(d.s, 600), // her at the warehouse
  d => d.f === 1,                        // police file: in the police car
  () => true,                            // finale
];
const FAILS = [
  'Ты угробил любовницу босса, кретин.',
  'Ящик уехал к якудза, а ты прилёг отдохнуть на асфальте.',
  'Бочка цела, а ты — нет. Якудза смеются над нами всем складом.',
  'Красная машина так и осталась красной. Копы нашли её по цвету, а тебя — по запаху.',
  'Должник доехал без тебя. Точнее, ты без него.',
  'Стукач добежал до своих, а ты — до морга.',
  'Фургон с подарком остался без водителя, а Марио смеётся до икоты.',
  'Ты свалился с неба без патронов и без мозгов.',
  'Девчонку не вытащил, себя — тоже.',
  'Твоё дело так и лежит у копов, а ты лежишь рядом.',
  'Босс уехал из города, а ты остался. Лежать.',
];
const JOKES = ['охранять золотую рыбку', 'возить пиццу', 'поджигать именинные свечи', 'ловить голубей', 'догонять трамвай', 'охранять пустую коробку', 'сторожить надувной матрас', 'читать вслух меню'];
function failText(busted) {
  const q = ST.q, d = S.d || {}, low = (ST.diff ?? 2) === 0;
  const head = (busted ? 'Тебя повязали копы. ' : '') + (q === 0 && d.mode ? 'Убийцы ушли, а ты лёг рядом с ней.' : FAILS[q] || FAILS[0]);
  return head + (low ? ' Ниже сложности уже нет, умник. Соберись и попробуй ещё раз.' : ` Понизь уровень сложности, пока тебе не поручили ${q === 0 && !d.mode ? 'охранять золотую рыбку' : JOKES[(q + ST.circle) % JOKES.length]}.`);
}
function deathFail() { // called from respawn instead of a silent restart
  const d = S.d, p = G.player, busted = S.overK === 'busted';
  if (d && d.eng) { showFail(failText(busted)); return; }
  // not on a mission: wake up somewhere else, the nearest order is still waiting
  if (d && ST.q === 0 && !d.mode && d.f !== 'meet') fail(); // she was left alone at the hospital: the order starts over
  const h = World.hospital, s = ST.q === 0 ? near(curbG, 2600, 3500, h) : near(curbG, 900, 2000, S.deathAt || p);
  if (!busted) { p.x = s.x; p.y = s.y; collideCircle(p, 8); G.cam.x = p.x; G.cam.y = p.y; }
  if (S.red) S.red.keep = false; S.red = null; ensureCar();
  setTimeout(() => toast('task', 'Задание ждёт тебя: ' + Q[ST.q].t(), 5), 300); glow(true);
}

// ---------- warm, lamp-like sound: soft sine voices, slow tape wobble, a whisper of vinyl ----------
const Warm = {
  bus() {
    const a = Sfx.ctx; if (!a) return null; if (this.b) return this.b;
    const lp = a.createBiquadFilter(), sh = a.createWaveShaper(), out = a.createGain(), curve = new Float32Array(512);
    for (let i = 0; i < 512; i++) { const x = i / 255.5 - 1; curve[i] = Math.tanh(x * 1.6) / Math.tanh(1.6); } // gentle tube-like saturation
    sh.curve = curve; lp.type = 'lowpass'; lp.frequency.value = 1700; lp.Q.value = 0.4; out.gain.value = 0.9;
    sh.connect(lp); lp.connect(out); out.connect(Sfx.master);
    const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 0.33; lg.gain.value = 5; lfo.connect(lg); lfo.start(); this.wow = lg; // tape wow in cents
    return this.b = sh;
  },
  // one soft note: sine body + quiet detuned triangle + faint octave, slow attack, long tail
  note(t, f, dur, v, dest) {
    const a = Sfx.ctx, b = dest || this.bus(); if (!a || !b) return;
    const g = a.createGain(), L = Math.min(5.5, dur + 1.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.03); g.gain.exponentialRampToValueAtTime(v * 0.45, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + L);
    for (const [type, mul, det, k] of [['sine', 1, 0, 1], ['triangle', 1, 4, 0.28], ['sine', 2, -3, 0.07]]) {
      const o = a.createOscillator(), h = a.createGain(); o.type = type; o.frequency.value = f * mul; o.detune.value = det; h.gain.value = k;
      if (this.wow) this.wow.connect(o.detune); o.connect(h); h.connect(g); o.start(t); o.stop(t + L + 0.05);
    }
    g.connect(b);
  },
  chime(freqs, gap = 0.1, v = 0.06) { const a = Sfx.ctx; if (!a || Sfx.muted) return; const t = a.currentTime + 0.01; freqs.forEach((f, i) => this.note(t + i * gap, f, 0.25, v)); },
  crackle(on) {
    const a = Sfx.ctx; if (!a) return;
    if (on && !this.cr) {
      const n = a.sampleRate * 2, buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() < 0.0007 ? (Math.random() * 2 - 1) * 0.6 : 0) + (Math.random() * 2 - 1) * 0.012;
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = buf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.5;
      g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.linearRampToValueAtTime(0.12, a.currentTime + 2); s.connect(f); f.connect(g); g.connect(Sfx.master); s.start(); this.cr = { s, g };
    } else if (!on && this.cr) { const { s, g } = this.cr; this.cr = null; g.gain.linearRampToValueAtTime(0, a.currentTime + 1.5); setTimeout(() => s.stop(), 1700); }
  },
};

{ // wrappers for layer 3
  const showFail0 = showFail; showFail = text => {
    showFail0(); if (text) $('failT').textContent = text;
    Elegy.play();
  };
  const resp3 = respawn; respawn = () => { const p = G.player; S.overK = G.overKind; S.deathAt = { x: p.x, y: p.y }; resp3(); };
  const upd3 = update; update = dt => { upd3(dt); const d = S.d; if (d && !d.eng && !TALK.on && !S.failOn && ENG[ST.q] && ENG[ST.q](d)) d.eng = true; };
  const again0 = again; again = () => { const lq = ST.q === 0; if (lq) again0(); else { $('fail').hidden = true; S.failOn = false; document.body.classList.remove('talk'); Elegy.stop(); fail(); S.wait = 0.6; for (const k in pressed) delete pressed[k]; } };
  // skip the whole talk up to the next event
  $('skip').addEventListener('pointerup', e => { e.preventDefault(); e.stopPropagation(); if (!TALK.on || G.paused) return; TALK.q = []; nextLine(); });
  $('skip').addEventListener('pointerdown', e => e.stopPropagation());
  // the elegy through the warm bus, with vinyl
  Elegy.note = (t, dur, pitch, vel) => Warm.note(t, 440 * Math.pow(2, (pitch - 69) / 12), dur, 0.19 * vel, Elegy.g);
  const ep = Elegy.play.bind(Elegy); Elegy.play = () => { const was = Elegy.on; Warm.bus(); ep(); if (!was && Elegy.on) Warm.crackle(true); };
  const es = Elegy.stop.bind(Elegy); Elegy.stop = () => { es(); Warm.crackle(false); };
}

