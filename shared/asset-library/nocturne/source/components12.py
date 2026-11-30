from pathlib import Path
import json,base64,io,math
import numpy as np,trimesh
from PIL import Image
from numba import njit
P=Path(__file__).resolve().parent;O=json.load(open(P/'old.json'));M=O['M'];F=O['F'];W,H=F['w'],F['h'];scale=W/F['span'];N=240
V=np.frombuffer(base64.b64decode(M['v']),'<f4').astype(float).reshape(-1,3,3);G=np.frombuffer(base64.b64decode(M['group']),'<f4').reshape(-1,3)[:,0];C=np.frombuffer(base64.b64decode(M['color']),'<f4').reshape(-1,3,3)[:,0];y=V[:,:,1];r=np.hypot(V[:,:,0],V[:,:,2]);canopy=G==1;bell=(G==0)&(y.max(1)<-.309)&(r.max(1)<.57);frame=(G==0)&(y.min(1)>=.279)&(r.max(1)<.78);lens=G>=3;core=G==2
# Exact existing geometry partition, no independent redesign of approved source.
def mesh(mask,path):
 v=V[mask].reshape(-1,3);m=trimesh.Trimesh(vertices=v,faces=np.arange(len(v)).reshape(-1,3),process=False);m.visual.vertex_colors=np.repeat(np.c_[C[mask]*255,np.full(mask.sum(),255)].astype(np.uint8),3,axis=0);path.write_bytes(m.export(file_type='glb'))
# Slices sampled from exact revolved source mesh section. The housing is hollow where source contains inner radius.
for aid,body,detail,n in [('UFO-03',canopy,frame|lens,48),('UFO-04',bell,core,24)]:
 p=P/'assets'/aid;p.mkdir(exist_ok=True);mesh(body|detail,p/'full.glb');mesh(detail,p/'detail.glb');mesh(body,p/'body.glb');a=V[body];mn=a.min((0,1));mx=a.max((0,1));rad=max(abs(mn[0]),abs(mx[0]),abs(mn[2]),abs(mx[2]));ys=mn[1]+(np.arange(n)+.5)*(mx[1]-mn[1])/n;S=96;v=(np.arange(S)+.5-S/2)*rad*2/S;X,Z=np.meshgrid(v,v);R=np.hypot(X,Z);sheet=Image.new('RGBA',(S*8,S*math.ceil(n/8)));non=0
 for j,h in enumerate(ys):
  segs=trimesh.intersections.mesh_plane(trimesh.Trimesh(vertices=a.reshape(-1,3),faces=np.arange(a.size//3).reshape(-1,3),process=False),plane_normal=[0,1,0],plane_origin=[0,h,0]);rr=np.hypot(segs[:,:,0],segs[:,:,2]);rmax=float(rr.max()) if rr.size else 0.;rmin=float(rr.min()) if rr.size else 0.;mask=(R<=rmax)&(R>=rmin) if aid=='UFO-04' and rmin<rmax*.8 else R<=rmax;im=np.zeros((S,S,4),np.uint8);im[mask]=[181,173,148,255];non+=bool(mask.any());sheet.paste(Image.fromarray(im),(j%8*S,j//8*S))
 sheet.save(p/'stack.png');(p/'stack.json').write_text(json.dumps({'slice_count':n,'nonempty':non,'bounds':[[-rad,float(mn[1]),-rad],[rad,float(mx[1]),rad]],'grid':[S,S],'centers':ys.tolist(),'atlas':'stack.png','pivot':[0,0,0],'source':'Exact triangle partition from original small UFO; parent pivot preserved'}));print(aid,non,flush=True)
# Render original entire hybrid geometry for occlusion, output only the actual visible lens/core pixels.
atlas=np.asarray(Image.open(io.BytesIO(base64.b64decode(M['atlas'].split(',')[1]))).convert('RGBA'));S=192;tex=np.stack([atlas[i//8*S:(i//8+1)*S,i%8*S:(i%8+1)*S] for i in range(48)])
@njit(cache=True)
def raster(PP,sP,tex,G):
 out=np.zeros((H,W),np.uint8);dep=np.full((H,W),1e10)
 for i in range(len(sP)*2+len(PP)):
  isstack=i<len(sP)*2
  if isstack:
   j=i//2;tri=i%2;ids=np.array([0,1,2]) if tri==0 else np.array([0,2,3]);p=sP[j][ids];uv=np.array([[0.,0.],[1.,0.],[1.,1.],[0.,1.]])[ids];group=0
  else:
   j=i-len(sP)*2;p=PP[j];group=int(G[j])
  a,b,c=p;den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
  if abs(den)<1e-8:continue
  for yy in range(max(0,int(math.floor(min(a[1],b[1],c[1])))),min(H-1,int(math.ceil(max(a[1],b[1],c[1]))))+1):
   for xx in range(max(0,int(math.floor(min(a[0],b[0],c[0])))),min(W-1,int(math.ceil(max(a[0],b[0],c[0]))))+1):
    u=((b[1]-c[1])*(xx+.5-c[0])+(c[0]-b[0])*(yy+.5-c[1]))/den;v=((c[1]-a[1])*(xx+.5-c[0])+(a[0]-c[0])*(yy+.5-c[1]))/den;q=1-u-v
    if min(u,v,q)<-1e-5:continue
    z=u*a[2]+v*b[2]+q*c[2]
    if z>=dep[yy,xx]:continue
    if isstack:
     tx=min(191,max(0,int((u*uv[0,0]+v*uv[1,0]+q*uv[2,0])*192)));ty=min(191,max(0,int((u*uv[0,1]+v*uv[1,1]+q*uv[2,1])*192)))
     if tex[j,ty,tx,3]<128:continue
    dep[yy,xx]=z;out[yy,xx]=group
 return out
pts=np.array([[-2.8,3.2,-.2],[-1.4,4.9,-1.4],[1.5,4.5,-.5],[3.,3.1,1.2],[1.1,2.1,1.8],[-1.6,2.6,1.]])
def norm(x):return x/np.linalg.norm(x)
def orient(t):
 u=t/24*len(pts);i=int(u);s=u-i;a,b,c,d=[pts[(i+j)%len(pts)] for j in [-1,0,1,2]];vel=.5*((-a+c)+2*(2*a-5*b+4*c-d)*s+3*(-a+3*b-3*c+d)*s*s);a=t*math.pi/12;yaw=math.atan2(vel[0],vel[2]);bank=.19*math.sin(a*2)+.05*math.sin(a*3);pitch=.1*math.cos(a*2);cb,sb=math.cos(bank),math.sin(bank);cp,sp=math.cos(pitch),math.sin(pitch);cy,sy=math.cos(yaw),math.sin(yaw);R=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]])@np.array([[cb,-sb,0],[sb,cb,0],[0,0,1]]);eye=np.array([3*math.sin(a),.4+.65*math.sin(a+.7),21.5+1.4*math.cos(a)]);f=norm(np.array([0,1.4,0])-eye);right=norm(np.cross(f,[0,1,0]));up=np.cross(right,f);return np.array([right,-up,f])@R
sV=np.array([[[-2.1,y,-2.1],[2.1,y,-2.1],[2.1,y,2.1],[-2.1,y,2.1]] for y in M['sliceY']]);pages={'lens':[],'core':[]};count={'lens':0,'core':0}
for i in range(N):
 t=i/10;B=orient(t);Q=V@B.T;Z=sV@B.T;Q[:,:,:2]=Q[:,:,:2]*scale+[W/2,H/2];Z[:,:,:2]=Z[:,:,:2]*scale+[W/2,H/2];mask=raster(Q,Z,tex,G)
 if i%12==0: sheets={k:Image.new('RGBA',(W*4,H*3)) for k in pages}
 for k in pages:
  arr=np.zeros((H,W,4),np.uint8);valid=(mask>=3) if k=='lens' else mask==2;count[k]+=bool(valid.any());arr[valid,:3]=[250,235,179];arr[:,:,3]=np.where(valid,(.42+.58*(.5+.5*np.sin(t*6-mask*.75)))*255 if k=='lens' else 255,0).astype('uint8');sheets[k].paste(Image.fromarray(arr),(i%4*W,i%12//4*H))
 if i%12==11:
  for k,sh in sheets.items():
   b=io.BytesIO();sh.save(b,'WEBP',lossless=True,method=2,exact=True);pages[k].append('data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())
(P/'emissive12.json').write_text(json.dumps(pages,separators=(',',':')));print('visible source components',count,flush=True)
