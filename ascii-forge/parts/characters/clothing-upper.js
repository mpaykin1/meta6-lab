// ASCII Forge: upper garments, Y up, +Z forward. Local origin is character.top.
// The caller supplies the existing GPU Real ASCII pass. No screen-space drawing.
export const TOP_VARIANTS=Object.freeze(['linen','leather','mantle','plate','ragged']);
const profiles={
 lean:{height:1.82,shoulder:.43,chest:.34,waist:.25,hip:.29,limb:.88,lean:0},
 sturdy:{height:1.73,shoulder:.53,chest:.44,waist:.35,hip:.39,limb:1.18,lean:0},
 stooped:{height:1.64,shoulder:.42,chest:.35,waist:.29,hip:.33,limb:.96,lean:.12}
};
export function createUpperClothing(THREE,options={}){
 let seed=(Number(options.seed)>>>0)||0x9347af21;
 const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const variant=TOP_VARIANTS.includes(options.variant)?options.variant:TOP_VARIANTS[Math.floor(rnd()*TOP_VARIANTS.length)];
 const p=profiles[options.bodyVariant]||profiles.lean;
 const S=(Number.isFinite(options.height)?clamp(options.height,1.2,2.6):p.height)/1.8;
 const W=Number.isFinite(options.build)?clamp(options.build,.85,1.15):1.04;
 const z=p.lean, root=new THREE.Group();root.name='character-top:'+variant;
 const plate=variant==='plate', mantle=variant==='mantle', ragged=variant==='ragged';
 const base=new THREE.Color(options.color??({linen:0x9b8870,leather:0x69503e,mantle:0x4c5865,plate:0x74777b,ragged:0x675d49}[variant]));
 const owned=[], geometries=[];
 const material=(color,metalness=0,roughness=.94)=>{const m=new THREE.MeshStandardMaterial({color,metalness,roughness});owned.push(m);return m};
 const cloth=options.material||material(base,plate?.42:0,plate?.55:.94);
 const trim=material(base.clone().multiplyScalar(1.24),plate?.5:0,.8);
 const seam=material(base.clone().multiplyScalar(.56),0,.98);
 const fastener=material(0x9e8256,.55,.62);
 const V=(x,y,d)=>new THREE.Vector3(x*S,(y-1.24)*S,(d-z*.4)*S);
 const add=(g,m,n)=>{geometries.push(g);const o=new THREE.Mesh(g,m);o.name=n;o.castShadow=o.receiveShadow=true;root.add(o);return o};
 // Closed thickness shell: outer and inner rings join only at garment openings.
 // Ring plane follows sleeve centreline, so seams and cuffs are actual 3D surfaces.
 function shell(name,sections,mat,N=24,fold=.005,torn=false){
  const pos=[],ind=[],L=sections.length;
  for(let layer=0;layer<2;layer++)for(let j=0;j<L;j++){
   const [c,rx,rz]=sections[j],a=sections[Math.max(0,j-1)][0],b=sections[Math.min(L-1,j+1)][0];
   const axis=b.clone().sub(a).normalize(),ref=Math.abs(axis.z)>.95?new THREE.Vector3(1,0,0):new THREE.Vector3(0,0,1);
   const u=axis.clone().cross(ref).normalize(),v=axis.clone().cross(u).normalize();
   for(let i=0;i<N;i++){
    const t=i/N*Math.PI*2, wave=fold*Math.cos(5*t+j*.82)+fold*.35*Math.sin(9*t-j*.35);
    const inset=layer?.006:0;
    const q=c.clone().addScaledVector(u,(rx+wave-inset)*S*Math.cos(t)).addScaledVector(v,(rz+wave-inset)*S*Math.sin(t));
    if(torn&&j===0)q.y+=S*(.021*Math.sin(t*7)+.013*Math.cos(t*11));
    pos.push(q.x,q.y,q.z);
   }
  }
  const offset=N*L;
  for(let layer=0;layer<2;layer++)for(let j=0;j<L-1;j++)for(let i=0;i<N;i++){
   const a=layer*offset+j*N+i,b=layer*offset+j*N+(i+1)%N,c=a+N,d=b+N;
   if(layer===0)ind.push(a,b,c,b,d,c);else ind.push(a,c,b,b,c,d);
  }
  for(let i=0;i<N;i++){
   const n=(i+1)%N,t=(L-1)*N;
   ind.push(i,offset+i,n,n,offset+i,offset+n,t+i,t+n,offset+t+i,t+n,offset+t+n,offset+t+i);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ind);g.computeVertexNormals();return add(g,mat,name);
 }
 const R=(x,y,d,rx,rz)=>[V(x,y,d),rx,rz];
 const allowance=plate?.045:mantle?.042:.026;
 const r=(y,d,x,depth)=>R(0,y,d,x*W+allowance,depth*W+allowance);
 const hem=mantle?.91:ragged?.99:1.04;
 const torso=[r(hem,z*.1,p.hip*.53,.123),r(1.08,z*.15,p.waist*.5,.10),r(1.22,z*.4,p.chest*.5,.125),r(1.36,z*.73,p.chest*.53,.14),r(1.45,z,p.shoulder*.49,.10),r(1.51,z,p.shoulder*.24,.08),r(1.55,z+.015,.063,.059)];
 shell('tailored-torso',torso,cloth,32,plate?.001:.006,ragged);
 // Raised fabric piping and curved seams; all positions follow the garment's cut.
 const tube=(name,pts,rad,mat)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),Math.max(8,pts.length*5),rad*S,6,false),mat,name);
 for(const side of [-1,1]){
  const x=side*p.shoulder*.48,L=p.limb;
  const sleeve=variant==='linen'||ragged, short=mantle||plate;
  const a=[R(x,1.45,z,.071*L*W+.031,.079*L*W+.031),R(x+side*.035,1.35,z,.077*L*W+.025,.073*L*W+.025),R(x+side*.075,1.23,z*.75,.064*L*W+.022,.062*L*W+.022)];
  if(!short)a.push(R(x+side*.096,1.12,z*.55,.045*L*W+.022,.047*L*W+.022),R(x+side*.105,1.01,z*.35+.015,.055*L*W+.023,.051*L*W+.023),R(x+side*.116,.91,z*.25+.028,.035*L*W+.023,.036*L*W+.023));
  shell('sleeve-'+side,a,cloth,20,sleeve?.005:.002,ragged);
  const end=a[a.length-1],prev=a[a.length-2],q=end[0].clone().lerp(prev[0],.18);
  shell('cuff-'+side,[[q,end[1]+.009,end[2]+.009],[end[0],end[1]+.009,end[2]+.009]],trim,20,.001);
  if(plate||mantle){
   const d=z+.105*W+.045;
   tube('shoulder-edging',[V(side*.055,1.50,d),V(x*.7,1.46,d+.026),V(x+side*.07,1.37,d-.015)],.012,trim);
  }
  tube('front-tailoring-seam',[V(side*.048,1.09,z*.15+.10*W+allowance),V(side*.075,1.22,z*.4+.125*W+allowance),V(side*.085,1.36,z*.73+.14*W+allowance)],.0035,seam);
 }
 const neck=torso[torso.length-1], prior=torso[torso.length-2];
 shell('collar',[prior,[neck[0],neck[1]+.008,neck[2]+.008]],trim,28,.001);
 if(variant==='leather'||plate||mantle){
  for(let i=0;i<4;i++){
   const y=1.15+i*.085,d=(i<2?z*.35:z*.65)+(.14*W+allowance);
   const g=new THREE.LatheGeometry([new THREE.Vector2(0,0),new THREE.Vector2(.011*S,0),new THREE.Vector2(.014*S,.004*S),new THREE.Vector2(.009*S,.010*S),new THREE.Vector2(0,.010*S)],10);
   const o=add(g,fastener,'raised-clasp');o.rotation.x=Math.PI/2;o.position.copy(V(0,y,d));o.rotation.x=-Math.PI/2;
  }
 }
 const sockets={body:{position:[0,0,0],normal:[0,-1,0],type:'character.top'},collar:{position:V(0,1.55,z+.015).toArray(),normal:[0,1,0],type:'character.collar'}};
 root.userData.forgePart={id:'char-clothing-upper',variant,sockets,staticCandidate:true};
 return {object:root,sockets,variant,dispose(){for(const g of geometries)g.dispose();for(const m of owned)m.dispose()}};
}
