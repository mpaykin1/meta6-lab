// ASCII Forge: volumetric window insert. +Y up, +Z front, origin at sill.
// Renderer and GPU Real ASCII pass are supplied by the host.
export const variants = Object.freeze(['gothic','rose','timber','slit','stained']);
export function createWindow(THREE, options = {}) {
  const bound=(v,f,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):f;
  let seed=(options.seed??1)>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(random()*variants.length)];
  const w=bound(options.width,1.1,.35,4), h=bound(options.height,2.1,.55,6);
  const d=bound(options.depth,.16,.06,.65), wear=bound(options.wear,.25,0,1);
  const t=Math.min(w,h)*(.075+random()*.025);
  const pointed=variant==='gothic'||variant==='stained';
  const root=new THREE.Group();root.name='forge-window-'+variant;
  const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.78,...extra});
  const frame=material(options.color??(variant==='timber'?0x685047:0xa39b91));
  const lead=material(0x49454e,{metalness:.3});
  const palette=variant==='stained'||variant==='rose'?[0x476c99,0x9b5448,0x69917b,0xc4a36b]:[0x72838c,0x9aabb0];
  const panes=palette.map(c=>material(c,{roughness:.35,emissive:c,emissiveIntensity:.07+random()*.08}));
  function contour(path, inset=0) {
    const a=w/2-inset, bottom=inset, top=h-inset;
    if(variant==='rose'){
      // Elliptical frame constrained to the available opening.
      path.absellipse(0,h/2,a,(top-bottom)/2,0,Math.PI*2,false,0);
    }else{
      const shoulder=pointed?Math.max(bottom+.08,top-w*.72):top;
      path.moveTo(-a,bottom);path.lineTo(a,bottom);path.lineTo(a,shoulder);
      if(pointed){
        path.quadraticCurveTo(a*.9,shoulder+(top-shoulder)*.52,0,top);
        path.quadraticCurveTo(-a*.9,shoulder+(top-shoulder)*.52,-a,shoulder);
      }else path.lineTo(-a,top);
      path.closePath();
    }
    return path;
  }
  function extrude(shape, depth, z, mat, kind){
    const g=new THREE.ExtrudeGeometry(shape,{depth,steps:1,curveSegments:18,bevelEnabled:false});
    const mesh=new THREE.Mesh(g,mat);mesh.position.z=z;mesh.userData.asciiMaterial=kind;root.add(mesh);return mesh;
  }
  function ring(inset, thickness, depth, z, mat){
    const shape=contour(new THREE.Shape(),inset);
    shape.holes.push(contour(new THREE.Path(),inset+thickness));
    return extrude(shape,depth,z,mat,variant==='timber'?'wood':'stone');
  }
  ring(0,t,d,-d/2,frame);
  ring(t*.12,t*.30,d*.22,d*.5,frame);
  const inner=t*1.03, a=w/2-inner, bottom=inner, top=h-inner;
  const glassZ=-d*.14;
  const glazed=options.glazed!==false&&variant!=='slit';
  // Solid colored glass rather than alpha planes; depth sorting stays deterministic.
  if(glazed)extrude(contour(new THREE.Shape(),inner),d*.12,glassZ,panes[0],'glass');
  function segment(x1,y1,x2,y2,r,z=glassZ+d*.12,mat=lead){
    const len=Math.hypot(x2-x1,y2-y1);if(len<1e-5)return;
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,6),mat);
    mesh.position.set((x1+x2)/2,(y1+y2)/2,z);
    mesh.rotation.z=Math.atan2(-(x2-x1),y2-y1);mesh.userData.asciiMaterial='metal';root.add(mesh);
  }
  function polygon(points,mat){
    const s=new THREE.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
    extrude(s,d*.035,glassZ+d*.121,mat,'glass');
  }
  const bar=t*.24;
  if(variant==='rose'){
    const cy=h/2, ry=(top-bottom)/2, count=6+2*Math.floor(random()*3);
    for(let i=0;i<count;i++){
      const q=i*Math.PI*2/count, q2=(i+1)*Math.PI*2/count;
      const p=[a*.94*Math.cos(q),cy+ry*.94*Math.sin(q)];
      if(glazed)polygon([[0,cy],p,[a*.94*Math.cos((q+q2)/2),cy+ry*.94*Math.sin((q+q2)/2)],[a*.94*Math.cos(q2),cy+ry*.94*Math.sin(q2)]],panes[i%panes.length]);
      segment(0,cy,p[0],p[1],bar);
      const m=(q+q2)/2;
      segment(a*.45*Math.cos(q),cy+ry*.45*Math.sin(q),a*.48*Math.cos(m),cy+ry*.48*Math.sin(m),bar*.75);
      segment(a*.48*Math.cos(m),cy+ry*.48*Math.sin(m),a*.45*Math.cos(q2),cy+ry*.45*Math.sin(q2),bar*.75);
    }
  }else if(pointed){
    const shoulder=Math.max(bottom+.08,top-w*.72);
    const mid=bottom+(shoulder-bottom)*.55;
    if(glazed&&variant==='stained'){
      for(let row=0;row<2;row++)for(let col=0;col<2;col++){
        const x0=-a+col*a,x1=x0+a,y0=row?mid:bottom,y1=row?shoulder:mid;
        polygon([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],panes[(row*2+col+1)%panes.length]);
      }
    }
    segment(0,bottom,0,top,bar);
    segment(-a,mid,a,mid,bar);
    segment(-a,shoulder,0,shoulder+(top-shoulder)*.38,bar*.75);
    segment(a,shoulder,0,shoulder+(top-shoulder)*.38,bar*.75);
  }else if(variant==='slit'){
    for(const y of [bottom+(top-bottom)*.35,bottom+(top-bottom)*.68])segment(-a,y,a,y,bar*1.25);
  }else{
    segment(0,bottom,0,top,bar*1.4);
    for(const u of [.34,.67])segment(-a,bottom+(top-bottom)*u,a,bottom+(top-bottom)*u,bar);
    // Seeded discoloration stays on the frame, never across the aperture.
    for(let i=0;i<Math.floor(wear*5);i++){
      const y=bottom+random()*(top-bottom);
      segment(-w/2+t*.45,y,-w/2+t*.55,y+t*.3,bar*.45,d*.73,lead);
    }
  }
  const sockets={facade:{position:[0,0,0],normal:[0,0,-1],width:w,height:h},sill:{position:[0,0,0],normal:[0,-1,0]},header:{position:[0,h,0],normal:[0,1,0]}};
  root.userData.forgePart={id:'arch-window',variant,sockets};
  return {object:root,sockets,variant};
}
