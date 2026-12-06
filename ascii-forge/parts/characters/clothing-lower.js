// ASCII Forge: lower garments. Y up, +Z forward; origin at character.bottom.
// Geometry for the existing Real ASCII GPU pass; static fitting candidate.
export const BOTTOM_VARIANTS=Object.freeze(['trousers','kilt','skirt','greaves','ragged']);
const profiles={
 lean:{height:1.82,waist:.25,hip:.29,limb:.88,lean:0},
 sturdy:{height:1.73,waist:.35,hip:.39,limb:1.18,lean:0},
 stooped:{height:1.64,waist:.29,hip:.33,limb:.96,lean:.12}
};
export function createLowerClothing(THREE,options={}){
 let seed=(Number(options.seed)>>>0)||0x3bd4a961;
 const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const variant=BOTTOM_VARIANTS.includes(options.variant)?options.variant:BOTTOM_VARIANTS[Math.floor(rnd()*BOTTOM_VARIANTS.length)];
 const p=profiles[options.bodyVariant]||profiles.lean;
 const S=(Number.isFinite(options.height)?clamp(options.height,1.2,2.6):p.height)/1.8;
 const W=Number.isFinite(options.build)?clamp(options.build,.85,1.15):1.04;
 const z=p.lean*.15,root=new THREE.Group(),owned=[],geometries=[];
 root.name='character-bottom:'+variant;
 const metal=variant==='greaves',torn=variant==='ragged',skirt=variant==='skirt'||variant==='kilt';
 const base=new THREE.Color(options.color??({trousers:0x534f45,kilt:0x665849,skirt:0x526c70,greaves:0x777b7e,ragged:0x6a5e48}[variant]));
 const mat=(color,metalness=0,roughness=.92)=>{const m=new THREE.MeshStandardMaterial({color,metalness,roughness});owned.push(m);return m};
 const cloth=options.material||mat(base,metal?.45:0,metal?.55:.96);
 const edging=mat(base.clone().multiplyScalar(1.25),metal?.5:0,.79);
 const seam=mat(base.clone().multiplyScalar(.63));
 const belt=mat(0x504135,0,.94),buckle=mat(0xa48c63,.52,.55);
 const V=(x,y,d)=>new THREE.Vector3(x*S,(y-1.08)*S,(d-z)*S);
 function add(g,m,name){geometries.push(g);const o=new THREE.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;root.add(o);return o}
 // Hollow double-wall elliptical sections, bottom to top. Closed rims.
 function shell(name,rings,m,N=32,fold=0,rag=false){
  const pos=[],idx=[],L=rings.length,off=N*L;
  for(let layer=0;layer<2;layer++)for(let j=0;j<L;j++){
   const [x,y,d,rx,rz]=rings[j];
   for(let i=0;i<N;i++){
    const a=2*Math.PI*i/N;
    const wave=fold*(.72*Math.cos(8*a+j*.3)+.28*Math.cos(13*a-j*.7));
    const inset=layer*.006;
    const h=rag&&j===0?.016*Math.sin(7*a)+.009*Math.cos(11*a):0;
    const q=V(x+(rx+wave-inset)*Math.cos(a),y+h,d+(rz+wave-inset)*Math.sin(a));
    pos.push(q.x,q.y,q.z);
   }
  }
  for(let layer=0;layer<2;layer++)for(let j=0;j<L-1;j++)for(let i=0;i<N;i++){
   const a=layer*off+j*N+i,b=layer*off+j*N+(i+1)%N,c=a+N,d=b+N;
   if(layer===0)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c);
  }
  for(let i=0;i<N;i++){
   const n=(i+1)%N,t=(L-1)*N;
   idx.push(i,n,off+i,n,off+n,off+i,t+i,off+t+i,t+n,t+n,off+t+i,off+t+n);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  return add(g,m,name);
 }
 const R=(x,y,d,rx,rz)=>[x,y,d,rx,rz];
 const waist=R(0,1.095,z,p.waist*.5*W+.029,.10*W+.029);
 const hip=R(0,.97,0,p.hip*.51*W+.028,.117*W+.028);
 const pelvis=R(0,.855,0,p.hip*.60*W+.030,.123*W+.027);
 const pipe=(name,pts,r,m)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q=>V(...q))),Math.max(8,pts.length*5),r*S,6,false),m,name);
 if(skirt){
  const long=variant==='skirt',hem=long?.23:.47,flare=long?.39:.29;
  shell('pleated-skirt',[R(0,hem,0,flare*W,.22*W),R(0,hem+.07,0,flare*.94*W,.21*W),R(0,.66,0,p.hip*.72*W+.05,.18*W),pelvis,hip,waist].sort((a,b)=>a[1]-b[1]),cloth,64,.011);
  shell('woven-hem',[R(0,hem,0,flare*W+.006,.22*W+.006),R(0,hem+.019,0,flare*.98*W+.006,.217*W+.006)],edging,64,.011);
 }else{
  shell('tailored-seat',[pelvis,hip,waist],cloth,40,.003);
  for(const side of [-1,1]){
   const x=side*p.hip*.27,L=p.limb,extra=metal?.035:.025;
   const leg=(dx,y,d,rx,rz)=>R(x+side*dx,y,d,rx*L*W+extra,rz*L*W+extra);
   const rings=[leg(.04,.085,.008,.036,.037),leg(.04,.17,-.008,.044,.043),leg(.038,.34,-.02,.061,.064),leg(.03,.47,.025,.051,.057),leg(.018,.65,.015,.077,.082),leg(0,.82,0,.095,.104),leg(0,.94,0,.084,.104)];
   if(torn){rings[0]=leg(.04,.19,-.008,.045,.044);rings.splice(1,1)}
   shell('leg-'+side,rings,cloth,32,metal?.001:.004,torn);
   const cuff=rings[0],next=rings[1];
   if(!torn)shell('ankle-edging-'+side,[R(cuff[0],cuff[1],cuff[2],cuff[3]+.006,cuff[4]+.006),R(cuff[0],cuff[1]+.025,cuff[2],cuff[3]+.009,cuff[4]+.009)],edging,32,.001);
   pipe('outer-seam-'+side,rings.slice(1,-1).map(r=>[r[0]+side*r[3],r[1],r[2]]),.003,seam);
   if(metal){
    const knee=rings.find(r=>Math.abs(r[1]-.47)<.01);
    shell('articulated-knee-band-'+side,[R(knee[0],.425,.02,knee[3]+.010,knee[4]+.013),R(knee[0],.47,.025,knee[3]+.017,knee[4]+.020),R(knee[0],.515,.023,knee[3]+.011,knee[4]+.014)],edging,32,.001);
   }
  }
 }
 shell('waist-belt',[R(0,1.053,z,waist[3]+.008,waist[4]+.008),R(0,1.096,z,waist[3]+.008,waist[4]+.008)],belt,40);
 const d=z+waist[4]+.012;
 pipe('forged-buckle',[[ -.024,1.061,d],[-.029,1.075,d],[-.023,1.091,d],[.023,1.091,d],[.029,1.075,d],[.023,1.061,d],[-.024,1.061,d]],.0045,buckle);
 pipe('buckle-tongue',[[0,1.063,d+.004],[0,1.076,d+.007],[0,1.089,d+.004]],.0025,buckle);
 const sockets={body:{position:[0,0,0],normal:[0,-1,0],type:'character.bottom'}};
 for(const side of [-1,1])sockets[side<0?'leftFoot':'rightFoot']={position:V(side*(p.hip*.27+.04),.085,.008).toArray(),normal:[0,-1,0],type:'character.foot'};
 root.userData.forgePart={id:'char-clothing-lower',variant,sockets,staticCandidate:true};
 return {object:root,sockets,variant,dispose(){for(const g of geometries)g.dispose();for(const m of owned)m.dispose()}};
}
