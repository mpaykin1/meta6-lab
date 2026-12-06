// ASCII Forge — sculpted footwear, Y up, +Z forward, origin at ankle.
// Parent leg owns animation. These rigid accessories follow the ankle socket.
export const FOOTWEAR_VARIANTS=Object.freeze(['rider','traveller','sandal','armoured','fur']);
export function createFootwear(THREE,options={}){
  let seed=(Number(options.seed)>>>0)||0x7a9c215d;
  const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
  const variant=FOOTWEAR_VARIANTS.includes(options.variant)?options.variant:FOOTWEAR_VARIANTS[Math.floor(rnd()*5)];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const profile={lean:[1.82,.88],sturdy:[1.73,1.18],stooped:[1.64,.96]}[options.bodyVariant]||[1.82,.88];
  const S=clamp(Number.isFinite(options.height)?options.height:profile[0],1.2,2.6)/1.8;
  const W=clamp(Number.isFinite(options.build)?options.build:1.04,.85,1.15)*profile[1];
  const side=options.side==='left'||options.side===-1?-1:1;
  const root=new THREE.Group();root.name='footwear:'+variant+':'+side;
  const geometries=[],owned=[];
  const material=(color,metalness=0,roughness=.92)=>{const m=new THREE.MeshStandardMaterial({color,metalness,roughness});owned.push(m);return m};
  const base=new THREE.Color(options.color??{rider:0x4b3024,traveller:0x79604a,sandal:0x856045,armoured:0x6b7072,fur:0x6f5d4d}[variant]);
  const upper=options.material||material(base,variant==='armoured'?.55:0,variant==='armoured'?.55:.93);
  const sole=material(0x302820),edge=material(base.clone().multiplyScalar(.64)),trim=material(base.clone().multiplyScalar(1.35));
  const brass=material(0xa48a5e,.6,.57),skin=material(options.skinColor??0x997963);
  const V=(x,y,z)=>new THREE.Vector3(x*S*W,y*S,z*S);
  const add=(g,m,n)=>{geometries.push(g);const mesh=new THREE.Mesh(g,m);mesh.name=n;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh};
  // Anatomical asymmetric plan: wide forefoot, tucked waist, narrow heel.
  function foot(t){
    const c=Math.cos(t),s=Math.sin(t),z=.05+(c>=0?.115:.104)*c;
    const width=(c>.18?.059:c<-.3?.040:.044);
    return [s*width-side*.012*Math.max(0,c),z];
  }
  function loft(name,levels,mat,cap=true,N=36){
    const p=[],idx=[];
    for(const [y,sx,sz,zc,shape] of levels)for(let i=0;i<N;i++){
      const t=i*2*Math.PI/N,[x,z]=foot(t);
      const q=V(x*sx,y+(shape||0)*Math.max(0,-Math.cos(t)),zc+(z-.05)*sz);
      p.push(q.x,q.y,q.z);
    }
    const last=(levels.length-1)*N;
    for(let j=0;j<levels.length-1;j++)for(let i=0;i<N;i++){
      const a=j*N+i,b=j*N+(i+1)%N,c=a+N,d=b+N;idx.push(a,b,c,b,d,c);
    }
    if(cap)for(let i=1;i<N-1;i++)idx.push(0,i+1,i,last,last+i,last+i+1);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return add(g,mat,name);
  }
  function line(name,points,r,m){return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),Math.max(8,points.length*3),r*S,6,false),m,name)}
  function welt(name,y,scale,mat){
    const points=[];for(let i=0;i<=36;i++){const [x,z]=foot(i*2*Math.PI/36);points.push(V(x*scale,y,.05+(z-.05)*scale))}
    return line(name,points,.003,mat);
  }
  loft('shaped-outsole',[[-.085,.93,.96,.05,0],[-.081,1,1,.05,0],[-.061,1.04,1.01,.05,0],[-.055,1,1,.05,0]],sole);
  welt('stitched-welt',-.054,1.01,trim);
  // Curved upper narrows towards the ankle; toe has its own low rounded volume.
  loft('anatomical-vamp',[[-.055,1,1,.05,0],[-.032,1,1,.05,0],[-.012,.91,.94,.049,.009],[.013,.68,.65,.023,.016],[.028,.51,.40,.004,.009],[.042,.47,.33,0,0]],variant==='sandal'?skin:upper);
  if(variant!=='sandal'){
    const h={rider:.225,traveller:.092,armoured:.16,fur:.125}[variant];
    const ankle=.036*profile[1]*clamp(Number.isFinite(options.build)?options.build:1.04,.85,1.15);
    const shaftWidth=ankle/(.05*W)+.18;
    // Open collar, with visible inner rim: no solid plate across the leg opening.
    const rings=[[.005,shaftWidth,.43,0,0],[.036,shaftWidth,.42,0,0],[h*.62,shaftWidth*1.09,.46,0,0],[h,shaftWidth*1.15,.49,0,0],[h,shaftWidth*.94,.39,0,0],[h-.012,shaftWidth*.92,.38,0,0]];
    loft('open-boot-shaft',rings,upper,false);
    loft('rolled-collar',[[h-.015,shaftWidth*1.15,.49,0,0],[h-.006,shaftWidth*1.22,.52,0,0],[h,shaftWidth*1.15,.49,0,0]],variant==='fur'?trim:edge,false);
    if(variant==='traveller'){
      for(let i=0;i<4;i++){const y=.025+i*.014,z=.039-i*.003;line('cross-lace-a',[V(-.025,y,z),V(0,y+.005,z+.006),V(.025,y+.013,z-.003)],.0024,trim);line('cross-lace-b',[V(.025,y,z),V(0,y+.005,z+.008),V(-.025,y+.013,z-.003)],.0024,trim)}
    }else if(variant==='armoured'){
      for(let j=0;j<4;j++){const z=.075+j*.022,y=-.001-j*.006;line('overlapping-toe-plate-ridge',[V(-.045,y-.015,z),V(-.027,y+.005,z+.006),V(0,y+.009,z+.01),V(.027,y+.005,z+.006),V(.045,y-.015,z)],.005,trim)}
    }else{
      const y=h*.7;
      loft('ankle-strap',[[y-.008,shaftWidth*1.12,.47,0,0],[y+.008,shaftWidth*1.12,.47,0,0]],edge,false);
      const x=side*.044;line('raised-buckle',[V(x,y-.008,.025),V(x,y+.008,.025),V(x,y+.008,.006),V(x,y-.008,.006),V(x,y-.008,.025)],.0025,brass);
      if(variant==='fur')for(let i=0;i<12;i++){const t=i*Math.PI/6;const x=Math.sin(t)*.045,z=Math.cos(t)*.04;line('collar-tuft',[V(x,h,z),V(x*1.08,h-.015-rnd()*.008,z*1.08)],.003,trim)}
    }
  }else{
    for(const z of [.071,.112]){
      // Raised leather bands, arched across the visible foot.
      line('sandal-cross-strap',[V(-.052,-.046,z),V(-.035,-.006,z),V(0,.017,z),V(.035,-.006,z),V(.052,-.046,z)],.009,upper);
    }
    line('heel-retention-strap',[V(-.04,-.045,.025),V(-.037,.005,-.015),V(0,.022,-.045),V(.037,.005,-.015),V(.04,-.045,.025)],.007,upper);
  }
  const sockets={body:{position:[0,0,0],normal:[0,1,0],type:'character.foot'},ground:{position:[0,-.085*S,0],normal:[0,-1,0],type:'ground'}};
  root.userData.forgePart={id:'char-footwear',variant,sockets,staticCandidate:true};
  return {object:root,sockets,variant,dispose(){for(const g of geometries)g.dispose();for(const m of owned)m.dispose()}};
}
