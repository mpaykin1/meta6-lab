import json,math,io,base64,copy
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(19)
old=(P/'build.py').read_text();ext=(P/'extend.py').read_text();exec(old[old.index('def col('):old.index('@njit(cache=True)')]);base_models={m.id:m for m in models};exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));exec(ext[ext.index('def ring_profile'):ext.index('R=json.loads')]);src=(P/'extend14.py').read_text();exec(src[src.index('def cliptri('):src.index('pairs={}')]);R=json.loads((P/'new.json').read_text())
def decorate(aid,newid):
 m=copy.deepcopy(base_models[aid]);m.id=newid;w,d,h,n,r=(3,1.85,3.55,6,7) if aid=='CITY-05' else (2.6,1.72,4.15,5,10);dx=w/(n+.4);dy=h/(r+.25);ww=dx*.47;hh=dy*.60
 for side in (-1,1):
  zz=side*(d/2+.008)
  for j in range(int(h/.075)):
   y=.04+j*.075
   for k in range(int(w/.19)+1):
    x=-w/2+.10+k*.19+(j%2)*.095
    if x>w/2-.07:continue
    if any(abs(x-(-w/2+(i+.7)*dx))<ww*.63+.06 and yy-.025<y<yy+hh+.045 for i in range(n) for yy in [(int(y/dy)+.20)*dy,((int(y/dy)-1)+.20)*dy]):continue
    m.box(x,y,zz,.17,.006,.010,.22 if (j+k)%5 else .36);m.box(x-.085,y,zz,.006,.064,.011,.16)
  for i in range(n):
   x=-w/2+(i+.7)*dx
   for j in range(r):
    y=(j+.20)*dy
    m.box(x,y+.015,side*(d/2+.033),.012,hh*.93,.014,.29);m.box(x,y+hh*.55,side*(d/2+.031),ww*.95,.010,.013,.28);m.box(x,y-.035,side*(d/2+.044),ww+.084,.022,.044,.57);m.box(x,y+hh+.027,side*(d/2+.024),ww+.074,.022,.024,.48)
 for side in (-1,1):
  for j in range(int(h/.14)):
   y=.04+j*.14
   for z in (-d/2+.07,d/2-.07):m.box(side*(w/2+.006),y,z,.016,.027,.12,.36 if j%2 else .45)
 for y in (h-.13,h-.075,h-.03):
  for z in (-d/2,d/2):m.box(0,y,z,w+.055,.018,.045,.55)
 return m
for aid in ['CITY-05','CITY-06']:
 m=decorate(aid,aid+'-engraved');r=export_static(m,64,160,104,.09);r['parent']=aid;r['views']=[]
 for k in range(7):
  im,o,l=render(m,angle=.035+.065*k,elev=.12,scale=104);r['views'].append(dict(img=uri(im),w=im.width,h=im.height,origin=o,scale=104,lights=l))
 R[m.id]=r;print(m.id,r['triangles'],flush=True)
m=decorate('CITY-06','CITY-06-engraved');cut=3.88;shift=(4.15+cut)/2
for above,id,off in [(False,'CITY-06-fractured',0),(True,'CITY-06-cornice',shift)]:
 a=split(m,cut,above,id,off);a.lights=[l for l in m.lights if (l[1]>=cut)==above];a.lights=[[x,y-off,z,w,h,p] for x,y,z,w,h,p in a.lights];r=export_static(a,64 if not above else 24,160,104,.09);r.update(parent='CITY-06',cut_y=cut,offset_y=off,variant='detached' if above else 'remaining');R[id]=r
 if above:
  ims=[];os=[]
  for j in range(24):
   im,o,_=render(a,angle=.23,elev=.12,bank=j*math.tau/24,scale=104);ims.append(im);os.append(o)
  r['spin']=pack(ims,os,104)
 print(id,r['triangles'],flush=True)
(P/'new.json').write_text(json.dumps(R,separators=(',',':')));(P/'fracture15.json').write_text(json.dumps({'remaining':'CITY-06-fractured','detached':'CITY-06-cornice','offset_y':shift,'cut_y':cut}))
