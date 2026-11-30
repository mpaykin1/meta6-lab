import json,math,io,base64
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(19)
old=(P/'build.py').read_text();exec(old[old.index('def col('):old.index('@njit(cache=True)')]);base_models={m.id:m for m in models};exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));R=json.loads((P/'new.json').read_text())
for aid in ['CITY-15','CITY-16','CITY-17a','CITY-17b','CITY-17c','CITY-04','CITY-05','CITY-06']:
 m=base_models[aid];d=A/aid;meta=json.loads((d/'stack.json').read_text());ys=np.array(meta['centers']);mn,mx=np.array(meta['bounds']);N=len(ys);step=(mx[1]-mn[1])/N;slab=M(aid);groups=[]
 for i,y in enumerate(ys):
  for lo,hi,poly in m.layers:
   if lo<=y<hi:
    key=tuple(tuple(round(float(z),7) for z in p) for p in poly)
    if groups and groups[-1][0]==key and groups[-1][2]==i:groups[-1]=(key,groups[-1][1],i+1)
    else:groups.append((key,i,i+1))
 for poly,a,b in groups:slab.prism(poly,mn[1]+a*step,mn[1]+b*step,.072)
 m.slice_mesh=slab.b;views=[];vdir=d/'views';vdir.mkdir(exist_ok=True)
 for i,ang in enumerate([.035,.10,.165,.23,.295,.36,.425]):
  if i==3:
   r=R[aid];views.append({k:r[k] for k in ['img','w','h','origin','scale','lights']});continue
  im,o,l=render(m,angle=ang,scale=R[aid]['scale']);im.save(vdir/f'{i:02d}.png');views.append(dict(img=uri(im),w=im.width,h=im.height,origin=o,scale=R[aid]['scale'],lights=l))
 R[aid]['views']=views;print(aid,len(views),flush=True)
(P/'new.json').write_text(json.dumps(R,separators=(',',':')))
