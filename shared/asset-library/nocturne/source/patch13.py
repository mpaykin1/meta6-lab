from pathlib import Path
import json
p=Path(__file__).resolve().parent;s=(p/'scene12.html').read_text();
def change(a,b):
 global s
 assert a in s,a[:120];s=s.replace(a,b,1)
# Keep original source coordinates. Proposed stone ornaments: no animated bodies.
change('city.sort((a,b)=>a.z-b.z);', '''// Supplemental proposed civic and Art Deco sculptures, mounted to solid bases.
for(let x of [-18,2.8,23.6]){add('CITY-21',x-.96,8.53,1.72,.38);add('CITY-21',x+.96,8.53,1.72,.38)}
add('CITY-22',-6.9,-.10,8.76,.90);add('CITY-22',8.65,-.10,8.76,.90);
city.sort((a,b)=>a.z-b.z);
const solidRoofs=city.filter(o=>['CITY-04','CITY-05','CITY-06','CITY-15','CITY-16','CITY-17a','CITY-17b','CITY-17c'].includes(o.id)).map(o=>{let b=N[o.id].bounds;return {x:o.x,z:o.z,rx:(b[1][0]-b[0][0])*o.s*.5,rz:(b[1][2]-b[0][2])*o.s*.5,y:o.y+b[1][1]*o.s}});
function roofAt(x,z){let y=0;for(let a of solidRoofs)if(Math.abs(x-a.x)<=a.rx&&Math.abs(z-a.z)<=a.rz)y=Math.max(y,a.y);return y}
const damageMap=new Map();let roofImpacts=0,landedFragments=0,landings=0,worldHits=0;const damageKey=o=>`${o.id}:${o.x.toFixed(2)}:${o.z.toFixed(2)}`;
function localDamage(o){return damageMap.get(damageKey(o))}''')
change("function model(o){if(ventBroken&&o.id==='CITY-14'&&Math.abs(o.x-vent.x)<.05)return;let a=N[o.id],im=imgs[o.id];", "function model(o){let damaged=localDamage(o),drawId=damaged||o.id;let a=N[drawId],im=imgs[drawId];")
change("if(o.id==='CITY-20'||o.id==='CITY-19')", "if(['CITY-20','CITY-19','CITY-21','CITY-22'].includes(o.id))")
change("g.globalAlpha=.09+.08*Math.sin(t*.6+o.x)**2+storm*.24", "g.globalAlpha=.07+.07*Math.sin(t*.6+o.x)**2+storm*.32")
change("g.restore();seen.add(o.id);if(o.id==='CITY-14')", "g.restore();seen.add(o.id);if(damaged)seen.add(damaged);if(o.id==='CITY-14')")
change("const roof={x:1.10,y:3.55,z:6.30},vent={x:.98,y:3.84,z:6.78};", "const roof={x:1.10,y:3.55*.98,z:6.30},vent={x:.98,y:3.84,z:6.78};")
# Each cycle selects a still-intact target; later damage persists. Camera focus remains on nearby facade.
change("function spawnShot(t,from,to,kind)", "function spawnShot(t,from,to,kind)")
change("shots.push({kind,p:from.slice(),prev:from.slice(),v:d.map(x=>x/l*16),age:0})", "if(l>1e-6)shots.push({kind,target:to.slice(),p:from.slice(),prev:from.slice(),v:d.map(x=>x/l*16),age:0})")
change("if(q>23&&!firedRoof&&!ventBroken){firedRoof=true;spawnShot(t,pa,[vent.x,vent.y,vent.z],'roof')}", "if(q>23&&!firedRoof){firedRoof=true;let target=city.filter(o=>o.id==='CITY-14'&&!localDamage(o)).sort((a,b)=>Math.abs(a.x-cameraCenter(t))-Math.abs(b.x-cameraCenter(t)))[0];if(target)spawnShot(t,pa,[target.x,target.y+.35*target.s,target.z],'roof')}")
change("let target=s.kind==='ufo'?pa:[vent.x,vent.y,vent.z],r=s.kind==='ufo'?1.00:.48", "let target=s.kind==='ufo'?pa:s.target,r=s.kind==='ufo'?1.00:.40")
change("if(e.type==='ufoHit'){hitState.until=t+2.6;hitState.velocity=-1.6;blasts.push({p:e.p,at:t,kind:'ufo'})}else if(e.type==='roofHit'&&!ventBroken){ventBroken=true;blasts.push({p:e.p,at:t,kind:'roof'});flashUntil=t+.17;for(let i=0;i<14;i++){let a=hash(i*91)*TAU,v=.9+hash(i*39)*2.5;fragments.push({p:e.p.slice(),v:[Math.cos(a)*v,1.4+hash(i)*3,Math.sin(a)*v*.43],s:.35+hash(i*7)*.62,spin:hash(i*12)*TAU,omega:(hash(i+31)-.5)*9,ground:false})}}", """if(e.type==='ufoHit'){worldHits++;hitState.until=t+3.4;hitState.velocity=-3.0;blasts.push({p:e.p,at:t,kind:'ufo'})}else if(e.type==='roofHit'){
 let target=city.find(o=>o.id==='CITY-14'&&!localDamage(o)&&Math.hypot(o.x-e.p[0],o.z-e.p[2])<.20);if(!target)return;
 damageMap.set(damageKey(target),'CITY-14-broken');ventBroken=true;roofImpacts++;
 for(let o of city)if(o.id==='CITY-07'&&Math.hypot(o.x-target.x,o.z-target.z)<.65)damageMap.set(damageKey(o),'CITY-07-breach');
 blasts.push({p:e.p,at:t,kind:'roof'});flashUntil=t+.17;for(let i=0;i<18;i++){let a=hash(i*91+roofImpacts)*TAU,v=.9+hash(i*39)*2.5;fragments.push({id:i%2?'FX-06':'FX-06b',p:[e.p[0]+.11*Math.cos(a),e.p[1]+.08,e.p[2]+.11*Math.sin(a)],v:[Math.cos(a)*v,1.4+hash(i)*3,Math.sin(a)*v*.68],s:.30+hash(i*7)*.62,spin:hash(i*12)*TAU,omega:(hash(i+31)-.5)*9,ground:false})}if(fragments.length>180)fragments=fragments.slice(-180)
 }""")
# Collision: descending segment crosses roof surface, don't lift fragments onto tall unrelated roofs during lateral transit.
change("for(let f of fragments){if(f.ground)continue;f.v[1]-=7.8*dt;f.p=f.p.map((v,i)=>v+f.v[i]*dt);f.spin+=f.omega*dt;let top=(Math.abs(f.p[0]-roof.x)<1.5&&Math.abs(f.p[2]-roof.z)<.94)?roof.y:0;if(f.p[1]<top)", "for(let f of fragments){if(f.ground)continue;let previous=f.p.slice();f.v[1]-=7.8*dt;f.p=f.p.map((v,i)=>v+f.v[i]*dt);f.spin+=f.omega*dt;let top=roofAt(f.p[0],f.p[2]),bottom=f.s*.09;if(top>previous[1]-bottom+.02)top=0;if(f.v[1]<0&&f.p[1]-bottom<top)")
change("f.p[1]=top;f.v[1]*=-.20", "f.p[1]=top+bottom;f.v[1]*=-.20")
change("f.v=[0,0,0];f.ground=true}}}", "f.v=[0,0,0];f.ground=true;landedFragments++}}}")
change("let a=N['FX-06'],im=imgs['FX-06'];", "let a=N[f.id||'FX-06'],im=imgs[f.id||'FX-06'];")
change("seen.add('FX-06')}\n if(t<flashUntil)", "seen.add('FX-06');if(f.id)seen.add(f.id)}\n if(t<flashUntil)")
# Capture and contact animations explicitly tied to the state transitions, one-shot sampling.
change("const actor={x:roof.x,y:roof.y,z:roof.z,v:0,state:'idle'}", "const actor={x:roof.x,y:roof.y,z:roof.z,v:0,state:'idle',captureAt:-99,landAt:-99}")
change("if(actor.state!=='lift')ev.emit({id:`${epoch}:capture`,type:'capture',source:'UFO-01',time:t});", "if(actor.state!=='lift'){actor.captureAt=t;ev.emit({id:`${epoch}:capture`,type:'capture',source:'UFO-01',time:t});}")
change("if(actor.state==='fall')ev.emit({id:`${epoch}:land`,type:'land',source:'NPC-01',time:t});", "if(actor.state==='fall'){actor.landAt=t;landings++;ev.emit({id:`${epoch}:land`,type:'land',source:'NPC-01',time:t});}")
change("function drawActor(t){let p=[actor.x,actor.y,actor.z];animated('NPC-01',actor.state,p,t*1.25,.60,false,actor.state==='fall'?.08*Math.sin(t*5):0);", "function drawActor(t){let p=[actor.x,actor.y,actor.z],mode=actor.state,phase=t*1.25;if(mode==='lift'&&t-actor.captureAt<.5){mode='capture';phase=Math.min(.499,t-actor.captureAt)}else if(mode==='idle'&&t-actor.landAt<.4){mode='land';phase=Math.min(.399,t-actor.landAt)}animated('NPC-01',mode,p,phase,.60,false,actor.state==='fall'?.08*Math.sin(t*5):0);")
# Authored wing variants driven by route velocity and phase, not by camera. World-space paths fixed.
start=s.index('function birds(t)');end=s.index('function drawPatrol(t)',start)
s=s[:start]+'''const birdPaths=Array.from({length:5},(_,i)=>[[-7+i*.6,9.2+i*.52,-1.4+i*.55],[-3+i*.5,10.5+i*.48,-2.4],[2+i*.45,11.6+i*.40,-3.0],[7+i*.30,10.7+i*.42,-1.5],[4+i*.35,9.5+i*.54,.1],[-2+i*.50,9.1+i*.46,-.6]]);
function birds(t){for(let i=0;i<5;i++){let period=20+i*2,tt=t+i*3.17,q=closedPath(birdPaths[i],period,tt),v=q.velocity,u=closedPath(birdPaths[i],period,tt+.08).velocity,turn=v[0]*u[2]-v[2]*u[0],mode=v[1]>.32?'takeoff':v[1]<-.33?'leave':Math.abs(v[0])<.42?(turn<0?'turnL':'turnR'):(Math.sin(tt*.38)>.25?'glide':'flap');animated('NPC-03',mode,q.position,tt*(mode==='takeoff'?1.2:1),.72,v[0]<0,clamp(-turn*2,-.24,.24))}}
''' + s[end:]
# Synchronize ship patrol around independent world drift, not camera motion; stronger hit damping and red smoke event.
change("let cen=cameraCenter(t),q=t%48,p=closedPath", "let cen=7.5*Math.sin(TAU*t/54-.36)+1.3*Math.sin(TAU*t/27),q=t%48,p=closedPath")
# Actual event-local glow on facade from blast, rather than uniform unrelated flash.
change("g.globalAlpha=distant;g.drawImage(im,left,top,w,h);", "g.globalAlpha=distant;g.drawImage(im,left,top,w,h);let light=0;for(let b of blasts){let d=Math.hypot(o.x-b.p[0],o.z-b.p[2]),age=t-b.at;if(age<1.0)light=Math.max(light,Math.exp(-d*d*.10)*Math.exp(-age*4)*.42)}if(light+storm*.12>.015){g.globalCompositeOperation='screen';g.globalAlpha=clamp(light+storm*.12,0,.6);g.drawImage(im,left,top,w,h);g.globalCompositeOperation='source-over';g.globalAlpha=distant}")
# FX-07 on the actual damaged facade, and persistent smoke from the exposed stump.
change("fx('FX-05','burn',e,x-w*.44,y-h*.67,w*.88,h,a*.85)","fx('FX-05','burn',e,x-w*.44,y-h*.67,w*.88,h,a*.85);fx('FX-07','flow',e,x-w*.26,y+h*.02,w*.48,h*.94,a*.42)")
# World-target zone, no text or UI, drawn only while cone reaches rooftop; particles from existing asset.
change("g.restore();seen.add('FX-01');}","g.restore();seen.add('FX-01');if(open>.8){let rr=captureRoof(e),k=project(rr.x,rr.y+.035,rr.z),w=k[2]*.90;g.save();g.globalAlpha=.32;g.strokeStyle='#e7d9ae';g.lineWidth=.7;g.beginPath();g.ellipse(k[0],k[1],w,.13*w,0,0,TAU);g.stroke();g.restore();seen.add('FX-12')}}")
# Multi-angle architecture projected from the same slice + detail source. Culling before loading, original view as fallback.
change("let a=N[drawId],im=imgs[drawId];if(!im?.complete||!im.naturalWidth)return;let [x,y,s]=project(o.x,o.y,o.z),f=s*o.s/a.scale,left=x-a.origin[0]*f,top=y-a.origin[1]*f,w=a.w*f,h=a.h*f;if(left+w<0||left>W||top>H||top+h<0)return;", "let a=N[drawId],im=imgs[drawId];if(!im?.complete||!im.naturalWidth)return;let [x,y,s]=project(o.x,o.y,o.z),f=s*o.s/a.scale,left=x-a.origin[0]*f,top=y-a.origin[1]*f,w=a.w*f,h=a.h*f;if(left+w<-12||left>W+12||top>H||top+h<0)return;if(a.views){let k=clamp(Math.round((.23+.65*Math.atan2(center-o.x,24-o.z)-.035)/.065),0,6),v=a.views[k];if(k!==3){let q=imgpage(drawId+'/view/'+k,v.img,v.w*v.h*4);if(q.complete&&q.naturalWidth){a=v;im=q;left=x-a.origin[0]*f;top=y-a.origin[1]*f;w=a.w*f;h=a.h*f}}}")
# Separate coherent cloud masses instead of one clipped stripe across the top.
change("fx('SKY-02','drift',t*.50,-W*.20+Math.sin(t*.17)*W*.04,-H*.20,W*1.4,H*.62,.65);fx('SKY-04','drift',t*.74,W*.10,-H*.25,W*.86,H*.58,.36)","fx('SKY-02','drift',t*.50,-W*.34+Math.sin(t*.17)*W*.06,-H*.10,W*.95,H*.42,.56);fx('SKY-02','drift',t*.37+1.9,W*.28,-H*.14,W*.99,H*.42,.32);fx('SKY-04','drift',t*.74,W*.02,-H*.15,W*.78,H*.54,.54)")
# Expose diagnostics only off-screen; no UI.
change("get shots(){return shots.length}","get shots(){return shots.length},get impacts(){return roofImpacts},get damaged(){return [...damageMap.values()]},get settled(){return landedFragments},get landings(){return landings},get hits(){return worldHits},get actorClips(){return Object.keys(N['NPC-01'].clips)},get birdClips(){return Object.keys(N['NPC-03'].clips)}")
(p/'scene13.html').write_text(s)
for token,name in [('__OLD__','old.json'),('__NEW__','new.json'),('__RUNTIME__','runtime.js'),('__EMISSIVE__','emissive12.json')]:s=s.replace(token,(p/name).read_text())
Path('/mnt/data/nocturne_live_13.html').write_text(s)
