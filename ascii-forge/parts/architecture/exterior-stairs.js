// Solid exterior stair part. Y up; ascending +Z; metres.
export const variants=Object.freeze(['ashlar','gothic','timber','elven','weathered']);
export function createExteriorStairs(THREE,opts={}){
 const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
 let state=(opts.seed??1)>>>0;
 const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const variant=variants.includes(opts.variant)?opts.variant:variants[Math.floor(random()*variants.length)];
 const w=clamp(opts.width,1.85,1.2,4),n=Math.round(clamp(opts.steps,14,5,28));
 const r=clamp(opts.rise,.175,.12,.21),d=clamp(opts.tread,.30,.25,.42),h=n*r,L=n*d;
 const lod=Math.round(clamp(opts.lod,0,0,2)),detail=lod===0?10:lod===1?6:4;
 const timber=variant==='timber',elven=variant==='elven',gothic=variant==='gothic',worn=variant==='weathered';
 const root=new THREE.Group();root.name='forge-exterior-stairs-'+variant;
 const color=new THREE.Color(opts.color??(timber?0x806044:elven?0xa5ac91:0x898581));
 const materials=[new THREE.MeshStandardMaterial({color,roughness:.93}),
 new THREE.MeshStandardMaterial({color:color.clone().multiplyScalar(1.14),roughness:.86}),
 new THREE.MeshStandardMaterial({color:color.clone().multiplyScalar(.65),roughness:.98}),
 new THREE.MeshStandardMaterial({color:elven?0x637d64:timber?0x493728:0x41444a,roughness:.79,metalness:gothic?.28:0})];
 // Batch all static geometry by material; no per-frame geometry allocation.
 const bins=materials.map(()=>({p:[],n:[]})),q=new THREE.Quaternion(),scale=new THREE.Vector3(1,1,1);
 const matrix=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3(),v=new THREE.Vector3();
 function emit(g,mat,x=0,y=0,z=0,rotation=0,rx=0){
   q.setFromEuler(new THREE.Euler(rx,rotation,0));matrix.compose(new THREE.Vector3(x,y,z),q,scale);
   normalMatrix.getNormalMatrix(matrix);const a=g.index?g.toNonIndexed():g,pa=a.attributes.position,na=a.attributes.normal,b=bins[mat];
   for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(matrix);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(na,i).applyMatrix3(normalMatrix).normalize();b.n.push(v.x,v.y,v.z);}
   if(a!==g)a.dispose();g.dispose();
 }
 function bevelBlock(width,height,depth,x,y,z,mat,k=.035){
  const a=width/2,b=height/2,c=Math.min(k,a*.3,b*.45),s=new THREE.Shape();
  s.moveTo(-a+c,-b);s.lineTo(a-c,-b);s.lineTo(a,-b+c);s.lineTo(a,b-c);s.lineTo(a-c,b);s.lineTo(-a+c,b);s.lineTo(-a,b-c);s.lineTo(-a,-b+c);s.closePath();
  emit(new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:lod<2,bevelSize:c*.22,bevelThickness:c*.22,bevelSegments:1,curveSegments:1}),mat,x,y,z);
 }
 function tube(points,radius,mat){
   const pts=points.map(p=>new THREE.Vector3(...p));const curve=pts.length===2?new THREE.LineCurve3(...pts):new THREE.CatmullRomCurve3(pts);
   emit(new THREE.TubeGeometry(curve,pts.length===2?1:Math.max(4,(pts.length-1)*detail),radius,detail,false),mat);
 }
 // Load-bearing stepped masonry core, open timber/elven variants have two continuous stringers.
 if(!timber&&!elven){
   const s=new THREE.Shape();s.moveTo(0,-.16);s.lineTo(L,-.16);s.lineTo(L,h-.045);
   for(let i=n-1;i>=0;i--){s.lineTo(i*d,(i+1)*r-.045);if(i)s.lineTo(i*d,i*r-.045);}
   s.closePath();emit(new THREE.ExtrudeGeometry(s,{depth:w-.09,bevelEnabled:false,curveSegments:1}),0,(w-.09)/2,0,0,-Math.PI/2);
 }else{
   for(const side of [-1,1]){
     const x=side*w*.34;
     tube([[x,.025,.02],[x,h-r*.72,L-.03]],timber?.115:.09,2);
     for(let i=3;i<n;i+=4){
       const z=(i+.5)*d,y=(i+1)*r-.12;
       tube([[x,-.08,z],[x,y,z]],.075,0);
       tube([[x,.05,z-d*.8],[x,y*.75,z]],.052,2);
     }
   }
 }
 // Each tread has a distinct shaped nosing. The walking surface remains continuous.
 for(let i=0;i<n;i++){
   const z=i*d,y=(i+1)*r;
   const thickness=timber?.085:.075;
   bevelBlock(w+.045,thickness,d+.012,0,y-thickness/2-.007,z,1,worn?.055:.025);
   if(lod===0&&!timber){
     const x=(random()-.5)*w*.42;
     tube([[x,y+.002,z+.035],[x+.035,y+.002,z+d*.42],[x-.02,y+.002,z+d*.82]],.005,2);
   }
 }
 const railHeight=.89;
 for(const side of [-1,1]){
   const x=side*(w*.5-.085),points=[];
   for(let i=0;i<n;i++)points.push([x,(i+1)*r+railHeight,(i+.5)*d]);
   // Smooth continuous handrail follows climb; straight slope avoids overshoot.
   tube([points[0],points[n-1]],timber?.054:.045,1);
   const pitch=lod===2?4:2;
   const posts=[];for(let i=0;i<n;i+=pitch)posts.push(i);if(posts[posts.length-1]!==n-1)posts.push(n-1);
   for(let j=0;j<posts.length;j++){
     const i=posts[j],z=(i+.5)*d,y=(i+1)*r;
     const profile=[[0,.074],[.09,.074],[.15,.045],[.37,.038],[.58,gothic?.055:.039],[.81,.041],[.94,.065],[1,.046]];
     emit(new THREE.LatheGeometry(profile.map(([t,a])=>new THREE.Vector2(a,t*railHeight)),detail),variant==='ashlar'||worn?1:3,x,y,z);
     if(j+1===posts.length||lod===2)continue;
     const k=posts[j+1],zz=(k+.5)*d,yy=(k+1)*r,mid=(z+zz)/2,my=(y+yy)/2;
     if(gothic||elven){
       tube([[x,y+.12,z],[x,y+.48,z+(zz-z)*.18],[x+(elven?side*.035:0),my+.73,mid],[x,yy+.48,zz-(zz-z)*.18],[x,yy+.12,zz]],.023,3);
       if(elven&&lod===0)tube([[x,my+.18,mid],[x+side*.045,my+.42,mid-.08],[x,my+.63,mid]],.017,3);
     }else if(timber)tube([[x,y+.19,z],[x,yy+.70,zz]],.032,3);
     else tube([[x,y+.28,z],[x,yy+.28,zz]],.045,1);
   }
 }
 const semantic=timber?'wood':'stone';
 for(let i=0;i<bins.length;i++){
   const b=bins[i];if(!b.p.length){materials[i].dispose();continue;}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.computeBoundingSphere();
   const mesh=new THREE.Mesh(g,materials[i]);mesh.userData.asciiMaterial=i===3&&gothic?'metal':semantic;root.add(mesh);
 }
 const sockets={bottom:{position:[0,0,0],normal:[0,0,-1],width:w},top:{position:[0,h,L],normal:[0,0,1],width:w},support:{position:[0,-.16,L*.5],normal:[0,-1,0],width:w}};
 root.userData.forgePart={id:'arch-exterior-stairs',variant,sockets};
 return {object:root,sockets,variant,walking:{width:w-.2,rise:r,tread:d,steps:n,height:h,length:L}};
}
