// ASCII Forge: roofed gallery, Y up, longitudinal X, floor at Y=0.
// Geometry is created once; batches retain solid depth and shared material.
export const variants=Object.freeze(['gothic','romanesque','elven','timber','ruined']);
export function createGallery(THREE,options={}){
 const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
 let seed=(options.seed??1)>>>0;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(random()*variants.length)];
 const n=Math.round(clamp(options.bays,3,2,6)),span=clamp(options.span,1.65,1.25,2.6),width=clamp(options.width,1.8,1.35,3.2);
 const spring=clamp(options.height,1.9,1.6,3.2),length=n*span,half=span*.40;
 const gothic=variant==='gothic'||variant==='elven'||variant==='ruined',wood=variant==='timber',ruin=variant==='ruined';
 const rise=half*(gothic?1.35:1),top=spring+rise,thick=Math.min(.16,span*.10);
 const root=new THREE.Group();root.name='forge-gallery-'+variant;
 const base=new THREE.Color(options.color??(wood?0x76543b:variant==='elven'?0x9caaa0:0x817c79));
 const mats=[new THREE.MeshStandardMaterial({color:base,roughness:.91}),new THREE.MeshStandardMaterial({color:base.clone().multiplyScalar(1.18),roughness:.87}),new THREE.MeshStandardMaterial({color:wood?0x44352d:0x464d54,roughness:.87})];
 const batches=[[],[],[]];
 function add(g,i,x=0,y=0,z=0,rx=0,ry=0){
  g.rotateX(rx);g.rotateY(ry);g.translate(x,y,z);
  const non=g.index?g.toNonIndexed():g;
  if(non!==g)g.dispose();
  batches[i].push(non);
 }
 function extrude(s,d){return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:1,curveSegments:8});}
 function slab(l,w,h,y,i){
  const a=l/2,b=w/2,k=.08,s=new THREE.Shape();
  s.moveTo(-a+k,-b);s.lineTo(a-k,-b);s.lineTo(a,-b+k);s.lineTo(a,b-k);s.lineTo(a-k,b);s.lineTo(-a+k,b);s.lineTo(-a,b-k);s.lineTo(-a,-b+k);s.closePath();
  add(extrude(s,h),i,0,y,0,-Math.PI/2);
 }
 slab(length+.22,width+.29,.18,-.18,0);
 slab(length+.32,width+.39,.07,-.25,1);
 // Turned, load-bearing piers; foot at floor, capital at spring line.
 const profile=[[0,.15],[.055,.15],[.09,.11],[.15,.09],[.24,.075],[.78,.075],[.84,.10],[.9,.105],[.95,.15],[1,.15]];
 for(const side of [-1,1])for(let j=0;j<=n;j++){
  const x=-length/2+j*span,z=side*width*.5;
  add(new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r*(wood?.88:1),y*spring)),wood?8:12),0,x,0,z);
  if(gothic)for(const dx of [-.075,.075]){
   const p=[[0,.032],[.10,.045],[.88,.045],[1,.065]];
   add(new THREE.LatheGeometry(p.map(([y,r])=>new THREE.Vector2(r,y*spring)),8),1,x+dx,0,z);
  }
 }
 // Each arch is a closed extruded voussoir ring; no flat billboard.
 function curve(t,r,h){const a=Math.PI*t;return [r*Math.cos(a),spring+h*Math.pow(Math.sin(a),gothic?.74:1)];}
 for(const side of [-1,1])for(let j=0;j<n;j++){
  const x=-length/2+(j+.5)*span,z=side*width*.5;
  const segments=12;
  for(let k=0;k<segments;k++){
   if(ruin&&j===n-1&&side===1&&k>=4&&k<=6)continue;
   const a=k/segments+.003,b=(k+1)/segments-.003,s=new THREE.Shape();
   for(let q=0;q<=3;q++){const p=curve(a+(b-a)*q/3,half+thick,rise+thick);q?s.lineTo(...p):s.moveTo(...p);}
   for(let q=3;q>=0;q--)s.lineTo(...curve(a+(b-a)*q/3,half,rise));
   s.closePath();add(extrude(s,.19),k%3===1?1:0,x,0,z-.095);
  }
 }
 // Roof bays: two joined sloping solid panels, with eave and raised spine.
 function roofSection(){
  const b=width*.5+.23,h=wood?.40:variant==='elven'?.68:.46,s=new THREE.Shape();
  s.moveTo(-b,0);s.lineTo(0,h);s.lineTo(b,0);s.lineTo(b,-.085);s.lineTo(0,h-.085);s.lineTo(-b,-.085);s.closePath();return s;
 }
 for(let j=0;j<n;j++){
  if(ruin&&j===n-1)continue;
  // XY shape maps horizontal coordinate to Z; extrusion runs along X.
  add(extrude(roofSection(),span+.025),2,-length/2+j*span,top+thick+.04,0,0,Math.PI/2);
 }
 for(const side of [-1,1]){
  const z=side*width*.5;
  const s=new THREE.Shape();s.moveTo(-.12,-.08);s.lineTo(.12,-.08);s.lineTo(.15,.025);s.lineTo(.09,.09);s.lineTo(-.09,.09);s.lineTo(-.15,.025);s.closePath();
  add(extrude(s,ruin?length-span:length),1,-length/2,top+thick,z,0,Math.PI/2);
 }
 // Batch non-indexed geometry by material without per-frame allocations.
 for(let i=0;i<batches.length;i++){
  const list=batches[i];if(!list.length)continue;
  const count=list.reduce((a,g)=>a+g.attributes.position.count,0);
  const p=new Float32Array(count*3),normal=new Float32Array(count*3),uv=new Float32Array(count*2);
  let off=0;
  for(const g of list){const c=g.attributes.position.count;p.set(g.attributes.position.array,off*3);normal.set(g.attributes.normal.array,off*3);if(g.attributes.uv)uv.set(g.attributes.uv.array,off*2);off+=c;g.dispose();}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(normal,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();
  const mesh=new THREE.Mesh(g,mats[i]);mesh.name=['gallery-masonry','gallery-carving','gallery-roof'][i];mesh.userData.asciiMaterial=wood?'wood':'stone';root.add(mesh);
 }
 const sockets={left:{position:[-length/2,0,0],normal:[-1,0,0],width},right:{position:[length/2,0,0],normal:[1,0,0],width},foundation:{position:[0,-.25,0],normal:[0,-1,0]},roof:{position:[0,top+thick,0],normal:[0,1,0]}};
 root.userData.forgePart={id:'arch-gallery',variant,sockets};
 return {object:root,sockets,variant};
}
