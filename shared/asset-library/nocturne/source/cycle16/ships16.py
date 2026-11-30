import math,json,base64,io
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;SRC=Path('/tmp/n15');A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(19)
old=(SRC/'build.py').read_text();exec(old[old.index('def col('):old.index('@njit(cache=True)')]);exec(old[old.index('@njit(cache=True)'):old.index('R={}\nfor m in models:')].replace('@njit(cache=True)','@njit(cache=False)'))
m=next(x for x in models if x.id=='UFO-02')
for j in range(24):
 a=j*math.tau/24
 def pt(r,y,u):return (r*math.cos(a)-u*math.sin(a),y,r*math.sin(a)+u*math.cos(a))
 for u0,u1,y0,y1,rr,shade in [(-.18,.18,-.013,.056,3.247,.12),(-.20,.20,.056,.068,3.226,.86),(-.20,.20,-.028,-.013,3.242,.57)]:m.q(pt(rr,y0,u0),pt(rr,y0,u1),pt(rr,y1,u1),pt(rr,y1,u0),shade)
 for u in (-.19,.19):m.beam(pt(3.242,-.02,u),pt(3.229,.067,u),.014,.67)
 for r0,r1,y0,y1 in [(1.1,1.55,-.335,-.266),(1.57,2.22,-.266,-.175),(2.26,2.78,-.171,-.10),(2.87,3.12,-.093,-.044)]:m.q(pt(r0,y0-.008,-.009),pt(r0,y0-.008,.009),pt(r1,y1-.008,.009),pt(r1,y1-.008,-.009),.25)
 if j%2==0:
  x,z=2.58*math.cos(a),2.58*math.sin(a);m.lathe([(-.174,0),(-.175,.055),(-.16,.073),(-.147,.073)],16,.85,cx=x,cz=z)
for j in range(8):
 a=j*math.tau/8;x,z=.9*math.cos(a),.9*math.sin(a);m.lathe([(.411,.044),(.445,.044),(.46,.027),(.46,0)],16,.76,cx=x,cz=z);m.beam((1.31*math.cos(a),.275,1.31*math.sin(a)),(1.58*math.cos(a),.258,1.58*math.sin(a)),.018,.42)
r=export(m);dst=A/'UFO-02-engraved';(A/'UFO-02').rename(dst)
# exact emitter projection, with new occlusion
from types import SimpleNamespace;slab=SimpleNamespace(b=m.slice_mesh);R={m.id:r};code=(SRC/'emitter15.py').read_text();code=code[code.index('# Geometry of the actual'):code.index("(P/'new.json').write_text")];exec(code.rstrip(';'))
(dst/'render.json').write_text(json.dumps(r,separators=(',',':')));print('large',r['triangles'],r['nonempty'],flush=True)
