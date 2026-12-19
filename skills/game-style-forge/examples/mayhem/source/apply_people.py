#!/usr/bin/env python3
"""Apply the two scoped actor render hooks and the country live-atlas adapter. Does not write the original."""
import sys, pathlib
P=pathlib.Path(__file__).resolve().parent
def apply(s):
 def rep(a,b,n=1):
  nonlocal s
  count=s.count(a)
  if count!=n: raise ValueError('unexpected source matches %s != %s at %s' % (count,n,a[:90]))
  s=s.replace(a,b)
 v=(P/'people-volume.js').read_text(encoding='utf-8').strip()
 gl=(P/'people-sheet.js').read_text(encoding='utf-8').strip()
 fn='function ssDrawActor(g,p,clock,wolf=false,atlas=false){'
 rep(fn,v+'\n'+fn+'\n if(!wolf){PeopleVolume31.draw(g,p,clock,atlas);return;}',2)
 rep("  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ellipse(ctx, 2, 3, 9, 7);\n  ssDrawActor(ctx,p,G.time","  ssDrawActor(ctx,p,G.time",2)
 # Reserve the same cells and keep exactly the same random-number use in the native avatar constructor.
 rep("    for(let f=0;f<12;f++)slot(tp+f,48,48,g=>drawPed(g,{...base,phase:f*TAU/12}));", "    for(let f=0;f<12;f++)slot(tp+f,48,48,()=>{});")
 rep("    for(let f=0;f<5;f++)slot(tp+'I'+f,48,48,g=>drawPed(g,{...base,moving:false,id:(Math.asin(f/2-1)/1.618)}));","    for(let f=0;f<5;f++)slot(tp+'I'+f,48,48,g=>{if(!f)drawPed(g,{...base,moving:false,id:Math.asin(-1)/1.618});});")
 fn='function drawSpritesGL(cx, cy, set) {'
 rep(fn,gl+'\n'+fn+'\n  PeopleSheet31.begin(GLR);')
 a="n=sprPush(A,n,tp+(p.dead?'X':p.moving?ssActorPhase(p,G.time):'I'+ssActorPhase(p,G.time)),p.x,p.y,p.ang,0,0,1);"
 b="const frame=p.dead?[tp+'X',p.ang]:PeopleSheet31.get(R,p,tp);n=sprPush(A,n,frame[0],p.x,p.y,frame[1],0,0,1);"
 rep(a,b)
 return s
if __name__=='__main__':
 src,dest=map(pathlib.Path,sys.argv[1:3])
 if src.resolve()==dest.resolve():raise SystemExit('refuse in-place modification')
 data=src.read_bytes().decode('utf-8')
 dest.write_bytes(apply(data).encode('utf-8'))