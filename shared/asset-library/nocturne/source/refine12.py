import json,math,io,base64
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(120)
old=(P/'build.py').read_text();ext=(P/'extend.py').read_text();exec(old[old.index('def col('):old.index('models=[]')]);exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));exec(ext[ext.index('def ring_profile'):ext.index('R=json.loads')]);R=json.loads((P/'new.json').read_text())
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
  if mode=='fall':lift=.06+.06*math.sin(a+s);z=.07*math.cos(a+s)
  h=np.array([s*.10,hip,0.]);ank=np.array([s*.108,.066+lift,z]);vec=ank-h;dist=np.linalg.norm(vec);l1,l2=.395,.410;dist=min(dist,l1+l2-.002);direction=vec/np.linalg.norm(vec);ank=h+direction*dist;f=(l1*l1-l2*l2+dist*dist)/(2*dist);bend=math.sqrt(max(0,l1*l1-f*f));front=np.array([0.,0.,1.]);front-=direction*np.dot(front,direction);front/=np.linalg.norm(front);knee=h+direction*f+front*bend
  limb(m,h,knee,[(0,.103,.10),(.3,.095,.09),(.75,.074,.068),(1,.067,.064)],.40);limb(m,knee,ank,[(0,.069,.064),(.40,.071,.068),(.85,.048,.047),(1,.046,.043)],.43)
  az=ank[2];ay=ank[1];limb(m,(s*.108,ay-.022,az-.048),(s*.108,ay-.029,az+.15),[(0,.052,.032),(.35,.060,.037),(.8,.058,.027),(1,.042,.016)],.36,20);m.beam((s*.108-.049,ay-.059,az-.035),(s*.108+.049,ay-.059,az-.035),.010,.60)
  sh=np.array([s*.205,1.34+dy,.055+lean]);sw=math.sin(a+(math.pi if s==1 else 0))*(.22 if run else .13)*amp if moving else .015*math.sin(a+s);el=sh+np.array([s*.055,-.25,sw])
  if mode in ('panic','capture','fall'):el=sh+np.array([s*.16,-.11,.08+sw])
  el=sh+(el-sh)/np.linalg.norm(el-sh)*.29;wr=el+np.array([-s*.025,-.22,.18 if run else .035])
  if mode in ('panic','capture','fall'):wr=el+np.array([s*.11,.18,.12])
  wr=el+(wr-el)/np.linalg.norm(wr-el)*.255;limb(m,sh,el,[(0,.085,.083),(.3,.081,.08),(.8,.063,.06),(1,.055,.053)],.48);limb(m,el,wr,[(0,.062,.057),(.4,.059,.055),(1,.040,.037)],.50);v=(wr-el)/.255;limb(m,wr,wr+v*.12,[(0,.039,.030),(.6,.044,.025),(1,.023,.019)],.77,16)
 return m
src=ext[ext.index('def anim_asset'):ext.index("R['NPC-03']=anim_asset")]
src=src.replace("mn[1]-=.025;mx[1]+=.025;N=48;S=64", "mn-=np.array([.05,.12,.13]);mx+=np.array([.05,.12,.27]);N=48;S=96")
src=src.replace("for mode in modes:\n  ims=[]", "for mode in modes:\n  n,fps=timings[mode];ims=[]")
src=src.replace("m.glb(m.d,pose_dir/f'{i:02d}.glb')", "m.glb(m.d,pose_dir/f'{i:02d}.glb');m.glb(m.b+m.d,pose_dir/f'{i:02d}_full.glb')")
src=src.replace("for mode,ims in allframes.items():\n  pages=[]", "for mode,ims in allframes.items():\n  n,fps=timings[mode];pages=[]")
src=src.replace("'n':n,'fps':fps,'pose_detail_glb'", "'n':timings[k][0],'fps':timings[k][1],'pose_detail_glb'")
exec(src)
timings={'idle':(16,16),'walk':(16,16),'run':(12,20),'panic':(12,20),'stop':(8,20),'capture':(10,20),'fall':(12,20)}
R['NPC-02']=anim_asset('NPC-02',person,list(timings),16,16,92,.44,-1.26,.08);print('NPC-02 corrected',flush=True)
(P/'new.json').write_text(json.dumps(R,separators=(',',':')))
