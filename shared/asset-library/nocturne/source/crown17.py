from pathlib import Path
import json,math,io,base64
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(19)
old=(P/'build.py').read_text();ext=(P/'extend.py').read_text();exec(old[old.index('def col('):old.index('models=[]')]);exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));exec(ext[ext.index('def ring_profile'):ext.index('R=json.loads')]);s=(P/'improve17.py').read_text();exec(s[s.index('@njit(cache=False)\ndef etched'):s.index('# New relief ridges')]);R=json.loads((P/'cycle17_new.json').read_text())
# Preserve original crown and its dimensional sockets. Add folded metal panels, layered arch frames and vented fan detail.
models=[]
def new(id):m=M(id);models.append(m);return m
exec(old[old.index("m=new('CITY-20')"):old.index("m=new('CITY-19')")]);m=models[0];m.id='CITY-20-engraved'
for k in range(7):
 r=1.06*(1-k*.115);y=k*.40;hh=.85*(1-k*.085);dep=.73*(1-k*.115)
 for side in (-1,1):
  z=side*(dep+.018)
  # Explicitly authored radial panels; the bright arc rim and ribs are raised off the old surface.
  for j in range(20):
   a=math.pi*j/20;b=math.pi*(j+1)/20;mid=(a+b)/2
   def pt(theta,f,d=0):return (r*f*math.cos(theta),y+hh*f*math.sin(theta),z+side*d)
   # A thin folded band enclosing dark fan openings. Interior windows stay dark.
   m.q(pt(a,.86),pt(b,.86),pt(b,.97,.012),pt(a,.97,.012),.47+.15*math.sin(mid)**2)
   m.q(pt(a,.985,.019),pt(b,.985,.019),pt(b,1.015,.008),pt(a,1.015,.008),.80)
   if j%2==0:
    m.q(pt(a+.018,.21,.002),pt(b-.018,.21,.002),pt(b-.018,.82,.008),pt(a+.018,.82,.008),.18+.08*math.sin(mid)**2)
    m.beam(pt(mid,.22,.016),pt(mid,.91,.016),.014,.76)
   else:
    m.beam(pt(mid,.38,.010),pt(mid,.83,.010),.009,.36)
  for x in [-.78,-.49,-.22,.22,.49,.78]:
   xx=x*r;yy=y+.07;m.box(xx,yy,z,.035,.045,.024,.42)
 for side in (-1,1):
  x=side*(r+.008)
  for j in range(20):
   a=math.pi*j/20;b=math.pi*(j+1)/20
   def p(a,f):return(x,y+hh*f*math.sin(a),dep*f*math.cos(a))
   m.q(p(a,.87),p(b,.87),p(b,1),p(a,1),.43)
r=export_static(m,96,160,112,.075);r['parent']='CITY-20';r['views']=[]
for k in range(7):
 im,o,l=render(m,angle=.035+.065*k,elev=.12,scale=112);r['views'].append(dict(img=uri(im),w=im.width,h=im.height,origin=o,scale=112,lights=l))
R[m.id]=r;(P/'cycle17_new.json').write_text(json.dumps(R,separators=(',',':')));print(m.id,r['triangles'],r['nonempty'])
