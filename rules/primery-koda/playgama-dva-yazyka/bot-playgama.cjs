const { chromium, webkit, devices } = require('playwright');
(async () => {
const which = process.argv[2] || 'chromium', lang = process.argv[3] || '';
const br = await (which === 'webkit' ? webkit : chromium).launch(); const ctx = await br.newContext(which === 'webkit' ? { ...devices['iPhone SE'] } : { viewport: { width: 1000, height: 720 } }); const pg = await ctx.newPage(); const errs = [], msgs = [];
pg.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 300))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); if (/game_ready|Bridge|bridge/i.test(m.text())) msgs.push(m.text().slice(0, 120)); });
const t0 = Date.now(); await pg.goto('http://localhost:' + (lang ? 8766 : 8765) + '/index.html');
await pg.waitForTimeout(600); await pg.screenshot({ path: `pg-${which}${lang}1.png` });
await pg.waitForFunction(() => window.__gameReadySent, null, { timeout: 30000 });
const tReady = Date.now() - t0; await pg.waitForTimeout(800); await pg.screenshot({ path: `pg-${which}${lang}2.png` });
const st = await pg.evaluate(() => ({ lang: window.__LANG, splash: getComputedStyle(document.getElementById('splash')).display, bub: document.getElementById('bubT').textContent.slice(0, 60), sent: window.__gameReadySent }));
console.log(which, lang, { tReady, ...st, msgs: msgs.slice(0, 4) }, 'ERR', errs.slice(0, 5));
await br.close(); })();
