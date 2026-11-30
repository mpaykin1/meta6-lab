import json,math,io,base64
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(19)
old=(P/'build.py').read_text();ext=(P/'extend.py').read_text();exec(old[old.index('def col('):old.index('models=[]')]);exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));exec(ext[ext.index('def ring_profile'):ext.index('R=json.loads')]);exec(ext[ext.index('def human('):ext.index('def anim_asset')]);src=(P/'extend14.py').read_text();exec(src[src.index('def pack('):src.index('pairs={}')]);R=json.loads((P/'new.json').read_text())
d=A/'NPC-01';meta=json.loads((d/'clips.json').read_text());grid=meta['common_body_grid'];oldmn,oldmx=np.array(grid['bounds']);N=grid['slice_count'];S=grid['grid'][0];ys=np.array(grid['centers']);step=(oldmx[1]-oldmn[1])/N
pitch=(oldmx-oldmn)/(S-1);px=math.ceil(.12/pitch[0]);pz=math.ceil(.18/pitch[2]);sx=S+2*px;sz=S+2*pz;mn=oldmn-np.array([px*pitch[0],0,pz*pitch[2]]);mx=oldmx+np.array([px*pitch[0],0,pz*pitch[2]])
# Extend common grid by whole pixels, no resampling of the original poses.
for f in (d/'poses').glob('*/*_stack.png'):
 im=Image.open(f).convert('RGBA');assert im.size==(S*8,S*math.ceil(N/8));sheet=Image.new('RGBA',(sx*8,sz*math.ceil(N/8)))
 for j in range(N):sheet.paste(im.crop((j%8*S,j//8*S,(j%8+1)*S,(j//8+1)*S)),(j%8*sx+px,j//8*sz+pz))
 sheet.save(f,compress_level=4)
meta['common_body_grid'].update(bounds=[mn.tolist(),mx.tolist()],grid=[sx,sz])
def rotated(m,a):
 c,s=math.cos(a),math.sin(a);T=np.array([[c,0,s],[0,1,0],[-s,0,c]])
 for part in ('b','d'):setattr(m,part,[(T@p,T@q,T@r,v) for p,q,r,v in getattr(m,part)])
 m.layers=[(lo,hi,[(float(c*x+s*z),float(-s*x+c*z)) for x,z in poly]) for lo,hi,poly in m.layers];return m
for mode,n,fps in [('rotate',16,16),('fall12',12,20)]:
 pose=d/'poses'/mode;pose.mkdir(exist_ok=True);ims=[];os=[];scale=92
 for i in range(n):
  u=i/n;m=human(u,'lift' if mode=='rotate' else 'fall');m=rotated(m,math.tau*u) if mode=='rotate' else m;slab=M('NPC-01');sheet=Image.new('RGBA',(sx*8,sz*math.ceil(N/8)))
  for j,y in enumerate(ys):
   im=Image.new('RGBA',(sx,sz));dr=ImageDraw.Draw(im)
   for lo,hi,poly in m.layers:
    if lo<=y<hi:
     dr.polygon([((x-mn[0])/pitch[0],(z-mn[2])/pitch[2]) for x,z in poly],fill=tuple(col(.60).astype(int))+(255,));slab.prism(poly,mn[1]+j*step,mn[1]+(j+1)*step,.60)
   sheet.paste(im,(j%8*sx,j//8*sz))
  sheet.save(pose/f'{i:02d}_stack.png',compress_level=4);m.slice_mesh=slab.b;im,o,_=render(m,angle=.23,elev=.07,scale=scale);ims.append(im);os.append(o);m.glb(m.d,pose/f'{i:02d}.glb');m.glb(m.b+m.d,pose/f'{i:02d}_full.glb')
 R['NPC-01']['clips'][mode]=dict(pack(ims,os,scale),fps=fps);meta['clips'][mode]={'n':n,'fps':fps,'pose_detail_glb':f'poses/{mode}/','pose_stack':f'poses/{mode}/','pose_full_glb':f'poses/{mode}/'};print('NPC-01',mode,n,flush=True)
(d/'clips.json').write_text(json.dumps(meta,indent=2));(P/'new.json').write_text(json.dumps(R,separators=(',',':')))
