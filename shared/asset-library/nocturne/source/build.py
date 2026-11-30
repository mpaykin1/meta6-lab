import json,math,io,base64
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';A.mkdir(exist_ok=True);C=np.array([225,215,184]);rng=np.random.default_rng(19)
def col(x):return np.clip(C*x,0,255)
class M:
 def __init__(s,id):s.id=id;s.b=[];s.d=[];s.layers=[];s.lights=[]
 def tri(s,a,b,c,v,part='d'):getattr(s,part).append((a,b,c,col(v)))
 def q(s,a,b,c,d,v,part='d'):s.tri(a,b,c,v,part);s.tri(a,c,d,v,part)
 def prism(s,poly,y0,y1,v,part='b'):
  a=[(x,y0,z) for x,z in poly];b=[(x,y1,z) for x,z in poly]
  for i in range(len(a)):j=(i+1)%len(a);s.q(a[i],a[j],b[j],b[i],v*(.82+.18*math.cos(i*math.tau/len(a)) if len(a)>16 else (1 if i%2==0 else .7)),part)
  for i in range(1,len(a)-1):s.tri(b[0],b[i],b[i+1],v*(1.02 if len(a)>16 else 1.25),part);s.tri(a[0],a[i+1],a[i],v,part)
  if part=='b':s.layers.append((y0,y1,poly))
 def box(s,x,y,z,w,h,d,v,part='d'):s.prism([(x-w/2,z-d/2),(x+w/2,z-d/2),(x+w/2,z+d/2),(x-w/2,z+d/2)],y,y+h,v,part)
 def beam(s,a,b,w,v):
  a=np.array(a,float);b=np.array(b,float);d=b-a;l=np.linalg.norm(d)
  if l<1e-8:return
  d/=l;u=np.cross(d,[0,0,1]);u=np.cross(d,[1,0,0]) if np.linalg.norm(u)<.001 else u;u=u/np.linalg.norm(u)*w/2;z=np.cross(d,u);p=[a+u+z,a-u+z,a-u-z,a+u-z];q=[x+b-a for x in p]
  for i in range(4):j=(i+1)%4;s.q(p[i],p[j],q[j],q[i],v)
 def shaft(s,w,d,y,h,n,r,sty=0):
  a=w/2;b=d/2;k=.10;s.prism([(-a+k,-b),(a-k,-b),(a,-b+k),(a,b-k),(a-k,b),(-a+k,b),(-a,b-k),(-a,-b+k)],y,y+h,.055)
  dx=w/(n+.4);dy=h/(r+.25)
  for side in (1,-1):
   z=side*(d/2+.012)
   for j in range(n+1):s.box(-a+.2*dx+j*dx,y,z,.027,h,.028,.39 if sty else .29)
   for j in range(r):
    yy=y+(j+.20)*dy;s.box(0,yy-.035,z,w*.96,.018,.025,.22)
    for i in range(n):
     x=-a+(i+.7)*dx;ww=dx*(.39 if sty else .47);hh=dy*.60;s.box(x,yy,z,ww,hh,.018,.08);s.box(x,yy-.018,z+side*.016,ww+.05,.025,.027,.42);s.box(x,yy+hh,z+side*.016,ww+.04,.019,.024,.32)
     for v in (-1,1):s.box(x+v*ww/2,yy,z+side*.017,.018,hh,.019,.33)
     if side==1 and rng.random()<.20:s.lights.append([x,yy+hh/2,z+.045,ww*.76,hh*.76,float(rng.random())])
  for x in (-a-.012,a+.012):
   for j in range(1,max(2,int(n*.65))):
    zz=-b+j*d/max(2,int(n*.65));s.box(x,y,zz,.025,h,.027,.24)
    for i in range(r):s.box(x,y+(i+.23)*dy,zz,.03,dy*.52,.09,.17)
  for yy in [y+.02,y+h-.08,y+h-.035]:
   for z in (-b,b):s.box(0,yy,z,w+.06,.034,.047,.51)
   for x in (-a,a):s.box(x,yy,0,.047,.034,d+.06,.32)
 def lathe(s,profile,seg,v,part='d',cx=0,cz=0):
  def ring(y,r):return [(cx+r*math.cos(a),y,cz+r*math.sin(a)) for a in np.linspace(0,math.tau,seg,endpoint=False)]
  for (y,r),(yy,rr) in zip(profile,profile[1:]):
   a,b=ring(y,r),ring(yy,rr)
   for j in range(seg):k=(j+1)%seg;s.q(a[j],a[k],b[k],b[j],v*(.78+.22*math.cos(j/seg*math.tau)**2),part)
  if part=='b':
   for j in range(128):
    lo=profile[0][0]+j*(profile[-1][0]-profile[0][0])/128;hi=profile[0][0]+(j+1)*(profile[-1][0]-profile[0][0])/128;r=float(np.interp((lo+hi)/2,np.array(profile)[:,0],np.array(profile)[:,1]));s.layers.append((lo,hi,[(x,z) for x,y,z in ring(0,r)]))
 def glb(s,ts,p):
  v=np.array([t[i] for t in ts for i in range(3)],float);m=trimesh.Trimesh(vertices=v,faces=np.arange(len(v)).reshape(-1,3),process=False);m.visual.vertex_colors=np.repeat(np.array([t[3] for t in ts],np.uint8),3,axis=0);p.write_bytes(m.export(file_type='glb'))
models=[]
def new(id):m=M(id);models.append(m);return m
m=new('CITY-15');m.shaft(2.5,1.72,0,7.2,7,23,1);m.shaft(2.12,1.46,7.2,1.35,6,4,1)
m=new('CITY-20')
for k in range(7):
 r=1.06*(1-k*.115);y=k*.40;hh=.85*(1-k*.085);dep=.73*(1-k*.115);m.box(0,y,0,r*2,.105,dep*2,.075,'b')
 for side in (1,-1):
  z=side*dep;pts=[(r*math.cos(a),y+hh*math.sin(a),z) for a in np.linspace(0,math.pi,33)]
  for a,b in zip(pts,pts[1:]):m.tri((0,y,z),a,b,.07);m.beam(a,b,.032,.89 if side==1 else .43)
  for j in range(11):a=.12+(math.pi-.24)*j/10;m.tri((r*.18*math.cos(a-.1),y+hh*.18*math.sin(a-.1),z+side*.016),(r*.90*math.cos(a),y+hh*.87*math.sin(a),z+side*.016),(r*.18*math.cos(a+.1),y+hh*.18*math.sin(a+.1),z+side*.016),.76)
 for side in (-1,1):
  x=side*r;pts=[(x,y+hh*math.sin(a),dep*math.cos(a)) for a in np.linspace(0,math.pi,25)]
  for a,b in zip(pts,pts[1:]):m.tri((x,y,0),a,b,.07);m.beam(a,b,.021,.45)
m=new('CITY-19');m.lathe([(0,.11),(.15,.09),(.3,.045),(1.65,.012),(1.72,0)],24,.66);m.box(0,0,0,.15,.11,.15,.4,'b')
m=new('CITY-16')
for v in [(3.05,2.02,0,5.65,8,15),(2.48,1.74,5.65,2,7,6),(1.72,1.35,7.65,1.25,5,4),(.9,.78,8.9,.74,3,2)]:m.shaft(*v,1)
m.lathe([(9.64,.22),(9.78,.20),(10.5,.035),(10.65,0)],24,.52)
for j,(w,d,h) in enumerate([(2.1,1.5,4.7),(2.55,1.8,5.65),(1.65,1.4,3.9)]):
 m=new('CITY-17'+chr(97+j));m.shaft(w,d,0,h,5+j,12+j,j%2);r=h+.63;z=d/2;a=(-w/2,h,-z);b=(w/2,h,-z);c=(w/2,h,z);e=(-w/2,h,z);p=(-w*.16,r,-z);q=(-w*.16,r,z);m.q(a,e,q,p,.12);m.q(p,q,c,b,.075);m.tri(e,c,q,.10);m.tri(a,p,b,.08)
 for u,v in [(a,p),(p,b),(e,q),(q,c),(p,q),(a,e),(b,c)]:m.beam(u,v,.025,.46)
m=new('CITY-04');m.shaft(2.8,1.7,0,4.8,8,11)
m=new('CITY-05');m.shaft(3,1.85,0,3.55,6,7)
for i in range(36):
 y=.14+i*.089;m.box(0,y,.94,2.96,.009,.009,.14)
 for j in range(10):m.box(-1.44+(j+(i%2)*.5)*.30,y,.947,.009,.082,.009,.13)
for j in range(6):m.box(-1.2+j*.48,.05,.96,.36,.54,.03,.11);m.box(-1.2+j*.48,.6,.975,.4,.035,.06,.44)
m.box(0,.70,.98,2.95,.15,.05,.27)
m=new('CITY-06');m.shaft(2.6,1.72,0,4.15,5,10);m.box(0,3.92,.89,1.32,.16,.055,.31)
m=new('CITY-08');m.lathe([(.63,0),(.631,.43),(.69,.46),(1.37,.46),(1.42,.42),(1.421,0)],72,.18,'b');m.lathe([(1.40,.48),(1.48,.51),(1.72,.025),(1.73,0)],72,.37)
for j in range(32):a=j*math.tau/32;m.beam((.462*math.cos(a),.68,.462*math.sin(a)),(.462*math.cos(a),1.39,.462*math.sin(a)),.009,.39)
for y in (.70,.88,1.18,1.36):m.lathe([(y,.465),(y+.032,.465)],72,.45)
for x in (-.34,.34):
 for z in (-.34,.34):m.beam((x,0,z),(x,.66,z),.045,.42)
for z in (-.34,.34):m.beam((-.34,0,z),(.34,.64,z),.024,.37);m.beam((.34,0,z),(-.34,.64,z),.024,.37)
m=new('CITY-10')
for j in range(5):
 y=j*.55;m.box(0,y,0,.83,.045,.34,.15,'b')
 for x in (-.40,.40):m.beam((x,y,-.17),(x,y+.22,-.17),.017,.54);m.beam((x,y,.17),(x,y+.22,.17),.017,.54);m.beam((x,y+.22,-.17),(x,y+.22,.17),.017,.48)
 for z in (-.17,.17):m.beam((-.40,y+.22,z),(.40,y+.22,z),.017,.49)
 for i in range(9):x=-.38+i*.095;m.beam((x,y+.04,.17),(x,y+.22,.17),.012,.36)
 if j<4:
  x0=-.33 if j%2==0 else .33;x1=-x0
  for z in (-.08,.11):m.beam((x0,y,z),(x1,y+.55,z),.022,.49)
  for i in range(9):f=i/8;x=x0+(x1-x0)*f;m.beam((x,y+f*.55,-.08),(x,y+f*.55,.11),.021,.49)
m=new('UFO-02');m.lathe([(-.44,0),(-.42,.48),(-.36,.93),(-.27,1.52),(-.17,2.25),(-.09,2.85),(-.025,3.2),(.025,3.24),(.08,3.08),(.13,2.73),(.20,2.22),(.25,1.68),(.27,0)],144,.83,'b')
for y,r in [(.13,2.74),(.23,1.98),(-.075,2.86)]:m.lathe([(y-.015,r-.025),(y,r+.02),(y+.02,r-.025)],144,.42)
m.lathe([(.27,1.16),(.32,1.18),(.37,1.12),(.40,.93),(.41,.75),(.40,.68),(.35,.68)],112,.90);m.lathe([(-.44,.55),(-.47,.56),(-.58,.37),(-.63,.27),(-.63,0)],96,.49)
for j in range(16):
 a=j*math.tau/16;x,z=2*math.cos(a),2*math.sin(a);m.lathe([(.21,0),(.21,.13),(.27,.13),(.285,.08),(.285,0)],24,.19,cx=x,cz=z);m.lathe([(.285,0),(.285,.07),(.298,.07),(.30,0)],24,.95,cx=x,cz=z)
# Recessed dark bands on the underside and evenly spaced light housings (reference visible lower disk).
for y,r in [(-.34,.98),(-.24,1.71),(-.14,2.43),(-.05,3.10)]:
 m.lathe([(y-.013,r-.025),(y-.018,r+.025),(y+.004,r+.045)],128,.29)
for j in range(12):
 a=j*math.tau/12;x,z=2.55*math.cos(a),2.55*math.sin(a);m.lathe([(-.17,0),(-.17,.085),(-.15,.105),(-.12,.10),(-.12,0)],24,.19,cx=x,cz=z)
# A narrow wooden boat with swept bow and stern, real hull cross-sections, gunwales and seats.
m=new('VEH-01')
for j in range(48):
 lo=-.16+j*.50/48;hi=lo+.50/48;u=(j+.5)/48;L=1.18*(.65+.35*u);W=.30*(.50+.50*u);poly=[(L*math.cos(a),W*math.sin(a)*(.7+.3*abs(math.sin(a)))) for a in np.linspace(0,math.tau,48,endpoint=False)];m.prism(poly,lo,hi,.22+.09*u)
for side in (-1,1):
 pts=[(1.2*math.cos(a),.34+.16*abs(math.cos(a))**8,side*.30*math.sin(a)) for a in np.linspace(0,math.pi,25)]
 for a,b in zip(pts,pts[1:]):m.beam(a,b,.038,.80)
for x in (-.55,0,.55):m.box(x,.31,0,.16,.034,.48,.45)
for x in (-1.15,1.15):m.beam((x,.25,0),(x,.50,0),.055,.60)
# Four independent roof modules, with masonry joints, louvers, steel braces and sockets.
m=new('CITY-07')
# Parapet: a U-shaped section, open center, stepped limestone coping and exposed joints.
for x,z,w,d in [(0,-.38,1.92,.13),(-.9,0,.13,.76),(.9,0,.13,.76),(0,.38,1.92,.13)]:
 m.box(x,0,z,w,.22,d,.13,'b');m.box(x,.22,z,w+.025,.055,d+.04,.45)
 for j in range(3):
  if w>d:m.box(x,.045+j*.066,z+d/2+.005,w,.008,.01,.30)
  else:m.box(x+w/2+.005,.045+j*.066,z,.01,.008,d,.30)
for j in range(10):
 x=-.85+j*.19;m.box(x,.014,.451,.009,.19,.009,.23)
m=new('CITY-09');m.box(0,0,0,.90,.68,.65,.10,'b');m.box(0,.65,0,1.02,.075,.78,.31);m.box(0,.03,.34,.28,.50,.035,.11)
for x in (-.17,.17):m.box(x,.02,.37,.024,.52,.025,.48)
m.box(0,.53,.37,.36,.025,.025,.45);m.box(.095,.25,.373,.026,.035,.032,.62)
for x in (-.42,.42):
 for y in (.06,.2,.34,.48,.62):m.box(x,y,.335,.055,.018,.025,.39)
for j in range(7):m.box(.36,.13+j*.058,.17,.035,.022,.33,.45)
# A small vent cowl on shed roof
m.lathe([(.725,.12),(.77,.12),(.79,.16),(.82,.16),(.84,.11)],32,.39,cx=.29)
m=new('CITY-13');m.box(0,0,0,.26,.10,.23,.18,'b');m.lathe([(.10,.035),(.88,.022),(.94,.014),(1.22,.012)],16,.52)
for y,w in [(.43,.31),(.64,.24),(.83,.16)]:
 m.beam((-w,y,0),(w,y,0),.022,.58);m.beam((-w,y,0),(-w,y+.09,0),.014,.55);m.beam((w,y,0),(w,y+.09,0),.014,.55);m.beam((0,y,-w*.55),(0,y,w*.55),.019,.45)
for a in np.linspace(0,math.tau,4,endpoint=False):m.beam((.27*math.cos(a),0,.27*math.sin(a)),(0,.75,0),.012,.32)
m=new('CITY-14');m.box(0,0,0,.40,.52,.38,.16,'b');m.box(0,.49,0,.48,.06,.47,.34);m.lathe([(.55,.15),(.68,.15),(.70,.20),(.75,.20),(.78,.13)],32,.44)
for j in range(5):m.box(0,.10+j*.066,.203,.31,.022,.025,.35)
for x in (-.20,.20):m.box(x,.03,.206,.026,.47,.025,.39)
@njit(cache=True)
def raster(im,depth,T,C):
 h,w=depth.shape
 for i in range(len(T)):
  a,b,c=T[i];den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
  if abs(den)<1e-8:continue
  for y in range(max(0,int(math.floor(min(a[1],b[1],c[1])))),min(h-1,int(math.ceil(max(a[1],b[1],c[1]))))+1):
   for x in range(max(0,int(math.floor(min(a[0],b[0],c[0])))),min(w-1,int(math.ceil(max(a[0],b[0],c[0]))))+1):
    u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/den;v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/den;q=1-u-v
    if min(u,v,q)<-1e-5:continue
    z=u*a[2]+v*b[2]+q*c[2]
    if z>=depth[y,x]:continue
    depth[y,x]=z
    for k in range(3):im[y,x,k]=C[i,k]
    im[y,x,3]=255
def uri(im):
 b=io.BytesIO();im.save(b,'WEBP',lossless=True,method=2,exact=True);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def render(m,angle=.23,elev=.12,bank=0,scale=76):
 ts=getattr(m,'slice_mesh',m.b)+m.d;v=np.array([t[:3] for t in ts],float);colors=np.array([t[3] for t in ts],np.uint8)
 if bank:c,s=math.cos(bank),math.sin(bank);v=v@np.array([[c,s,0],[-s,c,0],[0,0,1]])
 right=np.array([math.cos(angle),0,-math.sin(angle)]);view=np.array([math.sin(angle)*math.cos(elev),math.sin(elev),math.cos(angle)*math.cos(elev)]);B=np.array([right,-np.cross(view,right),-view]);q=v@B.T;mn=q[:,:,:2].min(axis=(0,1));mx=q[:,:,:2].max(axis=(0,1));w,h=np.ceil((mx-mn)*scale+6).astype(int);off=-mn*scale+3;q[:,:,:2]=q[:,:,:2]*scale+off;im=np.zeros((h,w,4),np.uint8);depth=np.full((h,w),1e10);raster(im,depth,q,colors)
 yy,xx=np.indices((h,w));noise=np.random.default_rng(7).random((h,w));mask=im[:,:,3]>0;dark=mask&(im[:,:,0]<55);gray=np.where((noise<.13)&dark,20,0)+np.where(((xx+yy*2)%11==0)&dark,5,0);im[:,:,:3]=np.minimum(255,im[:,:,:3].astype(int)+gray[:,:,None]).astype(np.uint8);lights=[]
 for x,y,z,ww,hh,ph in m.lights:
  p=np.array([x,y,z])@B.T;px,py=p[:2]*scale+off;ix,iy=int(px),int(py)
  if 0<=ix<w and 0<=iy<h and p[2]<=depth[iy,ix]+.07:lights.append([float(px),float(py),max(1,ww*scale*.82),max(1,hh*scale),ph])
 return Image.fromarray(im),off.tolist(),lights
def export(m):
 d=A/m.id;d.mkdir(exist_ok=True);ts=m.b+m.d;verts=np.array([t[i] for t in ts for i in range(3)]);mn=verts.min(0);mx=verts.max(0);N=96 if m.id in ('CITY-15','CITY-16','CITY-20') else 48;N=80 if m.id=='UFO-02' else (128 if m.id=='CITY-10' else N);S=128;ys=mn[1]+(np.arange(N)+.5)*(mx[1]-mn[1])/N;sheet=Image.new('RGBA',(S*8,S*math.ceil(N/8)));non=0
 for i,y in enumerate(ys):
  im=Image.new('RGBA',(S,S));dr=ImageDraw.Draw(im)
  for lo,hi,poly in m.layers:
   if lo<=y<hi:dr.polygon([((x-mn[0])/max(mx[0]-mn[0],.0001)*(S-1),(z-mn[2])/max(mx[2]-mn[2],.0001)*(S-1)) for x,z in poly],fill=(22,21,18,255) if m.id!='UFO-02' else (185,177,148,255))
  non+=bool(im.getbbox());sheet.paste(im,(i%8*S,i//8*S))
 # Extrude each actual occupied RGBA section over its sample thickness, merging unchanged footprints.
 step=(mx[1]-mn[1])/N;slab=M(m.id);groups=[]
 for i,y in enumerate(ys):
  for lo,hi,poly in m.layers:
   if lo<=y<hi:
    key=tuple(tuple(round(float(z),7) for z in p) for p in poly)
    if groups and groups[-1][0]==key and groups[-1][2]==i:groups[-1]=(key,groups[-1][1],i+1)
    else:groups.append((key,i,i+1))
 for poly,a,b in groups:slab.prism(poly,mn[1]+a*step,mn[1]+b*step,.76 if m.id=='UFO-02' else .23 if m.id=='VEH-01' else .072)
 m.slice_mesh=slab.b
 sheet.save(d/'stack.png',optimize=True);(d/'stack.json').write_text(json.dumps(dict(slice_count=N,nonempty=non,bounds=[mn.tolist(),mx.tolist()],grid=[S,S],centers=ys.tolist(),axes='Y-up, XZ slices',atlas='stack.png')));m.glb(ts,d/'full.glb');m.glb(m.d,d/'detail.glb')
 if m.id=='UFO-02':
  ims=[];orig=[]
  for i in range(48):
   ph=math.tau*i/48;im,o,_=render(m,angle=.25+ph,elev=-.10+.06*math.sin(ph),bank=.11*math.sin(ph*2),scale=45);ims.append(im);orig.append(o)
  w=max(im.width for im in ims);h=max(im.height for im in ims);pages=[]
  for k in range(0,48,8):
   sh=Image.new('RGBA',(w*4,h*2))
   for j,im in enumerate(ims[k:k+8]):sh.paste(im,(j%4*w,j//4*h))
   pages.append(uri(sh))
  result=dict(pages=pages,w=w,h=h,origins=orig,scale=45,frames=48);ims[12].save(d/'preview.png')
 else:
  im,o,l=render(m);im.save(d/'preview.png');result=dict(img=uri(im),w=im.width,h=im.height,origin=o,scale=76,lights=l)
 result.update(slices=N,nonempty=non,render='CPU z-buffer: sampled solid stack slabs + complementary detailed mesh',bounds=[mn.tolist(),mx.tolist()],triangles=len(ts));return result
R={}
for m in models:R[m.id]=export(m);print(m.id,R[m.id]['triangles'],R[m.id]['nonempty'],flush=True)
(P/'new.json').write_text(json.dumps(R,separators=(',',':')))
