from pathlib import Path
import json,base64,io,math
import numpy as np,trimesh
from PIL import Image
from numba import njit
from skimage.measure import marching_cubes
P=Path('/tmp/n16');SRC=Path('/tmp/n15');O=json.loads((SRC/'old.json').read_text());M=O['M'];S=192;atlas=np.array(Image.open(io.BytesIO(base64.b64decode(M['atlas'].split(',')[1]))).convert('RGBA'));tex=np.stack([atlas[i//8*S:(i//8+1)*S,i%8*S:(i%8+1)*S] for i in range(48)]);ys=np.array(M['sliceY']);dy=float(ys[1]-ys[0]);v=(np.arange(S)+.5-S/2)*4.2/S;X,Z=np.meshgrid(v,v);R=np.hypot(X,Z);a=np.arctan2(Z,X);angle=np.arctan2(np.sin(a-.88),np.cos(a-.88));bite=(abs(angle)<.19)&(R>1.56+.13*np.cos(angle*22));mask=(tex[:,:,:,3]>127)&bite[None,:,:];ii=np.argwhere(mask);lo=ii.min(0);hi=ii.max(0);mid=(lo+hi)/2;center=np.array([v[0]+mid[2]*4.2/S,ys[0]+mid[0]*dy,v[0]+mid[1]*4.2/S]);d=P/'assets'/'UFO-01-rim-fragment';d.mkdir(exist_ok=True)
# Split same occupied volume into shell lip and core; disjoint voxel masks.
lip=mask&(R>1.91)[None,:,:];core=mask&~lip
meshes=[];tri=[];colors=[]
for vol,c in [(core,[157,144,116,255]),(lip,[220,209,179,255])]:
 verts,faces,_,_=marching_cubes(np.pad(vol,1).astype(np.uint8),.5,spacing=(dy,4.2/S,4.2/S));verts-=np.array([dy,4.2/S,4.2/S]);verts=verts[:,[2,0,1]]+np.array([v[0],ys[0],v[0]])-center;mesh=trimesh.Trimesh(verts,faces[:,::-1],process=False);mesh.visual.vertex_colors=c;meshes.append(mesh);q=mesh.vertices[mesh.faces];tri.extend(q);colors.extend([c[:3]]*len(q))
(d/'detail.glb').write_bytes(meshes[1].export(file_type='glb'));scene=trimesh.Scene();scene.add_geometry(meshes[0],node_name='core');scene.add_geometry(meshes[1],node_name='lip');(d/'full.glb').write_bytes(scene.export(file_type='glb'));bounds=scene.bounds;sheet=Image.new('RGBA',(192*8,192*6));tx=tex.copy();tx[~core]=0
for j in range(48):sheet.paste(Image.fromarray(tx[j]),(j%8*S,j//8*S))
sheet.save(d/'stack.png');(d/'stack.json').write_text(json.dumps({'slice_count':48,'centers':(ys-center[1]).tolist(),'grid':[S,S],'pivot':center.tolist(),'bounds':bounds.tolist(),'size':4.2,'grid_origin':[-2.1-center[0],-2.1-center[2]],'source':'exact occupied original UFO-01 rim voxels removed by damaged variant, outer lip assigned to detail only','removed_voxels':int(mask.sum())}));code=(SRC/'build.py').read_text();exec(code[code.index('@njit(cache=True)'):code.index('def render(m,')].replace('@njit(cache=True)','@njit(cache=False)'));tri=np.array(tri);colors=np.array(colors,np.uint8);W=H=112;scale=100;origin=[W/2,H/2];pages=[]
for i in range(24):
 a=math.tau*i/24;ca,sa=math.cos(a),math.sin(a);B=np.array([[ca,-sa,0],[sa,ca,0],[0,0,1.]])@np.array([[.97,0,-.24],[0,1,0],[.24,0,.97]]);q=tri@B.T;q[:,:,1]*=-1;q[:,:,:2]=q[:,:,:2]*scale+origin;im=np.zeros((H,W,4),np.uint8);depth=np.full((H,W),1e10);raster(im,depth,q,colors);pic=Image.fromarray(im)
 if i%8==0:sh=Image.new('RGBA',(W*4,H*2))
 sh.paste(pic,(i%4*W,i%8//4*H))
 if i%8==7:pages.append(uri(sh))
 if i==3:pic.save(d/'preview.png')
(d/'render.json').write_text(json.dumps({'bounds':bounds.tolist(),'spin':{'n':24,'fps':20,'w':W,'h':H,'scale':scale,'origin':origin,'pages':pages},'source_offset':center.tolist()},separators=(',',':')));print('fragment',int(mask.sum()),len(tri),'triangles 24 frames',flush=True)
