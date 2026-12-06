// ASCII Forge — volumetric hands, gloves and bracers. Local origin = wrist,
// fingers point down (-Y), +Z forward; parent owns skeletal movement.
// Geometry is generated once, batched by material and rendered by the caller's Real ASCII pass.
export const HAND_VARIANTS=Object.freeze(['bare','leather','bracer','gauntlet','wrapped']);
export function createHands(THREE,options={}){
  let seed=(Number(options.seed)>>>0)||0x8da56c19;
  const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const variant=HAND_VARIANTS.includes(options.variant)?options.variant:HAND_VARIANTS[Math.floor(rnd()*HAND_VARIANTS.length)];
  const side=options.side==='left'||options.side===-1?-1:1;
  const profile={lean:[1.82,.88],sturdy:[1.73,1.18],stooped:[1.64,.96]}[options.bodyVariant]||[1.82,.88];
  const S=clamp(Number.isFinite(options.height)?options.height:profile[0],1.2,2.6)/1.8;
  const W=clamp(Number.isFinite(options.build)?options.build:1.0,.85,1.15)*profile[1];
  const curl=clamp(Number.isFinite(options.curl)?options.curl:.28,0,.85);
  const root=new THREE.Group();root.name='character-hand:'+variant+':'+side;
  const owned=[],batches=new Map(),geometries=[];
  const mat=(color,metalness=0,roughness=.88)=>{const m=new THREE.MeshStandardMaterial({color,metalness,roughness});owned.push(m);return m};
  const skin=mat(options.skinColor??0x997963), leather=mat(options.color??0x514036);
  const edge=mat(0x30271f), seam=mat(0xb19a73), steel=mat(options.metalColor??0x78858b,.62,.52), darkSteel=mat(0x3c464c,.48,.68);
  const wrap=mat(options.color??0xb2a38c);
  const base=options.material||(variant==='bare'||variant==='bracer'?skin:variant==='wrapped'?wrap:leather);
  const V=(x,y,z)=>new THREE.Vector3(x*S*W,y*S,z*S*W);
  function batch(m){if(!batches.has(m))batches.set(m,{p:[],i:[]});return batches.get(m)}
  // Each tapered loft is closed and follows its curved centerline; no flat hand cards.
  function loft(m,sections,N=12){
    const out=batch(m),off=out.p.length/3;
    for(let j=0;j<sections.length;j++){
      const [x,y,z,rx,rz]=sections[j],c=V(x,y,z);
      const a=sections[Math.max(0,j-1)],b=sections[Math.min(sections.length-1,j+1)];
      const axis=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      const ref=Math.abs(axis.z)>.92?new THREE.Vector3(1,0,0):new THREE.Vector3(0,0,1);
      const u=axis.clone().cross(ref).normalize(),v=axis.clone().cross(u).normalize();
      for(let k=0;k<N;k++){
        const t=k*Math.PI*2/N,q=c.clone().addScaledVector(u,Math.cos(t)*rx*S*W).addScaledVector(v,Math.sin(t)*rz*S*W);
        out.p.push(q.x,q.y,q.z);
      }
    }
    for(let j=0;j<sections.length-1;j++)for(let k=0;k<N;k++){
      const a=off+j*N+k,b=off+j*N+(k+1)%N,c=a+N,d=b+N;out.i.push(a,b,c,b,d,c);
    }
    const last=off+(sections.length-1)*N;
    for(let k=1;k<N-1;k++)out.i.push(off,off+k+1,off+k,last,last+k,last+k+1);
  }
  // Anatomical palm: widened thenar and metacarpal region, tapered knuckles.
  loft(base,[[0,.015,0,.032,.030],[0,-.015,0,.034,.025],
    [-side*.004,-.046,.003,.043,.025],[-side*.002,-.078,.003,.045,.021],
    [0,-.098,.004,.038,.017]],20);
  const fingers=[[-.030,.065,.010],[-.010,.078,.011],[.011,.074,.0105],[.030,.056,.0085]];
  for(let i=0;i<4;i++){
    const [offset,L,r]=fingers[i],x=offset*side;
    const spread=side*offset*.15, bend=curl*(.033+i*.003), endZ=.006+bend;
    const knuckle=-.085+(i===3?.008:0);
    const d=(rnd()-.5)*.003;
    loft(base,[[x,knuckle,.003,r*.92,r*.94],[x+spread*.4,knuckle-L*.27,.007,r,r],
      [x+spread*.7,knuckle-L*.55,.009+bend*.25,r*.87,r*.88],
      [x+spread,knuckle-L*.82,.009+bend*.70,r*.78,r*.80],
      [x+spread,knuckle-L+d,endZ,r*.45,r*.49]],12);
    if(variant==='bare'||variant==='bracer'){
      // Small curved nail volume on the outward (back) side of each fingertip.
      loft(seam,[[x+spread,knuckle-L*.72,-.001+bend*.55,r*.51,.0025],
        [x+spread,knuckle-L*.87,-.001+bend*.75,r*.54,.003],
        [x+spread,knuckle-L*.95,-.001+bend*.91,r*.36,.002]],8);
    }else if(variant==='gauntlet'){
      for(const t of [.25,.51,.75]){
        const y=knuckle-L*t,z=.006+bend*t*t;
        loft(steel,[[x+spread*t,y+.006,z-.007,r*1.05,.007],[x+spread*t,y,z-.010,r*1.10,.008],
          [x+spread*t,y-.005,z-.006,r*.88,.005]],10);
      }
    }
  }
  // Opposed thumb joins the lateral palm rather than floating beside fingers.
  loft(base,[[-side*.024,-.035,.008,.016,.016],[-side*.047,-.054,.015,.014,.014],
    [-side*.052,-.076,.023+curl*.013,.012,.012],[-side*.044,-.094,.032+curl*.020,.009,.009],
    [-side*.037,-.102,.035+curl*.022,.005,.005]],14);
  function cuff(m,y0,y1,r0,r1){
    loft(m,[[0,y1,0,r1,r1*.88],[0,y1-.004,0,r1*1.07,r1*.94],
      [0,y0+.004,0,r0*1.07,r0*.95],[0,y0,0,r0,r0*.88]],20);
  }
  if(variant==='leather'||variant==='wrapped'){
    cuff(variant==='wrapped'?wrap:edge,-.021,.027,.035,.039);
    for(let i=0;i<(variant==='wrapped'?5:2);i++){
      const y=.020-i*.012;
      cuff(variant==='wrapped'?seam:leather,y-.003,y+.003,.039-i*.001,.039-i*.001);
    }
  }
  if(variant==='bracer'||variant==='gauntlet'){
    // Three overlapping sculpted plates on the dorsal forearm, following its taper.
    cuff(darkSteel,-.018,.105,.036,.046);
    for(let i=0;i<3;i++){
      const y=.013+i*.028,r=.033+i*.005;
      loft(steel,[[0,y+.031,-.027-i*.003,r*.68,.013],[0,y+.019,-.034-i*.003,r,.019],
        [0,y+.006,-.033-i*.003,r*.91,.016],[0,y,-.025-i*.003,r*.55,.009]],16);
      for(const sign of [-1,1]){
        loft(seam,[[sign*r*.68,y+.017,-.039,.004,.003],[sign*r*.68,y+.011,-.041,.004,.003],
          [sign*r*.68,y+.007,-.039,.002,.002]],8);
      }
    }
    if(variant==='gauntlet')loft(steel,[[0,-.028,-.025,.021,.008],[0,-.049,-.027,.036,.014],
      [0,-.077,-.023,.038,.013],[0,-.094,-.017,.029,.008]],18);
  }
  for(const [m,b] of batches){
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));
    g.setIndex(b.i.length&&b.p.length/3<65536?new THREE.Uint16BufferAttribute(b.i,1):new THREE.Uint32BufferAttribute(b.i,1));
    g.computeVertexNormals();g.computeBoundingSphere();geometries.push(g);
    const mesh=new THREE.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  }
  const sockets={body:{position:[0,0,0],normal:[0,1,0],type:'character.hand'},
    grip:{position:V(-side*.005,-.093,.035+curl*.017).toArray(),normal:[0,0,1],type:'character.held-object'}};
  root.userData.forgePart={id:'char-hands',variant,side,sockets,staticCandidate:true};
  return {object:root,sockets,variant,dispose(){for(const g of geometries)g.dispose();for(const m of owned)m.dispose()}};
}
