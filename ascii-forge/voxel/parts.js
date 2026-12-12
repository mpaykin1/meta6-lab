import { stampCathedral } from './cathedral-variant.mjs';
// ASCII-Кузница · детали-штампы из вокселей (технология ВОКСЕЛЬНЫЙ ЛУЧ, rules/01-stil-i-grafika/VOKSELNYY_LUCH.md).
// Деталь = функция (put, origin, seed, opts) -> {sockets, size}. Сборка соединяет детали по сокетам.
// Материалы — номера клеток Lithium: 1 светлый камень, 2 тёмный камень, 3 бронза, 4 огонёк, 6 витраж,
// 7 дерево, 8 листва, 9 огонь, 12 лёд, 13 лава, 14 базальт, 15 чешуя, 16 перепонка, 17 кость/рог,
// 18 сланец кровли, 19 берёзовая кора, 20 хвоя.
export const MAT = {stone:1, darkStone:2, bronze:3, glow:4, glass:6, wood:7, leaves:8, fire:9, ice:12, lava:13,
  basalt:14, scale:15, membrane:16, bone:17, slate:18, birch:19, pine:20};

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- примитивы заполнения (только внутренние помощники деталей, сами деталью не являются) ---
function ball(put, cx, cy, cz, rx, ry, rz, m) {
  for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++)
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2;
        if (q <= 1) put(x, y, z, typeof m === 'function' ? m(x, y, z, q) : m);
      }
}
function tube(put, a, b, r0, r1, m) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), steps = Math.max(1, Math.ceil(len * 2));
  for (let i = 0; i <= steps; i++) {
    const f = i / steps, r = r0 + (r1 - r0) * f;
    const c = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    const rr = Math.max(.9, r); // не меньше 0,9 клетки: тонкая трубка не рвётся на диагонали
    ball(put, c[0], c[1], c[2], rr, rr, rr, m);
  }
}
function box(put, x0, x1, y0, y1, z0, z1, m) {
  for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++)
    put(x, y, z, typeof m === 'function' ? m(x, y, z) : m);
}
function sheet(put, a, b, c, m) { // треугольник толщиной в клетку (перепонка крыла)
  const n = Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2])) * 2);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
    const u = i / n, v = j / n, w = 1 - u - v;
    put(Math.round(a[0] * w + b[0] * u + c[0] * v), Math.round(a[1] * w + b[1] * u + c[1] * v), Math.round(a[2] * w + b[2] * u + c[2] * v), m);
  }
}
const pick = (r, list) => list[Math.floor(r() * list.length) % list.length];

// ===================== АРХИТЕКТУРА =====================
export function partPlinth(put, o, seed, {w, d, steps = 2, m = MAT.darkStone}) {
  const r = rng(seed);
  for (let s = 0; s < steps; s++) box(put, o[0] - w - steps + s, o[0] + w + steps - s, o[1] + s, o[1] + s, o[2] - d - steps + s, o[2] + d + steps - s,
    (x, y, z) => (r() > .82 ? MAT.basalt : m));
  return {sockets: {top: [o[0], o[1] + steps, o[2]]}, size: [2 * (w + steps) + 1, steps, 2 * (d + steps) + 1]};
}

// Неф: стены, стрельчатые окна, контрфорсы, двускатная кровля. Окна вдоль длинной оси Z.
export function partNave(put, o, seed, {w, d, h, wall = MAT.stone, roof = MAT.slate}) {
  const r = rng(seed), bay = pick(r, [4, 5, 6]), win = pick(r, ['lancet', 'twin', 'tall']), pitch = .8 + r() * .5;
  const stone = (x, y, z) => ((x * 7 + y * 3 + z * 5) % 11 === 0 ? MAT.darkStone : wall);
  for (let y = 0; y < h; y++) for (let z = -d; z <= d; z++) for (let x = -w; x <= w; x++) {
    const side = Math.abs(x) === w, end = Math.abs(z) === d;
    if (!side && !end) continue;
    let solid = true, m = stone(x, y, z);
    if (side) { // стрельчатые окна в каждом пролёте
      const k = ((z + d) % bay + bay) % bay, c = bay / 2, top = h - 3;
      const half = win === 'twin' ? 1.6 : 1.2, inW = Math.abs(k - c) < half, peak = 2 + Math.max(0, 1.2 - Math.abs(k - c)) * 1.5;
      if (inW && y > 2 && y < top - (win === 'tall' ? 0 : 1) + peak - 2) { m = (win === 'twin' && Math.abs(k - c) < .5) ? wall : MAT.glass; }
      if (k === 0 && y < h - 1) { put(o[0] + x + Math.sign(x), o[1] + y, o[2] + z, MAT.stone); if (y < h * .6) put(o[0] + x + 2 * Math.sign(x), o[1] + y, o[2] + z, MAT.darkStone); }
    }
    if (solid) put(o[0] + x, o[1] + y, o[2] + z, m);
  }
  const ridge = Math.round(w * pitch);
  for (let k = 0; k <= ridge; k++) for (let z = -d - 1; z <= d + 1; z++) {
    const half = Math.round(w + 1 - k / pitch);
    for (const s of [-1, 1]) put(o[0] + s * Math.max(0, half), o[1] + h + k, o[2] + z, (z + 100) % 6 === 0 ? MAT.darkStone : roof);
    if (Math.abs(z) === d + 1) for (let x = -half; x <= half; x++) put(o[0] + x, o[1] + h + k, o[2] + z, wall);
  }
  return {sockets: {front: [o[0], o[1], o[2] + d], back: [o[0], o[1], o[2] - d], crossing: [o[0], o[1] + h + ridge, o[2]], towerL: [o[0] - w + 1, o[1], o[2] + d + 2], towerR: [o[0] + w - 1, o[1], o[2] + d + 2]},
    size: [2 * w + 5, h + ridge, 2 * d + 3]};
}

// Фасад с порталом и розой, ставится на сокет front нефа.
export function partFacade(put, o, seed, {w, h, wall = MAT.stone}) {
  const r = rng(seed), rose = 2.5 + r() * 1.8, doorH = Math.round(h * (.35 + r() * .12)), petals = pick(r, [6, 8, 12]);
  for (let y = 0; y < h + 3; y++) for (let x = -w; x <= w; x++) {
    const gable = y >= h ? Math.abs(x) <= w - (y - h) * 2 : true;
    if (!gable) continue;
    const door = Math.abs(x) < 3 && y < doorH + Math.max(0, 2.2 - Math.abs(x)) * 1.2;
    const ry = h * .62, dr = Math.hypot(x, (y - ry) * 1.05);
    if (door) { if (y === 0 || Math.abs(x) === 2) put(o[0] + x, o[1] + y, o[2] + 1, MAT.wood); continue; }
    let m = wall;
    if (dr < rose) { const ang = Math.atan2(y - ry, x), spoke = Math.abs(Math.sin(ang * petals / 2)) < .25 || dr < 1; m = spoke ? MAT.bronze : MAT.glass; }
    else if (dr < rose + 1) m = MAT.darkStone;
    put(o[0] + x, o[1] + y, o[2] + 1, m);
  }
  return {sockets: {}, size: [2 * w + 1, h + 3, 1]};
}

// Башня со шпилем: восьмигранник, ярусы с окнами, шпиль сужается до точки.
export function partTower(put, o, seed, {r: rad, h, spire, wall = MAT.stone, roof = MAT.slate}) {
  const r = rng(seed), oct = (x, z, rr) => Math.max(Math.abs(x), Math.abs(z), .72 * (Math.abs(x) + Math.abs(z))) <= rr;
  const tier = pick(r, [5, 6, 7]);
  for (let y = 0; y < h; y++) for (let z = -rad - 1; z <= rad + 1; z++) for (let x = -rad - 1; x <= rad + 1; x++) {
    if (!oct(x, z, rad) || oct(x, z, rad - 1.2)) continue;
    const opening = y % tier > 1 && y % tier < tier - 1 && (Math.abs(x) < .6 || Math.abs(z) < .6) && y > 3;
    put(o[0] + x, o[1] + y, o[2] + z, opening ? (y > h - tier ? MAT.glow : MAT.glass) : (y % tier === 0 ? MAT.darkStone : wall));
  }
  for (let y = 0; y < spire; y++) {
    const rr = (rad + .6) * (1 - y / spire);
    for (let z = -rad - 1; z <= rad + 1; z++) for (let x = -rad - 1; x <= rad + 1; x++)
      if (oct(x, z, rr) && !oct(x, z, rr - 1.1)) put(o[0] + x, o[1] + h + y, o[2] + z, (y + x + z) % 5 === 0 ? MAT.bronze : roof);
  }
  put(o[0], o[1] + h + spire, o[2], MAT.bronze);
  return {sockets: {top: [o[0], o[1] + h + spire, o[2]]}, size: [2 * rad + 3, h + spire, 2 * rad + 3]};
}

export function partHouse(put, o, seed, {wall = MAT.stone, roof = MAT.slate, timber = false}) {
  const r = rng(seed), w = 2 + Math.floor(r() * 3), d = 2 + Math.floor(r() * 3), h = 4 + Math.floor(r() * 4), along = r() > .5;
  for (let y = 0; y < h; y++) for (let z = -d; z <= d; z++) for (let x = -w; x <= w; x++) {
    if (Math.abs(x) !== w && Math.abs(z) !== d) continue;
    const frame = timber && (Math.abs(x) === w && Math.abs(z) === d || y === 0 || y === h - 1 || (x + z + y) % 4 === 0);
    const window = y % 3 === 2 && (Math.abs(x) === w ? Math.abs(z) < d - 1 && z % 2 === 0 : Math.abs(x) < w - 1 && x % 2 === 0);
    put(o[0] + x, o[1] + y, o[2] + z, window ? (r() > .4 ? MAT.glow : MAT.glass) : frame ? MAT.wood : wall);
  }
  const a = along ? w : d, b = along ? d : w;
  for (let k = 0; k <= a + 1; k++) for (let t = -b - 1; t <= b + 1; t++) for (const s of [-1, 1]) {
    const u = s * (a + 1 - k), x = along ? u : t, z = along ? t : u;
    put(o[0] + x, o[1] + h + k, o[2] + z, roof);
  }
  const cx = o[0] + (along ? 0 : w - 1), cz = o[2] + (along ? d - 1 : 0);
  box(put, cx, cx, o[1] + h, o[1] + h + a + 3, cz, cz, MAT.darkStone);
  return {sockets: {chimney: [cx, o[1] + h + a + 4, cz]}, size: [2 * w + 3, h + a + 4, 2 * d + 3]};
}

// ===================== ДРАКОН =====================
function spine(seed, len, fly) {
  const r = rng(seed), bend = (r() - .5) * .5, arch = fly ? 2 + r() * 2 : 1 + r();
  return f => [Math.sin(f * Math.PI * 1.3 + bend) * len * .12, arch * Math.sin(f * Math.PI), (f - .5) * len];
}
export function partDragonBody(put, o, seed, {len, girth, m = MAT.scale, belly = MAT.bronze, fly}) {
  const S = spine(seed, len, fly), N = Math.ceil(len);
  for (let i = 0; i <= N; i++) {
    const f = i / N, p = S(f), g = girth * (.55 + .45 * Math.sin(f * Math.PI)) + .6;
    ball(put, o[0] + p[0], o[1] + p[1], o[2] + p[2], g, g * .8, 1.2, (x, y, z) => (y < o[1] + p[1] - g * .35 ? belly : (x + y + z) % 4 === 0 ? MAT.basalt : m));
    if (i % 2 === 0 && f > .2 && f < .85) put(Math.round(o[0] + p[0]), Math.round(o[1] + p[1] + g * .8 + 1), Math.round(o[2] + p[2]), MAT.bone); // гребень
  }
  const at = f => { const p = S(f); return [o[0] + p[0], o[1] + p[1], o[2] + p[2]]; };
  const sh = at(.72), hip = at(.3), g = girth;
  return {sockets: {neck: at(1), tail: at(0), shoulderL: [sh[0] - g * .8, sh[1] + g * .5, sh[2]], shoulderR: [sh[0] + g * .8, sh[1] + g * .5, sh[2]],
    legFL: [sh[0] - g * .6, sh[1] - g * .5, sh[2]], legFR: [sh[0] + g * .6, sh[1] - g * .5, sh[2]], legBL: [hip[0] - g * .6, hip[1] - g * .5, hip[2]], legBR: [hip[0] + g * .6, hip[1] - g * .5, hip[2]]},
    size: [girth * 2, girth * 2, len]};
}
export function partDragonNeck(put, a, seed, {len, girth, m = MAT.scale}) {
  const r = rng(seed), rise = .6 + r() * .5, sway = (r() - .5) * .6;
  const p = f => [a[0] + Math.sin(f * 2.2) * sway * len * .3, a[1] + len * rise * Math.sin(f * Math.PI / 2), a[2] + len * f * .75];
  for (let i = 0; i < 10; i++) tube(put, p(i / 10), p((i + 1) / 10), girth * (1 - i / 14), girth * (1 - (i + 1) / 14), m);
  return {sockets: {head: p(1)}, size: [girth * 2, len, len]};
}
export function partDragonHead(put, a, seed, {size, m = MAT.scale, eye = MAT.glow, open}) {
  const r = rng(seed), horns = pick(r, ['back', 'curl', 'crown']), s = size;
  ball(put, a[0], a[1], a[2], s * .8, s * .7, s, m);
  ball(put, a[0], a[1] - s * .05, a[2] + s * 1.2, s * .55, s * .42, s * .9, m); // морда
  const jaw = open ? s * .55 : s * .2;
  ball(put, a[0], a[1] - s * .45 - jaw * .5, a[2] + s * 1.0, s * .48, s * .18, s * .85, MAT.basalt); // нижняя челюсть
  for (let k = -2; k <= 2; k++) put(Math.round(a[0] + k * s * .18), Math.round(a[1] - s * .3 - (open ? jaw * .3 : 0)), Math.round(a[2] + s * 1.75), MAT.bone); // зубы
  for (const side of [-1, 1]) {
    ball(put, a[0] + side * s * .55, a[1] + s * .3, a[2] + s * .55, .7, .7, .7, eye);
    if (horns === 'back') tube(put, [a[0] + side * s * .5, a[1] + s * .5, a[2] - s * .2], [a[0] + side * s * .9, a[1] + s * 1.3, a[2] - s * 1.6], .9, .4, MAT.bone);
    if (horns === 'curl') { let p = [a[0] + side * s * .55, a[1] + s * .5, a[2]]; for (let k = 1; k <= 6; k++) { const q = [a[0] + side * (s * .55 + Math.sin(k * .6) * s * .6), a[1] + s * .5 + Math.sin(k * .5) * s * .9, a[2] - k * s * .18]; tube(put, p, q, .9 - k * .08, .8 - k * .08, MAT.bone); p = q; } }
    if (horns === 'crown') for (let k = 0; k < 3; k++) tube(put, [a[0] + side * s * (.2 + k * .25), a[1] + s * .55, a[2] - k * s * .25], [a[0] + side * s * (.3 + k * .3), a[1] + s * (1.1 + k * .2), a[2] - k * s * .35], .7, .3, MAT.bone);
  }
  return {sockets: {mouth: [a[0], a[1] - s * .3, a[2] + s * 2]}, size: [s * 2, s * 2, s * 3]};
}
export function partDragonWing(put, a, seed, {span, side, raised, membrane = MAT.membrane}) {
  const r = rng(seed), fingers = pick(r, [3, 4, 5]), lift = raised ? .9 : .25, sweep = .3 + r() * .4;
  const tip = k => { const ang = (k / (fingers - 1)) * 1.3 - .2; return [a[0] + side * span * Math.cos(ang * .6), a[1] + span * (lift * Math.sin(ang + .4) + .1), a[2] - span * sweep * Math.sin(ang * 1.2)]; };
  const elbow = [a[0] + side * span * .35, a[1] + span * lift * .55, a[2] + span * .08];
  tube(put, a, elbow, 1.2, .9, MAT.bone);
  let prev = null;
  for (let k = 0; k < fingers; k++) { const t = tip(k); tube(put, elbow, t, .7, .35, MAT.bone); if (prev) sheet(put, elbow, prev, t, membrane); prev = t; }
  sheet(put, a, elbow, [a[0] + side * span * .25, a[1], a[2] - span * .5], membrane);
  return {sockets: {}, size: [span, span, span]};
}
export function partDragonTail(put, a, seed, {len, girth, ground = -1e9, m = MAT.scale}) {
  const r = rng(seed), tipKind = pick(r, ['spade', 'club', 'spikes']), curl = (r() - .5) * 2;
  const p = f => [a[0] + Math.sin(f * 3 + curl) * len * .18, Math.max(ground + 1 + girth * (1 - f * .85), a[1] + Math.sin(f * 2.5) * len * .08 - f * 1.5), a[2] - len * f]; // хвост не уходит под землю
  const N = Math.ceil(len / 1.5);
  for (let i = 0; i < N; i++) { const f = i / N, g = (i + 1) / N; tube(put, p(f), p(g), girth * (1 - f * .85), girth * (1 - g * .85), m); if (i % 2 === 0) tube(put, p(f), [p(f)[0], p(f)[1] + girth * (1 - f) + 1.2, p(f)[2]], .6, .2, MAT.bone); }
  const t = p(1);
  if (tipKind === 'spade') sheet(put, [t[0] - 2.5, t[1], t[2]], [t[0] + 2.5, t[1], t[2]], [t[0], t[1], t[2] - 4], MAT.bone);
  if (tipKind === 'club') ball(put, t[0], t[1], t[2], 1.8, 1.6, 2, MAT.basalt);
  if (tipKind === 'spikes') for (const s of [-1, 1]) tube(put, t, [t[0] + s * 2.5, t[1] + 1.5, t[2] - 1.5], .6, .2, MAT.bone);
  return {sockets: {tip: t}, size: [len * .4, girth * 2, len]};
}
export function partDragonLeg(put, a, seed, {len, girth, ground, tucked, m = MAT.scale}) {
  const knee = [a[0], a[1] - len * (tucked ? .3 : .5), a[2] + (tucked ? -len * .4 : len * .25)];
  const foot = tucked ? [a[0], a[1] - len * .35, a[2] - len * .8] : [a[0], ground, a[2]];
  tube(put, a, knee, girth, girth * .7, m);
  tube(put, knee, foot, girth * .7, girth * .5, m);
  for (const s of [-1, 0, 1]) tube(put, foot, [foot[0] + s * 1.2, foot[1], foot[2] + (tucked ? -1.3 : 1.8)], .5, .3, MAT.bone);
  return {sockets: {}, size: [girth * 2, len, len]};
}

// ===================== ЛЕС =====================
export function partTree(put, o, seed, {kind, h, burnt}) {
  const r = rng(seed);
  if (kind === 'pine') {
    tube(put, o, [o[0], o[1] + h, o[2]], 1, .5, MAT.wood);
    const tiers = 3 + Math.floor(r() * 3);
    for (let t = 0; t < tiers; t++) { const y0 = o[1] + h * (.3 + t * .6 / tiers), rr = h * .28 * (1 - t / tiers) + 1;
      for (let y = 0; y < h * .3; y++) { const rad = rr * (1 - y / (h * .3)); for (let z = -rad; z <= rad; z++) for (let x = -rad; x <= rad; x++) if (x * x + z * z <= rad * rad && !burnt) put(Math.round(o[0] + x), Math.round(y0 + y), Math.round(o[2] + z), MAT.pine); } }
    return {sockets: {top: [o[0], o[1] + h, o[2]]}, size: [h * .6, h, h * .6]};
  }
  const bark = kind === 'birch' ? MAT.birch : MAT.wood, crown = [];
  tube(put, o, [o[0], o[1] + h * .55, o[2]], kind === 'oak' ? 1.6 : 1, .9, bark);
  const branches = 3 + Math.floor(r() * 3);
  for (let b = 0; b < branches; b++) {
    const ang = b * 2.4 + r(), up = o[1] + h * (.45 + r() * .2), len = h * (kind === 'oak' ? .38 : .25);
    const end = [o[0] + Math.cos(ang) * len, up + len * .7, o[2] + Math.sin(ang) * len];
    tube(put, [o[0], up, o[2]], end, .8, .4, bark); crown.push(end);
  }
  crown.push([o[0], o[1] + h * .85, o[2]]);
  if (!burnt) for (const c of crown) { const s = h * (kind === 'oak' ? .2 : .14) + r() * 1.5; ball(put, c[0], c[1], c[2], s, s * .75, s, (x, y, z) => ((x * 13 + y * 7 + z * 3) % 9 === 0 ? MAT.leaves : MAT.leaves)); }
  return {sockets: {top: [o[0], o[1] + h, o[2]]}, size: [h * .8, h, h * .8]};
}

// ===================== РЕЦЕПТЫ (сборка по сокетам) =====================
// zone: {cx, cz, y0, w, d, h} в клетках объёма. Возвращает список клеток [x,y,z,m] без повторов.
export function build(entity, properties, action, seed, zone, { variant } = {}) {
  const cells = new Map(), props = new Set(properties), r = rng(seed);
  const k = props.has('giant') ? 1.45 : props.has('small') ? .6 : 1;
  const recolor = m => {
    if (props.has('ice') && m !== MAT.glow) return m === MAT.glass ? MAT.glass : MAT.ice;
    if (props.has('shadow') && m !== MAT.glow) return MAT.basalt;
    if (props.has('fire') && entity === 'dragon' && (m === MAT.scale || m === MAT.membrane)) return m === MAT.scale ? MAT.lava : MAT.basalt;
    if (props.has('fire') && entity === 'city' && m === MAT.slate) return MAT.wood; // горят деревянные кровли
    if (props.has('ancient') && (m === MAT.stone || m === MAT.slate) && r() < .18) return MAT.leaves; // мох
    return m;
  };
  const put = (x, y, z, m) => {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    if (Math.abs(x - zone.cx) > zone.w || Math.abs(z - zone.cz) > zone.d || y < zone.y0 || y > zone.y0 + zone.h) return;
    cells.set(x + ',' + y + ',' + z, recolor(m));
  };
  const o = [zone.cx, zone.y0, zone.cz], parts = [];
  if (entity === 'city' && variant === 'cathedral') {
    const cathedralPut = (x, y, z, material, part) =>
      put(x, y, z, props.has('fire') && part === 'crown' && material === 2 ? MAT.wood : material);
    parts.push(...stampCathedral(cathedralPut, o, seed, .5 * k));
  } else if (entity === 'city') {
    const w = Math.round(6 * k), d = Math.round(13 * k), h = Math.round(12 * k);
    const base = partPlinth(put, [o[0], o[1], o[2] - 4], seed + 1, {w: w + 1, d: d + 1}); parts.push('plinth');
    const nave = partNave(put, base.sockets.top, seed + 2, {w, d, h}); parts.push('nave');
    partFacade(put, nave.sockets.front, seed + 3, {w, h}); parts.push('facade');
    const plan = pick(r, ['twin', 'central', 'crossing']);
    const tw = Math.max(2, Math.round(2.4 * k)), th = Math.round(h * (1.2 + r() * .3)), sp = Math.round(h * (.7 + r() * .5));
    if (plan === 'twin' || plan === 'crossing') for (const s of ['towerL', 'towerR']) { partTower(put, nave.sockets[s], seed + 4 + s.length, {r: tw, h: th, spire: sp}); parts.push('tower'); }
    if (plan === 'central') { const f = nave.sockets.front; partTower(put, [f[0], f[1], f[2] + tw + 2], seed + 5, {r: tw + 1, h: th + 3, spire: sp + 4}); parts.push('tower'); }
    if (plan === 'crossing') { const c = nave.sockets.crossing; partTower(put, [c[0], c[1] - 2, c[2]], seed + 6, {r: tw - 1, h: 3, spire: Math.round(sp * .8)}); parts.push('spire'); }
    const houses = props.has('small') ? 2 : 3 + Math.floor(r() * 4);
    for (let i = 0; i < houses; i++) {
      const side = i % 2 ? -1 : 1, x = o[0] + side * (w + 8 + r() * 6), z = o[2] - d + i * (2 * d / Math.max(1, houses - 1));
      partHouse(put, [x, o[1], z], seed + 20 + i, {timber: r() > .5 || props.has('fire')}); parts.push('house');
    }
  } else if (entity === 'dragon') {
    const fly = action === 'fly', len = 22 * k, girth = 3.4 * k;
    const ground = o[1], lift = fly ? 0 : 7 * k;
    const body = partDragonBody(put, [o[0], o[1] + lift, o[2] - 2], seed + 1, {len, girth, fly}); parts.push('body');
    const neck = partDragonNeck(put, body.sockets.neck, seed + 2, {len: 9 * k, girth: girth * .62}); parts.push('neck');
    partDragonHead(put, neck.sockets.head, seed + 3, {size: 3.2 * k, open: r() > .4}); parts.push('head');
    for (const [s, side] of [['shoulderL', -1], ['shoulderR', 1]]) { partDragonWing(put, body.sockets[s], seed + 4, {span: 15 * k, side, raised: fly || r() > .5}); parts.push('wing'); }
    partDragonTail(put, body.sockets.tail, seed + 5, {len: 16 * k, girth: girth * .7, ground}); parts.push('tail');
    for (const s of ['legFL', 'legFR', 'legBL', 'legBR']) { partDragonLeg(put, body.sockets[s], seed + 6, {len: 7 * k, girth: 1.4 * k, ground, tucked: fly}); parts.push('leg'); }
  } else if (entity === 'forest') {
    const giant = props.has('giant'), n = giant ? 1 : props.has('small') ? 4 : 7 + Math.floor(r() * 5);
    const burnt = props.has('ruined') || props.has('shadow');
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + r(), rad = giant ? 0 : 6 + Math.sqrt(i / n) * Math.min(zone.w, zone.d) * .8;
      const kind = pick(r, ['oak', 'pine', 'birch']);
      partTree(put, [o[0] + Math.cos(a) * rad, o[1], o[2] + Math.sin(a) * rad], seed + 10 + i, {kind: giant ? 'oak' : kind, h: giant ? zone.h - 4 : 12 + r() * 14, burnt}); parts.push('tree');
    }
    for (let i = 0; i < 14; i++) { const x = o[0] + (r() - .5) * zone.w * 1.8, z = o[2] + (r() - .5) * zone.d * 1.8; ball(put, x, o[1] + .5, z, 1.5 + r(), 1 + r(), 1.5 + r(), r() > .5 ? MAT.leaves : MAT.darkStone); }
  } else return {cells: [], parts};
  let list = [...cells].map(([key, m]) => { const [x, y, z] = key.split(',').map(Number); return [x, y, z, m]; });
  if (props.has('ruined') && entity !== 'forest') {
    const top = Math.max(...list.map(c => c[1])), keep = [];
    for (const c of list) { const f = (c[1] - zone.y0) / Math.max(1, top - zone.y0); if (r() > f * f * .9) keep.push(c); }
    list = keep;
  }
  return {cells: dropSpecks(list, zone.y0, action === 'fly'), parts};
}

// Без «пыли в воздухе»: отдельные куски до 8 клеток, не стоящие на земле, убираются (у летящего — всё, кроме тела).
export function dropSpecks(list, y0, flying) {
  const map = new Map(list.map(c => [c[0] + ',' + c[1] + ',' + c[2], c])), seen = new Set(), groups = [];
  for (const [key, c] of map) {
    if (seen.has(key)) continue;
    const g = [], stack = [c]; seen.add(key);
    while (stack.length) {
      const q = stack.pop(); g.push(q);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        const k = (q[0] + dx) + ',' + (q[1] + dy) + ',' + (q[2] + dz);
        if (map.has(k) && !seen.has(k)) { seen.add(k); stack.push(map.get(k)); }
      }
    }
    groups.push(g);
  }
  const biggest = Math.max(0, ...groups.map(g => g.length));
  return groups.filter(g => g.length === biggest || g.length > 8 || (!flying && g.some(c => c[1] <= y0 + 1))).flat();
}
