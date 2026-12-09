// Пример из Mayhem City (09.12.2026). Слой-обёртка поверх рабочего кода игры: использует её функции (update, explode, fireWeapon, Ped, Car, Sfx…).
// В другой игре заменить эти имена на свои; логика и числа — универсальные. Правила: rules/03-muzyka-i-zvuk/TEPLYY_ZVUK.md
// ===== Layer 7 (09.12.2026): warm lamp sound everywhere + a light audio graph that never clogs =====
{
  const rnd = (a, b) => a + Math.random() * (b - a);
  const A7 = { live: 0, notes: 0, last: {} };
  const gate = (k, gap) => { const n = performance.now(); if (n - (A7.last[k] || 0) < gap) return false; A7.last[k] = n; return true; };
  const soft = f => { while (f > 880) f /= 2; return f; }; // no piercing pitches: fold everything high down by octaves
  const tame = f => f > 1200 ? 1200 + (f - 1200) * 0.35 : f; // noise colour: keep the body, drop the hiss
  const fin = n => { n.onended = () => { A7.live--; try { n.disconnect(); } catch (_) {} }; };

  // 1. the whole mix goes through a warm "tube radio" chain: no sharp top, a little more body, gentle compressor
  const si7 = Sfx.init; Sfx.init = function () {
    const fresh = !this.ctx; si7.call(this); const a = this.ctx; if (!fresh || !a || this.warm7) return; this.warm7 = true;
    const lp = a.createBiquadFilter(), hs = a.createBiquadFilter(), ls = a.createBiquadFilter(), cp = a.createDynamicsCompressor();
    lp.type = 'lowpass'; lp.frequency.value = 3400; lp.Q.value = 0.5; this.lp7 = lp;
    hs.type = 'highshelf'; hs.frequency.value = 2200; hs.gain.value = -5;
    ls.type = 'lowshelf'; ls.frequency.value = 220; ls.gain.value = 2;
    cp.threshold.value = -18; cp.knee.value = 24; cp.ratio.value = 3; cp.attack.value = 0.01; cp.release.value = 0.25;
    this.master.disconnect(); this.master.connect(lp); lp.connect(hs); hs.connect(ls); ls.connect(cp); cp.connect(a.destination);
    // engine: a soft hum instead of a buzzing saw/square
    this.engA.type = 'triangle'; this.engB.type = 'sine'; this.engF.frequency.value = 300; this.engF.Q.value = 0.3;
    // siren: a round sine through its own lowpass
    const sl = a.createBiquadFilter(); sl.type = 'lowpass'; sl.frequency.value = 1100; this.sirO.type = 'sine';
    this.sirO.disconnect(); this.sirO.connect(sl); sl.connect(this.sirG);
  };

  // 2. every one-shot: soft attack, slight natural pitch variation, a cap on how many sound at once
  Sfx.tone = function ({ freq = 440, freqEnd = 0, dur = 0.2, type = 'sine', gain = 0.3, x, y, delay = 0 }) {
    if (!this.ctx || this.muted || A7.live > 22) return;
    if (freq === 440 && dur === 0.06) { freq = 330; dur = 0.1; gain = 0.05; } // bomb countdown: a soft wooden tick, not a beep
    const v = gain * this.vol(x, y); if (v < 0.01) return;
    const ctx = this.ctx, t = ctx.currentTime + delay, k = rnd(0.96, 1.04), f0 = soft(freq), r = f0 / freq;
    const o = ctx.createOscillator(); o.type = type === 'square' || type === 'sawtooth' ? 'triangle' : type;
    o.frequency.setValueAtTime(f0 * k, t);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd * r * k), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); A7.live++; fin(o); o.start(t); o.stop(t + dur + 0.05);
  };
  Sfx.noise = function ({ dur = 0.2, type = 'lowpass', freq = 1000, freqEnd = 0, q = 1, gain = 0.5, attack = 0.003, rate = 1, x, y }) {
    if (!this.ctx || this.muted || A7.live > 22) return;
    const v = gain * this.vol(x, y); if (v < 0.01) return;
    const ctx = this.ctx, t = ctx.currentTime, src = ctx.createBufferSource();
    src.buffer = this.noiseBuf; src.loop = true; src.playbackRate.value = rate * rnd(0.92, 1.08);
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = Math.min(q, 1);
    f.frequency.setValueAtTime(tame(freq), t); if (freqEnd) f.frequency.exponentialRampToValueAtTime(tame(freqEnd), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.max(0.006, attack)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master); A7.live++; fin(src); src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  };

  // 3. the sounds that hurt the ears, remade warm; noisy (dissonant) ones twice quieter
  const shot7 = Sfx.shot; Sfx.shot = function (kind, x, y) { if (gate('s' + kind, kind === 'uzi' ? 60 : 40)) shot7.call(this, kind, x, y); };
  const ex7 = Sfx.explosion; Sfx.explosion = function (x, y) {
    if (!gate('ex', 90)) return; this.noise({ dur: 1.5, type: 'lowpass', freq: 900, freqEnd: 60, gain: 0.7, attack: 0.01, x, y }); this.tone({ freq: 90, freqEnd: 30, dur: 0.9, gain: 0.6, x, y });
  };
  Sfx.crash = function (x, y, s = 1) { if (!gate('cr', 70)) return; this.noise({ dur: 0.22, type: 'lowpass', freq: 700, freqEnd: 160, gain: 0.28 * s, x, y }); this.tone({ freq: 75, freqEnd: 42, dur: 0.14, gain: 0.12 * s, x, y }); };
  Sfx.ricochet = function (x, y) { if (gate('ri', 120)) this.tone({ freq: rnd(560, 700), freqEnd: 380, dur: 0.09, gain: 0.035, x, y }); };
  Sfx.splat = function (x, y) { if (!gate('sp', 60)) return; this.noise({ dur: 0.22, type: 'lowpass', freq: 520, freqEnd: 120, gain: 0.25, x, y }); this.tone({ freq: 150, freqEnd: 70, dur: 0.14, gain: 0.05, x, y }); };
  Sfx.door = function (x, y) { this.noise({ dur: 0.1, type: 'lowpass', freq: 380, gain: 0.2, x, y }); this.tone({ freq: 120, freqEnd: 80, dur: 0.08, gain: 0.07, x, y }); };
  Sfx.horn = function (x, y) { if (!gate('ho', 400)) return; this.tone({ freq: 311.13, dur: 0.32, type: 'triangle', gain: 0.07, x, y }); this.tone({ freq: 392, dur: 0.32, type: 'triangle', gain: 0.06, x, y }); };
  Sfx.eject = function (x, y) { this.noise({ dur: 0.6, type: 'lowpass', freq: 300, freqEnd: 1100, gain: 0.35, x, y }); this.tone({ freq: 160, freqEnd: 420, dur: 0.35, type: 'triangle', gain: 0.08, x, y }); };
  Sfx.pickup = function () { if (gate('pk', 120)) Warm.chime([392, 493.88, 587.33], 0.07, 0.06); };
  Sfx.star = function () { Warm.chime([293.66, 349.23], 0.12, 0.05); };
  Sfx.bust = function () { Warm.chime([392, 329.63, 293.66, 246.94], 0.22, 0.06); };
  Sfx.wasted = function () { this.tone({ freq: 196, freqEnd: 65, dur: 1.8, gain: 0.12 }); Warm.chime([220, 174.61, 146.83], 0.3, 0.05); };

  // 4. engine hum, a slow round siren wail (no two-tone stab), wind without whistle
  Sfx.update = function () {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, p = G.player;
    let eg = 0, ef = 40;
    if (p && p.inCar && !p.inCar.dead && G.running()) { const sp = Math.abs(p.inCar.fwdSpeed()); ef = 38 + (sp % 180) * 0.3 + sp * 0.04; eg = 0.05 + Math.min(0.05, sp / 6000); }
    this.engA.frequency.setTargetAtTime(ef, t, 0.08); this.engB.frequency.setTargetAtTime(ef * 0.502, t, 0.08); this.engG.gain.setTargetAtTime(eg, t, 0.12);
    let sg = 0;
    if (G.stars() > 0 && G.running()) { let best = 1e9; for (const c of G.cars) if (c.driver === 'cop' && !c.dead) best = Math.min(best, dist(c.x, c.y, G.cam.x, G.cam.y)); sg = clamp(1 - best / 1300, 0, 1) * 0.026; }
    this.sirO.frequency.setTargetAtTime(560 + Math.sin(G.time * 1.7) * 80, t, 0.06); this.sirG.gain.setTargetAtTime(sg, t, 0.25);
    const a = p && p.air, wg = a && G.running() ? (a.mode === 'glide' ? 0.025 + a.speed / 12000 : 0.06) : 0;
    this.windF.frequency.setTargetAtTime(Math.min(900, a ? 280 + (a.mode === 'glide' ? a.speed * 0.7 : 300) : 450), t, 0.3); this.windG.gain.setTargetAtTime(wg, t, 0.2);
  };

  // 5. warm notes: two voices, a short tail, a static tape detune (the old per-note LFO link kept dead voices alive forever)
  Warm.note = function (t, f, dur, v, dest) {
    const a = Sfx.ctx, b = dest || this.bus(); if (!a || !b || A7.notes > 40) return;
    const g = a.createGain(), L = Math.min(3.2, dur + 1.2), det = rnd(-6, 6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.03); g.gain.exponentialRampToValueAtTime(v * 0.45, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + L);
    const o = a.createOscillator(), o2 = a.createOscillator(), h = a.createGain(); o.frequency.value = f; o.detune.value = det; o2.type = 'triangle'; o2.frequency.value = f; o2.detune.value = det + 4; h.gain.value = 0.28;
    o.connect(g); o2.connect(h); h.connect(g); g.connect(b); A7.notes++;
    o.onended = () => { A7.notes--; try { g.disconnect(); h.disconnect(); } catch (_) {} };
    o.start(t); o2.start(t); o.stop(t + L + 0.05); o2.stop(t + L + 0.05);
  };
  const ch7 = Warm.chime; Warm.chime = function (freqs, gap, v) { ch7.call(this, freqs.map(f => f > 660 ? f / 2 : f), gap, v); };

  // vinyl: a quieter, lower dust instead of bright clicks
  Warm.crackle = function (on) {
    const a = Sfx.ctx; if (!a) return;
    if (on && !this.cr) {
      const n = a.sampleRate * 2, buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() < 0.0005 ? (Math.random() * 2 - 1) * 0.45 : 0) + (Math.random() * 2 - 1) * 0.01;
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = buf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 1500; f.Q.value = 0.4;
      g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.linearRampToValueAtTime(0.07, a.currentTime + 2); s.connect(f); f.connect(g); g.connect(Sfx.master); s.start(); this.cr = { s, g };
    } else if (!on && this.cr) { const { s, g } = this.cr; this.cr = null; g.gain.linearRampToValueAtTime(0, a.currentTime + 1.5); setTimeout(() => { try { s.stop(); g.disconnect(); } catch (_) {} }, 1700); }
  };

  // 6. the radio has a story: four warm progressions, each section breathes differently, the melody stays low
  const PROG = [
    [[57, 60, 64, 67], [50, 57, 60, 64], [55, 59, 62, 65], [48, 55, 59, 64]], // Am7 Dm9 G7 Cmaj7
    [[53, 57, 60, 64], [52, 55, 59, 64], [50, 53, 57, 60], [52, 56, 59, 62]], // Fmaj7 Em7 Dm7 E7
    [[48, 52, 55, 59], [57, 60, 64, 67], [53, 57, 60, 65], [55, 59, 62, 67]], // Cmaj7 Am7 F Gsus
    [[45, 52, 57, 60], [53, 57, 60, 64], [48, 55, 60, 64], [52, 55, 59, 64]], // Am Fmaj7 C Em
  ];
  const PEN = [60, 62, 64, 67, 69, 72, 74, 76];
  Radio.tick = function () {
    const a = Sfx.ctx, bar = 3.4; if (!this.bus) return;
    if (this.on && performance.now() > this.next && !TALK.on) this.say();
    while (this.t0 + this.bar * bar < a.currentTime + 1) {
      const t = this.t0 + this.bar * bar, sec = Math.floor(this.bar / 8), pr = PROG[Math.floor(hash(sec, 1, 11) * PROG.length)], ch = pr[this.bar % 4], f = m => 440 * Math.pow(2, (m - 69) / 12);
      const mood = Math.floor(hash(sec, 2, 13) * 4); // 0 calm pads, 1 + soft kick, 2 + busier melody, 3 sparse night
      ch.forEach((m, i) => Warm.note(t + i * 0.04, f(m), bar * 0.9, mood === 3 ? 0.034 : 0.042, this.bus));
      Warm.note(t, f(ch[0] - 12), bar * 0.5, 0.06, this.bus); if (mood !== 3) Warm.note(t + bar / 2, f(ch[0] - 12 + (this.bar % 2 ? 7 : 0)), bar * 0.4, 0.045, this.bus);
      if (mood === 1 || mood === 2) for (let k = 0; k < 4; k++) {
        const o = a.createOscillator(), g2 = a.createGain(), tk = t + k * bar / 4; o.frequency.setValueAtTime(100, tk); o.frequency.exponentialRampToValueAtTime(45, tk + 0.15);
        g2.gain.setValueAtTime(k % 2 ? 0.02 : 0.06, tk); g2.gain.exponentialRampToValueAtTime(0.0001, tk + 0.2); o.connect(g2); g2.connect(this.bus); o.onended = () => g2.disconnect(); o.start(tk); o.stop(tk + 0.25);
      }
      const dens = [0.35, 0.45, 0.7, 0.2][mood], lift = sec % 3 === 2 ? 2 : 0;
      for (let k = 0; k < 4; k++) if (hash(this.bar, k, 3) < dens) Warm.note(t + (k + hash(this.bar, k, 5) * 0.5) * bar / 4, f(PEN[Math.min(PEN.length - 1, Math.floor(hash(this.bar, k, 7) * (PEN.length - 2)) + lift)]), 0.6, 0.032, this.bus);
      this.bar++;
    }
  };
}


