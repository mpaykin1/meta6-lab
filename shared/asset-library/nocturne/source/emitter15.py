import json,math,io,base64
from pathlib import Path
import numpy as np,trimesh
from PIL import Image
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(19)
old=(P/'build.py').read_text();exec(old[old.index('def col('):old.index('@njit(cache=True)')]);exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));m=next(x for x in models if x.id=='UFO-02');R=json.loads((P/'new.json').read_text());r=R[m.id];mn,mx=np.array(r['bounds']);N=r['slices'];ys=mn[1]+(np.arange(N)+.5)*(mx[1]-mn[1])/N;step=(mx[1]-mn[1])/N;slab=M(m.id);groups=[]
for i,y in enumerate(ys):
 for lo,hi,poly in m.layers:
  if lo<=y<hi:
   key=tuple(tuple(round(float(z),7) for z in p) for p in poly)
   if groups and groups[-1][0]==key and groups[-1][2]==i:groups[-1]=(key,groups[-1][1],i+1)
   else:groups.append((key,i,i+1))
for poly,a,b in groups:slab.prism(poly,mn[1]+a*step,mn[1]+b*step,.76)
# Geometry of the actual original emitter, occluded by the rest of the saucer. Store only a separate light mask.
ts=slab.b+m.d;v=np.array([t[:3] for t in ts],float);mask=(v[:,:,1].max(1)<=-.43999)&(np.linalg.norm(v[:,:,[0,2]],axis=2).max(1)<=.57);colors=np.zeros((len(v),3),np.uint8);colors[mask]=255;W,H=r['w'],r['h'];pages=[];visible=0
for i in range(48):
 ph=math.tau*i/48;angle=.25+ph;elev=-.10+.06*math.sin(ph);bank=.11*math.sin(ph*2);c,s=math.cos(bank),math.sin(bank);vv=v@np.array([[c,s,0],[-s,c,0],[0,0,1]]);right=np.array([math.cos(angle),0,-math.sin(angle)]);view=np.array([math.sin(angle)*math.cos(elev),math.sin(elev),math.cos(angle)*math.cos(elev)]);q=vv@np.array([right,-np.cross(view,right),-view]).T;q[:,:,:2]=q[:,:,:2]*r['scale']+np.array(r['origins'][i]);im=np.zeros((H,W,4),np.uint8);dep=np.full((H,W),1e10);raster(im,dep,q,colors);a=im[:,:,0]>200;visible+=int(a.any());im[:,:,:3]=[255,79,53];im[:,:,3]=a.astype(np.uint8)*255
 if i%8==0:sh=Image.new('RGBA',(W*4,H*2))
 sh.paste(Image.fromarray(im),(i%4*W,i%8//4*H))
 if i%8==7:pages.append(uri(sh))
r['emitter']={'pages':pages,'frames':48,'origin':'same as parent','visible':visible,'clips':{'charge':{'n':12,'fps':20},'impulse':{'n':8,'fps':24},'decay':{'n':12,'fps':20}}};(P/'new.json').write_text(json.dumps(R,separators=(',',':')));print('emitter',visible,'views; geometry triangles',mask.sum())
