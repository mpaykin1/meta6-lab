const pw = require('playwright');
(async () => {
const f=process.argv[2]||'testq.html', secs=+process.argv[3]||60;
const br = await pw.chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const ctx = await br.newContext({viewport:{width:900,height:640}}); const pg = await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
await pg.addInitScript(()=>{ window.__au={live:0,max:0,made:0,nodes:0}; const P=(window.AudioContext||webkitAudioContext).prototype;
 for(const m of ['createOscillator','createBufferSource']){const o=P[m]; P[m]=function(){const n=o.call(this); __au.made++; const st=n.start.bind(n); n.start=(...a)=>{__au.live++; __au.max=Math.max(__au.max,__au.live); n.addEventListener('ended',()=>__au.live--); return st(...a)}; return n;}}
 for(const m of ['createGain','createBiquadFilter']){const o=P[m]; P[m]=function(){__au.nodes++; return o.call(this)}}
});
await pg.goto('file:///home/claude/mc/'+f);
await pg.waitForSelector('#swheel'); await pg.evaluate(()=>{__SPLASH_GO&&__SPLASH_GO()}).catch(()=>{}); await pg.waitForTimeout(800);
await pg.evaluate(()=>{const s=document.getElementById('swheel'); if(s) s.dispatchEvent(new MouseEvent('click',{bubbles:true}))}); await pg.waitForTimeout(1500);
await pg.mouse.click(450,320);
const rad=process.argv[4]!=='0'; await pg.evaluate((rad)=>{ if(rad) try{__T.Radio.on||__T.Radio.toggle()}catch(e){} __au.max=__au.live; __au.made=0; __au.nodes=0; },rad);
const t0=Date.now(); let seg=0;
while(Date.now()-t0<secs*1000){ await pg.evaluate(() => { if (__T.TALK.on) { __T.TALK.q = []; } if(__T.S.failOn) __T.again(); }); await pg.mouse.click(30, 320); await pg.keyboard.down('w'); const k=['a','d'][seg%2]; await pg.keyboard.down(k); for(let i=0;i<3;i++){await pg.mouse.down();await pg.waitForTimeout(90);await pg.mouse.up();} await pg.waitForTimeout(300); await pg.keyboard.up(k); seg++;
 if(seg%15===0) console.log(Math.round((Date.now()-t0)/1000)+'s', JSON.stringify(await pg.evaluate(()=>({...__au, ctx: 0})))); }
console.log(errs.slice(0,3)); await br.close(); })();
