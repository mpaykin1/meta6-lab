// ASCII Forge | solid, seeded roof geometry; local +Y up, +Z front.
// Renderer and Real ASCII pass are owned by the caller.
export const variants = Object.freeze(['gothic','mansard','pagoda']);
export function createRoof(THREE, options = {}) {
  const clamp=(v,f,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):f;
  let seed=(options.seed??1)>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(random()*variants.length)];
  const w=clamp(options.width,7,2,18), d=clamp(options.depth,5,2,18);
  const h=clamp(options.height,variant==='gothic'?w*.52:w*.36,.8,12);
  const wear=clamp(options.wear,.25,0,1);
  const root=new THREE.Group();root.name='forge-roof-'+variant;
  const base=options.color??({gothic:0x4b525e,mansard:0x65616e,pagoda:0x78504a}[variant]);
  const mat=(color)=>new THREE.MeshStandardMaterial({color,roughness:.88});
  const roofMat=mat(base), trim=mat(variant==='pagoda'?0x65503f:0x827b70);
  const tileMat=Array.from({length:4},(_,i)=>mat(new THREE.Color(base).multiplyScalar(.89+i*.075)));
  const add=(g,m,name)=>{const mesh=new THREE.Mesh(g,m);mesh.name=name;mesh.userData.asciiMaterial='stone';root.add(mesh);return mesh;};
  const ring=(x,z,y)=>[[-x,y,-z],[x,y,-z],[x,y,z],[-x,y,z]];
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const sample=(lo,hi,i,u,v)=>mix(mix(lo[i],lo[(i+1)%4],u),mix(hi[i],hi[(i+1)%4],u),v);
  const geom=(verts,groups)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));if(groups)groups.forEach((n,i)=>g.addGroup(n.start,n.count,i));g.computeVertexNormals();return g;};
  const tri=(a,b,c,out)=>out.push(...a,...b,...c);
  const quad=(a,b,c,d,out)=>{tri(a,b,c,out);tri(a,c,d,out);};
  // Closed loft: watertight eaves, underside and crest; no transparent roof cards.
  function solid(rings,material,name){
    const v=[];const first=rings[0],last=rings[rings.length-1];
    quad(first[0],first[1],first[2],first[3],v);
    for(let r=0;r<rings.length-1;r++)for(let i=0;i<4;i++){
      const j=(i+1)%4;quad(rings[r][i],rings[r+1][i],rings[r+1][j],rings[r][j],v);
    }
    quad(last[0],last[3],last[2],last[1],v);
    return add(geom(v),material,name);
  }
  function molding(a,b,r,name){
    const points=[new THREE.Vector3(...a),new THREE.Vector3(...b)];
    add(new THREE.TubeGeometry(new THREE.LineCurve3(...points),1,r,7,false),trim,name);
  }
  // Baked per-variant relief batches; separate surface tiles, not a pixel texture.
  const tiles=[[],[],[],[]];
  function shingle(lo,hi,sides,rows){
    for(const i of sides){
      const a=new THREE.Vector3(...lo[i]), b=new THREE.Vector3(...hi[i]), c=new THREE.Vector3(...lo[(i+1)%4]);
      const n=b.sub(a).cross(c.sub(a)).normalize();
      const cols=Math.max(3,Math.min(28,Math.round(Math.hypot(lo[i][0]-lo[(i+1)%4][0],lo[i][2]-lo[(i+1)%4][2])/.48)));
      for(let row=0;row<rows;row++)for(let col=-1;col<cols;col++){
        const shift=row%2?.5:0;
        const u0=Math.max(0,(col+shift+.035)/cols),u1=Math.min(1,(col+shift+.965)/cols);
        if(u1-u0<.012)continue;
        const v0=(row+.025)/rows,v1=(row+.96)/rows;
        const off=.016+random()*.008+wear*.012*random();
        const p=(u,v)=>sample(lo,hi,i,u,v).map((x,j)=>x+n.getComponent(j)*off);
        const bucket=tiles[Math.floor(random()*tiles.length)];
        quad(p(u0,v0),p(u0,v1),p(u1,v1),p(u1,v0),bucket);
      }
    }
  }
  const x=w*.55,z=d*.56;
  let apex=h;
  if(variant==='gothic'){
    const lo=ring(x,z,.11), top=ring(.055,z*.98,h);
    solid([ring(x,z,0),lo,top],roofMat,'steep-gables');
    shingle(lo,top,[1,3],Math.min(22,Math.max(6,Math.ceil(h/.30))));
    molding([0,h+.035,-z],[0,h+.035,z],.075,'ridge');
    for(const s of [-1,1]){
      molding([-x,.11,s*z],[0,h,s*z*.98],.045,'gable-verge');
      molding([x,.11,s*z],[0,h,s*z*.98],.045,'gable-verge');
    }
  }else if(variant==='mansard'){
    const lo=ring(x,z,.10), mid=ring(x*.71,z*.72,h*.66), top=ring(x*.38,z*.42,h);
    solid([ring(x,z,0),lo,mid,top],roofMat,'double-pitch-mansard');
    shingle(lo,mid,[0,1,2,3],9);shingle(mid,top,[0,1,2,3],5);
    for(let i=0;i<4;i++)molding(mid[i],mid[(i+1)%4],.035,'pitch-break');
  }else{
    const tiers=3;
    for(let t=0;t<tiers;t++){
      const f=1-t*.24,y=t*h*.43,th=h*.48;
      const a=ring(x*f,z*f,y+.04),b=ring(x*f*.82,z*f*.82,y+th*.10);
      const c=ring(x*f*.56,z*f*.56,y+th*.40),e=ring(x*f*.22,z*f*.22,y+th);
      solid([ring(x*f,z*f,y),a,b,c,e],roofMat,'curved-tier-'+t);
      shingle(a,b,[0,1,2,3],2);shingle(b,c,[0,1,2,3],3);shingle(c,e,[0,1,2,3],4);
      for(let i=0;i<4;i++)molding(a[i],a[(i+1)%4],.045,'eave-trim');
      if(t<tiers-1){
        const nextY=(t+1)*h*.43;
        solid([ring(x*f*.37,z*f*.37,y+th*.27),ring(x*f*.33,z*f*.33,nextY)],trim,'tier-support');
      }
      apex=y+th;
    }
  }
  const eaves=ring(x,z,.015);
  for(let i=0;i<4;i++)molding(eaves[i],eaves[(i+1)%4],.045,'eaves');
  for(let i=0;i<tiles.length;i++)if(tiles[i].length)add(geom(tiles[i]),tileMat[i],'shingles-'+i);
  const sockets={
    facade:{position:[0,0,0],normal:[0,-1,0],width:w,depth:d},
    crest:{position:[0,apex+.08,0],normal:[0,1,0]},
    leftEave:{position:[-x,.02,0],normal:[-1,0,0]},
    rightEave:{position:[x,.02,0],normal:[1,0,0]}
  };
  root.userData.forgePart={id:'arch-roof',variant,sockets};
  return {object:root,sockets,variant};
}
