// ASCII Forge architectural foundation. Geometry only; the caller owns the Real ASCII pass.
export const FOUNDATION_VARIANTS = Object.freeze(['masonry','piles','rock']);
export function createFoundation(THREE, options = {}) {
  const finite = (n, d, lo, hi) => Number.isFinite(n) ? Math.max(lo, Math.min(hi,n)) : d;
  const w = finite(options.width, 4, 2, 12), d = finite(options.depth, 3, 2, 12);
  const h = finite(options.height, 1.2, .7, 4);
  let seed = (Number(options.seed) >>> 0) || 0x8ba43;
  const random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  const variant = FOUNDATION_VARIANTS.includes(options.variant) ? options.variant : FOUNDATION_VARIANTS[Math.floor(random()*3)];
  const group = new THREE.Group(); group.name = 'foundation:'+variant;
  const geometries = new Set(), ownedMaterials = new Set();
  const palette = [0x68706a,0x505a55,0x7c7d70,0x464e4a,0x929180];
  const mats = options.material ? [options.material] : palette.map(color => {
    const m = new THREE.MeshStandardMaterial({color,roughness:.94}); ownedMaterials.add(m); return m;
  });
  const wood = options.woodMaterial || new THREE.MeshStandardMaterial({color:0x524538,roughness:.98});
  if (!options.woodMaterial) ownedMaterials.add(wood);
  const stoneMat = () => mats[Math.floor(random()*mats.length)];
  function mesh(g,m,x,y,z) {
    geometries.add(g); const o = new THREE.Mesh(g,m);
    o.position.set(x,y,z); o.castShadow = o.receiveShadow = true; group.add(o); return o;
  }
  // A closed chamfered, irregular polygon extruded vertically; no flat sprites.
  function block(x,y,z,sx,sy,sz,mat) {
    const bevel=Math.min(sx,sy,sz)*.075, k=.13 + random()*.08;
    const points=[[-.5+k,-.5],[.5-k,-.5],[.5,-.5+k],[.5,.5-k],[.5-k,.5],[-.5+k,.5],[-.5,.5-k],[-.5,-.5+k]];
    const shape=new THREE.Shape();
    points.forEach(([a,b],i)=>{const px=a*(sx-2*bevel),pz=b*(sz-2*bevel); if(i===0)shape.moveTo(px,pz);else shape.lineTo(px,pz);});
    shape.closePath();
    const g=new THREE.ExtrudeGeometry(shape,{depth:Math.max(.001,sy-2*bevel),bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,steps:1,curveSegments:1});
    g.rotateX(-Math.PI/2); g.translate(0,bevel,0); g.computeVertexNormals();
    return mesh(g,mat,x,y,z);
  }
  function course(y,thick,ww,dd,offset) {
    const rows=Math.max(2,Math.ceil(dd/.76)), cols=Math.max(3,Math.ceil(ww/.76)), dz=dd/rows;
    for(let j=0;j<rows;j++){
      const cuts=[0]; const shift=((j+offset)%2)*.5;
      for(let i=1;i<=cols;i++){const cut=(i-shift)*ww/cols;if(cut>0 && cut<ww-.01)cuts.push(cut);}
      cuts.push(ww);
      for(let i=0;i<cuts.length-1;i++){
        const a=cuts[i], b=cuts[i+1], gap=Math.min(.025,(b-a)*.08);
        block((a+b)/2-ww/2,y,j*dz+dz/2-dd/2,b-a-gap,thick-.012,dz-.025,stoneMat());
      }
    }
  }
  if(variant==='masonry') {
    const cap=h*.18, foot=h*.20, middle=h-cap-foot;
    course(0,foot,w*1.14,d*1.14,0);
    const n=Math.max(2,Math.ceil(middle/.29));
    for(let i=0;i<n;i++)course(foot+i*middle/n,middle/n,w,d,i);
    course(h-cap,cap,w*1.08,d*1.08,1);
  } else if(variant==='piles') {
    // Tapered timber piles, diagonal structural braces and a stone bearing deck.
    const deck=h*.30, postH=h-deck, nx=Math.max(2,Math.ceil(w/2)), nz=Math.max(2,Math.ceil(d/2));
    const xs=Array.from({length:nx},(_,i)=>(i/(nx-1)-.5)*w*.78);
    const zs=Array.from({length:nz},(_,i)=>(i/(nz-1)-.5)*d*.78);
    for(const x of xs)for(const z of zs){
      block(x,0,z,.48,Math.min(postH*.25,.25),.48,stoneMat());
      block(x,.02,z,.29,postH-.02,.29,wood);
    }
    const brace=(a,b)=>{
      const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),dir=vb.clone().sub(va);
      const o=block(0,0,0,.15,dir.length(),.15,wood);
      o.position.copy(va);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
    };
    for(const z of zs)for(let i=1;i<xs.length;i++)brace([xs[i-1],postH*.20,z],[xs[i],postH*.88,z]);
    for(const x of xs)for(let i=1;i<zs.length;i++)brace([x,postH*.20,zs[i-1]],[x,postH*.88,zs[i]]);
    course(postH,deck,w,d,0);
  } else {
    // Closed irregular rock mass with tapered strata; top bearing course has no holes.
    const cap=h*.22, rockH=h-cap, n=20;
    const outline=Array.from({length:n},(_,i)=>({a:i*Math.PI*2/n,r:.88+random()*.18}));
    const positions=[],indices=[];
    const rings=[{y:0,s:.52},{y:rockH*.28,s:.83},{y:rockH*.64,s:.97},{y:rockH,s:1}];
    for(const ring of rings)for(const p of outline){
      const c=Math.cos(p.a),s=Math.sin(p.a);
      positions.push(Math.sign(c)*Math.pow(Math.abs(c),.55)*w*.5*p.r*ring.s,ring.y,Math.sign(s)*Math.pow(Math.abs(s),.55)*d*.5*p.r*ring.s);
    }
    for(let r=0;r<rings.length-1;r++)for(let i=0;i<n;i++){const a=r*n+i,b=r*n+(i+1)%n,c=a+n,e=b+n;indices.push(a,c,b,b,c,e);}
    for(let i=1;i<n-1;i++){indices.push(0,i,i+1);const t=(rings.length-1)*n;indices.push(t,t+i+1,t+i);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
    mesh(g,stoneMat(),0,0,0);
    course(rockH,cap,w,d,1);
  }
  // Socket vectors are local to the foundation. The upper plane supports a facade.
  const sockets = Object.freeze({
    ground:{position:[0,0,0],normal:[0,-1,0],type:'ground'},
    facade:{position:[0,h,0],normal:[0,1,0],type:'architecture.base'}
  });
  group.userData.foundation = {variant,width:w,depth:d,height:h,sockets};
  return {object:group,sockets,variant,dispose(){geometries.forEach(g=>g.dispose());ownedMaterials.forEach(m=>m.dispose());}};
}
