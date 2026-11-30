import json,math,io,base64
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(19)
old=(P/'build.py').read_text();ext=(P/'extend.py').read_text();exec(old[old.index('def col('):old.index('models=[]')]);exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));exec(ext[ext.index('def ring_profile'):ext.index('R=json.loads')]);src=(P/'extend14.py').read_text();exec(src[src.index('def pack('):src.index('pairs={}')]);R=json.loads((P/'new.json').read_text())
# Preserve original shirt, head and arms. Recalculate only actual joint trajectories and sole position.
hs=ext[ext.index('def human('):ext.index('def anim_asset')];hs=hs[:hs.index('  h=np.array([s*.102,hip,0])')]+ '\n return m\n';hs=hs.replace('def human(','def upperbody(').replace("lift=mode in ('lift','fall')","lift=mode in ('lift','fall','capture')").replace('  # enforce fixed bone lengths', '''  if mode=='capture':
   f=phase*phase*(3-2*phase);restel=sh+np.array([s*.055,-.29,.04*math.sin(ph)]);restwr=restel+np.array([-s*.025,-.25,.04+.025*math.cos(ph)]);el=restel*(1-f)+el*f;wr=restwr*(1-f)+wr*f
  # enforce fixed bone lengths''');exec(hs)
def move(m,d):
 for part in ('b','d'):setattr(m,part,[(np.asarray(p)+d,np.asarray(q)+d,np.asarray(r)+d,v) for p,q,r,v in getattr(m,part)])
 m.layers=[(lo+d[1],hi+d[1],[(x+d[0],z+d[2]) for x,z in poly]) for lo,hi,poly in m.layers]
def ik(h,ank,l1,l2):
 v=ank-h;d=np.linalg.norm(v);d0=min(d,l1+l2-.002);u=v/d;ank=h+u*d0;q=(l1*l1-l2*l2+d0*d0)/(2*d0);f=np.array([0.,0.,1.]);f-=u*np.dot(u,f);f/=np.linalg.norm(f);return h+u*q+f*math.sqrt(max(0,l1*l1-q*q)),ank
# Construct a ground-contact boot from the existing clothing cross section; adjust its mesh so the actual sole is y=0.
def boot(m,ank,s,lift):
 st=len(m.d);x,y,z=ank;limb(m,(x,y-.014,z-.048),(x,y-.028,z+.142),[(0,.052,.034),(.35,.061,.041),(.8,.057,.031),(1,.042,.020)],.38,20);ys=min(v[1] for t in m.d[st:] for v in t[:3]);dy=lift-ys
 # Only correct sole height by the tiny profile offset, keep anatomical ankle aligned with shoe.
 for i in range(st,len(m.d)):
  a,b,c,v=m.d[i];d=np.array([0,dy,0]);m.d[i]=(np.asarray(a)+d,np.asarray(b)+d,np.asarray(c)+d,v)
 return dy

def human15(u,mode):
 a=math.tau*u;compression=.17*math.sin(math.pi*u)**2 if mode=='land' else 0;orig='capture' if mode=='capture15' else 'idle';m=upperbody(u,orig);shift=-compression-.052;move(m,np.array([0.,shift,0.]));hip=.84+shift
 for s in (-1,1):
  f=u*u*(3-2*u) if mode=='capture15' else 0.;lift=f*(.09+.05*math.sin(a+s));z=s*.024+f*.12*math.cos(a+s);h=np.array([s*.102,hip,0.]);ank=np.array([s*.104,.069+lift,z]);knee,ank=ik(h,ank,.39,.40);limb(m,h,knee,[(0,.107,.105),(.28,.105,.10),(.70,.077,.074),(1,.065,.064)],.39);limb(m,knee,ank,[(0,.069,.064),(.4,.073,.069),(.84,.050,.050),(1,.049,.048)],.42);boot(m,ank,s,lift)
 return m
# Retain the coat-wearing identity and arm articulation. Swing velocity matches stance at both ends.
ps=(P/'refine12.py').read_text();ps=ps[ps.index('def person('):ps.index('src=ext')];ps=ps.replace('def person(','def person15(').replace(";lean=(.12", ";hip-=.15*math.sin(math.pi*phase)**2 if mode=='land' else 0;lean=(.12")
ps=ps.replace("(-.5*stance+stance*(3*f*f-2*f*f*f))*stride", "(-.5*stance+stance*(3*f*f-2*f*f*f)-(1-stance)*(2*f*f*f-3*f*f+f+f*f*f-f*f))*stride")
# Fix the original boot mesh being tied to an assumed rather than solved ankle and normalize the sole at stance.
a=ps.index('  az=ank[2];');b=ps.index('  sh=np.array',a);ps=ps[:a]+"  boot(m,ank,s,lift)\n"+ps[b:];exec(ps)

def addclip(aid,fn,mode,n,fps,scale,base,ang,elev,loop):
 d=A/aid;meta=json.loads((d/'clips.json').read_text());grid=meta['common_body_grid'];mn,mx=np.array(grid['bounds']);N=grid['slice_count'];sx,sz=grid['grid'];ys=np.array(grid['centers']);step=(mx[1]-mn[1])/N;pose=d/'poses'/mode;pose.mkdir(exist_ok=True);ims=[];os=[]
 # Keep original stack grid, even when the torso moves vertically. Use a new grid local to each clip so no pose is cropped.
 ms=[fn(i/n if loop else i/(n-1),mode) for i in range(n)];vb=np.array([v for m in ms for t in m.b for v in t[:3]]);mn=np.minimum(mn,vb.min(0)-.008);mx=np.maximum(mx,vb.max(0)+.008);ys=mn[1]+(np.arange(N)+.5)*(mx[1]-mn[1])/N;step=(mx[1]-mn[1])/N
 for i,m in enumerate(ms):
  slab=M(aid);sheet=Image.new('RGBA',(sx*8,sz*math.ceil(N/8)))
  for j,y in enumerate(ys):
   im=Image.new('RGBA',(sx,sz));dr=ImageDraw.Draw(im)
   for lo,hi,poly in m.layers:
    if lo<=y<hi:
     dr.polygon([((x-mn[0])/(mx[0]-mn[0])*(sx-1),(z-mn[2])/(mx[2]-mn[2])*(sz-1)) for x,z in poly],fill=tuple(col(base).astype(int))+(255,));slab.prism(poly,mn[1]+j*step,mn[1]+(j+1)*step,base)
   sheet.paste(im,(j%8*sx,j//8*sz))
  sheet.save(pose/f'{i:02d}_stack.png',compress_level=4);m.slice_mesh=slab.b;im,o,_=render(m,angle=ang,elev=elev,scale=scale);ims.append(im);os.append(o);m.glb(m.d,pose/f'{i:02d}.glb');m.glb(m.b+m.d,pose/f'{i:02d}_full.glb')
 r=pack(ims,os,scale);r.update(fps=fps,loop=loop);R[aid]['clips'][mode]=r;meta['clips'][mode]={'n':n,'fps':fps,'loop':loop,'pose_detail_glb':f'poses/{mode}/','pose_stack':f'poses/{mode}/','pose_full_glb':f'poses/{mode}/','body_grid':{'bounds':[mn.tolist(),mx.tolist()],'centers':ys.tolist(),'grid':[sx,sz],'slice_count':N}};(d/'clips.json').write_text(json.dumps(meta,indent=2));print(aid,mode,n,flush=True)
for mode,n,fps,loop in [('idle15',16,16,True),('capture15',10,20,False),('land',8,20,False)]:
 # preserve previous landing under its original name and add the new one separately
 key='land15' if mode=='land' else mode
 addclip('NPC-01',lambda u,k:human15(u,'land' if k=='land15' else k),key,n,fps,92,.60,.23,.07,loop)
for mode,n,fps,loop in [('walk15',16,16,True),('run15',12,20,True),('land15',8,20,False)]:addclip('NPC-02',lambda u,k:person15(u,k.replace('15','')),mode,n,fps,92,.44,-1.26,.08,loop)
(P/'new.json').write_text(json.dumps(R,separators=(',',':')))
