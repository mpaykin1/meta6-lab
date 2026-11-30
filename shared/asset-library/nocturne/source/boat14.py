import json,math,io,base64
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(19)
old=(P/'build.py').read_text();exec(old[old.index('def col('):old.index('@njit(cache=True)')]);m=next(x for x in models if x.id=='VEH-01');exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));src=(P/'extend14.py').read_text();exec(src[src.index('def pack('):src.index('pairs={}')]);R=json.loads((P/'new.json').read_text());a=R[m.id];d=A/m.id;meta=json.loads((d/'stack.json').read_text());ys=np.array(meta['centers']);mn,mx=np.array(meta['bounds']);step=(mx[1]-mn[1])/len(ys);slab=M(m.id)
for j,y in enumerate(ys):
 for lo,hi,poly in m.layers:
  if lo<=y<hi:slab.prism(poly,mn[1]+j*step,mn[1]+(j+1)*step,.25)
m.slice_mesh=slab.b;views=[];vd=d/'motion_views';vd.mkdir(exist_ok=True)
for bank in [-.10,0,.10]:
 ims=[];os=[]
 for i in range(24):
  im,o,_=render(m,angle=i*math.tau/24,elev=.16,bank=bank,scale=100);ims.append(im);os.append(o)
 views.append(pack(ims,os,100))
 for j,page in enumerate(views[-1]['pages']):(vd/f'{len(views)-1}_{j}.webp').write_bytes(base64.b64decode(page.split(',')[1]))
a['headingViews']=views;(d/'motion_views.json').write_text(json.dumps({'headings':24,'bank_radians':[-.10,0,.10],'scale':100,'source':'original hull and details from build.py; sampled hybrid volume and geometry','atlases':[[f'motion_views/{i}_{j}.webp' for j in range(3)] for i in range(3)]}));(P/'new.json').write_text(json.dumps(R,separators=(',',':')));print('boat 72 projected orientations',flush=True)
