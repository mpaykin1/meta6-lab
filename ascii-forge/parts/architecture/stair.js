// Internal tower spiral stairs. Y up; positive angle turns towards +Z.
// Separate from exterior stair flights. Real ASCII rendering belongs to the caller.
export const variants=Object.freeze(['gothic','elven','timber','iron','stone']);
export function createStair(THREE,options={}){
  const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
  let seed=(options.seed??1)>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(random()*variants.length)];
  const radius=clamp(options.radius,1.65,1.25,3.4);
  const turns=Math.round(clamp(options.turns,2,1,4));
  const perTurn=Math.round(clamp(options.stepsPerTurn,16,14,22));
  const rise=clamp(options.rise,.19,.16,.23);
  const count=turns*perTurn,delta=Math.PI*2/perTurn;
  const direction=options.clockwise===false?-1:1;
  const inner=radius*.19,thickness=rise*.65;
  const guard=clamp(options.railHeight,.95,.85,1.15);
  const palette={gothic:[0x77736d,0x9a8870],elven:[0xaba99b,0x65877c],timber:[0x73533c,0x9e7954],iron:[0x505a60,0x9b7652],stone:[0x88857e,0x9d9990]};
  const [base,accent]=palette[variant];
  const root=new THREE.Group();root.name='forge-tower-stair-'+variant;
  const treadMat=new THREE.MeshStandardMaterial({color:options.color??base,roughness:.88,metalness:variant==='iron'?.55:0});
  const railMat=new THREE.MeshStandardMaterial({color:accent,roughness:.68,metalness:variant==='iron'?.72:.12});
  const coreMat=treadMat;
  const wear=clamp(options.wear,.16,0,.35);
  const polar=(r,a,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
  const stepAngle=i=>direction*i*delta;
  const pathRadius=(inner+radius)*.5;
  // Closed annular-sector tread, not a rectangular proxy. Radial seams follow the spiral.
  const s=new THREE.Shape(),edge=delta*.505;
  const p=(r,a)=>[r*Math.cos(a),-r*Math.sin(a)];
  s.moveTo(...p(inner*.91,-edge));
  for(let j=0;j<=8;j++)s.lineTo(...p(radius,-edge+2*edge*j/8));
  for(let j=8;j>=0;j--)s.lineTo(...p(inner*.91,-edge+2*edge*j/8));
  s.closePath();
  const stepGeo=new THREE.ExtrudeGeometry(s,{depth:thickness,bevelEnabled:false,curveSegments:8});
  stepGeo.rotateX(-Math.PI/2);
  stepGeo.translate(0,-thickness,0);
  const tread=new THREE.InstancedMesh(stepGeo,treadMat,count);
  tread.name='solid-wedge-treads';
  const tmp=new THREE.Object3D(),color=new THREE.Color();
  for(let i=0;i<count;i++){
    tmp.position.set(0,i*rise,0);tmp.rotation.set(0,-stepAngle(i),0);tmp.updateMatrix();
    tread.setMatrixAt(i,tmp.matrix);
    color.setRGB(1,1,1).multiplyScalar(1-wear*random());tread.setColorAt(i,color);
  }
  tread.instanceMatrix.needsUpdate=true;tread.instanceColor.needsUpdate=true;tread.computeBoundingSphere();root.add(tread);
  // Turned central load-bearing shaft; stair inner edges seat into it.
  const height=(count-1)*rise;
  const profile=[[-thickness,inner*1.3],[-.02,inner*1.25],[.09,inner],[height-.09,inner],[height,inner*1.12],[height+.10,inner*1.22]];
  const shaft=new THREE.Mesh(new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),20),coreMat);
  shaft.name='turned-central-support';root.add(shaft);
  const railR=radius*.94;
  const postProfile=variant==='gothic'?[[0,.055],[.08,.055],[.15,.031],[.69,.031],[.78,.046],[.86,.032],[1,.042]]:
    variant==='elven'?[[0,.045],[.12,.04],[.46,.022],[.78,.036],[1,.035]]:
    [[0,.046],[.10,.046],[.18,.032],[.85,.032],[1,.046]];
  const postGeo=new THREE.LatheGeometry(postProfile.map(([y,r])=>new THREE.Vector2(r,y*guard)),8);
  const posts=new THREE.InstancedMesh(postGeo,railMat,count);posts.name='turned-guard-balusters';
  for(let i=0;i<count;i++){
    tmp.position.set(...polar(railR,stepAngle(i),i*rise));tmp.rotation.set(0,0,0);tmp.updateMatrix();posts.setMatrixAt(i,tmp.matrix);
  }
  posts.instanceMatrix.needsUpdate=true;posts.computeBoundingSphere();root.add(posts);
  // One continuous true 3D handrail (not per-frame generated geometry).
  const helix=(r,offset)=>{
    const pts=[];for(let i=0;i<=(count-1)*2;i++){const t=i*.5;pts.push(new THREE.Vector3(...polar(r,stepAngle(t),t*rise+offset)));}
    return new THREE.CatmullRomCurve3(pts,false,'centripetal');
  };
  const tube=(r,offset,thick,name)=>{
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(helix(r,offset),count*4,thick,8,false),railMat);
    mesh.name=name;root.add(mesh);
  };
  tube(railR,guard,variant==='timber'?.063:.046,'continuous-helical-handrail');
  tube(railR,guard*.42,.022,'secondary-helical-guard');
  tube(radius*.86,-thickness*.8,.06,'outer-spiral-stringer');
  const tangent=a=>[-direction*Math.sin(a),0,direction*Math.cos(a)];
  const endAngle=stepAngle(count-1);
  const exitNormal=tangent(endAngle),entryNormal=tangent(0).map(v=>-v);
  const sockets={
    bottom:{position:polar(pathRadius,0,0),normal:entryNormal,width:radius-inner},
    top:{position:polar(pathRadius,endAngle,height),normal:exitNormal,width:radius-inner},
    base:{position:[0,-thickness,0],normal:[0,-1,0]},
    shaft:{position:[0,height+.1,0],normal:[0,1,0]}
  };
  // Discrete tread surfaces for collision/assembly; no new gameplay loop.
  const treads=Array.from({length:count},(_,i)=>({angle:stepAngle(i),halfAngle:edge,innerRadius:inner,outerRadius:radius,y:i*rise}));
  root.userData.forgePart={id:'arch-stair',variant,sockets,treads};
  return {object:root,sockets,variant,treads};
}
