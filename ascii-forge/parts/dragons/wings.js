// GPU-rendered articulated dragon wings. +Y up, +Z forward.
export const variants=Object.freeze(['membrane','tattered','feathered']);
export function createDragonWings(THREE,options={}){
 let seed=(options.seed??1)>>>0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rand()*3)];
 const size=Number.isFinite(options.size)?Math.max(.25,Math.min(4,options.size)):1;
 const object=new THREE.Group(), resources=[], wings=[];
 const boneMat=new THREE.MeshStandardMaterial({color:options.color??0x68594a,roughness:.85});
 const skinMat=new THREE.MeshStandardMaterial({color:options.color??0x88735e,roughness:.9,side:THREE.DoubleSide});
 resources.push(boneMat,skinMat);
 function mesh(g,m,parent){resources.push(g);const o=new THREE.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 for(const side of [-1,1]){
  const pivot=new THREE.Group();pivot.position.set(side*.35,0,0);object.add(pivot);
  const wing=new THREE.Group();wing.scale.x=side;pivot.add(wing);
  const wrist=V(1.15,.52,.42), root=V(0,0,0);
  const tips=[V(2.75,.36,.65),V(2.48,.03,-.35),V(1.95,-.12,-1.05),V(1.15,-.2,-1.38),V(.25,-.12,-.9)];
  function rib(a,b,r){
   const mid=a.clone().lerp(b,.5);mid.y+=.13;
   const curve=new THREE.CatmullRomCurve3([a,mid,b]);
   const g=new THREE.TubeGeometry(curve,12,r,7,false);
   const p=g.attributes.position;
   for(let i=0;i<p.count;i++){const t=Math.floor(i/8)/12,c=curve.getPointAt(t),v=V(p.getX(i),p.getY(i),p.getZ(i)).sub(c).multiplyScalar(1-.72*t).add(c);p.setXYZ(i,v.x,v.y,v.z);}
   g.computeVertexNormals();mesh(g,boneMat,wing);
  }
  rib(root,wrist,.095);tips.forEach(t=>rib(wrist,t,.045));
  for(let k=0;k<tips.length-1;k++){
   const a=tips[k],b=tips[k+1],p=[],idx=[],N=12,M=10;
   for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
    const u=i/N,v=j/M,edge=a.clone().lerp(b,v);
    const scallop=Math.sin(Math.PI*v)*(variant==='tattered'?.36:.18);
    edge.lerp(wrist,scallop);
    const q=wrist.clone().lerp(edge,u);q.y+=.12*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
    p.push(q.x,q.y,q.z);
    if(i<N&&j<M&&!(variant==='tattered'&&i>8&&j>3&&j<7&&k%2===0)){const n=i*(M+1)+j;idx.push(n,n+1,n+M+1,n+1,n+M+2,n+M+1);}
   }
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();mesh(g,skinMat,wing);
  }
  if(variant==='feathered')for(let k=0;k<tips.length;k++)for(let j=0;j<5;j++){
   const a=wrist.clone().lerp(tips[k],.2+j*.13),len=.65+rand()*.22;
   const shape=new THREE.Shape();shape.moveTo(0,0);shape.quadraticCurveTo(.18,-len*.35,.035,-len);shape.quadraticCurveTo(-.15,-len*.45,0,0);
   const g=new THREE.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:false,curveSegments:6});
   const f=mesh(g,skinMat,wing);f.position.copy(a);f.rotation.x=Math.PI/2;f.rotation.z=-.35+k*.12;
  }
  wings.push({pivot,side});
 }
 object.scale.setScalar(size);
 const sockets={body:{position:[0,0,0],normal:[0,-1,0]}};
 object.userData.forgePart={id:'dragon-wings',variant,sockets};
 function update(time=0){if(!Number.isFinite(time))time=0;for(const {pivot,side} of wings){pivot.rotation.z=side*(.18+.42*Math.sin(time*2.2+side*.07));pivot.rotation.y=side*.12*Math.sin(time*2.2-.45);}}
 update();
 return {object,sockets,variant,update,dispose(){for(const r of resources)r.dispose();}};
}
export const dragonWingsPart=Object.freeze({variants,create:createDragonWings});
