// Decorative, nonfunctional fantasy game prop; all units are arbitrary scene units.
// +Y up, +Z forward; shared Real ASCII GPU pass is applied by caller.
export const variants=Object.freeze(['carved','woven','runic']);
export function createGrip(THREE, options={}) {
  let state=(options.seed??1)>>>0;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(random()*variants.length)];
  const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
  const size=clamp(options.size,1,.25,4), wear=clamp(options.wear,.25,0,1);
  const palette={carved:0x85634b,woven:0x4b4240,runic:0x4c656a};
  const base=new THREE.Color(options.color??palette[variant]), shadow=base.clone().multiplyScalar(.50);
  const accent=new THREE.Color(variant==='runic'?0x8dc6b6:0xba9871);
  const phase=random()*Math.PI*2, bend=(random()-.5)*.12;
  const group=new THREE.Group();group.name='forge-decorative-grip-'+variant;
  const pos=[],colors=[],indices=[],N=48,M=48,c=new THREE.Color();
  const length=1.05*size;
  // Closed, curved silhouette with sculpted surface ornament, no flat cards.
  function sample(t,a){
    const y=-t*length;
    const mid=Math.sin(Math.PI*t), end=Math.pow(Math.abs(2*t-1),9);
    const width=size*(.135+.055*mid+.048*end);
    const depth=size*(.15+.065*mid+.035*end);
    const spiral=Math.pow(Math.max(0,Math.cos(t*36-a*2+phase)),9);
    const vines=Math.pow(Math.max(0,Math.cos(a*3+Math.sin(t*12+phase)*1.2)),10)*mid;
    const diamond=Math.pow(Math.max(0,Math.cos(a*4+t*31)*Math.cos(a*4-t*31)),5)*mid;
    const detail=variant==='carved'?vines:variant==='woven'?spiral:diamond;
    const rim=Math.pow(Math.max(0,Math.cos(Math.PI*2*t)),18);
    const f=1+.12*detail+.09*rim;
    const x=Math.cos(a)*width*f;
    const z=Math.sin(a)*depth*f + size*(-.17*t+bend*mid);
    return {x,y,z,detail,rim};
  }
  for(let i=0;i<=N;i++)for(let j=0;j<M;j++){
    const t=i/N,a=j*Math.PI*2/M,p=sample(t,a);
    pos.push(p.x,p.y,p.z);
    c.copy(base).lerp(shadow,.24*(1-p.detail)).lerp(accent,.32*p.detail+.18*p.rim);
    c.multiplyScalar(1+wear*.08*Math.sin(t*157+a*13+phase));
    colors.push(c.r,c.g,c.b);
  }
  // Y decreases along the loft, hence angular then longitudinal winding.
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){
    const a=i*M+j,b=i*M+(j+1)%M,d=a+M,e=b+M;
    indices.push(a,b,d,b,e,d);
  }
  for(const i of [0,N]){
    const k=pos.length/3,p=sample(i/N,0);
    pos.push(0,p.y,size*(-.17*i/N));colors.push(base.r,base.g,base.b);
    for(let j=0;j<M;j++){
      const a=i*M+j,b=i*M+(j+1)%M;
      if(i===0)indices.push(k,b,a);else indices.push(k,a,b);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:variant==='woven'?.96:.73,metalness:variant==='runic'?.22:.03,emissive:variant==='runic'?0x1c4440:0x000000,emissiveIntensity:.06});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.castShadow=mesh.receiveShadow=true;mesh.userData.asciiMaterial=variant==='woven'?'cloth':variant==='carved'?'wood':'stone';
  group.add(mesh);
  const sockets={receiver:{position:[0,0,0],normal:[0,1,0]},ornament:{position:[0,-length,-.17*size],normal:[0,-1,0]}};
  group.userData.forgePart={id:'gun-grip',variant,sockets};
  function update(time=0){if(variant==='runic')material.emissiveIntensity=.07+.025*Math.sin((Number.isFinite(time)?time:0)*1.2+phase);}
  update(0);
  return {object:group,sockets,variant,update,dispose(){group.removeFromParent();geometry.dispose();material.dispose();}};
}
export const gripPart=Object.freeze({variants,create:createGrip});
