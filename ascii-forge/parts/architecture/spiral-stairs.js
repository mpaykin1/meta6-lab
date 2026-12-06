// Forge: internal spiral stairs. Y-up; all geometry is solid and opaque.
export const variants=Object.freeze(['gothic','baroque','elven','iron','timber']);
export function createSpiralStairs(THREE,options={}){
  const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
  let seed=(options.seed??1)>>>0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rand()*variants.length)];
  const radius=clamp(options.radius,1.65,1.2,3.6);
  const height=clamp(options.height,3.2,2.6,6);
  const count=Math.ceil(height/.19),rise=height/count;
  const core=radius*.16,inner=core*.94;
  const turns=Math.min(1.4,height/2.5),angle=turns*Math.PI*2/count;
  const dir=options.clockwise===false?-1:1;
  const timber=variant==='timber',iron=variant==='iron',elven=variant==='elven',baroque=variant==='baroque';
  const color=new THREE.Color(options.color??(timber?0x805c3d:iron?0x555f68:elven?0xadb79f:0x8a8177));
  const stone=new THREE.MeshStandardMaterial({color,roughness:timber?.85:.92,metalness:iron?.5:0});
  const trim=new THREE.MeshStandardMaterial({color:color.clone().multiplyScalar(1.23),roughness:.76,metalness:iron?.6:0});
  const root=new THREE.Group();root.name='forge-spiral-stairs-'+variant;
  const add=(g,m,name)=>{const o=new THREE.Mesh(g,m);o.name=name;root.add(o);return o;};
  const polar=(r,a,y)=>new THREE.Vector3(r*Math.cos(a),y,r*Math.sin(a));
  // One beveled annular tread geometry, reused by GPU instancing.
  const s=new THREE.Shape(),half=angle*.5+.018,segments=10;
  for(let j=0;j<=segments;j++){
    const a=-half+2*half*j/segments;
    const x=radius*Math.cos(a),z=-radius*Math.sin(a);
    if(j===0)s.moveTo(x,z);else s.lineTo(x,z);
  }
  for(let j=segments;j>=0;j--){
    const a=-half+2*half*j/segments;
    s.lineTo(inner*Math.cos(a),-inner*Math.sin(a));
  }
  s.closePath();
  const thickness=iron?.075:rise*.76;
  const geo=new THREE.ExtrudeGeometry(s,{depth:thickness,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1,curveSegments:6});
  geo.rotateX(-Math.PI/2);
  const treads=new THREE.InstancedMesh(geo,stone,count);
  treads.name='load-bearing-helical-treads';
  const dummy=new THREE.Object3D();
  const aAt=i=>dir*(i+.5)*angle;
  for(let i=0;i<count;i++){
    dummy.position.set(0,(i+1)*rise-thickness,0);
    dummy.rotation.set(0,-aAt(i),0);dummy.updateMatrix();
    treads.setMatrixAt(i,dummy.matrix);
    treads.setColorAt(i,new THREE.Color().setScalar(.91+rand()*.09));
  }
  treads.instanceMatrix.needsUpdate=true;treads.instanceColor.needsUpdate=true;
  treads.computeBoundingSphere();root.add(treads);
  // Load-bearing newel with carved base, shaft and capital; overlaps inner treads.
  const profile=[[0,core*1.36],[.05,core*1.36],[.10,core*1.15],[.18,core],[height-.14,core],[height-.07,core*1.17],[height+.04,core*1.17],[height+.09,core*.83]];
  add(new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),24),stone,'carved-newel');
  const railR=radius-.075,railH=clamp(options.railHeight,.94,.82,1.15);
  // Rail is a continuous helix, including the entry and exit.
  const samples=[];
  for(let j=0;j<=count*5;j++){
    const u=j/(count*5);
    samples.push(polar(railR,dir*u*count*angle,rise+u*(height-rise)+railH));
  }
  const tube=(points,r,name,seg)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),seg,r,8,false),trim,name);
  tube(samples,timber?.052:.039,'continuous-handrail',count*5);
  const pr=iron?.023:.037;
  const lathe=baroque?[[0,1.6],[.10,1.6],[.22,.65],[.48,1.45],[.72,.65],[.91,1.2],[1,1.2]]:[[0,1.2],[.09,1.2],[.21,.8],[.76,.8],[.92,1.15],[1,1.15]];
  const balusterGeo=new THREE.LatheGeometry(lathe.map(([y,r])=>new THREE.Vector2(r*pr,y*railH)),8);
  const posts=new THREE.InstancedMesh(balusterGeo,trim,count);
  posts.name='anchored-balusters';
  for(let i=0;i<count;i++){
    dummy.position.copy(polar(railR,aAt(i),(i+1)*rise-.006));dummy.rotation.set(0,0,0);
    dummy.scale.set(1,1,1);dummy.updateMatrix();posts.setMatrixAt(i,dummy.matrix);
  }
  posts.instanceMatrix.needsUpdate=true;posts.computeBoundingSphere();root.add(posts);
  // Repeated tracery follows the pitch, joined into one uninterrupted 3D tube.
  if(!iron&&!timber){
    const ornamental=[];
    for(let i=0;i<=(count-1)*8;i++){
      const u=i/8,a=aAt(u),phase=u-Math.floor(u);
      const y=(u+1)*rise+.12+(elven?.50:baroque?.38:.59)*Math.pow(Math.sin(Math.PI*phase),elven?1.6:.8);
      ornamental.push(polar(railR,a,y));
    }
    tube(ornamental,elven?.025:.021,'pitched-open-tracery',(count-1)*8);
  }else{
    tube(samples.map(p=>new THREE.Vector3(p.x,p.y-railH*.55,p.z)),iron?.016:.028,'intermediate-rail',count*5);
  }
  const socket=(a,y)=>({position:[railR*.61*Math.cos(a),y,railR*.61*Math.sin(a)],normal:[0,1,0],width:radius-core,heading:[-dir*Math.sin(a),0,dir*Math.cos(a)]});
  const sockets={base:{position:[0,0,0],normal:[0,-1,0]},entry:socket(0,0),exit:socket(dir*angle*count,height)};
  root.userData.forgePart={id:'arch-spiral-stairs',variant,sockets};
  return {object:root,sockets,variant};
}
