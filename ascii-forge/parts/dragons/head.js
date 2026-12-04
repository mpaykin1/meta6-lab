// Forge dragon head: +Y up, +Z forward; neck attachment at origin.
// Host supplies THREE and the existing GPU Real ASCII material pass.
export const variants=Object.freeze(['wyvern','serpent','bone','crowned','horned']);
export function createDragonHead(THREE, options={}){
  let seed=(options.seed??1)>>>0;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rnd()*variants.length)];
  const clamp=(x,f,a,b)=>Number.isFinite(x)?Math.min(b,Math.max(a,x)):f;
  const size=clamp(options.size,1,.25,4), length=clamp(options.length,1,.7,1.5);
  const wear=clamp(options.wear,.3,0,1);
  const cfg={wyvern:[.46,.43,1.17,0x59665a],serpent:[.31,.30,1.55,0x536f62],bone:[.39,.42,1.22,0xb0a18a],crowned:[.51,.46,.94,0x635b73],horned:[.56,.49,1.02,0x72584a]}[variant];
  const [w,h,L,color]=cfg;
  const root=new THREE.Group();root.name='forge-dragon-head-'+variant;root.scale.setScalar(size);
  const skull=new THREE.Group();root.add(skull);
  const mat=(c,extra={})=>new THREE.MeshStandardMaterial({color:c,roughness:.82,...extra});
  const skin=mat(options.color??color), crest=mat(variant==='bone'?0x807568:0x343e36);
  const horn=mat(0xb7a58a), mouth=mat(0x351e24), tooth=mat(0xd4c7a3);
  const eye=mat(0xe4a343,{emissive:0xe58a28,emissiveIntensity:.38});
  const pupil=mat(0x191316);
  // Sculpt closed cross-sections, not primitive proxy volumes.
  function loft(parent,rings,material,kind,segments=16){
    const vertices=[],indices=[];
    rings.forEach(([cx,cy,z,rx,ry],i)=>{
      for(let j=0;j<segments;j++){
        const a=2*Math.PI*j/segments, ridges=1+.035*Math.cos(3*a+i*.6);
        vertices.push(cx+Math.cos(a)*rx*ridges,cy+Math.sin(a)*ry*ridges,z);
      }
    });
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){
      const a=i*segments+j,b=i*segments+(j+1)%segments,c=b+segments,d=a+segments;
      indices.push(a,b,d,b,c,d);
    }
    for(const i of [0,rings.length-1]){
      const [x,y,z]=rings[i], center=vertices.length/3;vertices.push(x,y,z);
      for(let j=0;j<segments;j++){
        const a=i*segments+j,b=i*segments+(j+1)%segments;
        if(i===0)indices.push(center,b,a);else indices.push(center,a,b);
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
    const m=new THREE.Mesh(g,material);m.castShadow=true;m.receiveShadow=true;m.userData.asciiMaterial=kind;parent.add(m);return m;
  }
  const z=L*length;
  loft(skull,[[0,0,-.13,w*.58,h*.65],[0,.05,.04,w*.94,h*.94],[0,.06,z*.26,w,h],[0,.005,z*.48,w*.64,h*.68],[0,-.05,z*.77,w*.52,h*.42],[0,-.04,z*.94,w*.45,h*.36],[0,-.055,z,w*.30,h*.25]],skin,'scale');
  const jaw=new THREE.Group();jaw.position.set(0,-h*.50,z*.12);skull.add(jaw);
  loft(jaw,[[0,-.02,0,w*.66,h*.21],[0,-.09,z*.19,w*.72,h*.24],[0,-.11,z*.48,w*.49,h*.19],[0,-.04,z*.75,w*.42,h*.15],[0,-.01,z*.85,w*.26,h*.10]],skin,'scale');
  loft(jaw,[[0,.015,z*.10,w*.53,.036],[0,.015,z*.39,w*.40,.035],[0,.018,z*.78,w*.25,.023]],mouth,'mouth');
  // Curved tapered swept horns, cheeks and teeth follow the actual attachment points.
  function sweep(parent,pts,material,kind){
    const v=[],idx=[],n=9;
    pts.forEach(([x,y,z,r],i)=>{
      const p=pts[Math.max(0,i-1)],q=pts[Math.min(pts.length-1,i+1)];
      const tangent=new THREE.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize();
      const ref=Math.abs(tangent.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0);
      const a=new THREE.Vector3().crossVectors(tangent,ref).normalize(),b=new THREE.Vector3().crossVectors(tangent,a);
      for(let j=0;j<n;j++){const t=j*2*Math.PI/n;v.push(x+r*(a.x*Math.cos(t)+b.x*Math.sin(t)),y+r*(a.y*Math.cos(t)+b.y*Math.sin(t)),z+r*(a.z*Math.cos(t)+b.z*Math.sin(t)));}
    });
    for(let i=0;i<pts.length-1;i++)for(let j=0;j<n;j++){let a=i*n+j,b=i*n+(j+1)%n,c=b+n,d=a+n;idx.push(a,b,d,b,c,d);}
    for(const i of [0,pts.length-1]){const k=v.length/3;v.push(...pts[i].slice(0,3));for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;idx.push(...(i===0?[k,b,a]:[k,a,b]));}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,material);mesh.userData.asciiMaterial=kind;mesh.castShadow=true;parent.add(mesh);
  }
  for(const s of [-1,1]){
    const eyeZ=z*.37,ex=s*w*.83,ey=h*.39;
    loft(skull,[[ex,ey,eyeZ-.10,.075,.075],[ex+s*.025,ey,eyeZ,.088,.08],[ex,ey,eyeZ+.10,.035,.05]],eye,'eye',12);
    loft(skull,[[ex+s*.058,ey,eyeZ-.045,.025,.067],[ex+s*.066,ey,eyeZ+.015,.026,.063],[ex+s*.04,ey,eyeZ+.046,.009,.033]],pupil,'eye',10);
    sweep(skull,[[s*w*.72,h*.46,eyeZ+.16,.055],[s*w*.94,h*.63,eyeZ,.077],[s*w*.72,h*.66,eyeZ-.18,.035]],crest,'scale');
    const hornHeight=variant==='serpent'?.27:variant==='crowned'?.88:.65;
    sweep(skull,[[s*w*.66,h*.64,.07,.14],[s*w*.82,h*.64+hornHeight*.38,-.12,.10],[s*w*.91,h*.64+hornHeight*.75,-.30,.058],[s*w*.77,h*.64+hornHeight,-.39,.006]],horn,'horn');
    if(variant==='crowned'||variant==='horned')sweep(skull,[[s*w*.89,h*.29,z*.14,.095],[s*w*1.18,h*.49,.03,.07],[s*w*1.32,h*.61,-.19,.005]],horn,'horn');
    const nx=s*w*.34, nz=z*.90;
    loft(skull,[[nx,.025,nz-.035,.036,.026],[nx,.045,nz,.042,.030],[nx,.025,nz+.045,.021,.015]],mouth,'nostril',10);
    for(let i=0;i<5;i++){
      const t=i/4, tx=s*w*(.48-.13*t),tz=z*(.38+.49*t);
      const ty=-h*(.48-.16*t), l=(.08+.07*(1-t))*(.9+rnd()*.2);
      sweep(skull,[[tx,ty,tz,.036],[tx,ty-l*.5,tz-.012,.024],[tx,ty-l,tz-.029,.003]],tooth,'horn');
    }
    // Irregular raised cheek scales, distinct silhouettes on both sides.
    for(let i=0;i<5;i++){
      const t=i/5, y=h*(.05+t*.35),zz=z*(.10+t*.31);
      const xx=s*w*(.89-.05*t),rr=.045+wear*.017+rnd()*.018;
      sweep(skull,[[xx,y,zz,rr],[xx+s*.05,y+.035,zz-.055,rr*.58],[xx,y+.05,zz-.10,.004]],crest,'scale');
    }
  }
  for(let i=0;i<3;i++){
    const t=i/3,base=h*(.89-.17*t);
    sweep(skull,[[0,base,z*(.12+t*.26),.065],[0,base+.17*(1-t),z*(.07+t*.26),.046],[0,base+.24*(1-t),z*(.01+t*.26),.004]],crest,'scale');
  }
  const sockets={neck:{position:[0,0,0],normal:[0,0,-1]},mouth:{position:[0,-h*.43*size,z*size],normal:[0,0,1]}};
  function update(time,open=0){
    const t=Number.isFinite(time)?time:0;
    jaw.rotation.x=clamp(open,0,0,1)*.28+.035+.018*Math.sin(t*2.1);
    skull.rotation.y=.022*Math.sin(t*.9);
    skull.rotation.x=.012*Math.sin(t*1.2+.4);
  }
  root.userData.forgePart={id:'dragon-head',variant,sockets};
  update(0);
  return {object:root,sockets,variant,update};
}
