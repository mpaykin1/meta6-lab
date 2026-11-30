import json,math,io,base64
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(19)
old=(P/'build.py').read_text();ext=(P/'extend.py').read_text();exec(old[old.index('def col('):old.index('@njit(cache=True)')]);base_models={m.id:m for m in models};exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));exec(ext[ext.index('def ring_profile'):ext.index('R=json.loads')]);exec(ext[ext.index('def human('):ext.index('def anim_asset')]);R=json.loads((P/'new.json').read_text())
def cliptri(t,cut,above):
 pts=[np.array(v,float) for v in t[:3]];out=[]
 def inside(p):return p[1]>=cut-1e-9 if above else p[1]<=cut+1e-9
 for a,b in zip(pts,pts[1:]+pts[:1]):
  ai,bi=inside(a),inside(b)
  if ai:out.append(a)
  if ai!=bi:out.append(a+(b-a)*(cut-a[1])/(b[1]-a[1]))
 return [(out[0],out[j],out[j+1],t[3]) for j in range(1,len(out)-1) if np.linalg.norm(np.cross(out[j]-out[0],out[j+1]-out[0]))>1e-9]
def split(src,cut,above,id,shift):
 m=M(id);off=np.array([0,shift,0])
 for part in ('b','d'):
  ts=getattr(m,part)
  for t in getattr(src,part):
   for a,b,c,v in cliptri(t,cut,above):ts.append((a-off,b-off,c-off,v))
 for lo,hi,poly in src.layers:
  a,b=(max(lo,cut),hi) if above else (lo,min(hi,cut))
  if b-a>1e-7:m.layers.append((a-shift,b-shift,poly))
  if lo<cut<hi:
   ps=[(x,cut-shift,z) for x,z in poly]
   for j in range(1,len(ps)-1):m.tri(ps[0],ps[j],ps[j+1],.34,'b')
 return m
def pack(ims,os,scale):
 l=math.ceil(max(o[0] for o in os))+2;t=math.ceil(max(o[1] for o in os))+2;w=l+math.ceil(max(im.width-o[0] for im,o in zip(ims,os)))+2;h=t+math.ceil(max(im.height-o[1] for im,o in zip(ims,os)))+2;pages=[]
 for k in range(0,len(ims),8):
  sh=Image.new('RGBA',(w*4,h*2))
  for j,im in enumerate(ims[k:k+8]):o=os[k+j];sh.paste(im,(j%4*w+round(l-o[0]),j//4*h+round(t-o[1])))
  pages.append(uri(sh))
 return dict(pages=pages,n=len(ims),w=w,h=h,origin=[l,t],scale=scale)
pairs={}
for aid,cut,n,s in [('CITY-08',.70,48,110),('CITY-09',.60,40,120),('CITY-10',1.36,64,105)]:
 src=base_models[aid];ymax=max(v[1] for t in src.b+src.d for v in t[:3]);shift=(ymax+cut)*.5
 for above,id,off in [(False,aid+'-damaged',0),(True,aid+'-detached',shift)]:
  m=split(src,cut,above,id,off);r=export_static(m,n,128,s,.20 if aid=='CITY-08' else .14);r.update(parent=aid,cut_y=cut,offset_y=off,variant='detached' if above else 'remaining');R[id]=r
  if above:
   ims=[];os=[]
   for j in range(24):
    im,o,_=render(m,angle=.23,elev=.12,bank=j*math.tau/24,scale=s);ims.append(im);os.append(o)
   r['spin']=pack(ims,os,s)
  print(id,r['triangles'],r['nonempty'],flush=True)
 pairs[aid]={'remaining':aid+'-damaged','detached':aid+'-detached','offset_y':shift,'cut_y':cut}
(P/'new.json').write_text(json.dumps(R,separators=(',',':')));(P/'fracture14.json').write_text(json.dumps(pairs,indent=2))
