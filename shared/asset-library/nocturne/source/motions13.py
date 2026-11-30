import json,math,io,base64
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(19)
old=(P/'build.py').read_text();ext=(P/'extend.py').read_text();exec(old[old.index('def col('):old.index('models=[]')]);exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));exec(ext[ext.index('def ring_profile'):ext.index('R=json.loads')]);exec(ext[ext.index('def bird('):ext.index('def anim_asset')]);R=json.loads((P/'new.json').read_text())
# Derive new wing action variants from the same original body and articulated wing authoring.
bs=ext[ext.index('def bird('):ext.index('# Human body')];bs=bs.replace('def bird(','def newbird(').replace("flap=.65*math.sin(a) if mode=='flap' else .10*math.sin(a);bend=.30+.24*math.cos(a) if mode=='flap' else .10", "flap=(.90 if mode=='takeoff' else .72 if mode=='leave' else .32)*math.sin(a);bend=.24+.18*math.cos(a)");bs=bs.replace('shoulder=np.array([sign*.075,.03,0]);elbow=',"f0=flap;b0=bend;flap=base_flap+(.38*sign if mode=='turnL' else -.38*sign if mode=='turnR' else 0);bend=base_bend+(.12*sign if mode=='turnL' else -.12*sign if mode=='turnR' else 0);shoulder=np.array([sign*.075,.03,0]);elbow=") if False else bs
# Local wing asymmetry, not screen rotation. Reset values on each wing.
bs=bs.replace('for sign in (-1,1):\n  shoulder=',"base_flap,base_bend=flap,bend\n for sign in (-1,1):\n  flap=base_flap+(.38*sign if mode=='turnL' else -.38*sign if mode=='turnR' else 0);bend=base_bend+(.12*sign if mode=='turnL' else -.12*sign if mode=='turnR' else 0)\n  shoulder=")
exec(bs)
# Human landing flexes the knee, hips and elbows, with an independent capture anticipation pose.
hs=ext[ext.index('def human('):ext.index('def anim_asset')];hs=hs.replace('def human(','def newhuman(').replace("breath=.012*math.sin(a);lift=mode in ('lift','fall');hip= .84;shoulder=1.43+breath", "compression=(math.sin(math.pi*phase)**2)*.16 if mode=='land' else 0;breath=.012*math.sin(a)-compression;lift=mode in ('lift','fall','capture');hip=.84-compression;shoulder=1.43+breath")
# Move fixed torso/leg model into an anatomically bent pose by re-evaluating the actual authored joint positions; body remains same identity.
hs=hs.replace("knee=h+np.array([s*(.035 if lift else .009),-.385,.10+.08*math.sin(ph) if lift else .03]);", "knee=h+np.array([s*(.035 if lift else .009),-.385+compression*.6,.10+.08*math.sin(ph) if lift else .03+compression*.9]);")
hs=hs.replace("ank=knee+np.array([s*.025,-.375,-.06+.12*math.cos(ph) if lift else -.03]);ank=knee+(ank-knee)/np.linalg.norm(ank-knee)*.40", "ank=knee+np.array([s*.025,-.375+compression*.6,-.06+.12*math.cos(ph) if lift else -.03-compression*.9]);ank=knee+(ank-knee)/np.linalg.norm(ank-knee)*.40")
exec(hs)
def addclip(aid,fn,mode,n,fps,scale,base,ang,elev):
 d=A/aid;meta=json.loads((d/'clips.json').read_text());grid=meta['common_body_grid'];mn,mx=np.array(grid['bounds']);N=grid['slice_count'];S=grid['grid'][0];ys=np.array(grid['centers']);step=(mx[1]-mn[1])/N;ims=[];os=[];pose=d/'poses'/mode;pose.mkdir(parents=True,exist_ok=True)
 for i in range(n):
  m=fn(i/(n-1) if mode in ('land','capture') else i/n,mode);slab=M(aid);sheet=Image.new('RGBA',(S*8,S*math.ceil(N/8)))
  for j,y in enumerate(ys):
   im=Image.new('RGBA',(S,S));dr=ImageDraw.Draw(im)
   for lo,hi,poly in m.layers:
    if lo<=y<hi:dr.polygon([((x-mn[0])/(mx[0]-mn[0])*(S-1),(z-mn[2])/(mx[2]-mn[2])*(S-1)) for x,z in poly],fill=tuple(col(base).astype(int))+(255,));slab.prism(poly,mn[1]+j*step,mn[1]+(j+1)*step,base)
   sheet.paste(im,(j%8*S,j//8*S))
  sheet.save(pose/f'{i:02d}_stack.png',compress_level=4);m.slice_mesh=slab.b;im,o,_=render(m,angle=ang,elev=elev,scale=scale);ims.append(im);os.append(o);m.glb(m.d,pose/f'{i:02d}.glb');m.glb(m.b+m.d,pose/f'{i:02d}_full.glb')
 l=math.ceil(max(o[0] for o in os))+2;top=math.ceil(max(o[1] for o in os))+2;w=l+math.ceil(max(im.width-o[0] for im,o in zip(ims,os)))+2;h=top+math.ceil(max(im.height-o[1] for im,o in zip(ims,os)))+2;pages=[]
 for k in range(0,n,8):
  sh=Image.new('RGBA',(w*4,h*2))
  for j,im in enumerate(ims[k:k+8]):o=os[k+j];sh.paste(im,(j%4*w+round(l-o[0]),j//4*h+round(top-o[1])))
  pages.append(uri(sh))
 R[aid]['clips'][mode]=dict(pages=pages,n=n,fps=fps,w=w,h=h,origin=[l,top],scale=scale);meta['clips'][mode]={'n':n,'fps':fps,'pose_detail_glb':f'poses/{mode}/','pose_stack':f'poses/{mode}/','pose_full_glb':f'poses/{mode}/'};(d/'clips.json').write_text(json.dumps(meta,indent=2));print(aid,mode,n,flush=True)
for mode,n,fps in [('turnL',8,16),('turnR',8,16),('takeoff',10,20),('leave',10,16)]:addclip('NPC-03',newbird,mode,n,fps,100,.45,.35,.08)
for mode,n,fps in [('capture',10,20),('land',8,20)]:addclip('NPC-01',newhuman,mode,n,fps,92,.60,.23,.07)
(P/'new.json').write_text(json.dumps(R,separators=(',',':')))
