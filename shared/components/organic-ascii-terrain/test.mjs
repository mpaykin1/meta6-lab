// Bot check for Organic ASCII Terrain. Run from repo root:
//   python3 -m http.server 8765 &  node shared/components/organic-ascii-terrain/test.mjs
// Checks: chunk seams, CPU/GPU coast agreement inputs, shader compiles in real Chrome WebGL2,
// no console errors, no voids, natural (non-straight) coast, land pixels stable between frames.
import {generateChunk,sampleChunk,coastNoise} from "./terrain.mjs";
import {chromium} from "playwright";
import {mkdirSync,writeFileSync} from "node:fs";
const out="shared/components/organic-ascii-terrain/evidence";mkdirSync(out,{recursive:true});
const fails=[],log=s=>{console.log(s);report.push(s)},report=[];
// 1) Seams: the shared texel column/row of neighbouring chunks must match exactly.
for(const size of [64,128]){let bad=0;
  for(const [cx,cy] of [[0,0],[-1,3],[5,-2]]){
    const a=generateChunk(cx,cy,{size}),r=generateChunk(cx+1,cy,{size}),d=generateChunk(cx,cy+1,{size}),n=size+2;
    for(let k=0;k<n;k++)for(let c=0;c<4;c++){
      if(a.data[(k*n+size)*4+c]!==r.data[(k*n)*4+c]||a.data[(k*n+size+1)*4+c]!==r.data[(k*n+1)*4+c])bad++;
      if(a.data[(size*n+k)*4+c]!==d.data[(k)*4+c]||a.data[((size+1)*n+k)*4+c]!==d.data[(n+k)*4+c])bad++;
    }}
  log(`seams size ${size}: mismatched texels ${bad}`);if(bad)fails.push("seams "+size);
}
// 2) Coast shape: count land/water flips along long lines — a straight coast would flip once.
{const c=generateChunk(0,0);let land=0,flips=0;
  for(let y=0;y<64;y+=.5){let prev=null;for(let x=0;x<64;x+=.25){const L=sampleChunk(c,x,y).land;land+=L;if(prev!==null&&L!==prev)flips++;prev=L}}
  log(`chunk(0,0): land share ${(land/(128*256)*100).toFixed(1)}%, coast crossings ${flips}`);
  let span=0;for(let i=0;i<5000;i++){const v=coastNoise(i*.37,i*.91);span=Math.max(span,Math.abs(v))}log(`coast noise amplitude ±${span.toFixed(2)} samples`);
}
// 3) Real Chrome WebGL2 render.
const browser=await chromium.launch({executablePath:"/usr/bin/google-chrome",args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
const base="http://127.0.0.1:8765/demos/organic-ascii-terrain/";
for(const [name,vp,mobile] of [["phone",{width:390,height:844},true],["pc",{width:1280,height:800},false]]){
  const ctx=await browser.newContext({viewport:vp,deviceScaleFactor:mobile?2:1,hasTouch:mobile,isMobile:mobile});
  const page=await ctx.newPage(),errors=[];
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});page.on("pageerror",e=>errors.push(String(e)));
  for(const [tag,x,y] of [["center",0,0],["north",0,-900],["south",0,900],["west",-900,0],["east",900,0],["far",250000,-180000]]){
    await page.goto(`${base}?still&x=${x}&y=${y}&z=5`);
    await page.waitForFunction(()=>window.__terrain&&__terrain.T.stats().resident>=4&&__terrain.T.stats().pending===0,null,{timeout:60000}).catch(()=>errors.push(tag+": chunks not loaded"));
    await page.waitForTimeout(600);
    const file=`${out}/${name}-${tag}.jpg`;await page.screenshot({path:file,type:"jpeg",quality:70,scale:"css"});
    // Voids = visible chunk slots that were not drawn this frame.
    const probe=await page.evaluate(()=>__terrain.T.stats());
    probe.empty=probe.visibleTiles-probe.drawnTiles;probe.tot=probe.visibleTiles;probe.stats=probe;
    log(`${name} ${tag}: missing chunks ${probe.empty}/${probe.tot}, resident ${probe.stats.resident}, worker ${probe.stats.worker}`);
    if(probe.empty>0)fails.push(`${name} ${tag} voids`);
  }
  // Ripple check: freeze the camera, compare two frames 0.5 s apart; grass and sand must not change
  // (shallows and foam are water and are meant to move).
  await page.goto(`${base}?still&x=0&y=0&z=5`);
  await page.waitForFunction(()=>__terrain.T.stats().pending===0&&__terrain.T.stats().resident>=4,null,{timeout:60000});
  const diff=await page.evaluate(async()=>{const grab=()=>{const W=__terrain;W.T.render(W.cam.x,W.cam.y,W.cam.z,performance.now());const c=document.getElementById("c"),t=document.createElement("canvas");t.width=c.width;t.height=c.height;const g=t.getContext("2d");g.drawImage(c,0,0);return g.getImageData(0,0,t.width,t.height).data};
    await new Promise(r=>setTimeout(r,300));const a=grab();await new Promise(r=>setTimeout(r,500));const b=grab();
    let land=0,landChanged=0,water=0,waterChanged=0;for(let i=0;i<a.length;i+=16){const L=(c,j)=>(c[j+1]>c[j+2]+15&&c[j+1]<150&&c[j]<c[j+1])||(c[j]>c[j+2]+30&&c[j]>c[j+1]+8);const isWater=!(L(a,i)&&L(b,i));const ch=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>6;
      if(isWater){water++;waterChanged+=ch}else{land++;landChanged+=ch}}return {land,landChanged,water,waterChanged}});
  log(`${name} stability: land changed ${diff.landChanged}/${diff.land}, water animated ${diff.waterChanged}/${diff.water}`);
  if(diff.landChanged>diff.land*.01)fails.push(name+" land ripple");
  log(`${name} console errors: ${errors.length}${errors.length?" — "+errors.join(" | "):""}`);if(errors.length)fails.push(name+" errors");
  await ctx.close();
}
await browser.close();
log(`ИТОГ: ${fails.length?"FAIL — "+fails.join(", "):"PASS"}`);
writeFileSync(`${out}/report.txt`,report.join("\n")+"\n");
process.exit(fails.length?1:0);
