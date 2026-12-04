// Fictional, nonfunctional game prop shell. +Y up, +Z forward.
// The caller applies the shared Real ASCII GPU pass.
export const variants = Object.freeze(['forged','relic','arcane']);
const profiles = {
  forged: {length:1.8,width:.34,height:.40,color:0x625e58, rings:[.54,.83,1,.96,.80,.66,.52]},
  relic: {length:1.65,width:.39,height:.43,color:0x795c43,rings:[.64,.95,.84,.75,1,.85,.47]},
  arcane: {length:2.25,width:.30,height:.36,color:0x52676d,rings:[.48,.80,1,.75,.82,.95,.49]}
};
export function createReceiver(THREE, options={}) {
  let state=(options.seed??1)>>>0;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(random()*variants.length)];
  const p=profiles[variant];
  const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
  const size=clamp(options.size,1,.25,4), L=p.length*size*clamp(options.length,1,.8,1.25);
  const W=p.width*size, H=p.height*size, wear=clamp(options.wear,.3,0,1);
  const phase=random()*Math.PI*2, tint=new THREE.Color(options.color??p.color);
  const dark=tint.clone().multiplyScalar(.54), trim=tint.clone().lerp(new THREE.Color(0xc9a37a),.24);
  const group=new THREE.Group();group.name='forge-prop-receiver-'+variant;
  const P=[],C=[],I=[],N=48,M=40,col=new THREE.Color();
  function profile(t) {
    const x=t*6,i=Math.min(5,Math.floor(x)),u=x-i,s=u*u*(3-2*u);
    return p.rings[i]*(1-s)+p.rings[i+1]*s;
  }
  function surface(t,a){
    const v=profile(t),x=Math.cos(a),y=Math.sin(a),end=Math.sin(Math.PI*t)**2;
    const power=variant==='relic'?.72:.48;
    const sx=Math.sign(x)*Math.pow(Math.abs(x),power),sy=Math.sign(y)*Math.pow(Math.abs(y),power);
    const flutes=Math.pow(Math.max(0,Math.cos(t*(variant==='arcane'?44:31)+a*3)),8);
    const panel=Math.pow(Math.abs(x),9)*Math.pow(Math.max(0,Math.sin(t*Math.PI)),4);
    const ripple=end*(.025*flutes+.045*panel);
    return [sx*W*v*(1+ripple),sy*H*v*(1+ripple),(t-.5)*L];
  }
  for(let i=0;i<=N;i++){
    const t=i/N;
    for(let j=0;j<M;j++){
      const a=j*2*Math.PI/M;P.push(...surface(t,a));
      const seam=Math.pow(Math.max(0,Math.cos(t*44+a*3)),16);
      const ridge=Math.pow(Math.max(0,Math.sin(a)),8);
      col.copy(tint).lerp(dark,seam*.28).lerp(trim,ridge*.36);
      col.multiplyScalar(1+wear*.075*Math.sin(t*177+a*19+phase));
      C.push(col.r,col.g,col.b);
    }
  }
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){
    const a=i*M+j,b=i*M+(j+1)%M,c=b+M,d=a+M;
    I.push(a,b,d,b,c,d);
  }
  for(const i of [0,N]){
    const k=P.length/3;P.push(0,0,(i/N-.5)*L);C.push(tint.r,tint.g,tint.b);
    for(let j=0;j<M;j++){
      const a=i*M+j,b=i*M+(j+1)%M;
      if(i===0)I.push(k,b,a);else I.push(k,a,b);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
  geometry.setIndex(I);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.28,emissive:variant==='arcane'?0x233c45:0x000000,emissiveIntensity:.08});
  const shell=new THREE.Mesh(geometry,material);shell.castShadow=shell.receiveShadow=true;group.add(shell);
  const sockets={
    front:{position:[0,0,L/2],normal:[0,0,1]},
    rear:{position:[0,0,-L/2],normal:[0,0,-1]},
    bottom:{position:surface(.56,-Math.PI/2),normal:[0,-1,0]},
    grip:{position:surface(.24,-Math.PI/2),normal:[0,-1,0]},
    top:{position:surface(.53,Math.PI/2),normal:[0,1,0]}
  };
  function update(time=0){
    if(variant==='arcane')material.emissiveIntensity=.09+.035*Math.sin((Number.isFinite(time)?time:0)*1.5+phase);
  }
  group.userData.forgePart={id:'gun-receiver',variant,sockets};
  update(0);
  return {object:group,sockets,variant,update,dispose(){group.removeFromParent();geometry.dispose();material.dispose();}};
}
export const receiverPart=Object.freeze({variants,create:createReceiver});
