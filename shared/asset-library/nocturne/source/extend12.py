import json,math,io,base64
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(120)
old=(P/'build.py').read_text();ext=(P/'extend.py').read_text();exec(old[old.index('def col('):old.index('models=[]')]);exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));exec(ext[ext.index('def ring_profile'):ext.index('R=json.loads')]);R=json.loads((P/'new.json').read_text())
# Architectural skyline block with four differentiated silhouettes.
m=M('CITY-03')
for x,z,w,d,h,n,r in [(-3.2,-.25,1.9,1.45,7.9,5,19),(-1.2,.1,1.65,1.30,5.6,4,14),(.7,-.4,1.9,1.45,9.3,5,22),(2.85,.0,2.0,1.65,6.4,5,16)]:
 b0,d0,l0,lgt=len(m.b),len(m.d),len(m.layers),len(m.lights);m.shaft(w,d,0,h,n,r,1);m.shaft(w*.70,d*.7,h,.7,3,2,1)
 for attr,start in [('b',b0),('d',d0)]:
  ts=getattr(m,attr);ts[start:]=[(tuple(np.array(a)+[x,0,z]),tuple(np.array(b)+[x,0,z]),tuple(np.array(c)+[x,0,z]),clr) for a,b,c,clr in ts[start:]]
 m.layers[l0:]=[(lo,hi,[(a+x,b+z) for a,b in poly]) for lo,hi,poly in m.layers[l0:]]
 for light in m.lights[lgt:]:light[0]+=x;light[2]+=z
 if h>7:m.lathe([(h+.70,.08),(h+.94,.055),(h+1.40,.011),(h+1.42,0)],24,.51,cx=x,cz=z)
R[m.id]=export_static(m,96,160,60,.060);print(m.id,flush=True)
# Ornamental cast iron street lamp with fluted stem and glazed six-sided lantern.
m=M('CITY-11');m.lathe([(0,.17),(.04,.19),(.08,.19),(.12,.14),(.20,.125),(.24,.092),(.32,.07),(.38,.053),(1.43,.036),(1.51,.052),(1.56,.066)],48,.25,'b')
for j in range(12):
 a=j*math.tau/12;m.beam((.057*math.cos(a),.36,.057*math.sin(a)),(.042*math.cos(a),1.42,.042*math.sin(a)),.012,.56)
for y,r in [(.12,.14),(.25,.09),(.37,.063),(1.4,.047),(1.54,.078)]:m.lathe([(y,r*.93),(y+.018,r),(y+.035,r*.95)],36,.58)
for j in range(6):
 a=j*math.tau/6;b=(j+1)*math.tau/6;p=(.13*math.cos(a),1.64,.13*math.sin(a));q=(.16*math.cos(a),1.98,.16*math.sin(a));r=(.13*math.cos(b),1.64,.13*math.sin(b));s=(.16*math.cos(b),1.98,.16*math.sin(b));m.q(p,r,s,q,.58);m.beam(p,q,.018,.83);m.beam(p,r,.019,.46);m.beam(q,s,.025,.58)
m.lathe([(1.54,.063),(1.61,.10),(1.64,.14)],36,.55);m.lathe([(1.98,.17),(2.02,.18),(2.07,.14),(2.15,.065),(2.19,.025),(2.22,0)],48,.53);m.lights=[[0,1.80,.17,.16,.27,0]];R[m.id]=export_static(m,64,128,105,.26);print(m.id,flush=True)
# New articulated coat-wearing roof actor. FK arms and two-bone IK legs.
def person(phase,mode='idle'):
 m=M('NPC-02');a=math.tau*phase;moving=mode in ('walk','run','panic','stop');run=mode in ('run','panic');amp=1 if mode!='stop' else 1-phase;stride=(1.12 if run else .72)*amp;stance=.47 if run else .64;hip=.79+(.032 if run else .018)*math.cos(2*a)*amp if moving else .79+.007*math.sin(a);lean=(.12 if run else .035)*amp if moving else 0.;dy=hip-.79
 ring_profile(m,[(.69+dy,0,0,.17,.13),(.82+dy,0,.015,.20,.14),(1.0+dy,0,.03,.18,.13),(1.19+dy,0,.05+lean*.5,.21,.14),(1.35+dy,0,.065+lean,.23,.14),(1.42+dy,0,.07+lean,.18,.11)],.44,.075,32,'b',36)
 for x in (-.12,.12):m.beam((x,1.40+dy,.15+lean),(0,1.19+dy,.19+lean*.5),.024,.78);m.beam((x*.9,.87+dy,.14),(x,.72+dy,.12),.009,.63)
 m.beam((0,1.19+dy,.19+lean*.5),(0,.76+dy,.15),.013,.66)
 for j in range(4):m.box(.035,.91+dy+j*.071,.15+lean*.25,.020,.020,.018,.84)
 limb(m,(0,1.40+dy,.07+lean),(0,1.52+dy,.07+lean),[(0,.07,.07),(1,.06,.06)],.70,20);sculpt_head(m,1.49+dy,z=.07+lean,k=1.04,v=.75)
 for s in (-1,1):
  u=(phase+(0 if s==1 else .5))%1;f=(u-stance)/(1-stance);z=(.5*stance-u)*stride if u<stance else (-.5*stance+stance*(3*f*f-2*f*f*f))*stride;lift=(.13 if run else .08)*math.sin(math.pi*f)**2*amp if u>=stance and moving else 0
  if not moving:z=s*.032;lift=0
  if mode=='capture':lift=.10+.07*math.sin(a+s);z=.10*math.cos(a+s)
  h=np.array([s*.10,hip,0.]);ank=np.array([s*.108,.066+lift,z]);vec=ank-h;dist=np.linalg.norm(vec);l1,l2=.395,.410;dist=min(dist,l1+l2-.002);direction=vec/np.linalg.norm(vec);ank=h+direction*dist;f=(l1*l1-l2*l2+dist*dist)/(2*dist);bend=math.sqrt(max(0,l1*l1-f*f));front=np.array([0.,0.,1.]);front-=direction*np.dot(front,direction);front/=np.linalg.norm(front);knee=h+direction*f+front*bend
  limb(m,h,knee,[(0,.103,.10),(.3,.095,.09),(.75,.074,.068),(1,.067,.064)],.40);limb(m,knee,ank,[(0,.069,.064),(.40,.071,.068),(.85,.048,.047),(1,.046,.043)],.43)
  az=ank[2];ay=ank[1];limb(m,(s*.108,ay-.022,az-.048),(s*.108,ay-.029,az+.15),[(0,.052,.032),(.35,.060,.037),(.8,.058,.027),(1,.042,.016)],.36,20);m.beam((s*.108-.049,ay-.059,az-.035),(s*.108+.049,ay-.059,az-.035),.010,.60)
  sh=np.array([s*.205,1.34+dy,.055+lean]);sw=math.sin(a+(math.pi if s==1 else 0))*(.22 if run else .13)*amp if moving else .015*math.sin(a+s);el=sh+np.array([s*.055,-.25,sw])
  if mode in ('panic','capture'):el=sh+np.array([s*.16,-.11,.08+sw])
  el=sh+(el-sh)/np.linalg.norm(el-sh)*.29;wr=el+np.array([-s*.025,-.22,.18 if run else .035])
  if mode in ('panic','capture'):wr=el+np.array([s*.11,.18,.12])
  wr=el+(wr-el)/np.linalg.norm(wr-el)*.255;limb(m,sh,el,[(0,.085,.083),(.3,.081,.08),(.8,.063,.06),(1,.055,.053)],.48);limb(m,el,wr,[(0,.062,.057),(.4,.059,.055),(1,.040,.037)],.50);v=(wr-el)/.255;limb(m,wr,wr+v*.12,[(0,.039,.030),(.6,.044,.025),(1,.023,.019)],.77,16)
 return m
exec(ext[ext.index('def anim_asset'):ext.index("R['NPC-03']=anim_asset")]);R['NPC-02']=anim_asset('NPC-02',person,['idle','walk','run','panic','stop','capture'],16,16,92,.44,-1.26,.08);print('NPC-02',flush=True)
(P/'new.json').write_text(json.dumps(R,separators=(',',':')))
