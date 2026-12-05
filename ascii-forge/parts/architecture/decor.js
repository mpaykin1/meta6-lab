// ASCII Forge architectural reliefs. Local +Z faces outward; wall socket is on Z=0.
export const variants = Object.freeze(['rosette','heraldic','tracery','ivy','lantern']);
export function createDecor(THREE, options = {}) {
  let seed = (options.seed ?? 1) >>> 0;
  const rng = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const clamp = (n,d,lo,hi) => Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):d;
  const variant = variants.includes(options.variant)?options.variant:variants[Math.floor(rng()*variants.length)];
  const w=clamp(options.width,1.4,.25,8), h=clamp(options.height,1.7,.3,10);
  const d=clamp(options.depth,.23,.05,.8), wear=clamp(options.wear,.2,0,1);
  const root=new THREE.Group(); root.name='forge-decor-'+variant;
  const base=new THREE.Color(options.color??0x8c807c);
  const material=(c,semantic,emissive=0)=>{
    const m=new THREE.MeshStandardMaterial({color:c,roughness:.92,emissive,emissiveIntensity:emissive? .65:0});
    return {m,semantic};
  };
  const stone=material(base,'stone'), pale=material(base.clone().multiplyScalar(1.18),'stone');
  const dark=material(base.clone().multiplyScalar(.62),'stone');
  const metal=material(0x56453a,'metal'), leaf=material(0x52694a,'vegetation');
  const amber=material(0xc58b46,'metal',0x9f571c);
  const add=(g,mat,x=0,y=0,z=0)=>{
    const mesh=new THREE.Mesh(g,mat.m);mesh.position.set(x,y,z);
    mesh.userData.asciiMaterial=mat.semantic;root.add(mesh);return mesh;
  };
  const shape=(pts)=>{
    const s=new THREE.Shape();s.moveTo(...pts[0]);for(const p of pts.slice(1))s.lineTo(...p);s.closePath();return s;
  };
  const relief=(s,mat,z,thick)=>{
    const b=Math.min(.018,thick*.2);
    const g=new THREE.ExtrudeGeometry(s,{depth:thick,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:12});
    return add(g,mat,0,0,z+b);
  };
  const pipe=(pts,r,mat)=>{
    const path=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
    return add(new THREE.TubeGeometry(path,Math.max(8,pts.length*5),r,7,false),mat);
  };
  const oval=(cx,cy,rx,ry,n=48)=>Array.from({length:n},(_,i)=>{
    const a=i/n*Math.PI*2;return [cx+Math.cos(a)*rx,cy+Math.sin(a)*ry];
  });
  const ring=(cx,cy,rx,ry,t,z,mat)=>{
    const s=shape(oval(cx,cy,rx,ry));
    const hole=new THREE.Path();const pts=oval(cx,cy,rx-t,ry-t).reverse();
    hole.moveTo(...pts[0]);for(const p of pts.slice(1))hole.lineTo(...p);hole.closePath();s.holes.push(hole);
    return relief(s,mat,z,.045);
  };
  const petal=(cx,cy,a,len,wide,z,mat)=>{
    const p=(u,v)=>[cx+Math.cos(a)*u-Math.sin(a)*v,cy+Math.sin(a)*u+Math.cos(a)*v];
    const s=new THREE.Shape();s.moveTo(...p(0,0));s.quadraticCurveTo(...p(len*.48,wide),...p(len,0));
    s.quadraticCurveTo(...p(len*.48,-wide),...p(0,0));s.closePath();
    relief(s,mat,z,.04);
  };
  if(variant==='rosette'){
    relief(shape(oval(0,0,.47,.47)),dark,0,.07);
    ring(0,0,.47,.47,.065,.06,stone);
    ring(0,0,.38,.38,.025,.10,pale);
    const count=6+Math.floor(rng()*4)*2, phase=rng()*Math.PI*2;
    for(let i=0;i<count;i++){
      const a=phase+i/count*Math.PI*2;
      petal(0,0,a,.35,.095*(1-wear*.15),.10,stone);
      petal(0,0,a,.24,.04,.15,pale);
    }
    relief(shape(oval(0,0,.085,.085,20)),pale,.18,.045);
  }else if(variant==='heraldic'){
    const shield=new THREE.Shape();shield.moveTo(-.39,.44);shield.quadraticCurveTo(0,.35,.39,.44);
    shield.lineTo(.34,-.05);shield.quadraticCurveTo(.29,-.31,0,-.48);
    shield.quadraticCurveTo(-.29,-.31,-.34,-.05);shield.closePath();
    relief(shield,stone,0,.10);
    pipe([[-.34,.37,.13],[-.30,-.08,.13],[0,-.40,.13],[.30,-.08,.13],[.34,.37,.13]],.025,pale);
    // Fleur-de-lis, raised carving on the shield, not a painted decal.
    petal(0,-.13,Math.PI/2,.43,.10,.12,pale);
    petal(0,-.06,Math.PI*.82,.26,.08,.12,pale);
    petal(0,-.06,Math.PI*.18,.26,.08,.12,pale);
    relief(shape([[-.16,-.13],[.16,-.13],[.12,-.19],[-.12,-.19]]),dark,.12,.035);
  }else if(variant==='tracery'){
    // Open lancet frame: real negative space between carved ribs.
    const arch=(r,z,mat)=>{
      const p=[[-r,-.45,z],[-r,.03,z],[-r*.85,.20,z],[-r*.48,.34,z],[0,.48,z],[r*.48,.34,z],[r*.85,.20,z],[r,.03,z],[r,-.45,z]];
      return pipe(p,.034,mat);
    };
    arch(.43,.055,stone);arch(.34,.09,pale);
    pipe([[-.43,-.45,.055],[0,-.45,.055],[.43,-.45,.055]],.043,stone);
    pipe([[0,-.45,.055],[0,-.14,.055],[0,.11,.055]],.035,stone);
    for(let i=0;i<3;i++){const a=Math.PI/2+i*Math.PI*2/3;ring(Math.cos(a)*.11,.16+Math.sin(a)*.11,.105,.105,.024,.035,pale);}
    for(const x of [-.22,.22])pipe([[x,-.45,.055],[x,-.14,.055],[x*.55,.005,.055]],.025,stone);
  }else if(variant==='ivy'){
    const pts=Array.from({length:10},(_,i)=>[.22*Math.sin(i*.68),-.47+i*.103,.04]);
    pipe(pts,.018,metal);
    for(let i=1;i<pts.length;i++){
      const [x,y,z]=pts[i], a=(i%2? .25:2.85)+(rng()-.5)*.45, l=.15+rng()*.10;
      const ex=x+Math.cos(a)*.085,ey=y+Math.sin(a)*.085;
      pipe([[x,y,z],[ex,ey,z+.028]],.009,metal);
      petal(ex,ey,a,l,.08,z+.03,leaf);
      pipe([[ex,ey,z+.087],[ex+Math.cos(a)*l*.72,ey+Math.sin(a)*l*.72,z+.087]],.006,stone);
    }
  }else{
    relief(shape([[-.16,-.34],[.16,-.34],[.20,-.19],[.13,.23],[0,.34],[-.13,.23],[-.20,-.19]]),metal,0,.07);
    pipe([[0,-.23,.05],[0,-.12,.24],[0,.13,.42],[0,.30,.42]],.035,metal);
    const cage=new THREE.Group();root.add(cage);cage.position.set(0,-.04,.43);
    const profile=(a,b,c)=>new THREE.LatheGeometry([new THREE.Vector2(0,a),new THREE.Vector2(b,a),new THREE.Vector2(c,a+.06),new THREE.Vector2(0,a+.14)],6);
    const cageMesh=(g,mat)=>{const m=new THREE.Mesh(g,mat.m);m.userData.asciiMaterial=mat.semantic;cage.add(m);return m;};
    cageMesh(profile(-.28,.13,.20),metal);
    cageMesh(profile(.13,.21,.14),metal);
    const bulb=new THREE.LatheGeometry([new THREE.Vector2(0,-.17),new THREE.Vector2(.105,-.15),new THREE.Vector2(.125,.02),new THREE.Vector2(.08,.13),new THREE.Vector2(0,.15)],12);
    cageMesh(bulb,amber);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,x=Math.cos(a),z=Math.sin(a);
      const path=new THREE.CatmullRomCurve3([new THREE.Vector3(x*.13,-.23,z*.13),new THREE.Vector3(x*.18,-.10,z*.18),new THREE.Vector3(x*.17,.12,z*.17)]);
      cageMesh(new THREE.TubeGeometry(path,8,.014,6,false),metal);
    }
  }
  root.scale.set(w,h,d/.25);
  const sockets={wall:{position:[0,0,0],normal:[0,0,-1],radius:Math.min(w,h)*.25}};
  root.userData.forgePart={id:'arch-decor',variant,sockets};
  return {object:root,sockets,variant};
}
