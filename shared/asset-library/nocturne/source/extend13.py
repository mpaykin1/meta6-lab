import json,math,io,base64
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(19)
old=(P/'build.py').read_text();ext=(P/'extend.py').read_text();exec(old[old.index('def col('):old.index('models=[]')]);exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));exec(ext[ext.index('def ring_profile'):ext.index('R=json.loads')]);R=json.loads((P/'new.json').read_text())
# Proposed, not reference-confirmed, Art Deco sculpture. Carved wings have individual solid feather surfaces.
m=M('CITY-21');m.box(0,0,0,.83,.16,.54,.22,'b');m.box(0,.13,0,.9,.045,.59,.48);m.box(0,.18,0,.66,.11,.42,.29,'b')
ring_profile(m,[(.27,0,-.015,.19,.14),(.37,0,.012,.24,.19),(.50,0,.07,.28,.20),(.65,0,.05,.23,.20),(.78,0,.025,.135,.15),(.93,0,.06,.095,.11)],.37,.08,48,'b',64)
limb(m,(0,.72,.03),(0,1.08,.105),[(0,.132,.13),(.36,.116,.105),(.78,.085,.08),(1,.096,.09)],.54,24)
ring_profile(m,[(1.00,0,.10,.10,.08),(1.07,0,.12,.115,.105),(1.15,0,.115,.095,.093),(1.20,0,.10,.038,.05),(1.205,0,.10,.004,.006)],.56,0,32,'d',24)
for s in [-1,1]:
 m.beam((s*.075,1.12,.193),(s*.094,1.107,.16),.014,.13);m.beam((s*.086,1.15,.178),(s*.063,1.145,.208),.017,.77)
 m.tri((s*.067,1.115,.20),(0,1.075,.33),(0,1.01,.275),.57)
 for i in range(11):
  u=i/10;start=np.array([s*(.12+.24*u),.68+.06*u,-.075-.04*u]);end=np.array([s*(.44+.69*u),.44+.81*u,-.10-.17*u]);d=end-start;side=np.array([-d[1],d[0],0]);side=side/np.linalg.norm(side)*(.047+.011*u);mid=start+d*.5;front=np.array([0,0,.028]);m.q(start-side,mid-side,end,mid+side,.52+.15*u);m.q(start-side,mid+side,mid+side-front,start-side-front,.31);m.tri(start+side,mid+side,end,.63);m.beam(start+front,end+front*.3,.011,.80)
 for i in range(5):m.beam((s*(.13+.045*i),.51+.046*i,.19),(s*(.25+.09*i),.53+.06*i,.105),.024,.58)
 for x in [.105,.165,.225]:m.beam((s*x,.28,.13),(s*x,.23,.24),.036,.56);m.beam((s*x,.23,.24),(s*x,.20,.275),.026,.79)
m.tri((-.067,1.115,.20),(.067,1.115,.20),(0,1.075,.33),.78)
for i in range(7):
 x=(i-3)*.042;m.tri((x,.38,-.14),(x+.045,.38,-.14),(x*1.7,.25,-.40),.51);m.beam((x,.38,-.14),(x*1.7,.25,-.40),.011,.69)
R[m.id]=export_static(m,64,160,106,.38);print(m.id,R[m.id]['triangles'],flush=True)
# Proposed independent civic memorial: sculpted head, cloak, book, hands, plinth and carved folds.
m=M('CITY-22')
for y,w,d,h,v in [(0,1.16,.90,.12,.20),(.12,1.03,.82,.11,.38),(.23,.84,.62,.52,.27),(.75,.98,.73,.11,.49),(.86,.80,.65,.09,.37)]:m.box(0,y,0,w,h,d,v,'b')
for x in [-.36,.36]:m.box(x,.24,.32,.038,.50,.025,.57)
for i in range(3):m.box(0,.29+i*.12,.32,.51,.009,.019,.43)
ring_profile(m,[(.95,0,.0,.29,.22),(1.05,-.03,0,.30,.22),(1.40,-.02,-.01,.24,.19),(1.73,.035,0,.21,.16),(1.90,.03,0,.23,.16),(2.14,-.01,0,.27,.16),(2.25,0,0,.23,.13),(2.30,0,0,.12,.10)],.48,.10,56,'b',80)
for j in range(13):
 a=math.tau*j/13;pts=[(cx+rx*math.cos(a+.18*y),y,rz*math.sin(a+.18*y)) for y,rx,rz,cx in [(1.01,.29,.22,0),(1.35,.26,.20,-.025),(1.74,.22,.16,.035),(1.95,.24,.17,.03),(2.16,.27,.16,-.01)]]
 for p,q in zip(pts,pts[1:]):m.beam(p,q,.014,.66)
limb(m,(0,2.27,0),(0,2.41,0),[(0,.11,.095),(1,.078,.072)],.57,24);sculpt_head(m,2.38,k=1.12,v=.64,statue=True)
for s in [-1,1]:
 sh=np.array([s*.23,2.16,0]);el=np.array([s*.36,1.90,.06]);wr=np.array([s*.24,1.97,.28]) if s==1 else np.array([-.33,1.58,.11]);limb(m,sh,el,[(0,.124,.115),(.5,.102,.09),(1,.076,.071)],.50,28);limb(m,el,wr,[(0,.077,.073),(.4,.082,.071),(1,.053,.049)],.54,28);v=(wr-el)/np.linalg.norm(wr-el);limb(m,wr,wr+v*.13,[(0,.045,.036),(.6,.051,.032),(1,.027,.025)],.64,20)
for j in range(4):m.beam((.21+j*.018,1.94,.30),(.22+j*.018,2.04,.34),.012,.69)
m.box(.20,1.82,.30,.38,.36,.09,.46);m.box(.20,1.84,.354,.34,.31,.012,.70)
for j in range(5):m.box(.20,1.88+j*.04,.362,.26,.008,.008,.34)
for s in [-1,1]:limb(m,(s*.12,1.0,-.02),(s*.14,.99,.17),[(0,.09,.06),(.7,.095,.052),(1,.048,.026)],.40,24)
R[m.id]=export_static(m,96,160,106,.45);print(m.id,R[m.id]['triangles'],flush=True)
# Fractured parapet variant, real breached masonry and surviving edges.
m=M('CITY-07-breach')
for x,w in [(-.71,.52),(.73,.48)]:
 m.box(x,0,0,w,.22,.88,.21,'b');m.box(x,.22,0,w+.015,.055,.91,.45,'b')
 for z in [-.445,.445]:
  for y in [.065,.145]:m.box(x,y,z,w,.01,.014,.47)
  for y in [0,.08,.16]:
   for xx in np.arange(x-w/2+.08,x+w/2,.15):m.box(xx,y,z,.008,.078,.016,.48)
for s in [-1,1]:
 p=[(s*.46,-.44),(s*.37,-.32),(s*.51,-.08),(s*.39,.10),(s*.52,.32),(s*.45,.44),(s*.65,.44),(s*.65,-.44)];m.prism(p,0,.11,.30,'b');m.prism([(x+(s*.035 if i<6 else 0),z) for i,(x,z) in enumerate(p)],.11,.16,.34,'b')
 for z in [-.43,.43]:m.beam((s*.46,.10,z),(s*.53,.17,z),.018,.78)
R[m.id]=export_static(m,48,128,110,.24);print(m.id,flush=True)
# Roof vent stump, exposed bolts and bent grille.
m=M('CITY-14-broken');m.box(0,0,0,.48,.055,.47,.20,'b');m.box(0,.055,0,.39,.18,.38,.22,'b');m.box(0,.235,0,.39,.022,.38,.57)
for x in [-.16,.16]:
 for z in [-.15,.15]:m.lathe([(.245,.018),(.27,.018),(.27,0)],12,.75,cx=x,cz=z)
for i in range(6):m.beam((-.16+i*.064,.25,-.17),(-.125+i*.064,.30,.17),.016,.56)
for a,b in [((-.17,.25,-.18),(-.24,.40,-.16)),((.17,.25,.18),(.25,.35,.22))]:m.beam(a,b,.022,.73)
R[m.id]=export_static(m,48,96,130,.24);print(m.id,flush=True)
m=M('FX-06b');m.prism([(-.22,-.14),(.03,-.19),(.24,-.055),(.18,.16),(-.07,.13),(-.19,.07)],0,.16,.34,'b');m.prism([(-.19,-.11),(.10,-.13),(.21,-.025),(.12,.12),(-.11,.09)],.16,.25,.39,'b');m.beam((-.19,.08,.07),(.05,.12,.16),.012,.09);m.beam((.05,.12,.16),(.16,.22,.08),.012,.09);R[m.id]=export_static(m,24,96,120,.34);print(m.id,flush=True)
(P/'new.json').write_text(json.dumps(R,separators=(',',':')))
