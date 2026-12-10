// ТЁПЛЫЙ ЛАМПОВЫЙ ЗВУК — отдельный модуль для любой игры (Web Audio). Без библиотек.
// Правило: ../../03-muzyka-i-zvuk/TEPLYY_ZVUK.md. Проверка без браузера: node test-zvuk.mjs (поддельный AudioContext).
export function createWarmAudio(ctx) {
  const A = { ctx, live: 0, notes: 0, last: {}, maxLive: 22, maxNotes: 40 };
  const master = A.master = ctx.createGain(); master.gain.value = 0.55;
  const lp = A.lp = ctx.createBiquadFilter(), hs = ctx.createBiquadFilter(), ls = ctx.createBiquadFilter(), cp = ctx.createDynamicsCompressor();
  lp.type = 'lowpass'; lp.frequency.value = 3400; lp.Q.value = 0.5; hs.type = 'highshelf'; hs.frequency.value = 2200; hs.gain.value = -5;
  ls.type = 'lowshelf'; ls.frequency.value = 220; ls.gain.value = 2; cp.threshold.value = -18; cp.knee.value = 24; cp.ratio.value = 3; cp.attack.value = 0.01; cp.release.value = 0.25;
  master.connect(lp); lp.connect(hs); hs.connect(ls); ls.connect(cp); cp.connect(ctx.destination);
  const n = ctx.sampleRate * 2, noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate), ch = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
  const soft = f => { while (f > 880) f /= 2; return f; }, tame = f => f > 1200 ? 1200 + (f - 1200) * 0.35 : f;
  A.gate = (key, ms) => { const t = ctx.currentTime * 1000; if (key in A.last && t - A.last[key] < ms) return false; A.last[key] = t; return true; };
  const end = (node, ...more) => { node.onended = () => { A.live--; node.disconnect(); for (const m of more) m.disconnect(); }; };
  // мягкий тон: без square/saw, высокое на октаву ниже, случайная высота ±4 %, атака 12 мс, лимит, отключение после конца
  A.tone = ({ freq = 440, freqEnd = 0, dur = 0.2, type = 'sine', gain = 0.2, delay = 0 } = {}) => {
    if (A.live >= A.maxLive) return null;
    const t = ctx.currentTime + delay, k = 0.96 + Math.random() * 0.08, f0 = soft(freq), r = f0 / freq, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type === 'square' || type === 'sawtooth' ? 'triangle' : type; o.frequency.setValueAtTime(f0 * k, t); if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd * r * k), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); A.live++; end(o, g); o.start(t); o.stop(t + dur + 0.05); return o;
  };
  // шум (выстрел, удар, ветер): окраска без шипения; шумное — дисгармония, поэтому громкость ×0,5
  A.noise = ({ dur = 0.2, type = 'lowpass', freq = 1000, freqEnd = 0, q = 1, gain = 0.4 } = {}) => {
    if (A.live >= A.maxLive) return null;
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = 0.92 + Math.random() * 0.16;
    f.type = type; f.Q.value = Math.min(q, 1); f.frequency.setValueAtTime(tame(freq), t); if (freqEnd) f.frequency.exponentialRampToValueAtTime(tame(freqEnd), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain * 0.5, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); A.live++; end(s, f, g); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return s;
  };
  // тёплая нота музыки: 2 голоса, хвост ≤ 3,2 с, расстройка числом (без вечного LFO), лимит 40
  A.note = (t, f, dur, v, dest = master) => {
    if (A.notes >= A.maxNotes) return null;
    const g = ctx.createGain(), L = Math.min(3.2, dur + 1.2), det = Math.random() * 12 - 6, o = ctx.createOscillator(), o2 = ctx.createOscillator(), h = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.03); g.gain.exponentialRampToValueAtTime(v * 0.45, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + L);
    o.frequency.value = f; o.detune.value = det; o2.type = 'triangle'; o2.frequency.value = f; o2.detune.value = det + 4; h.gain.value = 0.28;
    o.connect(g); o2.connect(h); h.connect(g); g.connect(dest); A.notes++; o.onended = () => { A.notes--; g.disconnect(); h.disconnect(); o.disconnect(); o2.disconnect(); };
    o.start(t); o2.start(t); o.stop(t + L + 0.05); o2.stop(t + L + 0.05); return o;
  };
  // сигнал интерфейса — короткий консонанс, высокие ноты на октаву ниже
  A.chime = (freqs, gap = 0.1, v = 0.06) => { const t = ctx.currentTime + 0.01; freqs.forEach((f, i) => A.note(t + i * gap, f > 660 ? f / 2 : f, 0.25, v)); };
  // «заглушить мир» в драматический момент и вернуть
  A.muffle = on => lp.frequency.setTargetAtTime(on ? 650 : 3400, ctx.currentTime, on ? 0.15 : 0.4);
  return A;
}
// Радио с развитием: 4 последовательности, настроение меняется каждые 8 тактов по сиду (0 аккорды, 1 + бочонок, 2 гуще мелодия, 3 редкая ночь)
export const PROG = [[[57, 60, 64, 67], [50, 57, 60, 64], [55, 59, 62, 65], [48, 55, 59, 64]], [[53, 57, 60, 64], [52, 55, 59, 64], [50, 53, 57, 60], [52, 56, 59, 62]],
  [[48, 52, 55, 59], [57, 60, 64, 67], [53, 57, 60, 65], [55, 59, 62, 67]], [[45, 52, 57, 60], [53, 57, 60, 64], [48, 55, 60, 64], [52, 55, 59, 64]]];
const PEN = [60, 62, 64, 67, 69, 72, 74, 76], hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }, mf = m => 440 * Math.pow(2, (m - 69) / 12);
export function radioBar(A, bus, bar, t, len = 3.4) {
  const sec = Math.floor(bar / 8), prog = Math.floor(hash(sec, 11) * PROG.length), mood = Math.floor(hash(sec, 13) * 4), ch = PROG[prog][bar % 4];
  ch.forEach((m, i) => A.note(t + i * 0.04, mf(m), len * 0.9, mood === 3 ? 0.034 : 0.042, bus)); A.note(t, mf(ch[0] - 12), len * 0.5, 0.06, bus);
  const dens = [0.35, 0.45, 0.7, 0.2][mood], lift = sec % 3 === 2 ? 2 : 0; let mel = 0;
  for (let k = 0; k < 4; k++) if (hash(bar * 4 + k, 3) < dens) { A.note(t + k * len / 4, mf(PEN[Math.min(PEN.length - 1, Math.floor(hash(bar * 4 + k, 7) * (PEN.length - 2)) + lift)]), 0.6, 0.032, bus); mel++; }
  return { prog, mood, mel };
}
