// Frame-time p50/p95 and JS heap for a build; optional walking mode. Run: node v07/tests/perf.mjs <html> [walk]
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs';
const [file, mode] = process.argv.slice(2);
const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); fs.createReadStream(file).pipe(r); }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 } });
await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForTimeout(3000);
if (mode === 'walk') { await p.waitForSelector('#actions button', { timeout: 20000 }); await p.locator('#actions button').first().click();
  await p.waitForFunction(() => window.__game.missionDone, null, { timeout: 30000 }); await p.click('#walkButton'); await p.waitForTimeout(1500); await p.keyboard.down('ArrowLeft'); }
const r = await p.evaluate(() => new Promise(res => { const d = []; let last = performance.now(); const f = now => { d.push(now - last); last = now; if (d.length < 600) requestAnimationFrame(f); else { d.sort((a, b) => a - b); res({ p50: d[300], p95: d[570], heapMB: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null, cacheMB: window.__scene.cacheBytes / 1048576 }); } }; requestAnimationFrame(f); }));
console.log(JSON.stringify({ file: file.split('/').pop(), mode: mode || 'start', sizeMB: +(fs.statSync(file).size / 1048576).toFixed(2), p50ms: +r.p50.toFixed(2), p95ms: +r.p95.toFixed(2), heapMB: r.heapMB && +r.heapMB.toFixed(1), imageCacheMB: +r.cacheMB.toFixed(1) }));
await b.close(); srv.close();
