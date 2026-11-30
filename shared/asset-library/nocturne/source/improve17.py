import json,math,io,base64,copy
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(19)
old=(P/'build.py').read_text();ext=(P/'extend.py').read_text();exec(old[old.index('def col('):old.index('models=[]')]);exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));exec(ext[ext.index('def ring_profile'):ext.index('R=json.loads')]);R=json.loads((P/'cycle16/new.json').read_text());original_export=export_static
# Retain the authored silhouette and material identity; add sculpture-specific fine geometry.
# Reconstruct the exact original models without rewriting their existing assets.
source=ext[ext.index("m=M('CITY-01')"):ext.index("m=M('CITY-18')")];srcmodels={}
def capture(m,*args):srcmodels[m.id]=m;return R[m.id]
export_static=capture;exec(source);export_static=original_export
# Engraved shading in object space: texture does not swim when camera changes.
@njit(cache=False)
def etched(im,depth,T,V,C,N):
 h,w=depth.shape
 for i in range(len(T)):
  a,b,c=T[i];den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
  if abs(den)<1e-8:continue
  nx,ny,nz=N[i];light=.66+.35*abs(nx*(-.45)+ny*.67+nz*.59)
  for y in range(max(0,int(math.floor(min(a[1],b[1],c[1])))),min(h-1,int(math.ceil(max(a[1],b[1],c[1]))))+1):
   for x in range(max(0,int(math.floor(min(a[0],b[0],c[0])))),min(w-1,int(math.ceil(max(a[0],b[0],c[0]))))+1):
    u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/den;v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/den;q=1-u-v
    if min(u,v,q)<-1e-5:continue
    z=u*a[2]+v*b[2]+q*c[2]
    if z>=depth[y,x]:continue
    depth[y,x]=z;px=u*V[i,0,0]+v*V[i,1,0]+q*V[i,2,0];py=u*V[i,0,1]+v*V[i,1,1]+q*V[i,2,1];pz=u*V[i,0,2]+v*V[i,1,2]+q*V[i,2,2]
    h1=(px*29+py*21+pz*13)%1;h2=(px*31-py*14+pz*27)%1;grain=math.sin(math.floor(px*114)*17.1+math.floor(py*114)*31.7+math.floor(pz*114)*59.3)*.5+.5
    f=light*(.91+.11*grain)*(0.77 if h1<.19 else 1.0)*(0.87 if h2<.11 and light<.82 else 1.0)
    for k in range(3):im[y,x,k]=min(255,max(0,C[i,k]*f))
    im[y,x,3]=255

def render(m,angle=.23,elev=.12,bank=0,scale=76):
 ts=getattr(m,'slice_mesh',m.b)+m.d;V=np.array([t[:3] for t in ts],float);colors=np.array([t[3] for t in ts],np.uint8);v=V.copy();n=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-9)
 if bank:c,s=math.cos(bank),math.sin(bank);v=v@np.array([[c,s,0],[-s,c,0],[0,0,1]])
 right=np.array([math.cos(angle),0,-math.sin(angle)]);view=np.array([math.sin(angle)*math.cos(elev),math.sin(elev),math.cos(angle)*math.cos(elev)]);B=np.array([right,-np.cross(view,right),-view]);q=v@B.T;mn=q[:,:,:2].min(axis=(0,1));mx=q[:,:,:2].max(axis=(0,1));w,h=np.ceil((mx-mn)*scale+6).astype(int);off=-mn*scale+3;q[:,:,:2]=q[:,:,:2]*scale+off;im=np.zeros((h,w,4),np.uint8);depth=np.full((h,w),1e10);etched(im,depth,q,V,colors,n);lights=[]
 for x,y,z,ww,hh,ph in m.lights:
  p=np.array([x,y,z])@B.T;px,py=p[:2]*scale+off;ix,iy=int(px),int(py)
  if 0<=ix<w and 0<=iy<h and p[2]<=depth[iy,ix]+.07:lights.append([float(px),float(py),max(1,ww*scale*.82),max(1,hh*scale),ph])
 return Image.fromarray(im),off.tolist(),lights
# New relief ridges follow the same original cross section and are attached to the robe, not screen marks.
m=copy.deepcopy(srcmodels['CITY-01']);m.id='CITY-01-engraved'
profiles=np.array([(0,-.02,0,.53,.34),(.15,-.02,0,.54,.35),(.55,.03,0,.48,.30),(1.0,.08,-.02,.39,.25),(1.5,.10,-.02,.33,.24),(1.98,.04,-.015,.37,.24),(2.28,0,0,.45,.21),(2.52,-.05,0,.42,.20),(2.66,-.03,0,.29,.17),(2.72,0,0,.14,.13)])
def robe(y,a,off):
 x,z,rx,rz=[np.interp(y,profiles[:,0],profiles[:,i]) for i in range(1,5)];u=y/2.72;f=1+.13*(.6*math.sin(a*11+u*4)+.28*math.cos(a*17-u*3));return (x+(rx*f+off)*math.cos(a),y,z+(rz*f+off)*math.sin(a))
for j in range(26):
 a=j*math.tau/26;ys=np.linspace(.05,2.62,56)
 for y0,y1 in zip(ys,ys[1:]):
  def ang(y):return a+.09*math.sin(y*2.1+j*.24)+.11*y
  p=ang(y0);q=ang(y1);width=.023+.017*math.sin(y0*2+j)**2
  m.q(robe(y0,p-width,.011),robe(y1,q-width,.011),robe(y1,q,.024),robe(y0,p,.024),.69)
  m.q(robe(y0,p,.024),robe(y1,q,.024),robe(y1,q+width,.009),robe(y0,p+width,.009),.28)
# Raised seams of crown, hairline, individual crown apertures and framed tablet.
for j in range(7):
 a=math.pi*j/6;root=np.array([.17*math.cos(a),3.105+.12*math.sin(a),.025]);tip=np.array([.47*math.cos(a),3.10+.46*math.sin(a),-.04]);m.beam(root+[0,0,.014],tip+[0,0,.008],.009,.90)
for j in range(10):
 a=-.85+j*.17;x=.177*math.sin(a);z=.177*math.cos(a);m.box(x,3.112,z,.021,.027,.010,.18)
for z in (.414,):
 for x in (.205,.655):m.beam((x,1.98,z),(x,2.54,z),.012,.78)
 for y in (1.98,2.54):m.beam((.205,y,z),(.655,y,z),.013,.78)
 for j in range(4):
  for k in range(5):
   x=.27+k*.062;y=2.39-j*.073;m.beam((x,y,z),(x+.022,y,z),.005,.38)
for j in range(12):
 a=j*math.tau/12;m.beam((-.68+.07*math.cos(a),3.89,.04+.07*math.sin(a)),(-.68+.155*math.cos(a),4.05,.04+.155*math.sin(a)),.011,.84)
# Deep architectural ornament on the same pedestal: carved cornice bands, pilasters and rusticated joints.
p=copy.deepcopy(srcmodels['CITY-02']);p.id='CITY-02-engraved'
for side in (-1,1):
 z=side*.77
 for x in (-.75,.75):
  p.box(x,.69,z,.09,1.81,.065,.42);p.box(x,.68,z,.17,.06,.095,.58);p.box(x,2.45,z,.17,.06,.095,.58)
  for k in range(4):p.box(x-.033+k*.022,.76,z+side*.035,.008,1.63,.013,.24)
 for y,w in [(2.51,1.79),(2.58,1.88),(2.65,1.94),(2.78,1.79),(.61,1.80)]:
  p.box(0,y,z,w,.025,.06,.58)
 for j in range(14):
  x=-.78+j*.12;p.box(x,2.56,z+side*.05,.055,.046,.05,.54)
 for x in (-.39,.39):
  for u in (-1,1):p.box(x+u*.14,1.26,z,.018,.62,.041,.51)
  p.box(x,1.25,z,.31,.025,.055,.55)
  for k in (-1,0,1):p.box(x+k*.064,1.33,z+side*.023,.009,.48,.013,.25)
# Real 3D source retained; front and changing-angle views use shared mesh and sampled stack.
for q,n,S,scale,base in [(m,144,192,140,.51),(p,96,160,112,.26)]:
 r=export_static(q,n,S,scale,base);r['parent']=q.id.removesuffix('-engraved');r['views']=[]
 for k in range(7):
  im,o,l=render(q,angle=.035+.065*k,elev=.12,scale=scale);r['views'].append(dict(img=uri(im),w=im.width,h=im.height,origin=o,scale=scale,lights=l))
 R[q.id]=r;print(q.id,r['triangles'],r['nonempty'],flush=True)
# Use previously authored human geometry with improved leg contacts and articulated body.
pack_src=(P/"extend14.py").read_text();exec(pack_src[pack_src.index("def pack("):pack_src.index("pairs={}")])
# Same silhouette/identity, add coat seam and restrained fabric shading only to new poses.
source=(P/'motion15.py').read_text();a=source.index('hs=ext[');b=source.index('for mode,n,fps,loop in [');exec(source[a:b]);
# Source motion is reused, not retimed screenshots. Independent wrists/legs in lift and fall.
exec(ext[ext.index('def human('):ext.index('def anim_asset')]);rot_src=(P/'motions14.py').read_text();exec(rot_src[rot_src.index('def rotated('):rot_src.index('for mode,n,fps in')]);
def cloth17(m,u):
 # Existing body dimensions preserved; placket buttons and seam follow breath phase.
 breath=.012*math.sin(math.tau*u)
 for y in (.99,1.06,1.13,1.20):m.box(.027,y,.137,.013,.014,.013,.66)
 m.beam((-.145,1.25,.113),(-.085,1.13,.117),.008,.39);m.beam((.145,1.25,.113),(.085,1.13,.117),.008,.39)
 return m
# Keep original limbs and use full range of already-authored anatomical action. Lift rotates smoothly from capture and back.
def lift17(u,k):return rotated(cloth17(human(u,'lift'),u),math.tau*u)
def fall17(u,k):return cloth17(human(u,'fall'),u)
addclip('NPC-01',lift17,'rotate17',16,16,110,.60,.23,.07,True)
addclip('NPC-01',fall17,'fall17',12,20,110,.60,.23,.07,False)
(P/'cycle17_new.json').write_text(json.dumps(R,separators=(',',':')))
