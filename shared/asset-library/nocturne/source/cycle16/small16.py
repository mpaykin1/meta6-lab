from pathlib import Path
import json,base64,io,math
import numpy as np,trimesh
from PIL import Image
from numba import njit
from skimage.measure import marching_cubes
P=Path('/tmp/n16');SRC=Path('/tmp/n15');O=json.loads((SRC/'old.json').read_text());M=O['M'];F=O['F'];W,H=F['w'],F['h'];scale=W/F['span'];N=240
V=np.frombuffer(base64.b64decode(M['v']),'<f4').astype(float).reshape(-1,3,3);G=np.frombuffer(base64.b64decode(M['group']),'<f4').reshape(-1,3)[:,0];C=np.frombuffer(base64.b64decode(M['color']),'<f4').reshape(-1,3,3)[:,0];S=192;atlas=np.asarray(Image.open(io.BytesIO(base64.b64decode(M['atlas'].split(',')[1]))).convert('RGBA'));tex=np.stack([atlas[i//8*S:(i//8+1)*S,i%8*S:(i%8+1)*S] for i in range(48)]);ys=np.array(M['sliceY']);v=(np.arange(S)+.5-S/2)*4.2/S;X,Z=np.meshgrid(v,v);R=np.hypot(X,Z);A=np.arctan2(Z,X);angle=np.arctan2(np.sin(A-.88),np.cos(A-.88));bite=(abs(angle)<.19)&(R>1.56+.13*np.cos(angle*22));scar=(abs(angle)<.39)&(R>1.1);dam=tex.copy();dam[:,bite]=0;dam[:,:,:,:3]=(dam[:,:,:,:3]*np.where(scar,.48,1)[None,:,:,None]).astype(np.uint8)
# Geometry matching modified slices, original complementary detailed mesh retained.
d=P/'assets'/'UFO-01-damaged';d.mkdir(exist_ok=True);sh=Image.new('RGBA',(S*8,S*6));
for i in range(48):sh.paste(Image.fromarray(dam[i]),(i%8*S,i//8*S))
sh.save(d/'stack.png');dy=float(ys[1]-ys[0]);verts,faces,_,_=marching_cubes(np.pad(dam[:,:,:,3]>127,1).astype(np.uint8),.5,spacing=(dy,4.2/S,4.2/S));verts-=np.array([dy,4.2/S,4.2/S]);verts=verts[:,[2,0,1]]+np.array([v[0],ys[0],v[0]]);body=trimesh.Trimesh(verts,faces[:,::-1],process=False);body.visual.vertex_colors=[165,156,132,255];detail=trimesh.Trimesh(V.reshape(-1,3),np.arange(V.size//3).reshape(-1,3),process=False);detail.visual.vertex_colors=np.repeat(np.c_[C*255,np.full(len(V),255)].astype(np.uint8),3,axis=0);(d/'detail.glb').write_bytes(detail.export(file_type='glb'));scene=trimesh.Scene();scene.add_geometry(body,node_name='damaged_stack_surface');scene.add_geometry(detail,node_name='original_detail');(d/'full.glb').write_bytes(scene.export(file_type='glb'));(d/'stack.json').write_text(json.dumps({'slice_count':48,'grid':[192,192],'centers':ys.tolist(),'size':4.2,'pivot':[0,0,0],'source':'previous small UFO volume, localized rim loss','removed_voxels':int((tex[:,:,:,3]>dam[:,:,:,3]).sum())}))
# Reproject damaged volume and same detailed geometry using original per-frame camera.
code=(SRC/'components12.py').read_text();start=code.index('@njit(cache=True)');end=code.index('sV=np.array(');code=code[start:end].replace('@njit(cache=True)','@njit(cache=False)').replace('out=np.zeros((H,W),np.uint8)','out=np.full((H,W),255,np.uint8)').replace('out[yy,xx]=group','out[yy,xx]=250 if isstack and tex[j,ty,tx,0]==1 else group');exec(code)
sV=np.array([[[-2.1,y,-2.1],[2.1,y,-2.1],[2.1,y,2.1],[-2.1,y,2.1]] for y in ys]);pages=[];changed=0;masktex=dam.copy();masktex[:,:,:,0]=255;masktex[:,scar,0]=1;scarcount=0
# Use original shaded render where surviving geometry is unchanged, dark exposed material at newly revealed surfaces.
for pg,src in enumerate(F['pages']):
 old=Image.open(io.BytesIO(base64.b64decode(src.split(',')[1]))).convert('RGBA');sheet=Image.new('RGBA',old.size)
 for j in range(12):
  i=pg*12+j;t=i/10;B=orient(t);Q=V@B.T;Z=sV@B.T;Q[:,:,:2]=Q[:,:,:2]*scale+[W/2,H/2];Z[:,:,:2]=Z[:,:,:2]*scale+[W/2,H/2];before=raster(Q,Z,tex,G);after=raster(Q,Z,masktex,G);arr=np.array(old.crop((j%4*W,j//4*H,(j%4+1)*W,(j//4+1)*H)));changed+=int(np.count_nonzero(before!=after));arr[after==255]=0;new=(before!=after)&(after!=255);arr[new]=[99,92,76,255];sc=after==250;scarcount+=int(sc.sum());arr[sc,:3]=(arr[sc,:3].astype(float)*np.array([.70,.50,.44])).astype(np.uint8);sheet.paste(Image.fromarray(arr),(j%4*W,j//4*H))
  if i==26:Image.fromarray(arr).save(d/'preview.png')
 b=io.BytesIO();sheet.save(b,'WEBP',lossless=True,method=2,exact=True);pages.append('data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())
(d/'render.json').write_text(json.dumps({**{k:v for k,v in F.items() if k!='pages'},'pages':pages},separators=(',',':')));print('damage changed pixels',changed,'visible charred surfaces',scarcount,flush=True)
