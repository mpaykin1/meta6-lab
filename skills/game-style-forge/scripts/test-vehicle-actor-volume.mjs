// Run from a reviewed local tree. No network, no writes, no game or reference required.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {makeView,vehicleProfile,sillHeight,wheelFace,paintCarSideStudy,armShell,paintOpaqueStudy,atlasKey} from '../templates/vehicle-actor-volume.mjs';
let checks=0;
const check=(x)=>{assert.ok(x);checks++;};
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const near=(a,b,eps=1e-8)=>check(Math.abs(a-b)<eps);
const nearPoint=(a,b)=>{near(a.x,b.x);near(a.y,b.y);near(a.d,b.d);};
const good=[0,.18,.55,1.24,2.1,2.99];
const L=62,W=28,axle=[-18,18],m=vehicleProfile('sports',L,W,axle);
const v=makeView({tilt:Math.PI/6,px:160,py:90,scale:4});
eq(m.axleX,axle);eq(axle,[-18,18]);near(sillHeight(m,0),m.sill);
for(const x of axle){check(sillHeight(m,x)>m.r*2);check(sillHeight(m,x)<.45*W);}
for(const t of good){const a=makeView({heading:t+.47,yaw:.47}),b=makeView({heading:t});
  nearPoint(a.p(5,3,9),b.p(5,3,9));const p=a.p(1,2,0),h=a.p(1,2,6);
  check(h.y<p.y&&h.d>p.d);near(h.x,p.x);}
eq(makeView({heading:0}).nearSign,1);eq(makeView({heading:Math.PI}).nearSign,-1);
check(makeView({heading:Math.PI/2}).sideExposure<1e-8);
const w=wheelFace(m,18,1);eq(w.length,24);for(const p of w){near(Math.hypot(p[0]-18,p[2]-m.r),m.r);check(p[1]>0);}
check(vehicleProfile('police',L,W).sections[0][1]!==m.sections[0][1]);
assert.throws(()=>vehicleProfile('unknown',62,28));checks++;
assert.throws(()=>vehicleProfile('sports',62,28,[19,20]));checks++;
const arm={shoulder:[0,2,16],elbow:[1,4,10],wrist:[4,4.4,5.8],shirt:[56,76,92],skin:[178,119,93],width:1.35};
const pre=JSON.stringify([arm,m]);const F=armShell(arm);check(F.length===44&&F.some(s=>s.tag==='forearm'));eq(JSON.stringify([arm,m]),pre);
const k={model:'actor.civilian',revision:'r1',direction:.2,nDirs:16,pose:'walk:2',palette:'umber',material:'cloth',projection:'city-30',lod:'near'};
eq(atlasKey(k),atlasKey({...k,direction:k.direction+2*Math.PI}));
for(const key of ['model','revision','pose','palette','material','projection','lod'])check(atlasKey(k)!==atlasKey({...k,[key]:k[key]+':different'}));
check(atlasKey(k)!==atlasKey({...k,direction:1.6}));assert.throws(()=>atlasKey({...k,nDirs:0}));checks++;
// Command-stream tests also run without a raster backend.
function recorder(){let n=0;return {beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){n++;},get n(){return n;}};}
const R=recorder();paintCarSideStudy(R,v,m);eq(R.n,5);
const R2=recorder();paintCarSideStudy(R2,makeView({heading:Math.PI/2}),m);eq(R2.n,0);
const f=paintOpaqueStudy(R,v,F);check(f>0&&f<F.length);eq(R.n,5+f);
const result={test:'GSF-VOLUME-002',contractChecks:checks,visualScore:null,gameplay:false,iphone:false};
if(process.argv.includes('--raster')){
  // Optional, preinstalled backend only. No install-on-test.
  const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas');
  const C=createCanvas(320,160),g=C.getContext('2d');paintCarSideStudy(g,v,m);
  const rgba=g.getImageData(0,0,C.width,C.height).data;
  const at=(d,x,y)=>Array.from(d.slice(4*(Math.floor(y)*C.width+Math.floor(x)),4*(Math.floor(y)*C.width+Math.floor(x))+4));
  for(const x of axle){const p=v.p(x,wheelFace(m,x,1)[0][1],m.r);eq(at(rgba,p.x,p.y),[89,96,106,255]);}
  check(rgba.filter((v,i)=>i%4===3&&v!==0).length>700);
  const A=createCanvas(320,160),ctx=A.getContext('2d'),p=makeView({heading:.62,tilt:Math.PI/5,px:160,py:115,scale:7});
  check(paintOpaqueStudy(ctx,p,F)>0);const ab=ctx.getImageData(0,0,A.width,A.height).data;
  check(ab.filter((v,i)=>i%4===3&&v!==0).length>40);
  const S=x=>createHash('sha256').update(Buffer.from(x)).digest('hex');
  result.raster={backend:'@napi-rs/canvas',wheelRGBA:S(rgba),sleeveRGBA:S(ab)};
}
result.checks=checks;
console.log(JSON.stringify(result));