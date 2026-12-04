// ASCII Forge: hollow architectural chimney, Y up. Real ASCII scans the returned meshes.
export const variants=Object.freeze(['gothic','tudor','round','industrial','ruined']);
export function createChimney(THREE,options={}){
  const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
  let seed=(options.seed??1)>>>0;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rng()*variants.length)];
  const h=clamp(options.height,3.2,.7,16),r=clamp(options.radius,.46,.12,Math.min(2,h*.35));
  const wear=clamp(options.wear,.24,0,1),phase=rng()*Math.PI*2;
  const root=new THREE.Group();root.name='forge-chimney-'+variant;
  const tint=new THREE.Color(options.color??({gothic:0x77727d,tudor:0x946854,round:0x827a70,industrial:0x6a6260,ruined:0x817b72})[variant]);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94});
  const n=64,courses=Math.max(8,Math.min(48,Math.round(h/r*2.1)));
  const exponent=variant==='round'||variant==='industrial'?1:variant==='gothic'?.7:.34;
  const twist=variant==='tudor'?Math.PI*.7:0;
  const wall=.24;
  const rimY=a=>variant==='ruined'?1-(.045+.025*wear)*Math.pow(.5+.5*Math.sin(3*a+phase),2)-.04*Math.max(0,Math.cos(5*a-phase)):1;
  const profile=[[0,1.22,0],[.025,1.22,0],[.05,1.08,0],[.075,1.08,0]];
  const taper=variant==='industrial'?.72:variant==='gothic'?.86:.97;
  for(let j=0;j<courses;j++){
    const y=.08+.80*j/courses,dy=.80/courses;
    const rad=1+(taper-1)*j/courses;
    profile.push([y,rad*.97,0],[y+dy*.14,rad,0],[y+dy*.82,rad,0],[y+dy*.97,rad*.97,0]);
  }
  const crown=variant==='gothic'?1.28:variant==='industrial'?.99:1.20;
  profile.push([.89,taper,0],[.91,crown,0],[.94,crown,0],[.96,crown*.92,0],[1,crown*.92,0],
    [1,taper-wall,1],[.94,taper-wall,1],[.08,1-wall,1],[0,1-wall,1]);
  const pos=[],rgb=[],idx=[],color=new THREE.Color();
  for(let j=0;j<profile.length;j++){
    const [y,rad,inner]=profile[j];
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2;
      const course=Math.floor((y-.08)/.80*courses+.0001);
      const seam=Math.pow(.5+.5*Math.cos(a*8+(course%2)*Math.PI),18);
      const fluting=variant==='gothic'? .065*Math.cos(a*8):0;
      const chipped=wear*.018*Math.sin(a*13+phase)*Math.sin(y*47+phase);
      const rr=r*(rad+(inner?0:fluting-chipped-.025*seam*Math.sin(Math.PI*y)));
      const x=Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),exponent)*rr;
      const z=Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),exponent)*rr;
      const angle=twist*y;
      const topFade=Math.max(0,(y-.89)/.11);
      const yy=h*(y+(rimY(a)-1)*topFade);
      pos.push(x*Math.cos(angle)-z*Math.sin(angle),yy,x*Math.sin(angle)+z*Math.cos(angle));
      const soot=Math.max(0,(y-.76)/.24);
      const shade=inner?.32+.12*(1-soot):1-.18*soot-.12*seam+.055*Math.sin(course*2.7+a*4+phase)-.06*wear*Math.sin(a*9-y*21)**2;
      color.copy(tint).multiplyScalar(shade);rgb.push(color.r,color.g,color.b);
      const p=j*n+i,q=j*n+(i+1)%n,up=((j+1)%profile.length)*n;
      idx.push(p,up+i,up+(i+1)%n,p,up+(i+1)%n,q);
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));geo.setIndex(idx);geo.computeVertexNormals();
  const masonry=new THREE.Mesh(geo,mat);masonry.name='hollow-coursed-masonry';masonry.userData.asciiMaterial='stone';root.add(masonry);
  // Gothic crown finials are beveled carved stone, seated on the rim.
  if(variant==='gothic'){
    const finialMat=new THREE.MeshStandardMaterial({color:tint.clone().multiplyScalar(.92),roughness:.92});
    const shape=new THREE.Shape();
    shape.moveTo(-r*.13,0);shape.lineTo(r*.13,0);shape.lineTo(r*.09,r*.22);
    shape.quadraticCurveTo(r*.18,r*.26,r*.09,r*.34);shape.lineTo(0,r*.54);
    shape.lineTo(-r*.09,r*.34);shape.quadraticCurveTo(-r*.18,r*.26,-r*.09,r*.22);shape.closePath();
    const g=new THREE.ExtrudeGeometry(shape,{depth:r*.12,bevelEnabled:true,bevelSize:r*.018,bevelThickness:r*.018,bevelSegments:1,curveSegments:6});g.translate(0,0,-r*.06);
    for(let i=0;i<4;i++){const a=i*Math.PI/2;const m=new THREE.Mesh(g,finialMat);m.position.set(Math.cos(a)*r*1.04,h-r*.018,Math.sin(a)*r*1.04);m.rotation.y=-a+Math.PI/2;m.userData.asciiMaterial='stone';root.add(m);}
  }
  const sockets={foundation:{position:[0,0,0],normal:[0,-1,0],radius:r*1.22},smoke:{position:[0,h,0],normal:[0,1,0],radius:r*(taper-wall)}};
  root.userData.forgePart={id:'arch-chimney',variant,sockets};
  return {object:root,sockets,variant};
}
