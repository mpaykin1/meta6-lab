// ASCII Forge: carved architectural rain spouts, Y up, +Z away from wall.
// Real ASCII scans a single opaque, vertex-coloured stone mesh.
export const variants=Object.freeze(['wyvern','lion','raven','grotesque','sea-serpent']);
export function createGargoyle(THREE, options={}){
  let seed=(options.seed??1)>>>0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rand()*variants.length)];
  const w=clamp(options.width,.85,.3,3), h=clamp(options.height,.9,.35,3);
  const d=clamp(options.depth,1.4,.55,5), wear=clamp(options.wear,.25,0,1);
  const detail=options.lod===2?0:options.lod===1?1:2, segments=[8,12,20][detail];
  const phase=rand()*Math.PI*2;
  const stone=new THREE.Color(options.color??0x827b76);
  const root=new THREE.Group();root.name='forge-gargoyle-'+variant;
  const positions=[], normals=[], colors=[], indices=[];
  const p=new THREE.Vector3(),n=new THREE.Vector3(),tint=new THREE.Color();
  const matrix=new THREE.Matrix4(),nm=new THREE.Matrix3();
  function add(g,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0,shade=1){
    matrix.compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(sx,sy,sz));
    nm.getNormalMatrix(matrix);
    const pa=g.getAttribute('position'),na=g.getAttribute('normal'),base=positions.length/3;
    for(let i=0;i<pa.count;i++){
      p.fromBufferAttribute(pa,i).applyMatrix4(matrix);
      n.fromBufferAttribute(na,i).applyNormalMatrix(nm);
      positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);
      const grain=Math.sin(p.x*47+p.z*31+phase)*Math.cos(p.y*51-p.z*23);
      const stain=.5+.5*Math.sin(p.x*9+p.z*13+p.y*4+phase);
      tint.copy(stone).multiplyScalar(shade*(1+.07*grain-wear*.16*stain));
      colors.push(tint.r,tint.g,tint.b);
    }
    if(g.index){for(let i=0;i<g.index.count;i++)indices.push(base+g.index.getX(i));}
    else for(let i=0;i<pa.count;i++)indices.push(base+i);
    g.dispose();
  }
  const shape=pts=>{const s=new THREE.Shape();s.moveTo(...pts[0]);for(const q of pts.slice(1))s.lineTo(...q);s.closePath();return s;};
  const extr=(s,depth,bevel=.012)=>new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:detail===2?2:1,curveSegments:segments,steps:1});
  function carve(x,y,z,rx,ry,rz,shade=1){
    const g=new THREE.SphereGeometry(1,segments,Math.max(6,segments>>1));
    const a=g.attributes.position;
    for(let i=0;i<a.count;i++){
      const px=a.getX(i),py=a.getY(i),pz=a.getZ(i);
      const r=1+wear*.035*Math.sin(px*9+py*7+phase)*Math.sin(pz*12+py*3);
      a.setXYZ(i,px*r,py*r,pz*r);
    }
    g.computeVertexNormals();add(g,x,y,z,rx,ry,rz,0,shade);
  }
  function ridge(points,r,shade=1){
    const curve=new THREE.CatmullRomCurve3(points.map(q=>new THREE.Vector3(...q)));
    add(new THREE.TubeGeometry(curve,Math.max(8,points.length*(detail+2)),r,detail===0?5:8,false),0,0,0,1,1,1,0,shade);
  }
  function horn(points,r,shade=1){
    const path=new THREE.CatmullRomCurve3(points.map(q=>new THREE.Vector3(...q)));
    const g=new THREE.TubeGeometry(path,segments,r,8,false),a=g.attributes.position;
    for(let i=0;i<=segments;i++){
      const t=i/segments,c=path.getPointAt(t),k=Math.max(.045,Math.pow(1-t,.8));
      for(let j=0;j<=8;j++){const id=i*9+j;a.setXYZ(id,c.x+(a.getX(id)-c.x)*k,c.y+(a.getY(id)-c.y)*k,c.z+(a.getZ(id)-c.z)*k);}
    }
    g.computeVertexNormals();add(g,0,0,0,1,1,1,0,shade);
  }
  // Corbel is seated on the wall. Its pointed lower silhouette supports the spout.
  const corbel=shape([[-.43,.16],[-.39,-.2],[-.25,-.36],[0,-.49],[.25,-.36],[.39,-.2],[.43,.16]]);
  add(extr(corbel,.15,.02),0,0,.025,1,1,1,0,.88);
  // Open U-shaped gutter: no cap, no invisible tunnel through solid stone.
  const gutter=shape([[-.32,.11],[-.32,-.09],[-.22,-.22],[0,-.26],[.22,-.22],[.32,-.09],[.32,.11],[.19,.11],[.19,-.055],[.12,-.12],[-.12,-.12],[-.19,-.055],[-.19,.11]]);
  const channel=extr(gutter,1,.008),a=channel.attributes.position;
  for(let i=0;i<a.count;i++){const z=a.getZ(i);a.setY(i,a.getY(i)-.13*z);a.setX(i,a.getX(i)*(1-.12*z));}
  channel.computeVertexNormals();add(channel,0,0,.12,1,1,1,0,.94);
  const bird=variant==='raven',lion=variant==='lion',sea=variant==='sea-serpent',wyvern=variant==='wyvern';
  for(const side of [-1,1]){
    // Cheeks remain outside the real open water path.
    carve(side*.27,.02,.68,.14,.25,.28,1.03);
    carve(side*.26,-.025,.97,.115,.13,.13,.92);
    carve(side*.245,.16,.84,.105,.075,.12,.83);
    carve(side*.258,.185,.885,.047,.042,.053,.63);
    ridge([[side*.17,.22,.88],[side*.25,.255,.87],[side*.34,.20,.79]],.027,1.12);
    // Carved toes on the outside of the gutter, never inside it.
    if(!sea){for(let j=0;j<3;j++){const x=side*(.29+j*.045);ridge([[x,-.09,.32],[x,-.14,.43],[x,-.18,.53]],.024,.94);}}
    if(wyvern||variant==='grotesque'){
      horn([[side*.25,.17,.62],[side*.35,.39,.47],[side*.39,.50,.34]],.09,1.02);
      horn([[side*.29,.10,.53],[side*.42,.23,.30],[side*.46,.28,.20]],.055,.96);
    }else if(lion){
      for(let j=0;j<(detail===0?3:6);j++){
        const angle=-.7+j*1.85/(detail===0?2:5);
        const x=side*(.29+.09*Math.cos(angle)),y=.04+.22*Math.sin(angle);
        ridge([[x,y,.45],[x*1.1,y-.015,.59],[x,y-.08,.73]],.037,.93+.09*Math.sin(j));
      }
      carve(side*.29,.29,.63,.08,.095,.075,1.06);
    }else if(bird){
      horn([[side*.19,.25,.72],[side*.24,.33,.55],[side*.29,.38,.41]],.06,1.04);
      for(let j=0;j<(detail===0?3:5);j++)ridge([[side*.32,.17-j*.055,.46],[side*.36,.11-j*.053,.64],[side*.30,.07-j*.043,.82]],.023,1.02);
    }else{
      horn([[side*.27,.13,.66],[side*.42,.26,.55],[side*.49,.17,.38]],.075,1.02);
      for(let j=0;j<4;j++)ridge([[side*.34,.08-j*.055,.54],[side*.38,.03-j*.05,.63],[side*.32,-.02-j*.04,.72]],.021,.97);
    }
    // Relief wings/fins on the sides: scalloped real depth, tied into the corbel.
    if(wyvern||bird||sea){
      const fin=new THREE.Shape();fin.moveTo(0,0);fin.quadraticCurveTo(.18,.35,.40,.39);
      fin.quadraticCurveTo(.32,.21,.45,.13);fin.quadraticCurveTo(.27,.19,.28,.03);
      fin.quadraticCurveTo(.13,.12,0,0);fin.closePath();
      const g=extr(fin,.045,.008);if(side<0){g.scale(-1,1,1);if(g.index){const ar=g.index.array;for(let k=0;k<ar.length;k+=3){const t=ar[k+1];ar[k+1]=ar[k+2];ar[k+2]=t;}}else{
        for(const key of Object.keys(g.attributes)){const at=g.attributes[key],ar=at.array,s=at.itemSize;for(let k=0;k<at.count;k+=3)for(let j=0;j<s;j++){const q=(k+1)*s+j,r=(k+2)*s+j,tmp=ar[q];ar[q]=ar[r];ar[r]=tmp;}}
      }g.computeVertexNormals();}
      add(g,side*.20,-.015,.29,.75,1,1,-side*.35,.94);
    }
    if(detail>0&&!bird){for(let j=0;j<3;j++)horn([[side*.25,-.015,.83+j*.07],[side*.226,-.075,.85+j*.07],[side*.225,-.105,.87+j*.07]],.025,1.16);}
  }
  // Bottom lip / beak keeps the channel exit open from above.
  const lip=shape([[-.23,-.18],[-.13,-.25],[0,bird?-.34:-.28],[.13,-.25],[.23,-.18],[.16,-.14],[-.16,-.14]]);
  add(extr(lip,bird?.22:.10,.01),0,-.07,1.01,1,1,1,0,1.03);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeBoundingSphere();geo.computeBoundingBox();
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,depthWrite:true}));
  mesh.userData.asciiMaterial='stone';root.add(mesh);root.scale.set(w,h,d);
  const sockets={
    wall:{position:[0,0,0],normal:[0,0,-1],radius:.32*Math.min(w,h)},
    inlet:{position:[0,.03*h,.14*d],normal:[0,1,0],radius:.15*w},
    outlet:{position:[0,-.24*h,1.13*d],normal:[0,-.13,1],radius:.14*w}
  };
  root.userData.forgePart={id:'arch-gargoyle',variant,sockets,lod:2-detail};
  return {object:root,sockets,variant};
}
