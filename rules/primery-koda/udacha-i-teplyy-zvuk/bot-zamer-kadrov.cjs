const { chromium } = require('playwright');
(async () => {
const mob = process.argv[2]==='m'; const thr=+process.argv[3]||1;
const br = await chromium.launch(); const ctx = await br.newContext(mob?{viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true}:{ viewport: { width: 900, height: 640 }, deviceScaleFactor: 2 }); const pg = await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
await pg.goto('file:///home/claude/mc/'+(process.argv[4]||'testp.html'));
await pg.waitForSelector('#swheel'); await pg.evaluate(()=>{__SPLASH_GO&&__SPLASH_GO()}).catch(()=>{}); await pg.waitForTimeout(800);
await pg.evaluate(()=>{const s=document.getElementById('swheel'); if(s) s.dispatchEvent(new MouseEvent('click',{bubbles:true}))}); await pg.waitForTimeout(1500);
const cdp = await ctx.newCDPSession(pg); if(thr>1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: thr });
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval',{interval:100});
await pg.evaluate(() => { window.__lf=[]; let l=performance.now(); (function f(n){ if(n-l>45) __lf.push([l+performance.timeOrigin,n+performance.timeOrigin]); l=n; requestAnimationFrame(f)})(l); });
await cdp.send('Profiler.start');
for (let i = 0; i < 70; i++) { await pg.evaluate(() => { if (__T.TALK.on) { __T.TALK.q = []; } }); await pg.mouse.click(30, 320); if(i===5||i===45) await pg.keyboard.press('e'); await pg.keyboard.down('w'); const k=['a','d'][i%2]; await pg.keyboard.down(k); await pg.waitForTimeout(400); await pg.keyboard.up(k); if(i%10===9) await pg.mouse.click(500,300); }
const { profile } = await cdp.send('Profiler.stop');
const lf = await pg.evaluate(()=>__lf);
// map sample times (profile.startTime is in us monotonic) -> need origin; use relative: assume profile times ~ performance.timeOrigin? convert via evaluate
const now = await pg.evaluate(()=>[performance.now()+performance.timeOrigin]);
const byId={}; for(const n of profile.nodes){byId[n.id]=n;}
const parent={}; for(const n of profile.nodes) for(const c of (n.children||[])) parent[c]=n.id;
let t=profile.startTime; const times=profile.timeDeltas.map(d=>t+=d); const endUs=profile.endTime;
// align: endUs (monotonic us) ~ now ms
const off = now[0]*1000 - endUs;
const agg={}, aggAll={}; let inN=0;
profile.samples.forEach((s,i)=>{ const ms=(times[i]+off)/1000; const inL=lf.some(([a,b])=>ms>=a&&ms<=b); let id=s; const seen=new Set(); while(id){ const n=byId[id]; const k=n.callFrame.functionName+':'+n.callFrame.lineNumber; if(!seen.has(k)){seen.add(k); if(inL) agg[k]=(agg[k]||0)+1;} id=parent[id]; } if(inL) inN++; });
console.log('longframes', lf.length, lf.slice(0,15).map(([a,b])=>Math.round(b-a)).join(','), 'samplesInLong', inN);
console.log(Object.entries(agg).sort((a,b)=>b[1]-a[1]).slice(0,40).map(([k,v])=>k+' '+(100*v/inN).toFixed(0)+'%').join('\n'));
console.log(errs.slice(0,3)); await br.close(); })();
