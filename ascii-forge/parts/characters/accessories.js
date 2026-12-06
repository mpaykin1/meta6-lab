// ASCII Forge: character accessories. Y up, +Z forward. Origin is attachment socket.
export const ACCESSORY_VARIANTS=Object.freeze(['satchel','backpack','amulet','mask','belt']);
export function createAccessory(THREE,options={}){
  let seed=(Number(options.seed)>>>0)||0x945b31ae;
  const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
  const variant=ACCESSORY_VARIANTS.includes(options.variant)?options.variant:ACCESSORY_VARIANTS[Math.floor(rnd()*5)];
  const S=Math.max(.65,Math.min(1.5,(Number(options.height)||1.8)/1.8));
  const side=options.side==='left'?-1:1;
  const root=new THREE.Group();root.name='accessory:'+variant;root.scale.setScalar(S);
  const geo=[],owned=[];
  const mat=(color,metalness=0,roughness=.88)=>{const m=new THREE.MeshStandardMaterial({color,metalness,roughness});owned.push(m);return m};
  const leather=options.material||mat(options.color??0x614335),dark=mat(0x302320),seam=mat(0xb38b62),metal=mat(0xb7a17a,.65,.42),cloth=mat(0x484953),gem=mat(0x447f78,.2,.32);
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  function add(name,g,m){geo.push(g);const mesh=new THREE.Mesh(g,m);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh}
  function tube(name,pts,r,m,closed=false){return add(name,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),closed),Math.max(12,pts.length*3),r,6,closed),m)}
  // Rounded, asymmetric sewn profiles; actual closed volumes, not flat cards.
  function loft(name,rings,m,N=32){const p=[],ix=[];
    for(const [y,rx,rz,cx,cz] of rings)for(let j=0;j<N;j++){
      const t=j*Math.PI*2/N,c=Math.cos(t),s=Math.sin(t);
      const q=a=>Math.sign(a)*Math.pow(Math.abs(a),.75);
      p.push(cx+rx*q(c),y,cz+rz*q(s));
    }
    for(let k=0;k<rings.length-1;k++)for(let j=0;j<N;j++){
      const a=k*N+j,b=k*N+(j+1)%N;ix.push(a,a+N,b,b,a+N,b+N)}
    const top=(rings.length-1)*N;
    for(let j=1;j<N-1;j++)ix.push(0,j,j+1,top,top+j+1,top+j);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return add(name,g,m)
  }
  function buckle(x,y,z,w=.035,h=.025){tube('cast-buckle',[[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z]],.004,metal,true);tube('buckle-pin',[[x-w,y,z+.002],[x+w,y,z+.002]],.003,metal)}
  let attachment='character.waist';
  if(variant==='satchel'||variant==='backpack'){
    const back=variant==='backpack',w=back?.19:.115,h=back?.40:.22,d=back?.105:.065,z=back?-.12:.025;
    const x=back?0:side*.05, sign=back?-1:1;
    attachment=back?'character.back':'character.hip';
    loft('sewn-leather-body',[[-h,.78*w,.6*d,x,z],[-h*.89,w,d,x,z],[-h*.35,w*(.95+rnd()*.05),d,x,z],[-.02,w*.84,d*.72,x,z],[.015,w*.7,d*.42,x,z]],leather);
    loft('overlapping-flap',[[-h*.35,w*.75,.018,x,z+sign*d*.87],[-h*.25,w*.91,.025,x,z+sign*d*.88],[-.005,w*.86,.038,x,z+sign*d*.48],[.018,w*.7,.02,x,z]],dark);
    tube('bound-seam',[[x-w*.75,-h*.35,z+sign*d*.88],[x-w*.45,-h*.39,z+sign*d],[x,-h*.41,z+sign*d*1.04],[x+w*.45,-h*.39,z+sign*d],[x+w*.75,-h*.35,z+sign*d*.88]],.003,seam);
    for(const u of back?[-.55,.55]:[0]){const xx=x+w*u;tube('retaining-strap',[[xx,.015,z],[xx,-.05,z+sign*d],[xx,-h*.45,z+sign*d*1.09]],.012,leather);buckle(xx,-h*.36,z+sign*d*1.1,.017,.021)}
    if(back){for(const s of [-1,1])tube('shoulder-harness',[[s*.13,.015,z],[s*.14,.035,.005],[s*.15,-.18,.075],[s*.13,-.31,.025],[s*.13,-h*.75,z]],.014,leather)}
    else tube('belt-loop',[[x-.04,0,z],[x-.04,.045,z-.015],[x+.04,.045,z-.015],[x+.04,0,z]],.009,leather);
  }else if(variant==='amulet'){
    attachment='character.neck';
    tube('neck-chain',[[-.09,.025,0],[-.085,-.03,.09],[-.045,-.10,.14],[0,-.135,.155],[.045,-.10,.14],[.085,-.03,.09],[.09,.025,0]],.004,metal);
    loft('engraved-setting',[[-.22,.008,.008,0,.16],[-.19,.037,.013,0,.16],[-.15,.031,.014,0,.16],[-.135,.01,.008,0,.16]],metal,12);
    loft('faceted-inlay',[[-.208,.002,.002,0,.174],[-.18,.023,.009,0,.175],[-.154,.002,.002,0,.174]],gem,8);
  }else if(variant==='mask'){
    attachment='character.face';
    // Curved solid mask with two independent eye apertures formed by rim loops.
    for(const s of [-1,1]){
      tube('orbital-rim',[[s*.012,.025,.105],[s*.043,.052,.096],[s*.078,.032,.072],[s*.082,-.012,.064],[s*.048,-.023,.095],[s*.017,-.005,.11]],.013,metal,true);
      tube('temple-strap',[[s*.08,.012,.065],[s*.105,.012,.01],[s*.095,.012,-.06]],.008,leather);
    }
    loft('sculpted-nose-bridge',[[-.065,.018,.017,0,.115],[-.035,.032,.025,0,.117],[.022,.018,.016,0,.112],[.048,.009,.006,0,.10]],metal,16);
    tube('lower-cheek-trim',[[-.073,-.023,.077],[-.052,-.063,.104],[0,-.08,.13],[.052,-.063,.104],[.073,-.023,.077]],.011,cloth);
  }else{
    const rx=.17,rz=.105;loft('shaped-belt',[[-.025,rx,rz,0,0],[.025,rx,rz,0,0],[.025,rx-.009,rz-.009,0,0],[-.025,rx-.009,rz-.009,0,0]],leather,40);
    buckle(0,0,rz+.008,.038,.025);
    for(const s of [-1,1])tube('belt-keeper',[[s*.08,-.026,.094],[s*.08,.026,.094],[s*.08,.026,.075],[s*.08,-.026,.075]],.005,dark,true);
  }
  const sockets={body:{position:[0,0,0],normal:[0,1,0],type:attachment}};
  root.userData.forgePart={id:'char-accessories',variant,sockets,staticCandidate:true};
  let disposed=false;
  return {object:root,sockets,variant,dispose(){if(disposed)return;disposed=true;for(const g of geo)g.dispose();for(const m of owned)m.dispose()}};
}
