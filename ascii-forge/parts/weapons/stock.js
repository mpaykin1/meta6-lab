// Nonfunctional fantasy game prop ornament; arbitrary scene units.
// +Y up, +Z forward. Shared Real ASCII GPU pass is applied by the caller.
export const variants=Object.freeze(['carved','crest','crystal']);
const styles={
  carved:{color:0x87644d,accent:0xd3aa76,shape:[.34,.49,.64,.82,1,.78]},
  crest:{color:0x575364,accent:0xa9a0ac,shape:[.32,.45,.82,.68,1,.70]},
  crystal:{color:0x46656c,accent:0x91c8c0,shape:[.33,.56,.91,.71,.94,.42]}
};
export function createStock(THREE,options={}){
  let seed=(options.seed??1)>>>0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rand()*variants.length)];
  const p=styles[variant],phase=rand()*Math.PI*2;
  const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
  const size=clamp(options.size,1,.25,4),wear=clamp(options.wear,.25,0,1);
  const span=size*(1.1+.12*rand()),N=48,M=40;
  const base=new THREE.Color(options.color??p.color),accent=new THREE.Color(p.accent),dark=base.clone().multiplyScalar(.52);
  const P=[],C=[],I=[],col=new THREE.Color();
  function shape(t){
    const u=t*5,i=Math.min(4,Math.floor(u)),v=u-i,s=v*v*(3-2*v);
    return p.shape[i]*(1-s)+p.shape[i+1]*s;
  }
  function sample(t,a){
    const w=shape(t),middle=Math.sin(Math.PI*t);
    const motif=variant==='carved'?Math.cos(4*a+2.1*Math.sin(t*13+phase)):
      variant==='crest'?Math.cos(6*a-t*18):Math.cos(5*a+t*12);
    const ridge=Math.pow(Math.max(0,motif),7)*middle;
    const rim=Math.pow(Math.max(0,Math.cos(t*Math.PI*2)),24);
    const detail=1+.105*ridge+.045*rim;
    const power=variant==='crystal'?.72:1;
    const cx=Math.cos(a),sy=Math.sin(a);
    const x=Math.sign(cx)*Math.pow(Math.abs(cx),power)*.27*size*w*detail;
    const y=Math.sign(sy)*Math.pow(Math.abs(sy),power)*.53*size*w*detail-.11*size*middle;
    return {x,y,z:-span*t,ridge,rim};
  }
  for(let i=0;i<=N;i++)for(let j=0;j<M;j++){
    const t=i/N,a=j*2*Math.PI/M,v=sample(t,a);
    P.push(v.x,v.y,v.z);
    col.copy(base).lerp(dark,.22*(1-v.ridge)).lerp(accent,.42*v.ridge+.20*v.rim);
    col.multiplyScalar(1+wear*.065*Math.sin(t*113+a*17+phase));
    C.push(col.r,col.g,col.b);
  }
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){
    const a=i*M+j,b=i*M+(j+1)%M,d=a+M,e=b+M;
    I.push(a,d,b,b,d,e);
  }
  for(const i of [0,N]){
    const k=P.length/3;P.push(0,0,-span*i/N);C.push(base.r,base.g,base.b);
    for(let j=0;j<M;j++){
      const a=i*M+j,b=i*M+(j+1)%M;
      if(i===0)I.push(k,a,b);else I.push(k,b,a);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
  geometry.setIndex(I);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:variant==='crystal'?.48:.82,metalness:variant==='crest'?.25:.04,emissive:variant==='crystal'?0x254b50:0,emissiveIntensity:.08});
  const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true;
  mesh.userData.asciiMaterial=variant==='carved'?'wood':'stone';
  const group=new THREE.Group();group.name='forge-decorative-stock-'+variant;group.add(mesh);
  const sockets={receiver:{position:[0,0,0],normal:[0,0,1]},ornament:{position:[0,0,-span],normal:[0,0,-1]}};
  group.userData.forgePart={id:'gun-stock',variant,sockets};
  function update(time=0){if(variant==='crystal')material.emissiveIntensity=.08+.03*Math.sin((Number.isFinite(time)?time:0)*1.4+phase);}
  update(0);
  return {object:group,sockets,variant,update,dispose(){group.removeFromParent();geometry.dispose();material.dispose();}};
}
export const stockPart=Object.freeze({variants,create:createStock});
