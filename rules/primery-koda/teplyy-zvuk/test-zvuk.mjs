// node rules/primery-koda/teplyy-zvuk/test-zvuk.mjs — поддельный AudioContext: нет режущих волн и писков, лимиты держатся, узлы отключаются (нет утечки), радио развивается.
import assert from 'node:assert/strict';
import { createWarmAudio, radioBar } from './zvuk.mjs';
class Param { constructor(v = 0) { this.value = v; this.points = []; } setValueAtTime(v) { this.points.push(v); } linearRampToValueAtTime(v) { this.points.push(v); } exponentialRampToValueAtTime(v) { this.points.push(v); } setTargetAtTime(v) { this.value = v; } }
const made = { osc: [], src: [] }, connected = new Set();
class Node { constructor() { this.outs = []; this.gain = new Param(1); this.frequency = new Param(440); this.Q = new Param(1); this.detune = new Param(0); this.playbackRate = new Param(1); this.threshold = new Param(); this.knee = new Param(); this.ratio = new Param(); this.attack = new Param(); this.release = new Param(); }
  connect(n) { this.outs.push(n); connected.add(this); return n; } disconnect() { this.outs = []; connected.delete(this); } start() {} stop(t) { this.stopAt = t; } }
const ctx = { currentTime: 0, sampleRate: 8000, destination: new Node(),
  createGain: () => new Node(), createBiquadFilter: () => new Node(), createDynamicsCompressor: () => new Node(),
  createOscillator() { const o = new Node(); o.type = 'sine'; made.osc.push(o); return o; }, createBufferSource() { const s = new Node(); made.src.push(s); return s; },
  createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) };
const finish = () => { for (const n of [...made.osc, ...made.src]) if (n.stopAt !== undefined && n.stopAt <= ctx.currentTime && n.onended && !n.done) { n.done = true; n.onended(); } };
const A = createWarmAudio(ctx);
// резкие волны и писки превращаются в мягкие
for (const type of ['square', 'sawtooth', 'sine']) A.tone({ freq: 2400, freqEnd: 900, type });
assert.ok(made.osc.every(o => o.type !== 'square' && o.type !== 'sawtooth'), 'нет square/saw');
assert.ok(made.osc.every(o => o.frequency.points[0] <= 880 * 1.04), 'писков выше 880 Гц нет');
// лимит одновременных эффектов
for (let i = 0; i < 100; i++) A.noise({ freq: 2600 }); assert.ok(A.live <= 22, `одновременно ≤ 22: ${A.live}`);
// после конца всё отключено — утечки нет
ctx.currentTime = 10; finish(); assert.equal(A.live, 0, 'все эффекты закончились и отключились');
// радио: 64 такта — несколько последовательностей и настроений, нот одновременно ≤ 40, после конца — 0
const bus = A.master, seen = new Set(), moods = new Set();
for (let bar = 0; bar < 64; bar++) { const r = radioBar(A, bus, bar, ctx.currentTime); seen.add(r.prog); moods.add(r.mood); assert.ok(A.notes <= 40); ctx.currentTime += 3.4; finish(); }
assert.ok(seen.size >= 3 && moods.size >= 3, `радио развивается: последовательностей ${seen.size}, настроений ${moods.size}`);
ctx.currentTime += 10; finish(); assert.equal(A.notes, 0, 'ноты закончились — граф пустой');
const leftovers = [...made.osc, ...made.src].filter(n => connected.has(n)); assert.equal(leftovers.length, 0, 'ни один источник не остался подключённым');
// паузы между одинаковыми звуками
ctx.currentTime = 100; assert.ok(A.gate('uzi', 60)); assert.ok(!A.gate('uzi', 60)); ctx.currentTime += 0.07; assert.ok(A.gate('uzi', 60));
console.log('ИТОГ: PASS — тёплый тракт, без писков, лимиты, нет утечки, радио с развитием');
