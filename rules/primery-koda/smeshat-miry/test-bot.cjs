// node test-bot.cjs игра.html [w] — бот проходит 8 островов тремя способами, потом играет настоящими касаниями. Нужен playwright.
const pw = require('playwright'), wk = process.argv[3] === 'w', file = 'file://' + require('path').resolve(process.argv[2]);
(async () => {
  const b = await (wk ? pw.webkit.launch() : pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }));
  const c = await b.newContext({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true }), p = await c.newPage(), er = [];
  p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && er.push(m.text().slice(0, 300)));
  await p.addInitScript(() => { for (const k of ['t', 'P', 'g', 'W', 'H', 'A', 'B', 'd', 'N', 'K', 'R']) try { window[k] = 1; } catch { /* */ } });
  await p.goto(file + '#bot'); await p.waitForTimeout(4000);
  const solved = await p.evaluate(() => {
    const out = [], wait = n => { for (let i = 0; i < n; i++) BOT.tick(0.05); };
    for (let n = 0; n < 8; n++) for (const e of [0, 1, 2, 3]) {
      BOT.go(n); const s = BOT.state; if (e === s.K) continue; const first = s.K, second = first === 3 ? 0 : 3; let spots = [];
      const source = k => { for (let z = 60; z > -62; z -= 3) for (let x = -60; x < 61; x += 3) if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(q => BOT.top(x + q[0], z + q[1]) === k)) spots.push([x, z]); const v = spots; spots = []; return v[Math.floor(v.length / 2)]; };
      const pour = (k, z) => { const q = source(k); if (!q) return; BOT.act(...q); wait(26); BOT.act(0, z); wait(26); };
      pour(e, -2); if (n > 2) pour(e === second ? 1 : e, -30); let t = 0; while (!BOT.state.won && t++ < 900) BOT.tick(0.05); out.push([n, e, !!BOT.state.won]);
    }
    BOT.go(0); return out;
  });
  console.log(wk ? 'webkit' : 'chromium', 'решено', solved.filter(v => v[2]).length, 'из', solved.length, JSON.stringify(solved.filter(v => !v[2])));
  // настоящие касания: провести, взять воду, вылить на лаву
  const fire = (type, x, y) => p.evaluate(([type, x, y]) => document.getElementById('view').dispatchEvent(new PointerEvent(type, { pointerId: 5, pointerType: 'touch', clientX: x, clientY: y, bubbles: true })), [type, x, y]);
  const state = () => p.evaluate(() => { const s = BOT.state; return { carry: s.carry, lesson: s.lesson, found: s.found, orb: s.orb.map(Math.round), path: s.path }; });
  const tap = async (x, z) => { const q = await p.evaluate(([x, z]) => BOT.screen(x, 0.6, z), [x, z]); await fire('pointerdown', ...q); await fire('pointerup', ...q); await p.waitForTimeout(5000); return q.map(Math.round); };
  await p.waitForTimeout(1500); await fire('pointerdown', 195, 400); for (let i = 1; i < 8; i++) { await fire('pointermove', 195 + i * 10, 400 - i * 8); await p.waitForTimeout(250); } await fire('pointerup', 270, 340); await p.waitForTimeout(1500); console.log('провёл', await state());
  const pond = await p.evaluate(() => BOT.state.pond); console.log('тап по воде', await tap(...pond), await state()); console.log('тап по лаве', await tap(0, -2), await state());
  await p.screenshot({ path: 'bot.png', timeout: 90000 }); await p.evaluate(() => document.getElementById('menu').click()); await p.waitForTimeout(700); await p.screenshot({ path: 'bot-menu.png', timeout: 90000 }); console.log('ошибки', er); await b.close(); if (er.length || solved.some(v => !v[2])) process.exit(1);
})();
