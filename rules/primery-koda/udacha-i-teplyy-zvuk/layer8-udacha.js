// Пример из Mayhem City (09.12.2026). Слой-обёртка поверх рабочего кода игры: использует её функции (update, explode, fireWeapon, Ped, Car, Sfx…).
// В другой игре заменить эти имена на свои; логика и числа — универсальные. Правила: rules/02-igrovye-mekhaniki/LEGKAYA_SLOZHNOST_UDACHA.md
// ===== Layer 8 (09.12.2026): «Удача» — the action stays loud, death stays rare; every difficulty has its own rule =====
{
  const EN = window.__LANG === 'en', tx = (r, e) => EN ? e : r;
  const DV = () => clamp(ST.diff ?? 2, 0, 4), EZ = () => DV() <= 1;
  Object.assign(S, { kur: 0, kurT: 0, ts: 1, invT: 0, riseT: 0, lc: null, rw: [], rwD: null, rwFx: null, rwUsed: {}, trail: [], mech8: null, mechCd: 20, rose: null, boom: false, ram: false, snapT: 0, trT: 0, cop8: 0, bn8: 0 });
  const K = () => S.kurT > 0; // Кураж is burning right now
  const hostile = q => !!q && !q.dead && !q.calm && !q.npc && ((q.type === 'gang' && (q.alert || S.foes.includes(q))) || (q.type === 'cop' && G.stars() > 0));
  const own = c => !!c && c === G.player.inCar;
  const R8 = { // one table: how strong each kind of luck is on each difficulty
    hitP: () => [0.2, 0.3, K() ? 0.25 : 0.6, K() ? 0.35 : 1, K() ? 0.5 : 1][DV()],
    aim: () => [0.35, 0.28, K() ? 0.22 : 0.1, K() ? 0.18 : 0, K() ? 0.12 : 0][DV()],
    oneShot: () => EZ() || K(),
    spare: () => EZ() || K(),
    ffSafe: () => EZ() || (DV() === 2 && K()),
    showyCops: () => EZ() || K() || (DV() === 2 && G.stars() >= 3),
    timer: () => [1.6, 1.35, K() ? 1.25 : 1, K() ? 1.15 : 1, 1][DV()],
    carFloor: () => EZ() || K(),
  };
  const spend = n => { if (S.kur >= n) { S.kur -= n; return true; } return false; };
  function lcOK() { const v = DV(); return v <= 1 || K() || (v === 2 && spend(50)) || (v >= 3 && spend(100)); }
  function riseOK() {
    const v = DV(); if (v <= 1 || K()) return true;
    if (v === 2) { if (S.d && S.rose !== S.d) { S.rose = S.d; return true; } return spend(50); }
    return v === 3 && spend(100);
  }
  function woundOK(d) {
    const v = DV(), L = S.lau, p = G.player; if (v <= 1 || K()) return true;
    const dd = L ? dist(L.x, L.y, p.x, p.y) : 1e9;
    if (v === 2) return dd < 300 || spend(50);
    return v === 3 && dd < 150 && !d.ff;
  }
  const RWN = [99, 99, 3, 1, 0], rwKey = () => ST.circle + '_' + ST.q;
  const rwLeft = () => { const v = DV(); if (v <= 1) return 99; const n = RWN[v] - (S.rwUsed[rwKey()] || 0); return n > 0 ? n : S.kur >= 100 ? 1 : 0; };
  function rwSpend() { const v = DV(); if (v <= 1) return; const k = rwKey(), u = S.rwUsed[k] || 0; if (u < RWN[v]) S.rwUsed[k] = u + 1; else S.kur = 0; }
  function mechOK(n) { const v = DV(), p = G.player; if (v <= 1) return n >= 3 || p.hp < 45; if (v === 2) return n >= 3 && (K() || S.kur >= 70); return n >= 3 && K() && (v === 3 || p.hp < 30); }

  // ---- Кураж: stylish action fills it, at 100 it burns for 12 seconds ----
  function kur(n) {
    if (EZ() || K()) return;
    S.kur = Math.min(100, S.kur + n * [1, 1, 1, 0.6, 0.4][DV()]);
    if (S.kur >= 100) {
      S.kur = 0; S.kurT = 12; G.cam.shake += 4; Warm.chime([293.66, 369.99, 440, 587.33], 0.09, 0.07);
      toast('kur', tx('КУРАЖ! 12 секунд: пули летят мимо, рука точная, враги падают с одного выстрела, взрывы не ранят своих.', 'NERVE! 12 seconds: bullets miss you, your hand is steady, enemies drop in one shot, blasts spare your people.'), 4);
    }
  }
  const tr8 = trick; trick = k => { const n = S.chain.length; tr8(k); if (S.chain.length > n) kur(8); };

  // ---- 1. bullets an inch away + 8. a steady hand ----
  function dodge(b) {
    const p = G.player, L = S.lau, tg = [];
    if (!p.dead) tg.push(p.inCar ? [p.inCar, p.inCar.t.w / 2 + 4, 1] : [p, 9, 1]);
    if (L && !L.down && !L.dead && !L.inCar) tg.push([L, 9, L.duck > 0 ? 0.6 : 1]);
    const s = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / s, uy = b.vy / s;
    for (const [o, r, k] of tg) {
      const rx = o.x - b.x, ry = o.y - b.y, al = rx * ux + ry * uy; if (al <= 0 || al > 700) continue;
      const pe = ux * ry - uy * rx; if (Math.abs(pe) > r + 14) continue;
      if (Math.random() < R8.hitP() * k) return; // this one is allowed to land
      const want = (pe >= 0 ? 1 : -1) * (r + 10 + Math.random() * 14), f = Math.atan2(pe, al) - Math.atan2(want, al), c = Math.cos(f), sn = Math.sin(f), vx = b.vx, vy = b.vy;
      b.vx = vx * c - vy * sn; b.vy = vx * sn + vy * c; b.nm = 1; return;
    }
  }
  const fw8 = fireWeapon; fireWeapon = (sh, wk, a) => {
    const p = G.player;
    if (sh === p) {
      const A = R8.aim();
      if (A > 0) {
        let best = null, bs = 1.2;
        for (const q of G.peds) {
          if (!hostile(q)) continue; const dd = dist(q.x, q.y, sh.x, sh.y); if (dd > 460) continue;
          const df = Math.abs(angDiff(a, Math.atan2(q.y - sh.y, q.x - sh.x))), sc = df / A + dd / 1500; if (df < A && sc < bs) { bs = sc; best = q; }
        }
        if (best) a += angDiff(a, Math.atan2(best.y - sh.y, best.x - sh.x));
      }
      return fw8(sh, wk, a);
    }
    const n = G.proj.length; fw8(sh, wk, a);
    for (let i = n; i < G.proj.length; i++) if (G.proj[i].kind === 'bullet') dodge(G.proj[i]);
  };

  // ---- 9. one shot, one loud fall ----
  function boomNear(q) {
    if (!R8.spare() || G.time - S.bn8 < 3 || Math.random() > 0.18) return;
    for (const c of G.cars) {
      if (c.dead || c.keep || own(c) || c.driver === 'player' || c.burnT >= 0 || dist(c.x, c.y, q.x, q.y) > 90 || !inView(c.x, c.y, 0)) continue;
      S.bn8 = G.time; c.damage(c.hp + 5, false, true); return;
    }
  }
  const pd8 = Ped.prototype.damage; Ped.prototype.damage = function (amt, src, silent) {
    if (src && src.player && this !== G.player && R8.oneShot() && hostile(this)) {
      amt = Math.max(amt, this.hp + 1);
      if (src.kind === 'bullet' || src.kind === 'melee') { const a = Math.atan2(this.y - src.y, this.x - src.x); this.x += Math.cos(a) * 14; this.y += Math.sin(a) * 14; collideCircle(this, 8); FX.sparks(this.x, this.y, a, 5); G.cam.shake += 1.5; boomNear(this); }
    }
    return pd8.call(this, amt, src, silent);
  };
  const di8 = Ped.prototype.die; Ped.prototype.die = function (src) { const h = hostile(this); di8.call(this, src); if (h && src && src.player) kur(12); };

  // ---- 4. blasts push our people but don't hurt them ----
  const ex8 = explode; explode = (x, y, by, pw, sc) => { const was = S.boom; S.boom = R8.spare(); try { ex8(x, y, by, pw, sc); } finally { S.boom = was; } };
  const ig8 = Ped.prototype.ignite; Ped.prototype.ignite = function (src) { if (this === G.player && (S.boom || S.invT > 0 || S.lc || S.riseT > 0)) return; return ig8.call(this, src); };
  const cd8 = Car.prototype.damage; Car.prototype.damage = function (a, by, ex) {
    if (own(this)) {
      if (S.boom || S.invT > 0) return;
      if (S.ram) a *= 0.15;
      if (R8.carFloor()) { const fl = this.t.hp * 0.12; if (this.hp - a < fl) { a = Math.max(0, this.hp - fl); if (!this.cough8) { this.cough8 = 1; FX.popup(this.x, this.y - 30, tx('Мотор чихает, но едет', 'The engine coughs but runs'), GOLD); } } }
    }
    return cd8.call(this, a, by, ex);
  };
  // ---- 11. cops crash showily, their rams barely scratch ----
  const cc8 = collideCars; collideCars = (a, b) => {
    const p = G.player; if (!p.inCar || (a !== p.inCar && b !== p.inCar)) return cc8(a, b); const was = S.ram; S.ram = !!p.inCar && R8.showyCops() && ((a === p.inCar && b.driver === 'cop') || (b === p.inCar && a.driver === 'cop'));
    try { cc8(a, b); } finally { S.ram = was; }
  };
  function showyCops() {
    if (!R8.showyCops() || G.stars() <= 0) return;
    for (const c of G.cars) {
      if (c.dead || c.driver !== 'cop' || !c.ai || c.ai.mode !== 'chase' || c.speed < 160 || !inView(c.x, c.y, 80) || Math.random() > 0.06) continue;
      c.av += (Math.random() < 0.5 ? -1 : 1) * rand(4, 7); c.vx *= 0.8; c.vy *= 0.8; FX.sparks(c.x, c.y, rand(0, TAU), 8); Sfx.crash(c.x, c.y, 0.6); c.damage(c.t.hp * 0.35, false, false);
    }
  }

  // ---- 2. last chance: slow motion, red screen, muffled sound, no wounds until health is back ----
  function startLC() {
    const p = G.player; S.lc = { t: 0 }; p.hp = Math.max(p.hp, 12); G.hurtFlash = 0.6; G.cam.shake += 5;
    try { Sfx.lp7.frequency.setTargetAtTime(650, Sfx.ctx.currentTime, 0.15); } catch (_) {}
    Warm.chime([146.83, 174.61], 0.25, 0.06);
    let n = 0;
    for (const q of G.peds) if (n < 2 && hostile(q) && dist(q.x, q.y, p.x, p.y) < 480) { n++; G.pickups.push({ x: q.x + rand(-8, 8), y: q.y + rand(-8, 8), kind: 'health', temp: 20 }); }
    if (!n) G.pickups.push({ x: p.x + rand(-60, 60), y: p.y + rand(-60, 60), kind: 'health', temp: 20 });
  }
  function endLC() { S.lc = null; S.invT = 1; try { Sfx.lp7.frequency.setTargetAtTime(3400, Sfx.ctx.currentTime, 0.4); } catch (_) {} }
  const ph8 = playerHurt; playerHurt = (amt, src) => {
    const p = G.player;
    if (S.invT > 0 || S.lc || S.riseT > 0 || S.rwFx) return;
    if (S.boom && src && src.kind === 'explosion') { G.cam.shake += 3; return; }
    const est = amt * DK().dmg * (p.armor > 0 ? 0.3 : 1);
    if (!p.dead && !p.inCar && !p.roll && p.hp > 0 && p.hp - est < 20 && G.overT <= 0 && lcOK()) { startLC(); return; }
    ph8(amt, src);
  };

  // ---- 3. he falls, the world freezes, he gets up ----
  const wa8 = wasted; wasted = src => {
    const p = G.player; if (p.dead || G.overT > 0) return;
    if (S.riseT > 0 || S.invT > 0 || S.rwFx) return;
    if (!riseOK()) return wa8(src);
    if (p.inCar) { p.inCar.driver = null; p.inCar.input = NO_INPUT; p.inCar = null; }
    if (S.pass && S.pass.inCar) { const q = S.pass; q.inCar = null; q.x = p.x + 16; q.y = p.y + 16; collideCircle(q, 8); }
    p.air = null; p.burnT = 0; p.hp = 50; p.down = true; p.lieA = (p.ang || 0) + Math.PI / 2; S.riseT = 1.3;
    if (src && src.kind === 'drown') { const s = near(curbG, 0, 300, p); p.x = s.x; p.y = s.y; }
    collideCircle(p, 8); G.hurtFlash = 0.6; G.cam.shake += 6; Sfx.tone({ freq: 98, freqEnd: 55, dur: 1.2, gain: 0.12 });
  };
  function rise() {
    const p = G.player; p.down = false; S.invT = 2.5; S.ts = 0.4;
    FX.popup(p.x, p.y - 26, tx('Рано мне ещё…', 'Not yet…'), GOLD); Warm.chime([196, 246.94, 293.66], 0.12, 0.06);
  }

  // ---- 5. Laura ducks behind cars and swears; 6. wounded, not dead; 7. your bullets fly through her ----
  const CURSE = [() => tx('Чёрт, моя причёска!', 'Damn, my hair!'), () => tx('Они что, не видят, что я в новом платье?', 'Can’t they see I’m in a new dress?'), () => tx('Ненавижу этот город. И мальчиков с пистолетами.', 'I hate this city. And boys with guns.'),
    () => tx('Стреляй уже, герой!', 'Shoot already, hero!'), () => tx('Я за машиной. Не вздумай уехать.', 'I’m behind the car. Don’t you dare drive off.')];
  function cover(L) {
    let fq = null, fd = 520; for (const q of S.foes) if (hostile(q)) { const dd = dist(q.x, q.y, L.x, L.y); if (dd < fd) { fd = dd; fq = q; } }
    if (!fq) return null;
    let best = null, bd = 150; for (const c of G.cars) { if (c.dead || own(c)) continue; const dd = dist(c.x, c.y, L.x, L.y); if (dd < bd) { bd = dd; best = c; } }
    if (!best) return null;
    const a = Math.atan2(best.y - fq.y, best.x - fq.x), s = { x: best.x + Math.cos(a) * 32, y: best.y + Math.sin(a) * 32 };
    return World.solid(s.x, s.y) ? null : s;
  }
  const lb8 = lauraBrain; lauraBrain = (d, L, dt) => {
    lb8(d, L, dt); if (L.down || L.inCar || d.f === 'meet') return;
    L.duck = Math.max(0, (L.duck || 0) - dt);
    const p = G.player; if (G.time - (d.shot ?? -9) > 1.2 || dist(L.x, L.y, p.x, p.y) > 260) return;
    if ((L.cv8T = (L.cv8T || 0) - dt) <= 0) { L.cv8T = 0.5; L.cv8 = cover(L); }
    const c = L.cv8; if (c) { if (dist(L.x, L.y, c.x, c.y) > 8) runTo(L, c, 190 * DK().run, dt); L.duck = 0.5; }
    if ((L.cur8 = (L.cur8 ?? 2) - dt) <= 0) { L.cur8 = rand(7, 11); FX.popup(L.x, L.y - 24, pick(CURSE)(), PINK); }
  };
  const hl8 = hurtLaura; hurtLaura = (d, a, s) => { if (S.boom || S.rwFx) return; if (s && s.player && !s.ally && R8.ffSafe()) return; hl8(d, a, s); };
  const WOUNDL = [
    () => [['love', tx('Ты вернулся. Я уж думала, ты как все — уедешь.', 'You came back. I thought you’d drive off like everyone does.')], ['me', tx('Держись за меня.', 'Hold on to me.')], ['love', tx('Самое романтичное, что мне говорили за год.', 'The most romantic thing anyone’s said to me all year.')]],
    () => [['love', tx('Платье испорчено. Ты мне должен платье.', 'The dress is ruined. You owe me a dress.')], ['me', tx('Хоть два. Вставай.', 'Two of them. Get up.')]],
    () => [['love', tx('Не смотри так. Я не умираю. Я злюсь.', 'Don’t look at me like that. I’m not dying. I’m angry.')], ['me', tx('Это заметно.', 'It shows.')]],
    () => [['love', tx('Он бы меня тут оставил. А ты — нет. Странно.', 'He would have left me here. You didn’t. Strange.')], ['me', tx('Пошли. Разговоры потом.', 'Come on. Talk later.')]],
  ];
  function wound(L) {
    if (L.inCar || S.pass === L) { L.hp = Math.round(L.max * 0.3); FX.popup(G.player.x, G.player.y - 30, tx('Ай! Я цела… почти.', 'Ouch! I’m fine… almost.'), PINK); return; }
    L.hp = 1; L.down = true; L.lieA = rand(0, TAU); L.wnd = { t: 0, brain: L.brain, armed: L.armed }; L.brain = null; L.moving = false;
    FX.blood(L.x, L.y, 6); FX.popup(L.x, L.y - 26, tx('Меня задело… Не смей меня тут бросать!', 'I’m hit… Don’t you dare leave me here!'), PINK); Warm.chime([220, 261.63], 0.2, 0.05);
  }
  const ld8 = lauraDown; lauraDown = (d, ff) => { const L = S.lau; if (L && !L.down && !L.dead && woundOK(d)) return wound(L); ld8(d, ff); };

  // ---- 10. help from the city: Mario turns up when it gets hot ----
  function mechTick(dt) {
    const p = G.player; S.mechCd -= dt; const m = S.mech8;
    if (m && (m.dead || !G.peds.includes(m))) S.mech8 = null;
    if (S.mech8 || S.mechCd > 0 || !S.d || p.dead || p.air || p.down) return;
    let n = 0; for (const q of S.foes) if (hostile(q) && dist(q.x, q.y, p.x, p.y) < 420) n++;
    S.mechCd = 2; if (!n || !mechOK(n)) return;
    const s = near(curbG, 260, 420, p), q = S.mech8 = npc(s.x, s.y, 'mech'); collideCircle(q, 8); q.weapon = 'pistol'; q.m8 = { t: 0, kills: 0, cd: 0.6 };
    FX.popup(q.x, q.y - 26, whoName('mech') + tx(': Держись, парень! Я рядом.', ': Hang on, kid! I’m here.'), BLUE);
    q.brain = t => mechBrain(q, t); S.mechCd = [45, 45, 90, 120, 120][DV()];
  }
  function mechBrain(q, dt) {
    const s = q.m8, p = G.player; s.t += dt; s.cd -= dt;
    const tg = s.t < 10 && s.kills < 3 ? nearFoe(q, 520) : null;
    if (tg) {
      const dd = dist(q.x, q.y, tg.x, tg.y);
      if (dd > 230) runTo(q, tg, 200, dt); else q.ang = Math.atan2(tg.y - q.y, tg.x - q.x);
      if (s.cd <= 0 && dd < 330) { allyShot(q, tg, 0.85); s.cd = 0.4; if (tg.dead) s.kills++; }
      return;
    }
    if (!s.bye) { s.bye = 1; FX.popup(q.x, q.y - 26, tx('Дальше сам. Машину береги!', 'You’re on your own now. Mind the car!'), BLUE); }
    runTo(q, { x: q.x + (q.x - p.x), y: q.y + (q.y - p.y) }, 190, dt);
    if (s.t > 16 || (s.t > 11 && !inView(q.x, q.y, 60))) { q.dead = true; G.peds = G.peds.filter(x => x !== q); S.mech8 = null; }
  }

  // ---- 14. «Нет. Всё было не так»: the story rewinds ten seconds ----
  function snap() {
    const p = G.player, d = S.d, L = S.lau;
    if (!d || p.dead || p.down || G.overT > 0 || S.lc || (L && (L.down || L.dead))) return;
    if (S.rwD !== d) { S.rwD = d; S.rw = []; }
    const c = p.inCar;
    S.rw.push({ t: G.time, d: Object.assign({}, d), dec: FX.decals[FX.decals.length - 1],
      p: { x: p.x, y: p.y, hp: p.hp, armor: p.armor, weapons: Object.assign({}, p.weapons), weapon: p.weapon, ang: p.ang },
      car: c && { ref: c, x: c.x, y: c.y, angle: c.angle, hp: c.hp },
      L: L && { ref: L, x: L.x, y: L.y, hp: L.hp, armed: L.armed, weapon: L.weapon, brain: L.brain, pass: S.pass === L },
      foes: S.foes.map(q => [q, q.calm, q.civLogic]), heat: G.heat, money: G.money });
    if (S.rw.length > 14) S.rw.shift();
  }
  const rwPick = () => { if (!S.d || S.rwD !== S.d || !S.rw.length) return null; const now = G.time; for (let i = S.rw.length - 1; i >= 0; i--) if (S.rw[i].t <= now - 8) return S.rw[i]; return S.rw[0]; };
  function doRewind() {
    const e = rwPick(); if (!e || !rwLeft()) return;
    rwSpend(); $('fail').hidden = true; S.failOn = false; document.body.classList.remove('talk'); Elegy.stop();
    S.rwFx = { t: 0, dur: 1.6, e, path: S.trail.filter(q => q.t >= e.t).reverse() };
    Warm.crackle(true); Sfx.noise({ dur: 1.5, type: 'bandpass', freq: 600, freqEnd: 200, q: 0.6, gain: 0.12 }); Warm.chime([392, 329.63, 293.66, 261.63], 0.3, 0.04);
  }
  function tickRW(dt) {
    const f = S.rwFx; f.t += dt; const k = Math.min(1, f.t / f.dur), path = f.path;
    if (path.length) { const q = path[Math.min(path.length - 1, Math.floor(k * path.length))]; G.cam.x += (q.x - G.cam.x) * 0.25; G.cam.y += (q.y - G.cam.y) * 0.25; }
    if (f.t >= f.dur) { S.rwFx = null; restore(f.e); if (!Radio.on) Warm.crackle(false); }
  }
  function restore(e) {
    const p = G.player, d = S.d;
    G.overT = 0; G.overKind = null; p.dead = false; p.down = false; p.air = null; p.burnT = 0; p.roll = null; S.riseT = 0; S.ts = 1; if (S.lc) endLC();
    if (d && e.d) { for (const k of Object.keys(d)) if (!(k in e.d)) delete d[k]; Object.assign(d, e.d); }
    if (p.inCar) { p.inCar.driver = null; p.inCar.input = NO_INPUT; p.inCar = null; }
    p.hp = Math.max(70, e.p.hp); p.armor = e.p.armor; p.weapons = Object.assign({}, e.p.weapons); p.weapon = e.p.weapon; p.ang = e.p.ang;
    G.money = Math.max(G.money, e.money); G.heat = e.heat;
    const c = e.car && e.car.ref;
    if (c && !c.dead) {
      Object.assign(c, { x: e.car.x, y: e.car.y, angle: e.car.angle, vx: 0, vy: 0, av: 0, burnT: -1 }); c.hp = Math.max(c.hp, e.car.hp);
      if (c.driver === 'ai' || c.driver === 'cop') bailOut(c);
      c.driver = 'player'; c.ai = null; c.input = NO_INPUT; p.inCar = c; p.x = c.x; p.y = c.y;
    } else { p.x = e.p.x; p.y = e.p.y; collideCircle(p, 8); }
    if (!G.peds.includes(p)) G.peds.push(p);
    const di = FX.decals.lastIndexOf(e.dec); for (let i = FX.decals.length - 1; i > di; i--) if (FX.decals[i].k === 'corpse') FX.decals.splice(i, 1);
    const l = e.L, L = l && l.ref;
    if (L) {
      L.dead = false; L.down = false; L.wnd = null; L.hp = Math.max(l.hp, L.max * 0.6); L.armed = l.armed; L.weapon = l.weapon; L.brain = l.brain; L.moving = false; L.x = l.x; L.y = l.y; S.lau = L;
      if (!G.peds.includes(L)) G.peds.push(L);
      if (l.pass && p.inCar) { S.pass = L; L.inCar = p; } else { if (S.pass === L) S.pass = null; L.inCar = null; collideCircle(L, 8); }
    }
    for (const [q, calm, cl] of e.foes) if (!q.dead && q.calm && !calm) { q.calm = false; q.civLogic = cl; }
    for (const b of G.proj) if (b.kind === 'bullet' && !b.player) b.life = 0;
    S.invT = 2; G.cam.x = p.x; G.cam.y = p.y; G.hurtFlash = 0; for (const k in pressed) delete pressed[k];
  }

  // ---- 12. the clock ticks just as nervously, only slower; and the main loop for everything above ----
  const up8 = update; update = dt => {
    if (S.rwFx) return tickRW(dt);
    const p = G.player, d = S.d, L = S.lau, busy = TALK.on || S.failOn;
    if (!busy) { const tg = S.riseT > 0 ? 0.12 : S.lc && S.lc.t < 1.6 ? 0.35 : 1; S.ts += (tg - S.ts) * Math.min(1, dt * 8); }
    const px = p.x, py = p.y, l0 = d && typeof d.left === 'number' ? d.left : null;
    const ghost = L && !L.air && !L.inCar && !L.down && !L.dead && R8.ffSafe() ? (L.air = { z: 999, mode: 'ghost' }) : null; // the hero's bullets fly through her
    try { up8(busy ? dt : dt * S.ts); } finally { if (ghost && L.air === ghost) L.air = null; }
    if (busy) return;
    if (S.riseT > 0) { p.x = px; p.y = py; p.fireCd = Math.max(p.fireCd || 0, 0.2); if ((S.riseT -= dt) <= 0) rise(); }
    if (l0 != null && S.d === d && d.left < l0) d.left += (l0 - d.left) * (1 - 1 / R8.timer());
    if (S.invT > 0) S.invT -= dt;
    if (S.kurT > 0) S.kurT -= dt;
    if (S.lc) { S.lc.t += dt; p.hp = Math.min(100, p.hp + 14 * dt); if (p.hp >= 60 || p.dead) endLC(); }
    if (L && L.wnd && !L.dead) {
      mark(L, 'heart', RED, true);
      const nearL = !p.inCar && !p.air && dist(p.x, p.y, L.x, L.y) < 44; L.wnd.t = nearL ? L.wnd.t + dt : Math.max(0, L.wnd.t - dt * 0.5);
      if (L.wnd.t >= 2) { const w = L.wnd; L.wnd = null; L.down = false; L.hp = Math.round(L.max * 0.35); L.brain = w.brain; L.armed = w.armed; talk(pick(WOUNDL)()); }
    }
    for (const b of G.proj) if (b.nm && !b.wz && Math.abs(b.x - p.x) < 50 && Math.abs(b.y - p.y) < 50) { b.wz = 1; Sfx.noise({ dur: 0.18, type: 'bandpass', freq: 700, freqEnd: 300, q: 0.7, gain: 0.1, x: b.x, y: b.y }); kur(3); }
    if ((S.cop8 -= dt) <= 0) { S.cop8 = 0.5; showyCops(); }
    mechTick(dt);
    if (!p.dead && !p.down && G.overT <= 0) {
      if ((S.trT -= dt) <= 0) { S.trT = 0.25; S.trail.push({ t: G.time, x: p.x, y: p.y }); if (S.trail.length > 60) S.trail.shift(); }
      if ((S.snapT -= dt) <= 0) { S.snapT = 1; snap(); }
    }
  };

  // ---- the look: red last chance, grey fall, sepia rewind, golden Кураж (gradients cached, rebuilt only on resize) ----
  const GC = {}; const grad = (ctx, k, r0, r1, c0, c1) => { const W = G.W, H = G.H, id = k + W + 'x' + H; let g = GC[id]; if (!g) { for (const x in GC) if (x.startsWith(k)) delete GC[x]; g = GC[id] = ctx.createRadialGradient(W / 2, H / 2, r0, W / 2, H / 2, r1); g.addColorStop(0, c0); g.addColorStop(1, c1); } return g; };
  const sw8 = storyWeather; storyWeather = ctx => {
    sw8(ctx); const W = G.W, H = G.H, R = Math.hypot(W, H) * 0.6;
    if (S.lc) { ctx.globalAlpha = 0.55 + Math.sin(G.time * 9) * 0.2; ctx.fillStyle = grad(ctx, 'lc', R * 0.35, R, 'rgba(160,0,0,0)', 'rgba(150,0,0,.85)'); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    if (S.riseT > 0) { ctx.fillStyle = 'rgba(18,18,22,.38)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = grad(ctx, 'ri', R * 0.25, R, 'rgba(0,0,0,0)', 'rgba(0,0,0,.8)'); ctx.fillRect(0, 0, W, H); }
    if (K() && !S.rwFx) { ctx.globalAlpha = 0.35 + Math.sin(G.time * 4) * 0.12; ctx.fillStyle = grad(ctx, 'ku', R * 0.5, R, 'rgba(255,200,60,0)', 'rgba(255,190,40,.6)'); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    const f = S.rwFx;
    if (f) {
      const u = G.dpr; ctx.fillStyle = `rgba(112,82,44,${0.42 + Math.random() * 0.06})`; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(245,230,200,.35)'; ctx.lineWidth = 1.2 * u; ctx.beginPath();
      for (let i = 0; i < 6; i++) { const x = ((hash(i, Math.floor(f.t * 12), 3)) * W) | 0; ctx.moveTo(x, 0); ctx.lineTo(x + (hash(i, 9, 4) - 0.5) * 20 * u, H); } ctx.stroke();
      ctx.fillStyle = grad(ctx, 'rw', R * 0.3, R, 'rgba(0,0,0,0)', 'rgba(20,10,0,.85)'); ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${Math.round(Math.min(W, H) * 0.06)}px Pangolin, "Comic Sans MS", cursive`;
      ctx.globalAlpha = Math.min(1, f.t * 3); ctx.fillStyle = '#000'; ctx.fillText(tx('Нет. Всё было не так.', 'No. That’s not how it went.'), W / 2 + 3 * u, H / 2 + 3 * u); ctx.fillStyle = '#f4e6c8'; ctx.fillText(tx('Нет. Всё было не так.', 'No. That’s not how it went.'), W / 2, H / 2); ctx.globalAlpha = 1;
    }
  };
  // Laura crouching and the ring you fill by standing next to her
  const dp8 = drawPed; drawPed = (ctx, p) => {
    if (p.duck > 0 && !p.down) { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(0.84, 0.84); ctx.translate(-p.x, -p.y); dp8(ctx, p); ctx.restore(); } else dp8(ctx, p);
    if (p.wnd) {
      const f = clamp(p.wnd.t / 2, 0, 1), r = 21 + Math.sin(G.time * 5) * 1.5; ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#ff6a8a'; ctx.beginPath(); ctx.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.04, f)); ctx.stroke();
    }
  };
  // the lucky coin next to the health bar: fills with Кураж, burns gold while it is on (hidden on the easy levels — there luck is always on)
  const mh8 = drawMobileHUD; drawMobileHUD = ctx => {
    mh8(ctx); if (!G.started || EZ()) return;
    const d = G.dpr, x = (10 + SI.l) * d + 118 * d + 16 * d, y = (11 + SI.t) * d + 53 * d, r = 9 * d, on = K(), f = on ? S.kurT / 12 : S.kur / 100;
    ctx.fillStyle = 'rgba(0,0,0,.55)'; circle(ctx, x, y, r + 3 * d);
    ctx.fillStyle = on ? `hsl(45,100%,${55 + Math.sin(G.time * 8) * 10}%)` : '#8a7a4a'; circle(ctx, x, y, r * 0.72);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x - r * 0.12, y - r * 0.42, r * 0.24, r * 0.84);
    ctx.lineWidth = 2.5 * d; ctx.strokeStyle = on ? '#ffd23a' : '#e8c060'; ctx.beginPath(); ctx.arc(x, y, r + 0.5 * d, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.02, f)); ctx.stroke();
  };

  // ---- the failure screen: rewind / this job again / the whole game from the start ----
  $('again').insertAdjacentHTML('beforebegin', `<button id="rewind8" type="button"><svg viewBox="0 0 24 24"><path d="M11 6 3 12l8 6zM21 6l-8 6 8 6z"/></svg><span></span></button>`);
  $('again').insertAdjacentHTML('afterend', `<button id="restart8" type="button"><svg viewBox="0 0 24 24"><path d="M5 4h2v16H5zM20 4 9 12l11 8z"/></svg>${tx('ИГРА С НАЧАЛА', 'NEW GAME')}</button>`);
  const st = document.createElement('style');
  st.textContent = '#rewind8,#restart8{display:inline-flex;gap:10px;align-items:center;font:bold 19px Pangolin,"Comic Sans MS",cursive;padding:10px 20px;margin:0 6px 8px}#rewind8 svg,#restart8 svg{width:22px;height:22px;fill:currentColor}#rewind8{background:#f4e6c8;color:#2a1a08;box-shadow:4px 5px 0 #7a5020}#restart8{background:#26333b;color:#f1e9cc;font-size:15px;padding:8px 16px}#rewind8[hidden]{display:none}.row8{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:0 0 10px}.row8 button{margin:0!important;width:auto!important;flex:0 1 auto}#rewind8 span small{font-size:13px;opacity:.75;margin-left:4px}';
  document.head.appendChild(st);
  { const row = document.createElement('div'); row.className = 'row8'; $('failT').after(row); row.append($('rewind8'), $('again')); }
  const sf8 = showFail; showFail = text => {
    sf8(text); const n = rwLeft(), ok = n > 0 && !!rwPick(), b = $('rewind8');
    b.hidden = !ok; b.querySelector('span').innerHTML = tx('ОТМОТАТЬ', 'REWIND') + `<small>${tx('10 сек', '10 s')}${n < 99 ? ' · ' + n : ''}</small>`;
  };
  $('rewind8').addEventListener('click', e => { e.preventDefault(); doRewind(); });
  $('restart8').addEventListener('click', e => {
    e.preventDefault(); $('fail').hidden = true; S.failOn = false; document.body.classList.remove('talk'); Elegy.stop();
    const p = G.player; if (p.inCar) toggleCar(); Object.assign(p, { dead: false, down: false, air: null, hp: 100, burnT: 0 }); G.overT = 0; G.overKind = null; S.rwUsed = {}; S.kur = 0; S.kurT = 0;
    const r = $('reset'); r.click(); r.click(); S.wait = 0.6; for (const k in pressed) delete pressed[k];
  });

  // ---- the menu explains every rule for the chosen difficulty, in plain words ----
  $('reset').insertAdjacentHTML('beforebegin', `<details><summary>${tx('Удача', 'Luck')}</summary><div id="luckM"></div></details>`);
  function luckRules() {
    const v = DV();
    if (v <= 1) return [
      tx('На этой сложности удача всегда с тобой.', 'On this difficulty luck is always with you.'),
      tx('Пули врагов чаще свистят мимо: попадает только одна из ' + (v ? 3 : 5) + '.', 'Enemy bullets mostly whistle past: only one in ' + (v ? 3 : 5) + ' hits.'),
      tx('Почти без здоровья — всё замедляется, и пока здоровье не вернётся, тебя не ранить. Враги рядом роняют аптечки.', 'Almost out of health — time slows and nothing can hurt you until your health is back. Nearby enemies drop medkits.'),
      tx('Упал — встаёшь сам, сколько угодно раз.', 'If you fall, you get up again, as many times as it takes.'),
      tx('Взрывы только отбрасывают тебя и Лауру. Твоя машина не взорвётся под тобой.', 'Blasts only push you and Laura. Your car won’t blow up under you.'),
      tx('Лаура прячется за машины. Если её ранят — постой рядом 2 секунды, и она встанет. Твои пули её не задевают.', 'Laura hides behind cars. If she is hit, stand next to her for 2 seconds and she gets up. Your bullets don’t touch her.'),
      tx('Выстрелы сами чуть доворачивают на врага, враг падает с одной пули.', 'Your shots turn a little toward the enemy, and an enemy drops in one bullet.'),
      tx('Когда врагов много или ты ранен — на помощь приезжает Марио.', 'When there are many enemies or you are hurt, Mario comes to help.'),
      tx('Копы лихачат и бьются сами, их тараны почти не ранят машину. Таймеры идут медленнее.', 'Cops drive wild and crash on their own; their rams barely scratch your car. Timers run slower.'),
      tx('Провалил задание — можно отмотать 10 секунд назад сколько угодно раз.', 'Failed a job — you can rewind 10 seconds, as many times as you like.')];
    return [
      tx('Монетка у полоски здоровья — твой Кураж. Он растёт от красивого боя: убитые враги, трюки, дрифт, пули, пролетевшие у самого уха.', 'The coin next to your health bar is your Nerve. It grows from stylish fighting: enemies down, tricks, drifting, bullets that whistle past your ear.'),
      tx('Полная монетка — КУРАЖ на 12 секунд: пули летят мимо, выстрелы точнее, враги падают с одной пули, взрывы не ранят своих, копы лихачат.', 'A full coin is NERVE for 12 seconds: bullets miss, your shots are truer, enemies drop in one bullet, blasts spare your people, cops drive wild.'),
      v === 2 ? tx('Без Куража попадает больше половины вражеских пуль, твои выстрелы чуть доворачивают на врага.', 'Without Nerve, more than half of the enemy bullets hit, and your shots turn a little toward the enemy.') : tx('Без Куража пули врагов попадают всегда, и сам ты целишься без помощи.', 'Without Nerve every enemy bullet hits, and you aim with no help.'),
      v === 2 ? tx('Последний шанс (замедление, неуязвимость, аптечки) стоит половину монетки.', 'Last chance (slow motion, no wounds, medkits) costs half a coin.') : tx('Последний шанс — только с полной монеткой.', 'Last chance only with a full coin.'),
      v === 2 ? tx('Один раз за задание ты встаёшь после падения бесплатно, дальше — за половину монетки.', 'Once per job you get up after a fall for free; after that it costs half a coin.') : v === 3 ? tx('Встать после падения можно только с полной монеткой.', 'You get up after a fall only with a full coin.') : tx('Встать после падения можно только во время Куража.', 'You get up after a fall only while Nerve is burning.'),
      v === 2 ? tx('Лаура не умрёт, если ты в 300 шагах от неё или отдашь половину монетки: она упадёт, и ты её поднимешь.', 'Laura won’t die if you are within 300 steps of her or you give half a coin: she falls and you lift her up.') : v === 3 ? tx('Лаура выживет, только если ты совсем рядом и ни разу не попал в неё сам.', 'Laura survives only if you are right next to her and never shot her yourself.') : tx('Лаура выживет только во время Куража.', 'Laura survives only while Nerve is burning.'),
      v === 2 ? tx('Копы лихачат, когда у тебя 3 звезды розыска и больше. Марио приходит, если врагов трое и монетка почти полная.', 'Cops drive wild when you have 3 wanted stars or more. Mario comes when there are three enemies and the coin is almost full.') : tx('Марио приходит только во время Куража, когда врагов трое.', 'Mario comes only while Nerve is burning and there are three enemies.'),
      v === 4 ? tx('Отмотать 10 секунд можно только с полной монеткой.', 'You can rewind 10 seconds only with a full coin.') : tx(`Отмотать 10 секунд можно ${v === 2 ? '3 раза' : '1 раз'} за задание, потом — за полную монетку.`, `You can rewind 10 seconds ${v === 2 ? '3 times' : 'once'} per job, after that for a full coin.`)];
  }
  const rm8 = renderMenu; renderMenu = () => { rm8(); const el = $('luckM'); if (el) el.innerHTML = luckRules().map(t => `<p>${esc(t)}</p>`).join(''); };
  const fl8 = fail; fail = text => { S.kurT = 0; fl8(text); };
}


