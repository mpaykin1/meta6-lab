// ASCII Forge: static full-volume humanoid body candidate.
// Geometry only: reuse the caller's Real ASCII pass. Head/clothing are separate parts.
export const BODY_VARIANTS = Object.freeze(['lean','sturdy','stooped']);
const PROFILES = Object.freeze({
  lean:   {height:1.82, shoulder:.43, chest:.34, waist:.25, hip:.29, limb:.88, lean:0},
  sturdy: {height:1.73, shoulder:.53, chest:.44, waist:.35, hip:.39, limb:1.18, lean:0},
  stooped:{height:1.64, shoulder:.42, chest:.35, waist:.29, hip:.33, limb:.96, lean:.12}
});
export function createBody(THREE, options={}) {
  let seed=(Number(options.seed)>>>0)||0x41c6ce57;
  const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
  const variant=BODY_VARIANTS.includes(options.variant)?options.variant:BODY_VARIANTS[Math.floor(rnd()*3)];
  const p=PROFILES[variant], clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const H=Number.isFinite(options.height)?clamp(options.height,1.2,2.6):p.height;
  const S=H/1.8, width=Number.isFinite(options.build)?clamp(options.build,.85,1.15):.96+rnd()*.08;
  const group=new THREE.Group();group.name='character-body:'+variant;
  const material=options.material||new THREE.MeshStandardMaterial({color:0x8d7967,roughness:.96});
  const geometries=[];
  const v=(x,y,z)=>new THREE.Vector3(x*S,y*S,z*S);
  // Closed elliptical ring mesh along an anatomical centreline; caps face outward.
  function volume(name, sections, radial=16) {
    const pos=[], idx=[];
    for(let j=0;j<sections.length;j++){
      const {c,rx,rz}=sections[j];
      const before=sections[Math.max(0,j-1)].c, after=sections[Math.min(sections.length-1,j+1)].c;
      const axis=after.clone().sub(before).normalize();
      const ref=Math.abs(axis.z)>.95?new THREE.Vector3(1,0,0):new THREE.Vector3(0,0,1);
      const u=axis.clone().cross(ref).normalize(), w=u.clone().cross(axis).normalize();
      for(let i=0;i<radial;i++){
        const a=i*Math.PI*2/radial;
        const q=c.clone().addScaledVector(u,Math.cos(a)*rx*S*width).addScaledVector(w,Math.sin(a)*rz*S*width);
        pos.push(q.x,q.y,q.z);
      }
    }
    for(let j=0;j<sections.length-1;j++)for(let i=0;i<radial;i++){
      const a=j*radial+i,b=j*radial+(i+1)%radial;
      idx.push(a,a+radial,b,b,a+radial,b+radial);
    }
    for(let i=1;i<radial-1;i++){const t=(sections.length-1)*radial;idx.push(0,i,i+1,t,t+i+1,t+i);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setIndex(idx);g.computeVertexNormals();geometries.push(g);
    const mesh=new THREE.Mesh(g,material);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
    return mesh;
  }
  const sec=(x,y,z,rx,rz)=>({c:v(x,y,z),rx,rz});
  const z=p.lean;
  volume('pelvis-and-torso',[
    sec(0,.78,0,p.hip*.28,.10),sec(0,.86,0,p.hip*.49,.123),
    sec(0,.97,0,p.hip*.51,.117),sec(0,1.08,z*.15,p.waist*.5,.10),
    sec(0,1.22,z*.4,p.chest*.5,.125),sec(0,1.36,z*.73,p.chest*.53,.14),
    sec(0,1.45,z,p.shoulder*.49,.10),sec(0,1.51,z,p.shoulder*.24,.08),
    sec(0,1.56,z+.015,.063,.059)
  ],24);
  const sockets={
    ground:{position:[0,0,0],normal:[0,-1,0],type:'ground'},
    head:{position:v(0,1.56,z+.015).toArray(),normal:[0,1,0],type:'character.head'},
    torso:{position:v(0,1.24,z*.4).toArray(),normal:[0,1,0],type:'character.top'},
    waist:{position:v(0,1.08,z*.15).toArray(),normal:[0,1,0],type:'character.bottom'}
  };
  for(const side of [-1,1]){
    const label=side<0?'left':'right', armX=side*p.shoulder*.48;
    const L=p.limb, hipX=side*p.hip*.27;
    volume(label+'-arm',[
      sec(armX,1.45,z,.071*L,.079*L),
      sec(armX+side*.035,1.35,z,.077*L,.073*L),
      sec(armX+side*.075,1.23,z*.75,.064*L,.062*L),
      sec(armX+side*.096,1.12,z*.55,.045*L,.047*L),
      sec(armX+side*.105,1.01,z*.35+.015,.055*L,.051*L),
      sec(armX+side*.116,.91,z*.25+.028,.035*L,.036*L),
      sec(armX+side*.12,.875,z*.25+.028,.032*L,.03*L)
    ]);
    volume(label+'-leg',[
      sec(hipX,.94,0,.084*L,.104*L),
      sec(hipX,.82,0,.095*L,.104*L),
      sec(hipX+side*.018,.65,.015,.077*L,.082*L),
      sec(hipX+side*.03,.47,.025,.051*L,.057*L),
      sec(hipX+side*.038,.34,-.02,.061*L,.064*L),
      sec(hipX+side*.04,.17,-.008,.044*L,.043*L),
      sec(hipX+side*.04,.085,.008,.036*L,.037*L)
    ]);
    sockets[label+'Hand']={position:v(armX+side*.12,.875,z*.25+.028).toArray(),normal:[0,-1,0],type:'character.hand'};
    sockets[label+'Foot']={position:v(hipX+side*.04,.085,.008).toArray(),normal:[0,-1,0],type:'character.foot'};
  }
  Object.freeze(sockets);
  group.userData.body={variant,height:H,sockets,staticCandidate:true};
  return {object:group,sockets,variant,dispose(){for(const g of geometries)g.dispose();if(!options.material)material.dispose();}};
}
