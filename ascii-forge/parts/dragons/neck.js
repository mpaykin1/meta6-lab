// Procedural Forge neck component. +Y up, +Z forward.
// The existing Real ASCII GPU pass renders this closed, sculpted mesh.
export const variants=Object.freeze(['short','serpentine','arched']);
const profiles={
  short:{h:.42,z:.76,r:.42,c:0x59665a,crest:.11},
  serpentine:{h:1.65,z:1.22,r:.34,c:0x536f62,crest:.065},
  arched:{h:1.12,z:1.05,r:.48,c:0x72584a,crest:.16}
};
export function createDragonNeck(THREE,options={}){
  let state=(options.seed??1)>>>0;
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rand()*variants.length)];
  const cfg=profiles[variant],clamp=(x,d,a,b)=>Number.isFinite(x)?Math.max(a,Math.min(b,x)):d;
  const scale=clamp(options.size,1,.25,4),length=clamp(options.length,1,.8,1.4);
  const thickness=clamp(options.thickness,1,.8,1.2),wear=clamp(options.wear,.3,0,1);
  const H=cfg.h*scale*length,Z=cfg.z*scale*length,R=cfg.r*scale*thickness;
  const N=32,M=24, count=(N+1)*M+2;
  const pos=new Float32Array(count*3),colors=new Float32Array(count*3),indices=[];
  const base=new THREE.Color(options.color??cfg.c), belly=base.clone().lerp(new THREE.Color(0xb5a27c),.4);
  const dark=base.clone().multiplyScalar(.60),tone=new THREE.Color();
  const phases=Array.from({length:N+1},()=>rand()*Math.PI*2);
  const smooth=t=>t*t*(3-2*t);
  const envelope=t=>Math.sin(Math.PI*t)**2;
  // Analytic centreline with fixed tangent at both joining sockets.
  function centre(t,time){
    const bend=variant==='serpentine'?-.13:variant==='arched'?.21:.04;
    return [scale*.045*envelope(t)*Math.sin(time*1.35-t*5),
      H*(smooth(t)+bend*Math.sin(Math.PI*t)**2)+scale*.025*envelope(t)*Math.sin(time*1.75-t*4),
      Z*t];
  }
  function update(time=0){
    if(!Number.isFinite(time))time=0;
    for(let i=0;i<=N;i++){
      const t=i/N,p=centre(t,time),a=centre(Math.max(0,t-.001),time),b=centre(Math.min(1,t+.001),time);
      const tangent=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      const vertical=new THREE.Vector3().crossVectors(tangent,new THREE.Vector3(1,0,0)).normalize();
      const lateral=new THREE.Vector3().crossVectors(vertical,tangent).normalize();
      // Muscle volume and dorsal scutes are part of the same skin surface.
      const radius=R*(1-.44*smooth(t)+.055*envelope(t)*Math.cos(t*8));
      const breath=1+.022*envelope(t)*Math.sin(time*1.75-t*4);
      const dorsal=cfg.crest*scale*envelope(t)*Math.pow(.5+.5*Math.cos(t*12*Math.PI),5);
      for(let j=0;j<M;j++){
        const angle=j*2*Math.PI/M,ca=Math.cos(angle),sa=Math.sin(angle);
        const texture=1+wear*.018*envelope(t)*Math.sin(angle*7+phases[i]);
        const rx=radius*ca*texture*breath,ry=radius*.88*sa*texture*breath+dorsal*Math.pow(Math.max(0,sa),12);
        const k=(i*M+j)*3;
        pos[k]=p[0]+lateral.x*rx+vertical.x*ry;
        pos[k+1]=p[1]+lateral.y*rx+vertical.y*ry;
        pos[k+2]=p[2]+lateral.z*rx+vertical.z*ry;
      }
    }
    pos.set(centre(0,time),(count-2)*3);pos.set(centre(1,time),(count-1)*3);
    geometry.attributes.position.needsUpdate=true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }
  for(let i=0;i<=N;i++)for(let j=0;j<M;j++){
    const t=i/N,s=Math.sin(j*2*Math.PI/M);
    const stripe=Math.pow(.5+.5*Math.cos(t*12*Math.PI),6);
    tone.copy(base).lerp(s<-.3?belly:dark,s<-.3?(-s-.3)*.9:Math.max(0,s)*stripe*.45);
    tone.multiplyScalar(.96+.08*rand());
    colors.set([tone.r,tone.g,tone.b],(i*M+j)*3);
    if(i<N){const a=i*M+j,b=i*M+(j+1)%M,c=b+M,d=a+M;indices.push(a,b,d,b,c,d);}
  }
  for(let j=0;j<M;j++){
    const a=j,b=(j+1)%M,c=N*M+j,d=N*M+(j+1)%M;
    indices.push(count-2,b,a,count-1,c,d);
  }
  colors.set([base.r,base.g,base.b],(count-2)*3);colors.set([base.r,base.g,base.b],(count-1)*3);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));geometry.setIndex(indices);
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86});
  const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;
  mesh.userData.asciiMaterial='scale';
  const object=new THREE.Group();object.name='forge-dragon-neck-'+variant;object.add(mesh);
  const sockets={body:{position:[0,0,0],normal:[0,0,-1]},head:{position:[0,H,Z],normal:[0,0,1]}};
  object.userData.forgePart={id:'dragon-neck',variant,sockets};
  update(0);
  return {object,sockets,variant,update,dispose(){geometry.dispose();material.dispose();}};
}
export const dragonNeckPart=Object.freeze({variants,create:createDragonNeck});
