from pathlib import Path
import json
P=Path(__file__).resolve().parent;s=(P/'scene14.html').read_text()
def rep(a,b):
 global s
 assert a in s,a[:100];s=s.replace(a,b,1)
# Use upgraded architecture in the near city only, leaving distant LOD and original source assets intact.
rep('drawId=damaged||o.id;','drawId=damaged||(o.z>=5&&(o.id===\'CITY-05\'||o.id===\'CITY-06\')?o.id+\'-engraved\':o.id);')
rep('if(k!==3){let q=imgpage','if(k!==3||drawId.endsWith(\'-engraved\')){let q=imgpage')
# Render-specific perspective data has its own scale. Preserve physical bounds of original city model.
rep('a=v;im=q;left=x-a.origin[0]*f','a=v;im=q;f=s*o.s/a.scale;left=x-a.origin[0]*f')
rep('let b=on?.66+.19*Math.sin(t*.9+l[4]*9):.08','let b=on?.80+.17*Math.sin(t*.9+l[4]*9):.08')
rep('Math.max(.75,l[2]*f),Math.max(1,l[3]*f)','Math.max(.75,l[2]*f),Math.max(1,l[3]*f)')
# Refine shadows on close-up relief without altering the reference monochrome palette.
rep('let distant=clamp(.98+(o.z-5)*.029,.28,1)','let distant=clamp(1+(o.z-5)*.034,.22,1)')
# Ground contact must follow the real surviving cornice / facade collider. Keep occupied roofs intact.
rep('return {x:o.x,z:o.z,rx:','return {o,x:o.x,z:o.z,rx:')
rep('y=Math.max(y,a.y);return y','y=Math.max(y,localDamage(a.o)?a.o.y+N[localDamage(a.o)].bounds[1][1]*a.o.s:a.y);return y')
rep('const parts=[];','fractureSpecs[\'CITY-06\']='+json.dumps(json.loads((P/'fracture15.json').read_text()),separators=(',',':'))+';const parts=[];')
# Do not target a roof under either character. Select an actual alternate unoccupied facade.
rep("[37,'CITY-10']","[37,'CITY-10'],[41,'CITY-06']")
rep("o.id===id&&!localDamage(o)&&o.z>=5","o.id===id&&!localDamage(o)&&o.z>=5&&(id!=='CITY-06'||Math.abs(o.x-patrolRoof.x)>2.2)")
# Fix hit position: collision is against the intersected box, not the timer's aimpoint.
rep("if(hit){s.dead=true;let key=","if(hit){if(s.obj){let f=hitBox(s.prev,s.p,s.obj);if(typeof f==='number')target=s.prev.map((v,i)=>v+(s.p[i]-v)*f)}s.dead=true;let key=")
# Bound detached sections while preserving persistent damage. Landing pose is independent of idle loop.
rep("mode=q.state,clip=N['NPC-02'].clips[mode]","mode=q.state==='walk'?'walk15':q.state==='run'?'run15':q.state,clip=N['NPC-02'].clips[mode]")
rep("let phase=(mode==='walk'||mode==='run'||mode==='panic')?","let phase=(mode==='walk15'||mode==='run15'||mode==='panic')?")
rep("(mode==='stop'?Math.min(.399,t-q.since):t-q.since)","((mode==='stop'||mode==='land15')?Math.min(.399,t-q.since):t-q.since)")
rep("mode('stop');a.turnAt=t+.4}return}","mode('land15');a.turnAt=t+.4}return}")
rep("if(a.state==='stop'&&t-a.since<.4){}","if((a.state==='stop'||a.state==='land15')&&t-a.since<.4){}")
rep("let q=t%48,hold=cap&&q>2&&q<14","let q=t%48,hold=(cap&&q>2&&q<14)||(a.state==='land15'&&t-a.since<.4)")
rep("mode='capture';phase=Math.min(.499,t-actor.captureAt)","mode='capture15';phase=Math.min(.499,t-actor.captureAt)")
rep("mode='land';phase=Math.min(.399,t-actor.landAt)}animated","mode='land15';phase=Math.min(.399,t-actor.landAt)}else if(mode==='idle'){mode='idle15'}animated")
# Non-loop clips no longer wrap to their first pose at the end of the clip.
rep("i=Math.floor(Math.max(0,phase)*a.fps)%a.n,pg=","i=a.loop===false?Math.min(a.n-1,Math.floor(Math.max(0,phase)*a.fps)):Math.floor(Math.max(0,phase)*a.fps)%a.n,pg=")
# Preload atlas pages for the next actual character state to avoid a blank frame at the transition.
rep("const clock=new WorldClock", "function warmActor(id,mode){let a=N[id].clips[mode];if(a)imgpage(id+'/'+mode+'/0',a.pages[0],a.w*a.h*8*4)}\nconst clock=new WorldClock")
rep("simulate(dt,t){let q=t%48", "simulate(dt,t){let q=t%48")
# Stronger framing around the actual collision scene; maintain original continuous camera.
rep("smooth(39,45,q)","smooth(43,47,q)")
# Ship charge and discharge masks are projected from original emitter triangles, not a new ship silhouette.
rep("const parts=[];", "let largeFiredAt=-99;const parts=[];")
rep("fired=true;let aim=saucerPos(t+.42);spawnShot(t,pb,aim,'ufo')", "fired=true;largeFiredAt=t;let aim=saucerPos(t+.42),nozzle=[pb[0],pb[1]-.55*.86,pb[2]];spawnShot(t,nozzle,aim,'ufo')")
rep("seen.add('UFO-02')}}", "let q=ph%48,e=ph-largeFiredAt,charge=q>=17.4&&q<18?smooth(17.4,18,q):0,power=e>=0&&e<.94?Math.max(0,1-Math.max(0,e-.32)/.62):charge*.75;if(power>.01){let em=imgpage('large-emitter/'+k,a.emitter.pages[k],a.w*a.h*8*4);if(em.complete&&em.naturalWidth){g.save();g.globalAlpha=power;g.drawImage(em,j%4*a.w,Math.floor(j/4)*a.h,a.w,a.h,x-a.origins[i][0]*f,y-a.origins[i][1]*f,a.w*f,a.h*f);g.restore()}}seen.add('UFO-02')}}")
# Prime the relevant emitter page before discharge, preventing blank onset.
rep("let q=ph%48,e=ph-largeFiredAt", "let q=ph%48;if(q>=17.1&&q<19)imgpage('large-emitter/'+k,a.emitter.pages[k],a.w*a.h*8*4);let e=ph-largeFiredAt")
(P/'scene15.html').write_text(s)
html=s.replace('__OLD__',(P/'old.json').read_text()).replace('__NEW__',(P/'new.json').read_text()).replace('__EMISSIVE__',(P/'emissive12.json').read_text()).replace('__RUNTIME__',(P/'runtime.js').read_text().replace('export ',''))
Path('/mnt/data/nocturne_live_15.html').write_text(html)
print('html bytes',len(html),'model records',len(json.loads((P/'new.json').read_text())))
