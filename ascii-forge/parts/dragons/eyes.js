// Socket-local dragon eye: +Y up, +Z outward, origin at rear attachment.
// Render with the host's GPU Real ASCII converter; no separate raster pass.
export const variants=Object.freeze(['amber-slit','ice-round','ember','bone','violet']);
const presets={
  'amber-slit':[0xd19a42,0x56301c,0x302f27,.21,.18],
  'ice-round':[0x80c0cf,0x345873,0x34454c,.72,.09],
  ember:[0xf07830,0x77281a,0x51322b,.28,.25],
  bone:[0xb9b8a4,0x686052,0x817b6c,.53,.025],
  violet:[0xb68cda,0x503768,0x383047,.32,.13]
};
export function createDragonEye(THREE,options={}){
  let seed=(options.seed??1)>>>0;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rng()*variants.length)];
  const [irisColor,rimColor,skinColor,slit,glow]=presets[variant];
  const size=Number.isFinite(options.size)?Math.max(.03,Math.min(4,options.size)):.12;
  const root=new THREE.Group();root.name='forge-dragon-eye-'+variant;root.scale.setScalar(size);
  const gaze=new THREE.Group();root.add(gaze);
  const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.75,...extra});
  const shell=mat(0x251c19),iris=mat(irisColor,{vertexColors:true,emissive:irisColor,emissiveIntensity:glow,roughness:.48});
  const pupil=mat(0x140e15,{roughness:.44}),skin=mat(options.color??skinColor,{side:THREE.DoubleSide});
  const n=40;
  function mesh(parent,positions,indices,material,kind,colors){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    if(colors)g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.setIndex(indices);g.computeVertexNormals();
    const m=new THREE.Mesh(g,material);m.userData.asciiMaterial=kind;m.castShadow=true;parent.add(m);return m;
  }
  // Closed sculpted eyeball with shallow, almond-shaped anterior dome.
  const v=[],ix=[];
  const rings=[[.04,.015],[.58,.12],[.94,.37],[1,.55],[.88,.77],[.54,.96],[.025,1.02]];
  for(const [r,z] of rings)for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n;v.push(r*Math.cos(a),.74*r*Math.sin(a),z);
  }
  for(let k=0;k<rings.length-1;k++)for(let j=0;j<n;j++){
    const a=k*n+j,b=k*n+(j+1)%n,c=a+n,d=b+n;ix.push(a,b,c,b,d,c);
  }
  for(const k of [0,rings.length-1]){
    const c=v.length/3;v.push(0,0,rings[k][1]);
    for(let j=0;j<n;j++){const a=k*n+j,b=k*n+(j+1)%n;ix.push(...(k===0?[c,b,a]:[c,a,b]));}
  }
  mesh(gaze,v,ix,shell,'eye');
  // Radial raised iris fibres: seeded vertex colours in true 3D.
  const iv=[],ii=[],colors=[];
  const base=new THREE.Color(irisColor),rim=new THREE.Color(rimColor);
  const fibres=Array.from({length:n},()=>rng());
  for(let k=0;k<=5;k++)for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n,r=.07+.105*k;
    const x=r*Math.cos(a),y=r*.95*Math.sin(a);
    iv.push(x,y,1.035-.25*r*r+.006*Math.sin(a*11+k));
    const c=base.clone().lerp(rim,k===5?.82:Math.min(.7,.14+fibres[j]*.48));
    c.multiplyScalar(.85+.22*Math.sin(a*17+k*.8)**2);
    colors.push(c.r,c.g,c.b);
  }
  for(let k=0;k<5;k++)for(let j=0;j<n;j++){
    const a=k*n+j,b=k*n+(j+1)%n,c=a+n,d=b+n;ii.push(a,c,b,b,c,d);
  }
  mesh(gaze,iv,ii,iris,'eye',colors);
  const pv=[0,0,1.06],pi=[];
  for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n;
    pv.push(.35*slit*Math.cos(a),.35*Math.sin(a),1.052-.026*Math.sin(a)**2);
    pi.push(0,1+j,1+(j+1)%n);
  }
  mesh(gaze,pv,pi,pupil,'eye');
  // Upper and lower eyelids are curved opaque skin patches. They meet
  // over the iris, rather than flattening or scaling the eyeball.
  const segments=32,rows=6;
  function makeLid(sign){
    const pos=new Array((segments+1)*(rows+1)*3).fill(0),idx=[];
    for(let j=0;j<segments;j++)for(let k=0;k<rows;k++){
      const a=j*(rows+1)+k,b=a+rows+1;idx.push(a,b,a+1,b,b+1,a+1);
    }
    const lid=mesh(root,pos,idx,skin,'scale');
    lid.frustumCulled=false;
    return {lid,sign};
  }
  const lids=[makeLid(1),makeLid(-1)];
  function poseLid({lid,sign},blink){
    const p=lid.geometry.attributes.position;
    for(let j=0;j<=segments;j++){
      const x=-1.04+2.08*j/segments,span=Math.sqrt(Math.max(0,1-(x/1.045)**2));
      const edge=span*(sign===1?.54*(1-blink):-.53*(1-blink));
      const outer=sign*.79*span;
      for(let k=0;k<=rows;k++){
        const y=edge+(outer-edge)*k/rows;
        const z=.56+.56*Math.sqrt(Math.max(0,1-(x/1.055)**2-(y/.83)**2));
        p.setXYZ(j*(rows+1)+k,x,y,z+.03);
      }
    }
    p.needsUpdate=true;lid.geometry.computeVertexNormals();
  }
  const phase=rng()*3.7;
  const sockets={head:{position:[0,0,0],normal:[0,0,-1]}};
  function update(time,controls={}){
    const t=Number.isFinite(time)?time:0;
    const f=((t+phase)%4.7+4.7)%4.7;
    const auto=f<.19?Math.sin(Math.PI*f/.19)**2:0;
    const blink=Number.isFinite(controls.blink)?Math.max(0,Math.min(1,controls.blink)):auto;
    const yaw=Number.isFinite(controls.yaw)?Math.max(-.1,Math.min(.1,controls.yaw)):.035*Math.sin(t*.9+phase);
    const pitch=Number.isFinite(controls.pitch)?Math.max(-.07,Math.min(.07,controls.pitch)):.021*Math.sin(t*1.3);
    gaze.rotation.set(pitch*(1-blink),yaw*(1-blink),0);
    // Geometry update only when lid state changes; no per-pixel CPU work.
    if(blink!==lastBlink){for(const lid of lids)poseLid(lid,blink);lastBlink=blink;}
  }
  let lastBlink=-1;root.userData.forgePart={id:'dragon-eye',variant,sockets};
  update(0,{blink:0});
  return {object:root,variant,sockets,update};
}
