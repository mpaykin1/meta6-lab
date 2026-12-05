// Procedural solid hair volumes for the Forge; +Y up, +Z face.
// The root is the scalp centre. A later assembly step fits it to character.head.
export const HAIR_VARIANTS=Object.freeze(['swept','long','braid']);
export function createHair(THREE,options={}){
  let seed=(Number(options.seed)>>>0)||0x9e3779b9;
  const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};
  const variant=HAIR_VARIANTS.includes(options.variant)?options.variant:HAIR_VARIANTS[Math.floor(rnd()*3)];
  const scale=Number.isFinite(options.scale)?Math.max(.65,Math.min(1.6,options.scale)):1;
  const root=new THREE.Group();root.name='character-hair:'+variant;root.scale.setScalar(scale);
  const base=options.color??0x49352c;
  const material=options.material||new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.83});
  const pos=[],indices=[],colors=[],color=new THREE.Color(base);
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  function vertex(p,t){pos.push(p.x,p.y,p.z);colors.push(color.r*t,color.g*t,color.b*t);}
  // Ellipsoidal scalp shell, closed beneath the hairline.
  const n=40,m=13,offset=pos.length/3;
  for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n,front=Math.max(0,Math.cos(a)),back=Math.max(0,-Math.cos(a));
    const end=1.38-.44*front+.48*back+.065*Math.sin(5*a);
    const t=.012+(end-.012)*j/m, wave=1+.035*Math.sin(9*a+t*4);
    vertex(V(.108*Math.sin(t)*Math.sin(a)*wave,.112*Math.cos(t),.119*Math.sin(t)*Math.cos(a)*wave),.88+.12*Math.sin(a*7+t*3)**2);
  }
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const a=offset+j*n+i,b=offset+j*n+(i+1)%n;
    indices.push(a,a+n,b,b,a+n,b+n);
  }
  for(let i=1;i<n-1;i++){indices.push(offset,offset+i,offset+i+1);const k=offset+m*n;indices.push(k,k+i+1,k+i);}
  // Tapered swept lock: closed rings transported along a curved centreline.
  function lock(points,width,depth,phase){
    const curve=new THREE.CatmullRomCurve3(points),segments=16,sides=9,start=pos.length/3;
    for(let j=0;j<=segments;j++){
      const t=j/segments,p=curve.getPoint(t),axis=curve.getTangent(t).normalize();
      const ref=Math.abs(axis.z)>.94?V(1,0,0):V(0,0,1);
      const u=axis.clone().cross(ref).normalize(),v=axis.clone().cross(u).normalize();
      const taper=Math.max(.025,Math.pow(1-t,.6))*(.82+.18*Math.sin(Math.PI*t));
      for(let i=0;i<sides;i++){
        const a=2*Math.PI*i/sides;
        const q=p.clone().addScaledVector(u,Math.cos(a)*width*taper).addScaledVector(v,Math.sin(a)*depth*taper);
        vertex(q,.74+.24*(.5+.5*Math.cos(a*2+phase+t*3)));
      }
    }
    for(let j=0;j<segments;j++)for(let i=0;i<sides;i++){
      const a=start+j*sides+i,b=start+j*sides+(i+1)%sides;
      indices.push(a,b,a+sides,b,b+sides,a+sides);
    }
    for(let i=1;i<sides-1;i++){indices.push(start,start+i+1,start+i);const k=start+segments*sides;indices.push(k,k+i,k+i+1);}
  }
  // Locks follow the skull rather than floating above it.
  for(let i=0;i<14;i++){
    const a=i/13*2.24-1.12, jitter=(rnd()-.5)*.012;
    lock([V(.012,.108,-.013),V(Math.sin(a)*.066+.018,.105,.044),
      V(Math.sin(a)*.094+.018,.068,.091),V(Math.sin(a)*.098+.026,.025+jitter,.104)],
      .015+rnd()*.005,.009,i*.8);
  }
  for(const side of [-1,1])for(let i=0;i<7;i++){
    const f=i/6, x=side*(.075+.027*f),z=.077-.16*f;
    const y=variant==='swept'?-.028:-.21-.05*rnd();
    lock([V(side*.046,.099,-.026),V(x,.052,z),V(side*.112,-.025,z-.01),
      V(side*(variant==='swept'?.087:.115),y,z-.055)],.017,.011,i+side);
  }
  if(variant==='braid'){
    for(let strand=0;strand<3;strand++){
      const p=[];
      for(let i=0;i<=18;i++){const t=i/18,a=t*8*Math.PI+strand*2*Math.PI/3;
        const r=.022*(1-.72*t);p.push(V(Math.cos(a)*r,-.065-.32*t,-.108-.025*t+Math.sin(a)*r));}
      lock(p,.016,.016,strand);
    }
  }else{
    for(let i=0;i<10;i++){
      const a=(i/9-.5)*2.3,x=Math.sin(a)*.093;
      const y=variant==='long'?-.24-rnd()*.06:-.073-rnd()*.02;
      lock([V(x*.48,.093,-.065),V(x,.015,-.118),V(x*.95,y*.6,-.13),V(x*.82,y,-.115)],.018,.012,i);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true;
  mesh.userData.asciiMaterial='hair';root.add(mesh);
  const sockets=Object.freeze({scalp:{position:[0,0,0],normal:[0,-1,0],type:'character.scalp'},crown:{position:[0,.12*scale,0],normal:[0,1,0],type:'character.headwear'}});
  root.userData.hair={variant,sockets,staticCandidate:true};
  return {object:root,sockets,variant,dispose(){geometry.dispose();if(!options.material)material.dispose();}};
}
