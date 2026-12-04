// ASCII Forge: volumetric doors, local +Y up, +Z front. Real ASCII pass is owned by caller.
export const DOOR_VARIANTS=Object.freeze(['gothic','double','portcullis']);
export function createDoor(THREE, options={}){
  const bound=(n,d,a,b)=>Number.isFinite(n)?Math.min(b,Math.max(a,n)):d;
  const w=bound(options.width,2.1,1.2,5),h=bound(options.height,3.1,2,7);
  const depth=bound(options.depth,.23,.12,.5);
  let seed=(Number(options.seed)>>>0)||713;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const variant=DOOR_VARIANTS.includes(options.variant)?options.variant:DOOR_VARIANTS[Math.floor(random()*3)];
  const root=new THREE.Group();root.name='forge-door-'+variant;
  const geometries=new Set(),materials=new Set();
  function material(color,metalness=0){
    const m=new THREE.MeshStandardMaterial({color,roughness:.84-metalness*.4,metalness});
    materials.add(m);return m;
  }
  const stone=options.stoneMaterial||material(0x827b78), iron=options.ironMaterial||material(0x50535b,.65);
  const brass=material(0x9d8156,.55);
  const woods=Array.from({length:5},(_,i)=>material(new THREE.Color(options.color??0x775847).multiplyScalar(.85+i*.065)));
  const archRise=Math.min(w*.56,h*.32), spring=h-archRise;
  const top=x=>spring+archRise*Math.pow(Math.max(0,1-2*Math.abs(x)/w),.7);
  function add(parent,g,m,x=0,y=0,z=0,kind='stone'){
    geometries.add(g);const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);
    mesh.userData.asciiMaterial=kind;parent.add(mesh);return mesh;
  }
  function profile(parent,points,thickness,m,z,kind){
    const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
    return add(parent,new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1,steps:1}),m,0,0,z,kind);
  }
  function tube(parent,points,r,m,kind='metal'){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    return add(parent,new THREE.TubeGeometry(curve,Math.max(8,points.length*3),r,6,false),m,0,0,0,kind);
  }
  // Voussoirs form an open, genuinely volumetric arch; no hidden solid wall.
  const surround=w*.085;
  for(const side of [-1,1]){
    const n=7;
    for(let i=0;i<n;i++){
      const y0=i*spring/n+.014,y1=(i+1)*spring/n-.014;
      const x=side*w/2;
      profile(root,[[x,y0],[x+side*surround,y0],[x+side*surround,y1],[x,y1]],depth*1.7,stone,-depth*.85,'stone');
    }
    for(let i=0;i<7;i++){
      const a=i/7,b=(i+1)/7, x0=side*w/2*(1-a),x1=side*w/2*(1-b);
      const y0=top(x0),y1=top(x1),dx=side*surround*(1-a),dx1=side*surround*(1-b);
      profile(root,[[x0,y0],[x0+dx,y0+surround*a],[x1+dx1,y1+surround*b],[x1,y1]],depth*1.7,stone,-depth*.85,'stone');
    }
  }
  const moving=[];
  function woodenLeaf(x0,x1,hinge){
    const pivot=new THREE.Group();pivot.position.x=hinge;root.add(pivot);moving.push(pivot);
    const n=Math.max(5,Math.round((x1-x0)/w*12)),step=(x1-x0)/n;
    for(let i=0;i<n;i++){
      const a=x0+step*i+.011,b=x0+step*(i+1)-.011;
      const points=[[a-hinge,.025],[b-hinge,.025]];
      for(let j=5;j>=0;j--){const x=a+(b-a)*j/5;points.push([x-hinge,top(x)-.035]);}
      profile(pivot,points,depth,woods[Math.floor(random()*woods.length)],-depth/2,'wood');
    }
    const span=x1-x0;
    for(const y of [spring*.28,spring*.78]){
      const a=x0-hinge+.065,b=x1-hinge-.065;
      for(const z of [-depth*.61,depth*.61]){
        tube(pivot,[[a,y,z],[a+span*.28,y+.055,z],[b-span*.12,y-.045,z],[b,y,z]],w*.018,iron);
        for(const x of [a+span*.12,b-span*.14]){
          const r=w*.018;add(pivot,new THREE.IcosahedronGeometry(r,1),brass,x,y,z,'metal');
        }
      }
    }
    const x=(hinge===x0?x1-span*.18:x0+span*.18)-hinge;
    for(const side of [-1,1]){
      const ring=add(pivot,new THREE.TorusGeometry(w*.043,w*.009,7,18),brass,x,spring*.57,side*(depth*.5+w*.035),'metal');
      ring.rotation.x=side*.18;
    }
    return pivot;
  }
  if(variant==='portcullis'){
    const gate=new THREE.Group();root.add(gate);moving.push(gate);
    const z=0,r=w*.018;
    for(let i=0;i<9;i++){
      const x=-w*.46+w*.92*i/8;
      tube(gate,[[x,.12,z],[x,spring*.5,z],[x,top(x)-.04,z]],r,iron);
      const tip=add(gate,new THREE.ConeGeometry(r*1.65,.17,5),iron,x,.085,z,'metal');tip.rotation.z=Math.PI;
    }
    for(let i=0;i<4;i++){
      const y=spring*(.19+.22*i);
      tube(gate,[[-w*.46,y,z],[0,y,z],[w*.46,y,z]],r*.9,iron);
      for(let j=0;j<9;j++)add(gate,new THREE.IcosahedronGeometry(r*1.25,0),brass,-w*.46+w*.92*j/8,y,z+r,'metal');
    }
  }else if(variant==='double'){
    woodenLeaf(-w/2+.02,-.012,-w/2+.02);woodenLeaf(.012,w/2-.02,w/2-.02);
  }else woodenLeaf(-w/2+.02,w/2-.02,-w/2+.02);
  let openness=0,target=0,velocity=0;
  const setOpen=value=>{target=typeof value==='boolean'?Number(value):bound(value,0,0,1);};
  function update(dt){
    let left=bound(dt,0,0,.1);
    while(left>1e-6){const step=Math.min(left,1/120);velocity+=(target-openness)*36*step;velocity*=Math.exp(-11*step);openness+=velocity*step;left-=step;
      if(openness<0||openness>1){openness=Math.min(1,Math.max(0,openness));velocity=0;}}
    if(Math.abs(target-openness)<.0005&&Math.abs(velocity)<.002){openness=target;velocity=0;}
    if(variant==='portcullis')moving[0].position.y=openness*(h+.16);
    else moving.forEach((p,i)=>p.rotation.y=(i===1?1:-1)*openness*Math.PI*.52);
    return openness;
  }
  const sockets={base:{position:[0,0,0],normal:[0,-1,0]},top:{position:[0,h+surround,0],normal:[0,1,0]},
    left:{position:[-w/2-surround,spring*.5,0],normal:[-1,0,0]},right:{position:[w/2+surround,spring*.5,0],normal:[1,0,0]}};
  function dispose(){for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}
  return {object:root,sockets,variant,setOpen,update,get openness(){return openness;},dispose,clearance:{width:w,height:h}};
}
