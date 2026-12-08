const {webkit,chromium,devices}=require('playwright');
(async()=>{const w=process.argv[2]==='w';const b=await (w?webkit:chromium).launch(w?{}:{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const c=await b.newContext({...devices['iPhone 12'],deviceScaleFactor:1});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.addInitScript("for(const k of ['t','P','g','W','H','G','S','F','T','create','scene','key','time'])window[k]=1;");
await p.goto('file://'+require('path').join(__dirname,'../index.html'));await p.waitForTimeout(2500);console.log('err box:',await p.textContent('#error'));
for(let i=0;i<31;i++){await p.locator('#next').tap({force:true,timeout:60000});await p.waitForTimeout(1500)}
await p.locator('#menu').tap({force:true,timeout:60000});await p.waitForTimeout(500);await p.screenshot({path:'zb.png',timeout:60000});console.log(w?'webkit':'chromium','errors',er);await b.close()})()
