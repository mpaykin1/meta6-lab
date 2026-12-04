// +Y up, +Z forward. Origin is the jaw hinge; local geometry is in world units.
// The existing head's built-in jaw must be replaced, not overlaid, when integrated.
export const variants = Object.freeze(['narrow','wide','beak']);
const configs = {
  narrow:{w:.27,l:1.04,h:.15,teeth:7,color:0x536959},
  wide:{w:.49,l:.83,h:.21,teeth:6,color:0x71594a},
  beak:{w:.32,l:.94,h:.25,teeth:0,color:0x8a7760}
};
const clamp=(v,f,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):f;

export function createDragonJaw(THREE,options={}){
  let state=(options.seed??1)>>>0;
  const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rnd()*variants.length)];
  const c=configs[variant], size=clamp(options.size,1,.25,4);
  const w=c.w*size*clamp(options.width,1,.65,1.45);
  const l=c.l*size*clamp(options.length,1,.65,1.5);
  const h=c.h*size;
  const root=new THREE.Group(), upper=new THREE.Group(), lower=new THREE.Group(), tongue=new THREE.Group();
  root.name='forge-dragon-jaw-'+variant;
  root.add(upper,lower);lower.add(tongue);
  const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.83,...extra});
  const skin=mat(options.color??c.color), edge=mat(variant==='beak'?0xc6ae78:0x403b35);
  const flesh=mat(0x542b36), ivory=mat(0xd4c3a0), palate=mat(0x291b23);
  const materials=[skin,edge,flesh,ivory,palate];

  // Closed sculpted lofts, no primitive proxies. Rings: [z,centerY,halfWidth,halfHeight].
  function loft(parent,rings,material,kind,n=16){
    const p=[],ix=[];
    for(let i=0;i<rings.length;i++){
      const [z,y,rx,ry]=rings[i];
      for(let j=0;j<n;j++){
        const a=j*2*Math.PI/n, ridges=1+.035*Math.cos(3*a+i*.9);
        p.push(Math.cos(a)*rx*ridges,y+Math.sin(a)*ry,z);
      }
    }
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
      const a=i*n+j,b=i*n+(j+1)%n;
      ix.push(a,b,a+n,b,b+n,a+n);
    }
    for(const i of [0,rings.length-1]){
      const k=p.length/3;p.push(0,rings[i][1],rings[i][0]);
      for(let j=0;j<n;j++){
        const a=i*n+j,b=i*n+(j+1)%n;
        ix.push(...(i===0?[k,b,a]:[k,a,b]));
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
    const m=new THREE.Mesh(g,material);m.userData.asciiMaterial=kind;parent.add(m);return m;
  }
  const beak=variant==='beak';
  // Upper maxilla remains fixed; the lower mandible pivots as one rigid bone.
  loft(upper,[[0,h*.75,w*.58,h*.65],[l*.16,h*.8,w,h*.65],
    [l*.5,h*.68,w*.76,h*.52],[l*.83,h*.42,w*.52,h*.33],
    [l,h*(beak?-.08:.28),w*(beak?.035:.22),h*.08]],skin,'scale');
  loft(lower,[[0,-h*.70,w*.57,h*.50],[l*.18,-h*.82,w*.91,h*.42],
    [l*.50,-h*.77,w*.67,h*.32],[l*.83,-h*.45,w*.45,h*.22],
    [l*.98,-h*.32,w*(beak?.04:.19),h*.07]],skin,'scale');
  loft(upper,[[l*.10,h*.27,w*.52,h*.08],[l*.42,h*.22,w*.66,h*.08],
    [l*.82,h*.17,w*.36,h*.055]],beak?edge:palate,'mouth');
  loft(lower,[[l*.10,-h*.32,w*.48,h*.065],[l*.43,-h*.37,w*.61,h*.07],
    [l*.82,-h*.25,w*.31,h*.05]],beak?edge:palate,'mouth');
  loft(tongue,[[l*.14,-h*.25,w*.24,h*.06],[l*.35,-h*.24,w*.31,h*.065],
    [l*.60,-h*.23,w*.20,h*.04],[l*.72,-h*.21,w*.07,h*.018]],flesh,'mouth',12);

  // Teeth share one indexed mesh per jaw. Opposite rows are staggered and
  // scaled to the local gum clearance; no moving tooth intersects its neighbor.
  function toothRow(parent,lowerRow){
    const p=[],ix=[],n=8;
    for(const side of [-1,1])for(let i=0;i<c.teeth;i++){
      const t=(i+(lowerRow?.42:0))/c.teeth;
      const z=l*(.23+.61*t),x=side*w*(.57-.29*t);
      const baseY=h*(lowerRow?(-.57+.15*t):(.49-.15*t));
      const length=h*(.39+.18*(1-t))*(.85+.15*rnd())*(lowerRow?.72:1);
      const dir=lowerRow?1:-1,r=w*(.065-.025*t);
      const start=p.length/3;
      for(let j=0;j<3;j++){
        const q=j/2, rr=r*(1-.97*q);
        for(let k=0;k<n;k++){
          const a=k*2*Math.PI/n;
          p.push(x+Math.cos(a)*rr,baseY+dir*length*q,z-.075*l*q*q+Math.sin(a)*rr);
        }
      }
      for(let j=0;j<2;j++)for(let k=0;k<n;k++){
        const a=start+j*n+k,b=start+j*n+(k+1)%n;
        if(lowerRow)ix.push(a,a+n,b,b,a+n,b+n);else ix.push(a,b,a+n,b,b+n,a+n);
      }
      for(let j of [0,2]){
        const center=p.length/3;p.push(x,baseY+dir*length*j/2,z-.075*l*(j/2)**2);
        for(let k=0;k<n;k++){
          const a=start+j*n+k,b=start+j*n+(k+1)%n;
          if((j===0)===lowerRow)ix.push(center,a,b);else ix.push(center,b,a);
        }
      }
    }
    if(!p.length)return;
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setIndex(ix);g.computeVertexNormals();
    const m=new THREE.Mesh(g,ivory);m.userData.asciiMaterial='horn';parent.add(m);
  }
  toothRow(upper,false);toothRow(lower,true);

  let angle=.09,last=null;
  const phase=rnd()*Math.PI*2;
  function update(time=0,open){
    const t=Number.isFinite(time)?time:0;
    const dt=last===null||t<last?0:Math.min(.1,t-last);last=t;
    const target=Number.isFinite(open)?clamp(open,0,0,1):.10+.07*Math.sin(t*1.7+phase);
    const desired=.075+target*.55;
    angle+= (desired-angle)*(1-Math.exp(-dt*11));
    lower.rotation.x=angle;
    tongue.rotation.x=-.025-.035*target*Math.sin(t*3.1+phase);
  }
  const sockets={
    head:{position:[0,0,0],normal:[0,0,-1]},
    breath:{position:[0,0,l],normal:[0,0,1]}
  };
  root.userData.forgePart={id:'dragon-jaw',variant,sockets};
  update(0);
  function dispose(){root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});materials.forEach(m=>m.dispose());}
  return {object:root,sockets,variant,update,dispose};
}
