// Dragon limb part. +Y up, +Z forward. One limb per torso socket.
// Closed skin, GPU skeletal deformation, planted stance and lifted swing.
export const variants=Object.freeze(['taloned','webbed','armored','bony','hoofed']);
const profiles={
 taloned:[.25,.16,.21,0x596b55,3],webbed:[.21,.13,.26,0x43746c,4],
 armored:[.30,.21,.25,0x58616c,3],bony:[.17,.10,.15,0xa29780,3],
 hoofed:[.25,.15,.22,0x716152,2]
};
export function createDragonLeg(THREE,options={}){
 let seed=(options.seed??1)>>>0;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
 const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(random()*variants.length)];
 const [thigh,shin,paw,tint,count]=profiles[variant],size=clamp(options.size,1,.25,4);
 const a=.72*size*clamp(options.length,1,.7,1.4),b=.66*size*clamp(options.length,1,.7,1.4);
 const width=size*clamp(options.thickness,1,.7,1.4),rear=options.rear===true,side=options.side===-1?-1:1;
 const root=new THREE.Group();root.name='forge-dragon-leg-'+variant;
 const skin=new THREE.Color(options.color??tint),dark=skin.clone().multiplyScalar(.64);
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});
 const horn=new THREE.MeshStandardMaterial({color:variant==='hoofed'?0x3d342e:0xb4a68a,roughness:.65});
 const resources=[material,horn],N=48,R=24,P=[],C=[],I=[],SI=[],SW=[];
 const hip=new THREE.Bone(),knee=new THREE.Bone(),ankle=new THREE.Bone();
 knee.position.y=-a;ankle.position.y=-b;hip.add(knee);knee.add(ankle);
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 const rings=[[0,thigh*.83],[.12,thigh],[.32,thigh*.84],[.48,shin*1.2],[.60,shin*.93],[.76,shin*.75],[.90,shin*.84],[1,paw*.70]];
 function radius(t){let i=0;while(i<rings.length-2&&t>rings[i+1][0])i++;let [u,r]=rings[i],[v,s]=rings[i+1];return (r+(s-r)*smooth((t-u)/(v-u)))*width;}
 function weights(y){const k=smooth((y-a+.17*size)/(.34*size)),f=smooth((y-a-b+.14*size)/(.14*size));return [1-k,k*(1-f),k*f,0];}
 for(let i=0;i<=N;i++){
  const t=i/N,y=t*(a+b);
  for(let j=0;j<R;j++){
   const q=j/R*Math.PI*2,pattern=Math.cos(q*12+t*61)*Math.cos(t*75-q*3);
   const r=radius(t)*(1+.035*pattern+(variant==='armored'?.08*Math.pow(Math.max(0,Math.cos(t*49+q*2)),4):0));
   P.push(r*Math.cos(q),-y,r*Math.sin(q)*1.14);
   const col=skin.clone().lerp(dark,.22+.15*Math.cos(q*4+t*29));C.push(col.r,col.g,col.b);
   SI.push(0,1,2,0);SW.push(...weights(y));
   if(i<N){const u=i*R+j,v=i*R+(j+1)%R;I.push(u,v,u+R,v,v+R,u+R);}
  }
 }
 for(const i of [0,N]){
  const n=P.length/3,y=i/N*(a+b);P.push(0,-y,0);C.push(skin.r,skin.g,skin.b);SI.push(0,1,2,0);SW.push(...weights(y));
  for(let j=0;j<R;j++){const u=i*R+j,v=i*R+(j+1)%R;I.push(...(i===0?[n,v,u]:[n,u,v]));}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
 g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(SW,4));g.setIndex(I);g.computeVertexNormals();resources.push(g);
 const limb=new THREE.SkinnedMesh(g,material);limb.add(hip);limb.bind(new THREE.Skeleton([hip,knee,ankle]));limb.frustumCulled=false;limb.castShadow=true;limb.receiveShadow=true;root.add(limb);
 // Sculpted closed tapered volumes around a curved centreline; no placeholder geometry.
 const V=(x,y,z)=>new THREE.Vector3(x*width,y*size,z*size);
 function digit(points,radii,mat,col){
  const curve=new THREE.CatmullRomCurve3(points),p=[],c=[],idx=[],n=18,r=12;
  const frames=curve.computeFrenetFrames(n,false);
  for(let i=0;i<=n;i++){
   const t=i/n,center=curve.getPointAt(t),u=t*(radii.length-1),k=Math.min(radii.length-2,Math.floor(u)),rr=(radii[k]+(radii[k+1]-radii[k])*(u-k))*width;
   for(let j=0;j<r;j++){
    const q=j/r*2*Math.PI,pt=center.clone().addScaledVector(frames.normals[i],rr*Math.cos(q)).addScaledVector(frames.binormals[i],rr*Math.sin(q)*.78);
    p.push(pt.x,pt.y,pt.z);c.push(col.r,col.g,col.b);
    if(i<n){const x=i*r+j,y=i*r+(j+1)%r;idx.push(x,y,x+r,y,y+r,x+r);}
   }
  }
  for(const i of [0,n]){const q=p.length/3,pt=curve.getPointAt(i/n);p.push(pt.x,pt.y,pt.z);c.push(col.r,col.g,col.b);for(let j=0;j<r;j++){const x=i*r+j,y=i*r+(j+1)%r;idx.push(...(i===0?[q,y,x]:[q,x,y]));}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));geo.setIndex(idx);geo.computeVertexNormals();resources.push(geo);
  const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;ankle.add(mesh);
 }
 digit([V(0,.03,-.10),V(0,-.09,.01),V(0,-.12,.17)],[paw*.68,paw,paw*.60],material,skin);
 for(let j=0;j<count;j++){
  const spread=(j-(count-1)/2)*.125,reach=.34+.055*(1-Math.abs(j-(count-1)/2)/count)+random()*.025;
  digit([V(spread*.35,-.11,.07),V(spread,-.14,.23),V(spread*1.18,-.13,reach)],[paw*.44,paw*.35,paw*.25],material,skin);
  if(variant==='hoofed')digit([V(spread*1.18,-.13,reach-.06),V(spread*1.19,-.16,reach+.035),V(spread*1.2,-.19,reach+.07)],[paw*.43,paw*.42,paw*.32],horn,skin);
  else digit([V(spread*1.18,-.13,reach-.025),V(spread*1.22,-.13,reach+.065),V(spread*1.24,-.20,reach+.11)],[paw*.27,paw*.19,.008],horn,skin);
 }
 if(variant==='webbed')for(let j=0;j<count-1;j++){
  const x=(j-(count-1)/2)*.125,y=x+.125;
  digit([V((x+y)*.2,-.13,.10),V((x+y)*.45,-.15,.21),V((x+y)*.54,-.15,.29)],[.042,.079,.037],material,skin);
 }
 const sockets={body:{position:[0,0,0],normal:[0,1,0],type:'dragon-leg'}};
 const phase=Number.isFinite(options.phase)?options.phase:(side===1?Math.PI:0)+(rear?Math.PI:0);
 // Two-link IK keeps ankle at a prescribed point; stance has no vertical bounce.
 function update(time=0,state={}){
  const t=Number.isFinite(time)?time:0;
  const cycle=((t*.72+phase/(Math.PI*2))%1+1)%1;
  const gait=clamp(state.gait,1,0,1),stride=.26*size*gait;
  let z,lift;
  if(cycle<.62){z=stride*(1-2*cycle/.62);lift=0;}
  else {const u=(cycle-.62)/.38;z=stride*(-1+2*smooth(u));lift=.24*size*gait*Math.sin(Math.PI*u)**2;}
  const targetY=-(a+b)*.81+lift,targetZ=z+(rear?-.12:.12)*size;
  const d=Math.min(a+b-.001*size,Math.max(Math.abs(a-b)+.001*size,Math.hypot(targetY,targetZ)));
  const bend=(rear?-1:1)*Math.acos(Math.max(-1,Math.min(1,(d*d-a*a-b*b)/(2*a*b))));
  const theta=Math.atan2(-targetZ,-targetY)-Math.atan2(b*Math.sin(bend),a+b*Math.cos(bend));
  hip.rotation.x=theta;knee.rotation.x=bend;ankle.rotation.x=-theta-bend;
 }
 update(0);
 root.userData.forgePart={id:'dragon-leg',variant,sockets};
 return {object:root,sockets,variant,update,dispose(){root.removeFromParent();limb.skeleton.dispose();for(const r of resources)r.dispose();}};
}
export const dragonLegPart=Object.freeze({variants,create:createDragonLeg});
