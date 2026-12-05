// Surface-bound dragon covering. Requires the actual lofted torso mesh, not a proxy.
// Host renders the resulting meshes through its existing GPU Real ASCII pass.
export const variants=Object.freeze(['scales','plates','feathers','bark','crystals']);
const styles={
 scales:{rows:27,around:22,du:.90,dv:.87,h:.032,color:0x566c5b,outline:[[-.52,0],[-.26,-.5],[.17,-.45],[.59,0],[.17,.45],[-.26,.5]]},
 plates:{rows:15,around:12,du:.91,dv:.88,h:.071,color:0x65717a,outline:[[-.5,-.31],[-.24,-.5],[.29,-.44],[.55,0],[.29,.44],[-.24,.5],[-.5,.31]]},
 feathers:{rows:21,around:20,du:1.32,dv:.74,h:.045,color:0x776c58,outline:[[-.62,0],[-.28,-.39],[.18,-.38],[.73,0],[.18,.38],[-.28,.39]]},
 bark:{rows:18,around:17,du:1.12,dv:.78,h:.065,color:0x655744,outline:[[-.6,-.12],[-.39,-.45],[.17,-.33],[.56,-.12],[.38,.29],[-.17,.43]]},
 crystals:{rows:16,around:13,du:.72,dv:.70,h:.14,color:0x648a91,outline:[[-.48,0],[-.24,-.45],[.24,-.38],[.5,0],[.24,.38],[-.24,.45]]}
};
export function createDragonCover(THREE, options={}){
 const body=options.bodyMesh;
 const radial=options.radial??48, axial=options.axial??64;
 const base=body?.geometry?.getAttribute('position');
 const morphs=body?.geometry?.morphAttributes?.position??[];
 if(!body?.isMesh||!base||!Number.isInteger(radial)||!Number.isInteger(axial)||radial<8||axial<8||base.count<(axial+1)*radial||body.geometry.morphTargetsRelative)
   throw new Error('dragon-cover requires a compatible absolute-morph torso loft mesh');
 let seed=(options.seed??1)>>>0;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const clamp=(x,d,a,b)=>Number.isFinite(x)?Math.max(a,Math.min(b,x)):d;
 const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rnd()*variants.length)];
 const p=styles[variant], density=clamp(options.density,1,.5,1.3),wear=clamp(options.wear,.25,0,1);
 const rows=Math.round(p.rows*density), around=Math.round(p.around*density);
 const root=new THREE.Group();root.name='forge-dragon-cover-'+variant;
 const pos=[], colors=[], idx=[], targets=morphs.map(()=>[]);
 const scale=clamp(options.relief,1,.3,1.8);
 const ext=body.geometry.boundingBox??(body.geometry.computeBoundingBox(),body.geometry.boundingBox);
 const unit=Math.max(.01,Math.min(ext.max.x-ext.min.x,ext.max.y-ext.min.y)*.5);
 const tint=new THREE.Color(options.color??p.color), col=new THREE.Color();
 const wrap=j=>((j%radial)+radial)%radial;
 function sample(attr,u,v){
   const t=Math.max(0,Math.min(1,u))*axial,i=Math.min(axial-1,Math.floor(t)),s=t-i;
   const a=v*radial,j=Math.floor(a),f=a-j;
   const k0=i*radial+wrap(j),k1=i*radial+wrap(j+1),k2=k0+radial,k3=k1+radial;
   const out=new THREE.Vector3().fromBufferAttribute(attr,k0).lerp(new THREE.Vector3().fromBufferAttribute(attr,k1),f);
   return out.lerp(new THREE.Vector3().fromBufferAttribute(attr,k2).lerp(new THREE.Vector3().fromBufferAttribute(attr,k3),f),s);
 }
 function lifted(attr,u,v,h){
   const pt=sample(attr,u,v),a=sample(attr,u,v+.002).sub(sample(attr,u,v-.002)),b=sample(attr,u+.002,v).sub(sample(attr,u-.002,v));
   return pt.addScaledVector(a.cross(b).normalize(),h);
 }
 function vertex(u,v,h,shade){
   const k=pos.length/3;
   pos.push(...lifted(base,u,v,h).toArray());
   morphs.forEach((m,i)=>targets[i].push(...lifted(m,u,v,h).toArray()));
   col.copy(tint).multiplyScalar(shade);colors.push(col.r,col.g,col.b);
   return k;
 }
 // Every tile is a closed faceted shell rooted on the actual curved body.
 // Staggered rows, restrained colour variation, and distinct relief silhouettes.
 for(let i=0;i<rows;i++){
   const u=.075+.85*(i+.5)/rows;
   for(let j=0;j<around;j++){
     const v=(j+.5*(i%2))/around;
     if(Math.sin(v*Math.PI*2)<-.75)continue; // leave flexible belly exposed
     const jitter=.90+.16*rnd(),du=.85/rows*p.du*jitter,dv=p.dv/around*jitter;
     const height=p.h*unit*scale*(.8+.38*rnd())*(1-.28*wear*rnd());
     const shade=.87+.24*rnd(), rim=[],foot=[];
     const outline=p.outline;
     for(const [x,y] of outline){
       foot.push(vertex(u+x*du,v+y*dv,-.008*unit,shade*.68));
       rim.push(vertex(u+x*du*.92,v+y*dv*.92,height*.24,shade*.84));
     }
     const peak=vertex(u+(variant==='feathers'?-.18:.08)*du,v,height,shade*1.16);
     const bottom=vertex(u,v,-.012*unit,shade*.65);
     for(let k=0;k<outline.length;k++){
       const n=(k+1)%outline.length;
       // (u,v) winding faces inward; reverse the exposed ridge triangles.
       idx.push(peak,rim[n],rim[k],bottom,foot[k],foot[n]);
       idx.push(foot[k],rim[k],rim[n],foot[k],rim[n],foot[n]);
     }
   }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geo.setIndex(idx);geo.computeVertexNormals();
 if(targets.length)geo.morphAttributes.position=targets.map(a=>new THREE.Float32BufferAttribute(a,3));
 geo.computeBoundingSphere();
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:variant==='crystals'?.39:.86,metalness:variant==='plates'?.27:0});
 const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.userData.asciiMaterial=variant==='crystals'?'crystal':variant==='plates'?'metal':'scale';
 root.add(mesh);body.add(root);
 const sockets={surface:{position:[0,0,0],normal:[0,1,0],type:'dragon-body-surface'}};
 root.userData.forgePart={id:'dragon-cover',variant,sockets};
 // Exact parent morph weights: no independent skin motion or slipping on breaths.
 function update(){
   if(mesh.morphTargetInfluences)for(let i=0;i<mesh.morphTargetInfluences.length;i++)
     mesh.morphTargetInfluences[i]=body.morphTargetInfluences?.[i]??0;
 }
 function dispose(){root.removeFromParent();geo.dispose();mat.dispose();}
 update();
 return {object:root,sockets,variant,update,dispose};
}
