// Sculpted, GPU-skinned tail. +Y up, +Z forward, root at the torso socket.
// Local ring at z=0 stays fixed; the wave travels down the articulated chain.
export const variants=Object.freeze(['long','short','spiked','club','fin']);
const profiles={
 long:{length:3.8,radius:.23,bend:.17,color:0x586b5d},
 short:{length:1.95,radius:.29,bend:.12,color:0x69584e},
 spiked:{length:3.2,radius:.25,bend:.15,color:0x4e5968},
 club:{length:2.8,radius:.27,bend:.12,color:0x706253},
 fin:{length:3.5,radius:.22,bend:.19,color:0x47736b}
};
const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
const bump=(x,c,w)=>Math.exp(-Math.pow((x-c)/w,2));
export function createDragonTail(THREE,options={}){
 let seed=(options.seed??1)>>>0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rand()*variants.length)];
 const p=profiles[variant],size=clamp(options.size,1,.25,4);
 const L=p.length*size*clamp(options.length,1,.7,1.4);
 const R=p.radius*size*clamp(options.thickness,1,.65,1.4);
 const phase=rand()*Math.PI*2,wear=clamp(options.wear,.25,0,1);
 const object=new THREE.Group();object.name='forge-dragon-tail-'+variant;
 const N=72,M=32,B=12,positions=[],colors=[],indices=[],skinIndices=[],skinWeights=[];
 const base=new THREE.Color(options.color??p.color),belly=base.clone().lerp(new THREE.Color(0xb4a08a),.34),dark=base.clone().multiplyScalar(.65),col=new THREE.Color();
 function weights(t){
   const f=Math.min(B,t*B),j=Math.min(B-1,Math.floor(f)),u=f-j;
   skinIndices.push(j,j+1,0,0);skinWeights.push(1-u,u,0,0);
 }
 function surface(t,a){
   // Continuous taper and a finite rounded terminal cap; no disconnected spikes.
   const envelope=Math.sin(Math.PI*t)**2;
   const taper=Math.pow(1-t,.72)*.97+.03;
   const club=variant==='club'?.69*bump(t,.86,.095):0;
   const r=R*(taper+club);
   const top=Math.max(0,Math.sin(a));
   const side=Math.abs(Math.cos(a));
   const scales=1+envelope*(.022+wear*.013)*Math.cos(14*a+Math.sin(t*22))*Math.cos(t*98+a*3);
   const crest=variant==='spiked'?R*1.05*envelope*Math.pow(top,13)*Math.pow(Math.max(0,Math.cos(t*52)),7):0;
   const fin=variant==='fin'?R*1.65*bump(t,.76,.17)*Math.pow(top,9):0;
   const armor=variant==='club'?R*.12*bump(t,.86,.11)*Math.pow(Math.max(0,Math.cos(a*8+t*22)),3):0;
   return [(r*scales+armor)*Math.cos(a),(r*scales+armor)*Math.sin(a)*1.12+crest+fin+R*.48*Math.sin(Math.PI*t)**2,-L*t];
 }
 for(let i=0;i<=N;i++){
   const t=i/N;
   for(let j=0;j<M;j++){
     const a=j*2*Math.PI/M;
     positions.push(...surface(t,a));weights(t);
     col.copy(base).lerp(belly,Math.max(0,-Math.sin(a))**2*.68).lerp(dark,Math.max(0,Math.sin(a))**8*.42);
     col.multiplyScalar(1+.055*Math.sin(t*81+a*11+phase)*Math.sin(Math.PI*t));
     colors.push(col.r,col.g,col.b);
   }
 }
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){
   const a=i*M+j,b=i*M+(j+1)%M,c=b+M,d=a+M;
   indices.push(a,d,b,b,d,c);
 }
 for(const i of [0,N]){
   const k=positions.length/3,t=i/N;
   positions.push(0,0,-L*t);colors.push(base.r,base.g,base.b);weights(t);
   for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M;indices.push(...(i===0?[k,a,b]:[k,b,a]));}
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinIndices,4));
 g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(skinWeights,4));
 g.setIndex(indices);g.computeVertexNormals();
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.87});
 const mesh=new THREE.SkinnedMesh(g,mat);
 const bones=[];
 for(let j=0;j<=B;j++){
   const bone=new THREE.Bone();bone.name='tail-'+j;
   if(j===0)mesh.add(bone);else{bone.position.z=-L/B;bones[j-1].add(bone);}
   bones.push(bone);
 }
 mesh.updateMatrixWorld(true);const skeleton=new THREE.Skeleton(bones);mesh.bind(skeleton);
 // Bounds depend on animation; disable stale rest-pose culling for this small asset.
 mesh.frustumCulled=false;mesh.userData.asciiMaterial='scale';object.add(mesh);
 const sockets={body:{position:[0,0,0],normal:[0,0,1],type:'dragon-tail'}};
 object.userData.forgePart={id:'dragon-tail',variant,sockets};
 function update(time=0){
   const t=Number.isFinite(time)?time:0;
   for(let j=1;j<=B;j++){
     const u=j/B,amp=p.bend*(.22+.78*u);
     bones[j].rotation.set(amp*.35*Math.sin(t*1.5-u*4.8+phase+.9),amp*Math.sin(t*2.0-u*5.6+phase),0);
   }
 }
 function dispose(){object.removeFromParent();skeleton.dispose();g.dispose();mat.dispose();}
 update(0);
 return {object,sockets,variant,update,dispose};
}
export const dragonTailPart=Object.freeze({variants,create:createDragonTail});
