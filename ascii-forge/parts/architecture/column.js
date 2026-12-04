// ASCII Forge: carved stone columns, Y up, local socket coordinates.
// The caller owns Three.js, lighting and the GPU Real ASCII pass.
export const variants=Object.freeze(['doric','ionic','gothic','spiral','clustered']);
export function createColumn(THREE,options={}){
  const clamp=(v,d,min,max)=>Number.isFinite(v)?Math.min(max,Math.max(min,v)):d;
  let state=(options.seed??1)>>>0;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(random()*variants.length)];
  const h=clamp(options.height,5,.8,24),r=clamp(options.radius,.42,.08,2);
  const wear=clamp(options.wear,.25,0,1),twist=variant==='spiral'?Math.PI*3:0;
  const ribs=({doric:16,ionic:20,gothic:8,spiral:6,clustered:4})[variant];
  const depth=({doric:.10,ionic:.075,gothic:.19,spiral:.16,clustered:.23})[variant];
  const baseColor=new THREE.Color(options.color??0x807681);
  const stone=new THREE.MeshStandardMaterial({color:baseColor,roughness:.9,vertexColors:true});
  const trim=new THREE.MeshStandardMaterial({color:baseColor.clone().multiplyScalar(1.12),roughness:.85});
  const root=new THREE.Group();root.name='forge-column-'+variant;
  const add=(geo,mat,name)=>{const mesh=new THREE.Mesh(geo,mat);mesh.name=name;mesh.userData.asciiMaterial='stone';root.add(mesh);return mesh;};
  // Continuous capped surface, with shaped plinth, entasis, flutes and cornice.
  // [normalized height, radius, flute amplitude] — no separate floating rings.
  const profile=[
    [0,1.42,0],[.025,1.42,0],[.04,1.30,0],[.06,1.30,0],
    [.075,1.15,0],[.09,1.05,0],[.105,1,0],
  ];
  const levels=48;
  for(let j=0;j<=levels;j++){
    const t=j/levels,y=.11+.72*t;
    const entasis=1-.16*t+.045*Math.sin(Math.PI*t);
    const fade=Math.min(1,t*9,(1-t)*9);
    const groove=(j>1&&j<levels-1&&j%8===0)?-.024:0;
    profile.push([y,entasis+groove,depth*fade]);
  }
  const crown=variant==='gothic'?1.42:variant==='ionic'?1.48:1.30;
  profile.push([.845,.86,0],[.86,.96,0],[.875,.96,0],[.90,1.05,0],
    [.935,crown,0],[.95,crown,0],[.97,1.48,0],[1,1.48,0]);
  const n=ribs*6,positions=[],colors=[],indices=[];
  const phase=random()*Math.PI*2;
  for(let j=0;j<profile.length;j++){
    const [y,radius,amp]=profile[j];
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2;
      const wave=.5-.5*Math.cos(ribs*(a-twist*y));
      const erode=wear*.012*Math.sin(a*7+phase)*Math.sin(Math.PI*y);
      const rad=r*(radius-amp*wave+erode);
      positions.push(Math.cos(a)*rad,y*h,Math.sin(a)*rad);
      const shade=1-.075*wave*amp/depth+.035*Math.sin(a*3+phase)*Math.sin(y*26+phase);
      colors.push(shade,shade,shade);
      if(j<profile.length-1){
        const p=j*n+i,q=j*n+(i+1)%n;
        indices.push(p,p+n,q+n,p,q+n,q);
      }
    }
  }
  const bottom=positions.length/3;positions.push(0,0,0);colors.push(1,1,1);
  const top=positions.length/3;positions.push(0,h,0);colors.push(1,1,1);
  const last=(profile.length-1)*n;
  for(let i=0;i<n;i++){const q=(i+1)%n;indices.push(bottom,i,q,top,last+q,last+i);}
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
  add(geo,stone,'continuous-fluted-masonry');
  // Capitals carry raised carved foliage / spiral ornaments, seated into the stone.
  if(variant==='ionic'||variant==='gothic'||variant==='clustered'){
    const count=variant==='ionic'?4:8;
    for(let i=0;i<count;i++){
      const a=i/count*Math.PI*2;
      if(variant==='ionic'){
        const points=[];
        for(let k=0;k<=36;k++){
          const t=k/36,angle=t*Math.PI*3.7,rad=r*(.32-.28*t);
          points.push(new THREE.Vector3(Math.cos(angle)*rad,Math.sin(angle)*rad,0));
        }
        const ornament=add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),36,r*.045,7,false),trim,'ionic-volute');
        ornament.rotation.y=Math.PI/2-a;
        ornament.position.set(Math.cos(a)*r*1.09,h*.925,Math.sin(a)*r*1.09);
      }else{
        const shape=new THREE.Shape();
        shape.moveTo(0,0);shape.quadraticCurveTo(-r*.34,r*.22,-r*.18,r*.44);
        shape.quadraticCurveTo(-r*.12,r*.54,0,r*.75);
        shape.quadraticCurveTo(r*.12,r*.54,r*.18,r*.44);
        shape.quadraticCurveTo(r*.34,r*.22,0,0);shape.closePath();
        const leaf=add(new THREE.ExtrudeGeometry(shape,{depth:r*.055,bevelEnabled:true,bevelThickness:r*.025,bevelSize:r*.025,bevelSegments:1,curveSegments:5}),trim,'carved-capital-leaf');
        leaf.scale.y=Math.min(1,h*.065/(r*.75));
        leaf.rotation.y=Math.PI/2-a;leaf.rotation.x=-.12;
        leaf.position.set(Math.cos(a)*r*.96,h*.875,Math.sin(a)*r*.96);
      }
    }
  }
  const sockets={foundation:{position:[0,0,0],normal:[0,-1,0],radius:r*1.42},crest:{position:[0,h,0],normal:[0,1,0],radius:r*1.48}};
  root.userData.forgePart={id:'arch-column',variant,sockets};
  return {object:root,sockets,variant};
}
