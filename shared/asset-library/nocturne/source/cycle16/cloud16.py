from pathlib import Path
import numpy as np,json,base64,io
from PIL import Image
from scipy.ndimage import zoom, gaussian_filter
P=Path('/tmp/n16'); rng=np.random.default_rng(8461);W,H,Z=256,112,40
xx,yy,zz=np.meshgrid(np.linspace(-1,1,W),np.linspace(-1,1,H),np.linspace(-1,1,Z),indexing='xy'); out={}
for name,clouds in [('cirrus', [(-.65,.03,.60,.21,.55),(-.2,-.16,.65,.31,.7),(.43,.04,.62,.21,.5)]),('cumulus',[(-.63,.19,.39,.39,.8),(-.23,-.13,.50,.65,.9),(.25,-.27,.43,.54,.9),(.59,.08,.47,.40,.75)])]:
 density=np.zeros((H,W,Z),np.float32)
 for cx,cy,rx,ry,a in clouds:density+=a*np.exp(-(((xx-cx)/rx)**2+((yy-cy)/ry)**2+(zz/.78)**2)*2)
 n=np.zeros_like(density)
 for k,amp in [(5,.43),(10,.23),(20,.12),(40,.07)]:
  a=rng.random((max(3,k//3),k,max(3,k//4))).astype(np.float32);n+=amp*zoom(a,(H/a.shape[0],W/a.shape[1],Z/a.shape[2]),order=1)[:H,:W,:Z]
 density=np.clip((density+n-.47)*1.7,0,1);density*=np.clip((1-np.abs(xx))*5,0,1)*np.clip((1-np.abs(yy))*5,0,1)*np.clip((1-np.abs(zz))*5,0,1);density=gaussian_filter(density,.6)
 d=P/'assets'/('SKY-04-volume' if name=='cumulus' else 'SKY-02-volume');d.mkdir(exist_ok=True);np.savez_compressed(d/'density.npz',density=density.astype(np.float16),bounds=np.array([[-1,-1,-1],[1,1,1]]));images={};alpha=1-np.exp(-density.sum(2)*.12);light=1-np.exp(-density.sum(2)*.22);edge=np.clip((np.roll(light,2,axis=0)-light)*2.4,0,1);noise=rng.random((H,W));grain=(noise<.32)*.19;phase=np.linspace(0,np.pi*2,24,endpoint=False)
 for mode in ['drift','light']:
  pages=[]
  for i,t in enumerate(phase):
   # Coherent 3D field, independently modulated density at fixed geometry. No flat source image.
   modulation=1+.065*np.sin(xx*.0+ t + xx*2+zz*2);a=1-np.exp(-(density*modulation).sum(2)*.115);bright=(.10+.25*light+.45*edge+grain)*(1 if mode=='drift' else 1.8);arr=np.zeros((H,W,4),np.uint8);arr[:,:,:3]=np.clip(bright[:,:,None]*np.array([225,215,188]),0,255).astype(np.uint8);arr[:,:,3]=np.clip(a*255,0,255).astype(np.uint8)
   if i%4==0:sh=Image.new('RGBA',(W*2,H*2))
   sh.paste(Image.fromarray(arr),(i%2*W,i%4//2*H))
   if i%4==3:
    b=io.BytesIO();sh.save(b,'WEBP',lossless=True,method=2,exact=True);pages.append('data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())
   if i==0 and mode=='drift':Image.fromarray(arr).save(d/'preview.png')
  images[mode]=pages
 out[name]={'w':W,'h':H,'n':24,'fps':12,'pages':images};(d/'render.json').write_text(json.dumps(out[name],separators=(',',':')))
(P/'clouds.json').write_text(json.dumps(out,separators=(',',':')));print('clouds',len(out),'frames',96)
