// Проверка без браузера: node rules/primery-koda/nizkie-vystrely/test.mjs
import { LOWV, LGAIN } from './golosa.mjs';
let bad = 0; const ok = (v, t) => { console.log(v ? 'OK  ' : 'FAIL', t); if (!v) bad = 1; };
const K = ['bullet', 'shot', 'arc', 'pulse', 'rail', 'rocket'], E = ['metal', 'volt', 'fire', 'frost', 'acid', 'earth'], G = [];
for (const k of K) for (const e of E) G.push(LOWV.gunVoice({ seed: 7 + G.length * 13, kind: k, ele: e, rate: k === 'bullet' ? 8 : 1.5, big: k === 'rocket' ? 2 : 0 }));
const sig = h => JSON.stringify(h), all = G.flatMap(g => g.alts.flat());
ok(new Set(G.map(g => sig(g.alts))).size === G.length, G.length + ' пушек, одинаковых нет');
ok(G.every(g => g.alts.length >= 4 && new Set(g.alts.map(sig)).size === g.alts.length), 'у каждой пушки не меньше 4 разных фраз');
ok(all.every(y => LGAIN[y.s]), 'все звуки из низкого банка');
ok(all.every(y => !y.lp || y.lp <= 1700), 'срез не выше 1700 Гц');
ok(sig(LOWV.gunVoice({ seed: 7, kind: 'bullet', ele: 'metal', rate: 8 }).alts) === sig(G[0].alts), 'та же пушка звучит своим голосом');
const S = LOWV.install({ explosion: { hit: [{ s: 'clink', r: [1, 2], lp: 6000, hp: 900 }] }, x: { grain: [{ s: 'glitch' }] } });
ok(!sig(S.explosion).includes('clink') && !sig(S.x).includes('"glitch"') && S.explosion.hit[0].lp <= 1500, 'звон и писк в старых звуках заменены');
process.exit(bad);
