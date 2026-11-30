from pathlib import Path
import json
P=Path('/tmp/n16');B=Path('/tmp/n15');s=(B/'scene15.html').read_text();N=json.loads((B/'new.json').read_text());
for k in ['UFO-02-engraved','UFO-01-damaged','UFO-01-rim-fragment']:N[k]=json.loads((P/'assets'/k/'render.json').read_text())
cloud=json.loads((P/'clouds.json').read_text());
def rep(a,b):
 global s
 assert a in s,a[:100];s=s.replace(a,b,1)
rep('E=__EMISSIVE__;','E=__EMISSIVE__,CLOUD=__CLOUD__;')
rep('let largeFiredAt=-99;','let largeFiredAt=-99,shipDamagedAt=-99;')
rep("function saucerSmall(p,ph){let i=Math.floor((ph%24)*F.fps)%F.n,pg=Math.floor(i/12),j=i%12,im=imgpage('small/'+pg,F.pages[pg],F.w*F.h*12*4);", "function saucerSmall(p,ph){let damaged=shipDamagedAt>=0,a=damaged?N['UFO-01-damaged']:F,key=damaged?'damaged-small/':'small/';let i=Math.floor((ph%24)*F.fps)%F.n,pg=Math.floor(i/12),j=i%12,im=imgpage(key+pg,a.pages[pg],F.w*F.h*12*4);")
rep("seen.add('UFO-01')}if(j>8)imgpage('small/'+((pg+1)%F.pages.length),F.pages[(pg+1)%F.pages.length],F.w*F.h*12*4)","seen.add('UFO-01');if(damaged)seen.add('UFO-01-damaged')}if(j>8)imgpage(key+((pg+1)%a.pages.length),a.pages[(pg+1)%a.pages.length],F.w*F.h*12*4);if(damaged&&ph-shipDamagedAt<7){let e=ph-shipDamagedAt,w0=s*1.6;fx('FX-04','rise',e,x+w*.18,y-w0*.94,w0,w0*1.15,.62*Math.exp(-e*.25),true);fx('FX-10','scatter',e,x+w*.12,y-w0*.17,w0*.66,w0*.65,.58*Math.exp(-e*.4),true)}")
rep("function saucerLarge(p,ph){let a=N['UFO-02'],i=Math.floor(ph/24*48)%48", "function saucerLarge(p,ph){let a=N['UFO-02-engraved'],i=Math.floor(((ph+3)%24)/24*48)%48")
rep("seen.add('UFO-02')}}", "seen.add('UFO-02');seen.add('UFO-02-engraved')}}if(j>=5){let next=(k+1)%a.pages.length;imgpage('large/'+next,a.pages[next],a.w*a.h*8*4)}}".replace("')}}if", "')}if"))
# The previous function takes local phase; world time is required for discharge and decay.
rep('saucerLarge(pb,(t+3)%24)','saucerLarge(pb,t)')
rep("worldHits++;hitState.until=t+3.4;", "worldHits++;if(shipDamagedAt<0)detachRim16(t,e);shipDamagedAt=t;hitState.until=t+3.4;")
# Cloud fields move in world coordinates, distinct depths, local storm lighting.
cloudjs='''function cloud16(name,phase,p,span,alpha,light=0){let a=CLOUD[name],i=Math.floor(Math.max(0,phase)*a.fps)%a.n,pg=Math.floor(i/4),j=i%4,[x,y,s]=project(...p),w=span*s,h=w*a.h/a.w; if(x+w/2<0||x-w/2>W||y+h/2<0||y-h/2>H)return;for(let [mode,opacity] of [['drift',alpha],['light',alpha*light]]){if(opacity<.01)continue;let im=imgpage('vol/'+name+'/'+mode+'/'+pg,a.pages[mode][pg],a.w*a.h*16);if(!im.complete||!im.naturalWidth)continue;g.globalAlpha=opacity;g.drawImage(im,j%2*a.w,Math.floor(j/2)*a.h,a.w,a.h,x-w/2,y-h/2,w,h);g.globalAlpha=1;}seen.add(name==='cumulus'?'SKY-04-volume':'SKY-02-volume')}
function cloudWorld16(t){for(let i=-3;i<=3;i++){let x=i*20+3.8*Math.sin(t*.047+i*.8);cloud16('cirrus',t*.28+i+5,[x,23.0+.8*Math.sin(i),-19],26,.84,storm*.60);cloud16('cumulus',t*.35+i+5,[x+7.8,19.2+.8*Math.cos(i),-8],19,.83,storm*1.3)}}
'''
rep('function render(time){',cloudjs+'function render(time){')
rep("fx('SKY-02','drift',t*.50,-W*.34+Math.sin(t*.17)*W*.06,-H*.10,W*.95,H*.42,.56);fx('SKY-02','drift',t*.37+1.9,W*.28,-H*.14,W*.99,H*.42,.32);fx('SKY-04','drift',t*.74,W*.02,-H*.15,W*.78,H*.54,.54);", "cloudWorld16(t);fx('SKY-02','drift',t*.50,-W*.34+Math.sin(t*.17)*W*.06,-H*.10,W*.95,H*.42,.22);fx('SKY-04','drift',t*.74,W*.02,-H*.15,W*.78,H*.54,.18);")
# Keep damage visibly present until next strike (rather than returning undamaged after transient spring response).
rep("damaged=hitState.until>ph", "damaged=shipDamagedAt>=0")
rep("get modelCount(){return Object.keys(N).length+1}","get modelCount(){return Object.keys(N).length+1},get shipDamaged(){return shipDamagedAt>=0},get shipDamageTime(){return shipDamagedAt},get largeShotTime(){return largeFiredAt}")
# Frame both ships during the encounter; preserve previous capture and rooftop camera behavior.
rep("return (7.5*Math.sin(TAU*t/54-.36)+1.3*Math.sin(TAU*t/27))*(1-cap)+(Math.floor(t/48)%2===1?patrolRoof.x:roof.x)*cap}","let base=(7.5*Math.sin(TAU*t/54-.36)+1.3*Math.sin(TAU*t/27))*(1-cap)+(Math.floor(t/48)%2===1?patrolRoof.x:roof.x)*cap,duel=smooth(15,17.5,q)*(1-smooth(21.4,24,q)),a=saucerPos(t),b=saucerPos(t,true),left=Math.min(a[0]-1.4,b[0]-2.9),right=Math.max(a[0]+1.4,b[0]+2.9);return base*(1-duel)+(left+right)*.5*duel}")
rep("sc=H/(W<H?21:22.5)*(1+.075*focus-.10*fight);waterline", "sc=H/(W<H?21:22.5)*(1+.075*focus-.10*fight);let duel=smooth(15,17.5,seq)*(1-smooth(21.4,24,seq));if(duel>.001){let a=saucerPos(t),b=saucerPos(t,true),need=Math.max((Math.abs(a[0]-center)+1.5)*24/(24-a[2]),(Math.abs(b[0]-center)+3.0)*24/(24-b[2]));sc=sc*(1-duel)+Math.min(sc,W*.46/Math.max(1,need))*duel}waterline")
# Detached piece uses the removed hull occupancy, preserves its source center and falls under the existing solver.
rep('function simulate(dt,t){',"""function detachRim16(t,e){let a=N['UFO-01-rim-fragment'],o=a.source_offset,k=.61,phase=t%24,track=[[-2.8,3.2,-.2],[-1.4,4.9,-1.4],[1.5,4.5,-.5],[3,3.1,1.2],[1.1,2.1,1.8],[-1.6,2.6,1]],v=closedPath(track,24,phase).velocity,yaw=Math.atan2(v[0],v[2]),c=Math.cos(yaw),s=Math.sin(yaw),p=saucerPos(t);p=[p[0]+k*(c*o[0]+s*o[2]),p[1]+k*o[1],p[2]+k*(-s*o[0]+c*o[2])];parts.push({id:'UFO-01-rim-fragment',p,prev:p.slice(),s:k,vel:[(c*o[0]+s*o[2])*.9,-.8,(-s*o[0]+c*o[2])*.9],angle:0,omega:4.2,ground:false,age:0,half:a.bounds[1].map((v,i)=>(v-a.bounds[0][i])*.5)})}
function simulate(dt,t){""")
(P/'scene16.html').write_text(s);(P/'new.json').write_text(json.dumps(N,separators=(',',':')));html=s.replace('__OLD__',(B/'old.json').read_text()).replace('__NEW__',(P/'new.json').read_text()).replace('__EMISSIVE__',(B/'emissive12.json').read_text()).replace('__CLOUD__',(P/'clouds.json').read_text()).replace('__RUNTIME__',(B/'runtime.js').read_text().replace('export ',''));Path('/mnt/data/nocturne_live_16.html').write_text(html);print('models',len(N)+1,'bytes',len(html))
