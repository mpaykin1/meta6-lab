// РЕЖИССЁР ПРЕЗЕНТАЦИИ И РАЗГОВОРЫ: сцена = разговор (мир СТОИТ) → короткие действия внутри разговора → экшен 12 с.
// На каждом круге та же сцена с новыми подробностями; поступки игрока складываются в легенду о нём.
// Правило: ../../04-syuzhet-i-scenarii/PREZENTACIYA_KRUGI.md. Разговоры оформлены как в Mayhem City: SYUZHET_ZHIVOY_MIR.md §A.
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);

// ---- Разговор (ядро без DOM): view = { show(who, text), hide() }. Тап раньше 260 мс не листает (не проскочить случайно).
export function createTalk(view, now = () => Date.now()) {
  const T = { on: false, q: [], end: null, t0: 0, said: [] };
  T.say = (lines, end) => { if (T.on) { T.q.push(...lines); const e0 = T.end; T.end = () => { e0 && e0(); end && end(); }; return; }
    T.on = true; T.q = lines.slice(); T.end = end || null; T.next(); };
  T.next = () => { const L = T.q.shift(); if (!L) { T.on = false; view.hide(); const e = T.end; T.end = null; e && e(); return; }
    T.t0 = now(); T.said.push(L); view.show(L[0], L[1]); };
  T.tap = () => { if (T.on && now() - T.t0 > 260) { T.next(); return true; } return false; };
  T.skip = () => { if (!T.on) return; T.said.push(...T.q); T.q = []; T.next(); }; // ⏭ — весь разговор; пропущенное — в дневник
  return T;
}
// Мир ждёт: главный цикл не вызывает update, пока идёт разговор. Режиссёр тоже стоит.
export const worldStep = (talk, update, dt) => { if (!talk.on) update(dt); return !talk.on; };
// Оформление реплики (CSS из Mayhem City): у кого какой пузырь
export function bubbleClass(who, text, hasSpeakerOnScreen, styles) { const phone = ['boss', 'radio', 'voice', 'anon'].includes(who) && !hasSpeakerOnScreen;
  return 'bub ' + (styles[who] || 'cap') + (who && text.includes('!') ? ' shout' : '') + (phone ? ' phone' : ''); }

// ---- Сцена → куски. Строка ['act', 'kiss'] — действие посреди разговора (мир оживает на 1,8 с);
// строка [кто, текст, 'crash'] — ждёт события (крушения) и звучит, только когда оно случилось.
export function splitChunks(lines) { const out = [], wait = []; let cur = [];
  for (const l of lines) { if (l[0] === 'act') { if (cur.length) out.push(cur); out.push(l); cur = []; } else if (l[2] === 'crash') wait.push([l[0], l[1]]); else cur.push([l[0], l[1]]); }
  if (cur.length) out.push(cur); return { chunks: out, wait }; }

// ---- Режиссёр: scenes = [{ name, setup(circle), lines(circle) → [...] }]. Круг c → вариант (c-1) % 3: 3 разных вида каждой сцены.
export const variant = circle => (circle - 1) % 3;
export function createDirector(scenes, talk, { actionLen = 12, beat = 1.8, onAct = () => {}, onScene = () => {} } = {}) {
  const D = { i: -1, circle: 1, phase: 'idle', t: 0, actionT: 0, beatT: 0, chunks: [], wait: [], events: 0, events0: 0 };
  const run = () => { const c = D.chunks.shift(); if (!c) { D.phase = 'action'; return; } if (c[0] === 'act') { onAct(c[1]); D.phase = 'beat'; D.beatT = beat; return; } D.phase = 'talk'; talk.say(c, run); };
  D.start = i => { if (talk.on) { talk.q = []; talk.end = null; talk.next(); } if (i >= scenes.length) { i = 0; D.circle++; }
    D.i = i; D.t = 0; D.actionT = 0; D.events0 = D.events; const sc = scenes[i]; sc.setup(D.circle); onScene(sc, D.circle);
    const s = splitChunks([['', `Круг ${D.circle} · ${sc.name}`], ...sc.lines(D.circle)]); D.chunks = s.chunks; D.wait = s.wait; run(); };
  D.event = () => { D.events++; };   // крушение / взрыв / кит — то, чего ждут строки 'crash'
  D.tick = dt => { if (talk.on) return D.phase; D.t += dt;
    if (D.phase === 'beat' && (D.beatT -= dt) <= 0) run();
    if (D.wait.length && D.events > D.events0) { talk.say(D.wait.splice(0)); return 'talk'; }
    if (D.phase === 'action' && (D.actionT += dt) > actionLen) D.start(D.i + 1);
    return D.phase; };
  return D;
}
// ---- Автопилот презентации: едет по точкам сам, но палец игрока сразу забирает управление и держит его 3 с после отпускания.
export function pathPilot(pts, speed = 1, reach = 90) { let i = 0; return P => { while (i < pts.length - 1 && dist(P.x, P.y, pts[i][0], pts[i][1]) < reach) i++;
  const [tx, ty] = pts[i], a = Math.atan2(ty - P.y, tx - P.x); return [Math.cos(a), Math.sin(a), i === pts.length - 1 && dist(P.x, P.y, tx, ty) < 20 ? 0 : speed]; }; }
export function steer(stick, pilot, P, now, state) { if (stick[2]) { state.lastTouch = now; return stick; } if (pilot && now - (state.lastTouch ?? -9) > 3) return pilot(P); return [0, 0, 0]; }

// ---- Легенда: что делал игрок в прошлых кругах, то о нём и рассказывают (поступки → тон → разговор у бара).
// deeds: passengers (сбросил пассажирский), left (бросил), saved, cargo, spared, gave, kidCar, wolves, sunk
export function legend(d, table, circle = 1) { const good = (d.saved || 0) * 2 + (d.cargo || 0) + (d.spared || 0) + (d.gave || 0) + (d.kidCar ? 2 : 0) + (d.wolves || 0) * 0.3, bad = (d.passengers || 0) * 3 + (d.left || 0) * 2, tone = good - bad, more = circle > 1;
  if ((d.passengers || 0) > 0 && tone < 0) return { tone: -1, key: 'bad', lines: table.bad.concat(more && table.bad2 ? table.bad2 : []) };
  if (tone >= 3) return { tone: 1, key: 'good', lines: table.good.concat(more && table.good2 ? table.good2 : []) };
  if ((d.sunk || 0) > 1) return { tone: 0, key: 'fear', lines: table.fear };
  return { tone: 0, key: 'none', lines: table.none }; }
