/* ================= NOCTURNE v0.7 · A-017 body + navigable waterfront district =================
   Source: pipeline in projects/nocturne-android-consciousness/v07/pipeline (Blender 5.3 bpy, Rigify skeleton,
   IK-baked clips, contact gate). Surfaces are generated from the bounds of the original city models
   (CITY-05/06 roofs, CITY-10 fire-escape decks measured from its sprite alpha, CITY-18 pedestal pier) plus the
   new CITY-21 catwalk asset made by the same pipeline. One authoritative kinematic body, stepped inside the
   existing WorldClock.simulate -> updateGame; no second loop. Units: 1 world unit = 1/0.615 m (A-017 = 1.95 m). */
const A17 = __A017_DATA__;
const CW = __CATWALK_DATA__;
const U = 0.615, GRAV = 9.81 * U, JUMP_V = 3.35, AIR_CTRL = 1.4, RUN_HOLD = 0.9;
const FPS17 = A17.fps, PXM = A17.px_per_m;
N['CITY-21'] = { img: CW.img, w: CW.w, h: CW.h, origin: CW.origin, scale: CW.scale, lights: [], bounds: [[0, 0, -.2], [CW.dx, CW.dy + .52, .2]] };
{ const im = new Image(); im.src = CW.img; imgs['CITY-21'] = im; }
// Fire-escape deck rows (px) measured from the CITY-10 sprite alpha: decks are the 67-px-wide rows.
const ESC_DECK_ROWS = [184, 143, 101, 59, 19], ESC_HALF = .44, ESC_FLIGHT = .36;
const district = (() => {
  const B = [], S = [], walls = [];
  for (const o of city) if ((o.id === 'CITY-05' || o.id === 'CITY-06') && o.z > 5.5 && o.z < 7.2) {
    const a = N[o.id]; B.push({ x: o.x, z: o.z, half: a.bounds[1][0] * o.s, top: o.y + a.bounds[1][1] * o.s, even: o.id === 'CITY-05' });
  }
  B.sort((a, b) => a.x - b.x);
  const seg = (lane, x0, y0, x1, y1, z, kind, extra = {}) => { const s = { lane, x0, y0, x1, y1, z, kind, id: S.length, ...extra }; S.push(s); return s; };
  B.forEach((b, i) => { b.i = i; b.roof = seg('roof', b.x - b.half, b.top, b.x + b.half, b.top, b.z + .3, 'roof', { b: i }); walls.push({ x0: b.x - b.half, x1: b.x + b.half, top: b.top }); });
  const bridges = [];
  for (let i = 0; i + 1 < B.length; i++) {
    const a = B[i], c = B[i + 1], x0 = a.x + a.half, x1 = c.x - c.half;
    if (x1 - x0 < .3 || x1 - x0 > 2.6) continue;
    const z = (a.z + c.z) / 2 + .3, rising = c.top > a.top;
    seg('roof', x0, a.top, x1, c.top, z - .02, 'bridge', { span: [i, i + 1] });
    bridges.push({ id: 'CITY-21', x: rising ? x0 : x1, y: rising ? a.top : c.top, z: z + .02, s: (x1 - x0) / CW.dx, phase: 0, flip: !rising });
  }
  for (const o of bridges) city.push(o);
  city.sort((a, b) => a.z - b.z);
  const esc = [];
  for (const o of city) if (o.id === 'CITY-10') {
    const b = B.find(b => Math.abs(b.x - (o.x - .33)) < .02 && b.even); if (!b) continue;
    const a = N['CITY-10'], lane = 'esc' + esc.length, cx = o.x, z = o.z - .02;
    const ys = ESC_DECK_ROWS.map(r => o.y + (a.origin[1] - r) / a.scale * o.s);
    const decks = ys.map((y, k) => seg(lane, cx - ESC_HALF, y, cx + ESC_HALF, y, z, 'deck', { k, b: b.i }));
    const flights = [];
    for (let k = 0; k < 4; k++) { const e0 = k % 2 === 0 ? -ESC_FLIGHT : ESC_FLIGHT; flights.push(seg(lane, cx + e0, ys[k], cx - e0, ys[k + 1], z, 'flight', { k, b: b.i })); }
    esc.push({ lane, cx, z, decks, flights, b: b.i }); b.esc = esc.length - 1;
  }
  let pier = null;
  for (const o of city) if (o.id === 'CITY-18') { const a = N['CITY-18']; const h = a.bounds[1][0] * o.s, top = o.y + a.bounds[1][1] * o.s; pier = seg('pier', o.x - h, top, o.x + h, top, o.z + .65, 'pier'); }
  return { B, S, walls, esc, pier, bridges };
})();
const yAt = (s, x) => s.x0 === s.x1 ? s.y0 : s.y0 + (s.y1 - s.y0) * clamp((x - s.x0) / (s.x1 - s.x0), 0, 1);
const spanOf = s => [Math.min(s.x0, s.x1), Math.max(s.x0, s.x1)];
const walker = { active: false, placed: false, dormant: false, x: player.x, y: player.y, z: player.z + .3, lane: 'roof', surf: null, v: 0, vx: 0, vy: 0, air: false,
  facing: -1, clip: 'idle', clipT: 0, hold: 0, cameraBlend: 0, camY: player.y, camZ: player.z, peak: 0, dropIgnore: -1, dropUntil: 0, sunkAt: -1, alpha: 1,
  transit: null, repairT: 0, safe: null, stopScale: 1, prevView: 0, lastEvent: '' };
window.__walker = walker; window.__district = district;
const walkKeys = new Map(), walkPointers = new Map();
let walkJump = false, walkDrop = false, walkAct = false;
function walkInput() { let d = 0, v = 0; for (const a of [...walkKeys.values(), ...walkPointers.values()]) { d += a[0]; v += a[1]; } return [Math.sign(d), Math.sign(v)]; }
function setClip(n) { walker.clip = n; walker.clipT = 0; walker.lastEvent = n; }
const clipLen = n => A17.clips[n].n / FPS17;
const clipDone = () => walker.clipT >= clipLen(walker.clip) - 1e-6;
function surfaceUnder(lane, x, y, tol = .06) { return district.S.find(s => s.lane === lane && x >= spanOf(s)[0] - 1e-6 && x <= spanOf(s)[1] + 1e-6 && Math.abs(yAt(s, x) - y) < tol) || null; }
function placeInitial() {
  const s = surfaceUnder('roof', player.x, player.y, .1) || district.B.reduce((a, b) => Math.abs(b.x - player.x) < Math.abs(a.x - player.x) ? b : a).roof;
  walker.surf = s; walker.lane = 'roof'; walker.x = clamp(player.x, spanOf(s)[0], spanOf(s)[1]); walker.y = yAt(s, walker.x); walker.z = s.z; walker.placed = true; walker.safe = { surf: s.id, x: walker.x };
}
function laneCandidates(lane, x, y) {
  const out = district.S.filter(s => s.lane === lane);
  if (lane.startsWith('esc')) {
    const e = district.esc.find(e => e.lane === lane), b = district.B[e.b];
    if (y > b.top + .02 && x > b.x - b.half && x < b.x + b.half) out.push(b.roof);
    if (district.pier) out.push(district.pier);
  } else if (lane === 'pier') for (const e of district.esc) out.push(...e.decks);
  return out;
}
function land(s) {
  const fall = walker.peak - walker.y;
  walker.air = false; walker.surf = s; walker.lane = s.lane; walker.vy = 0; walker.y = yAt(s, walker.x);
  if (s.kind !== 'flight') walker.safe = { surf: s.id, x: walker.x };
  walker.v = Math.min(Math.abs(walker.vx), 3.1 * U);
  setClip(fall > 1.8 ? 'hit' : 'jump_land');
  if (fall > 1.8) { scanAt = t; walker.v = 0; }
}
function goAir(vy) { walker.air = true; walker.vy = vy; walker.vx = walker.facing * walker.v; walker.peak = walker.y; walker.surf = null; if (vy <= 0) setClip('jump_air'); }
function nextSurface(s, endX, endY, dirn) {
  if (s.kind === 'flight') return district.S.find(o => o.lane === s.lane && o.kind === 'deck' && Math.abs(o.y0 - endY) < .03) || null;
  if (s.kind === 'deck') return null;                                   // decks: flights are taken only by explicit ▲/▼ intent
  return district.S.find(o => o !== s && o.lane === s.lane && o.kind !== 'flight' && (
    (Math.abs(o.x0 - endX) < .03 && Math.abs(o.y0 - endY) < .03 && Math.sign(o.x1 - o.x0) === dirn) ||
    (Math.abs(o.x1 - endX) < .03 && Math.abs(o.y1 - endY) < .03 && Math.sign(o.x0 - o.x1) === dirn))) || null;
}
function interactTarget() {
  const s = walker.surf; if (!s) return null;
  if (s.lane === 'roof' && s.kind === 'roof') {
    const b = district.B[s.b];
    const c = [];
    if (b.even && b.esc !== undefined) c.push({ kind: 'door', esc: b.esc, d: Math.abs(b.x + .8 - walker.x), r: .35 });
    if (ventBroken && Math.abs(b.x - roof.x) < .1) c.push({ kind: 'repair', d: Math.abs(vent.x - walker.x), r: .7 });
    if (!captured && Math.abs(actor.y - walker.y) < .2) c.push({ kind: 'lyra', d: Math.abs(actor.x - walker.x), r: .9 });
    const best = c.filter(o => o.d < o.r).sort((a, b) => a.d - b.d)[0]; if (best) return best;
  }
  if (s.kind === 'pier' && missionDone && !marine.active) return { kind: 'boat' };
  return { kind: 'scan' };
}
function doInteract(tg) {
  if (tg.kind === 'door') { walker.transit = { at: t, esc: tg.esc, done: false }; }
  else if (tg.kind === 'boat') { exitWalk(true); beginCanal(); }
  else { scanAt = t; }
}
function respawn() {
  const s = district.S[walker.safe?.surf ?? district.esc[0].decks[0].id];
  walker.surf = s; walker.lane = s.lane; walker.x = clamp(walker.safe?.x ?? s.x0, spanOf(s)[0], spanOf(s)[1]); walker.y = yAt(s, walker.x); walker.z = s.z;
  walker.air = false; walker.v = walker.vx = walker.vy = 0; walker.sunkAt = -1; setClip('recovery');
}
const LOCKED = new Set(['turn', 'jump_anticipation', 'jump_takeoff', 'interact', 'hit', 'shutdown', 'recovery', 'jump_land']);
function updateWalker(dt, time) {
  walker.cameraBlend += ((walker.active ? 1 : 0) - walker.cameraBlend) * (1 - Math.exp(-dt * 2.2));
  walker.clipT += dt;
  if (!walker.placed) { walker.camY = player.y; walker.camZ = player.z; return; }
  if (walker.sunkAt >= 0) { if (time - walker.sunkAt > 1.6) respawn(); return; }
  if (walker.transit) {
    const k = (time - walker.transit.at) / 1.4; walker.alpha = clamp(Math.abs(1 - 2 * k), 0, 1);
    if (k >= .5 && !walker.transit.done) {
      const e = district.esc[walker.transit.esc], s = e.decks[0];
      walker.surf = s; walker.lane = s.lane; walker.x = e.cx; walker.y = s.y0; walker.z = s.z; walker.transit.done = true; walker.safe = { surf: s.id, x: walker.x };
    }
    if (k >= 1) { walker.transit = null; walker.alpha = 1; }
    syncPlayer(); return;
  }
  let [d, vert] = walker.active ? walkInput() : [0, 0];
  const jump = walkJump && walker.active, drop = walkDrop && walker.active, act = walkAct && walker.active;
  walkJump = walkDrop = walkAct = false;
  walker.hold = d ? walker.hold + dt : 0;
  const C = A17.clips, c = walker.clip;
  if (walker.air) {
    if (jump && time - (walker.leftAt ?? -9) < .15 && walker.vy <= 0) { walker.vy = JUMP_V; if (d) { walker.facing = d; walker.vx = d * Math.max(Math.abs(walker.vx), 1.4); } walker.leftAt = -9; }   // coyote time
    const target = d * Math.max(Math.abs(walker.vx), 1.05 * U);
    walker.vx += clamp(target - walker.vx, -AIR_CTRL * dt, AIR_CTRL * dt);
    const px = walker.x, py = walker.y;
    walker.vy -= GRAV * dt; walker.x += walker.vx * dt; walker.y += walker.vy * dt; walker.peak = Math.max(walker.peak, walker.y);
    if (walker.vx) walker.facing = walker.vx < 0 ? -1 : 1;
    if (walker.lane === 'roof') for (const w of district.walls) if (walker.x > w.x0 && walker.x < w.x1 && walker.y < w.top - .04) { walker.x = px <= w.x0 ? w.x0 - 1e-3 : w.x1 + 1e-3; walker.vx = 0; }
    if (walker.lane.startsWith('esc') && time > (walker.noRoofUntil || 0)) { const e = district.esc.find(e => e.lane === walker.lane), b = district.B[e.b]; if (walker.y > b.top + .02 && walker.x > b.x - b.half && walker.x < b.x + b.half) walker.lane = 'roof'; }
    if (walker.vy <= 0) for (const s of laneCandidates(walker.lane, walker.x, walker.y)) {
      if (s.id === walker.dropIgnore && time < walker.dropUntil) continue;
      const [a, b2] = spanOf(s); if (walker.x < a || walker.x > b2) continue;
      const sy = yAt(s, walker.x); if (py >= sy - .002 && walker.y <= sy) { land(s); break; }
    }
    if (walker.air && c !== 'jump_air' && c !== 'jump_takeoff') setClip('jump_air');
    if (walker.y < -.25) { walker.sunkAt = time; splashAt = { x: walker.x, z: walker.z, at: time }; walker.air = false; }
    if (walker.air) { const z = walker.lane === 'roof' ? (district.S.find(s => s.lane === 'roof' && walker.x >= spanOf(s)[0] && walker.x <= spanOf(s)[1])?.z ?? walker.z) : walker.z; walker.z += (z - walker.z) * (1 - Math.exp(-dt * 6)); }
    syncPlayer(); return;
  }
  // ----- grounded state machine -----
  const s = walker.surf;
  if (LOCKED.has(c)) {
    if (c === 'jump_land' || c === 'hit') walker.v *= Math.exp(-dt * 7);
    else if (c === 'interact' || c === 'turn' || c === 'shutdown' || c === 'recovery') walker.v *= Math.exp(-dt * 10);
    if (c === 'interact' && walker.pending && walker.clipT >= .5) { const p = walker.pending; walker.pending = null; doInteract(p); }
    if (clipDone()) {
      if (c === 'turn') { walker.facing = -walker.facing; setClip('idle'); }
      else if (c === 'jump_anticipation') setClip('jump_takeoff');
      else if (c === 'jump_takeoff') { if (d) { walker.facing = d; walker.v = Math.max(walker.v, 1.4); } goAir(JUMP_V); setClip('jump_air'); }   // deliberate leap: ≥1.25 u/s forward
      else if (c === 'shutdown') walker.clipT = clipLen('shutdown');   // hold the final dormant frame
      else setClip(walker.v > .4 * U && d ? 'walk' : 'idle');
    }
  } else if (c === 'repair') {
    walker.v = 0; walker.repairT += dt;
    if (walker.repairT > 2.4) { ventBroken = false; fragments = fragments.filter(f => Math.abs(f.p[0] - vent.x) > 1.6); setClip('idle'); }
  } else if (walker.active) {
    if (act) { const tg = interactTarget(); if (tg?.kind === 'repair') { walker.repairT = 0; setClip('repair'); } else if (tg) { walker.pending = tg; setClip('interact'); } }
    else if (jump && !(s.kind === 'deck' && vert > 0 && (fb => fb && (!d || d === Math.sign(fb.x1 - fb.x0)))(nearFlight(s, 1)))) { walker.v *= .85; setClip('jump_anticipation'); }
    else if (drop) dropFrom(s, time);
    else {
      if (s.kind === 'deck' && vert !== 0) enterFlight(s, vert, d);
      const onFlight = walker.surf.kind === 'flight', fl = walker.surf;
      const up = onFlight && (fl.x1 - fl.x0) * walker.facing > 0;
      const moving = onFlight ? (up ? 'stairs_up' : 'stairs_down') : (walker.hold > RUN_HOLD ? 'run' : 'walk');
      if (c === 'idle') { if (d && d !== walker.facing) setClip('turn'); else if (d) setClip(onFlight ? moving : 'start'); }
      else if (c === 'start') { walker.v = C.start.speed_curve[Math.min(C.start.n - 1, Math.floor(walker.clipT * FPS17))] * U; if (!d) { walker.stopScale = 1; setClip('stop'); } else if (clipDone()) setClip(moving); }
      else if (c === 'walk' || c === 'run' || c === 'stairs_up' || c === 'stairs_down') {
        if (!d || d !== walker.facing) { if (onFlight) { walker.v = 0; setClip('idle'); } else { walker.stopScale = walker.v / (1.05 * U); setClip('stop'); } }
        else { if (c !== moving) setClip(moving); walker.v = (moving === 'run' ? C.run.speed_mps : moving === 'walk' ? C.walk.speed_mps : C.stairs_up.speed_mps) * U; }
      } else if (c === 'stop') { walker.v = C.stop.speed_curve[Math.min(C.stop.n - 1, Math.floor(walker.clipT * FPS17))] * U * clamp(walker.stopScale, .5, 1.9); if (clipDone() || walker.v < .01 && walker.clipT > .7) setClip('idle'); }
      else if (c === 'jump_air') setClip('idle');
    }
  } else if (c !== 'shutdown' && c !== 'idle') { walker.v *= Math.exp(-dt * 8); if (clipDone() || !LOCKED.has(c)) setClip('idle'); }
  if (walker.air) { syncPlayer(); return; }
  // ----- move along the surface; hand over at shared endpoints; walk off edges -----
  const cur = walker.surf;
  if (cur && walker.v > 1e-4) {
    let nx = walker.x + walker.facing * walker.v * dt;
    const [a, b] = spanOf(cur);
    if (nx < a || nx > b) {
      const endX = nx < a ? a : b, endY = yAt(cur, endX);
      const nxt = nextSurface(cur, endX, endY, walker.facing);
      if (cur.kind === 'deck') { walker.x = endX; walker.v = 0; if (!LOCKED.has(walker.clip)) setClip('idle'); syncPlayer(); return; }   // deck railings
      if (nxt) { walker.surf = nxt; walker.lane = nxt.lane; if (cur.kind === 'flight') { walker.hold = Math.min(walker.hold, .2); walker.v = Math.min(walker.v, 1.05 * U); setClip(d ? 'walk' : 'idle'); } }
      else if (walker.clip === 'jump_anticipation' || walker.clip === 'jump_takeoff') {   // edge leap: take off at the lip, never walk off mid-anticipation
        walker.x = endX; if (d) { walker.facing = d; walker.v = Math.max(walker.v, 1.4); } goAir(JUMP_V); setClip('jump_air'); syncPlayer(); return;
      } else { walker.x = endX; goAir(0); walker.leftAt = time; syncPlayer(); return; }
    }
    walker.x = nx;
  }
  if (walker.surf) {
    const [a, b] = spanOf(walker.surf); walker.x = clamp(walker.x, a, b); walker.y = yAt(walker.surf, walker.x);
    walker.z += (walker.surf.z - walker.z) * (1 - Math.exp(-dt * 6));
    if (walker.surf.kind !== 'flight') walker.safe = { surf: walker.surf.id, x: walker.x };
  }
  syncPlayer();
}
function nearFlight(deck, vert) {
  return district.S.find(f => f.lane === deck.lane && f.kind === 'flight' && (vert > 0 ? Math.abs(f.y0 - deck.y0) < .02 && Math.abs(f.x0 - walker.x) < .12 : Math.abs(f.y1 - deck.y0) < .02 && Math.abs(f.x1 - walker.x) < .12));
}
function enterFlight(deck, vert, d) {
  const f = nearFlight(deck, vert); if (!f) return false;
  const dirn = vert > 0 ? Math.sign(f.x1 - f.x0) : Math.sign(f.x0 - f.x1);
  if (d && d !== dirn) return false;
  walker.surf = f; walker.x = vert > 0 ? f.x0 : f.x1;
  if (walker.facing !== dirn) { walker.facing = dirn; }
  walker.v = 0; setClip(vert > 0 ? 'stairs_up' : 'stairs_down'); walker.hold = Math.max(walker.hold, .01);
  return true;
}
function dropFrom(s, time) {
  if (s.kind === 'roof' && district.B[s.b].esc !== undefined) {
    const e = district.esc[district.B[s.b].esc];
    if (Math.abs(walker.x - e.cx) < ESC_HALF - .05) { walker.lane = e.lane; walker.v = 0; walker.noRoofUntil = time + .8; goAir(.8); walker.z = e.z; setClip('jump_air'); return; }
  }
  if (s.kind === 'deck') {
    if (enterFlight(s, -1, 0)) return;
    walker.dropIgnore = s.id; walker.dropUntil = time + .35; walker.v = 0; goAir(0);
  }
}
function syncPlayer() { player.x = walker.x; player.y = walker.y; player.z = walker.z; }
function walkerCamera(dt) {
  const lead = walker.facing * Math.min(1.6, walker.v * .9 + .35);
  viewTarget = walker.x + lead;
  walker.camY += (walker.y - walker.camY) * (1 - Math.exp(-dt * 2.4));
  walker.camZ += (walker.z - walker.camZ) * (1 - Math.exp(-dt * 2.4));
}
let splashAt = null;
function drawWalkerFX(time) {
  if (!splashAt) return; const age = time - splashAt.at; if (age > 2.2) { splashAt = null; return; }
  const [x, y, s] = project(splashAt.x, 0, splashAt.z + .6), w = s * 1.6;
  fx('FX-11', age < .25 ? 'jet' : age < .75 ? 'drops' : 'ripple', age < .25 ? age : age < .75 ? age - .25 : age - .75, x - w / 2, y - w * .9, w, w * 1.5, .8);
}
function drawPlayer(time) {
  drawWalkerFX(time);
  if (walker.sunkAt >= 0 || walker.alpha <= .01) return;
  const c = A17.clips[walker.clip]; if (!c) return;
  let i = Math.floor(walker.clipT * FPS17); i = c.loop ? i % c.n : Math.min(i, c.n - 1);
  if (!walker.placed && walker.clip === 'idle') i = Math.floor((time + .41) * FPS17) % c.n;
  const dk = walker.facing < 0 ? '90' : '270', pages = c.pages[dk], pg = Math.floor(i / A17.per), j = i % A17.per;
  const im = imgpage('A017/' + walker.clip + dk + pg, pages[pg], A17.w * A17.h * 8 * 4);
  if (j >= A17.per - 2 && pg + 1 < pages.length) imgpage('A017/' + walker.clip + dk + (pg + 1), pages[pg + 1], A17.w * A17.h * 8 * 4);
  if (!im.complete || !im.naturalWidth) return;
  const [x, y, s] = project(walker.placed ? walker.x : player.x, walker.placed ? walker.y : player.y, walker.placed ? walker.z : player.z);
  const f = s * U / PXM, cw = A17.w, ch = A17.h;
  g.save(); g.globalAlpha = walker.alpha;
  g.drawImage(im, (j % A17.pc) * cw, Math.floor(j / A17.pc) * ch, cw, ch, x - A17.origin[0] * f, y - A17.origin[1] * f, cw * f, ch * f);
  // visor bloom: additive halo at the head, breathing with time, dims while dormant
  const dorm = walker.clip === 'shutdown' ? clamp(1 - walker.clipT / 1.2, 0, 1) : walker.clip === 'recovery' ? clamp(walker.clipT / .6, 0, 1) : 1;
  if (dorm > .02) {
    const hy = y - 1.62 * U * s, hx = x + (walker.facing < 0 ? -.06 : .06) * U * s, r = s * .22;
    const q = g.createRadialGradient(hx, hy, 0, hx, hy, r);
    q.addColorStop(0, `rgba(255,214,150,${(.20 + .06 * Math.sin(time * 2.3)) * dorm})`); q.addColorStop(1, 'rgba(255,214,150,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(hx - r, hy - r, 2 * r, 2 * r); g.globalCompositeOperation = 'source-over';
  }
  g.restore(); seen.add('A-017');
}
function walkAvailable() { return missionDone && !flight.active && !marine.packet && !(typeof evacBusy === 'function' && evacBusy()); }
function enterWalk() {
  if (walker.active || !walkAvailable()) return;
  clearInput(); closeCity(); walkKeys.clear(); walkPointers.clear();
  if (!walker.placed) placeInitial();
  walker.active = true; walker.prevView = viewTarget; walker.camY = walker.y; walker.camZ = walker.z;
  $('hud').classList.add('walking'); $('walkPad').hidden = false;
  if (walker.dormant) { walker.dormant = false; setClip('recovery'); }
  saveCheckpoint();
}
function exitWalk(force = false) {
  if (!walker.active) return false;
  if (!force && (walker.air || walker.transit || ['jump_anticipation', 'jump_takeoff'].includes(walker.clip) || walker.surf?.kind === 'flight')) return false;
  walker.active = false; walkKeys.clear(); walkPointers.clear();
  $('hud').classList.remove('walking'); $('walkPad').hidden = true;
  walker.v = 0; setClip('shutdown'); walker.dormant = true;
  viewTarget = marine.active ? marine.x : walker.prevView;
  saveCheckpoint(); return true;
}
function walkerSnapshot() {
  if (!walker.placed) return null;
  const s = district.S[walker.safe?.surf]; if (!s) return null;
  return { v: 1, surf: s.id, lane: s.lane, x: walker.safe.x, facing: walker.facing };
}
function restoreWalker(w) {
  if (!w || w.v !== 1) return;                                  // older saves: optional field, defaults kept
  const s = district.S[w.surf];
  if (!s || s.lane !== w.lane || !Number.isFinite(w.x) || w.x < spanOf(s)[0] - .01 || w.x > spanOf(s)[1] + .01 || s.kind === 'flight') return;
  walker.placed = true; walker.surf = s; walker.lane = s.lane; walker.x = w.x; walker.y = yAt(s, w.x); walker.z = s.z; walker.facing = w.facing < 0 ? -1 : 1;
  walker.safe = { surf: s.id, x: w.x }; walker.dormant = true; setClip('shutdown'); walker.clipT = clipLen('shutdown'); syncPlayer();
}
// ----- input: capture phase so walking never leaks into boat/camera handlers -----
const WALK_KEY = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };
addEventListener('keydown', e => {
  if (!walker.active) return;
  if (WALK_KEY[e.code] || ['Space', 'KeyE', 'KeyF', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); } else return;
  if (e.repeat) return;
  if (WALK_KEY[e.code]) { walkKeys.set(e.code, WALK_KEY[e.code]); if (WALK_KEY[e.code][1] > 0) walkJump = true; if (WALK_KEY[e.code][1] < 0) walkDrop = true; }
  if (e.code === 'Space') { walkKeys.set(e.code, [0, 1]); walkJump = true; }
  if (e.code === 'KeyE') walkAct = true;
  if (e.code === 'KeyF' || e.code === 'Escape') exitWalk();
}, true);
addEventListener('keyup', e => { walkKeys.delete(e.code); }, true);
addEventListener('blur', () => { walkKeys.clear(); walkPointers.clear(); });
for (const [id, a] of [['wLeft', [-1, 0]], ['wRight', [1, 0]], ['wUp', [0, 1]], ['wDown', [0, -1]]]) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); walkPointers.set(e.pointerId, a); if (a[1] > 0) walkJump = true; if (a[1] < 0) walkDrop = true; });
  for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(evt, e => walkPointers.delete(e.pointerId));
}
$('wAct').onclick = () => { walkAct = true; };
$('wExit').onclick = () => exitWalk();
$('walkButton').onclick = () => walker.active ? exitWalk() : enterWalk();
setInterval(() => { const b = $('walkButton'); const show = walkAvailable() || walker.active; if (b.hidden === show) b.hidden = !show; }, 400);
window.__walk = { enter: enterWalk, exit: exitWalk, get state() { return { active: walker.active, x: walker.x, y: walker.y, z: walker.z, lane: walker.lane, clip: walker.clip, air: walker.air, surf: walker.surf?.kind, facing: walker.facing, v: walker.v, sunk: walker.sunkAt >= 0 }; },
  press(code, down = true) { const ev = new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }); dispatchEvent(ev); } };
