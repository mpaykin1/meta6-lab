// Interchangeable closed dorsal crests; +Y up, +Z forward.
// Mount origin is the middle of the back. The host may supply its dorsal curve.
export const variants=Object.freeze(['obsidian-spines','bone-plates','river-fin','crown-scales','crystal-ridge']);
export function createDragonCrest(THREE,options={}){
 const bound=(v,d,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
 let seed=(options.seed??1)>>>0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rand()*variants.length)];
 const length=bound(options.length,2.1,.35,12),height=bound(options.height,.38,.08,2),width=bound(options.width,.18,.04,1);
 const preset={
 'obsidian-spines':{n:9,sweep:-.48,span:.67,thickness:.54,color:0x444957},
 'bone-plates':{n:7,sweep:-.18,span:.91,thickness:.65,color:0xa99a81},
 'river-fin':{n:13,sweep:-.38,span:1.16,thickness:.29,color:0x497b77},
 'crown-scales':{n:11,sweep:.18,span:.76,thickness:.87,color:0x886340},
 'crystal-ridge':{n:8,sweep:-.22,span:.68,thickness:.82,color:0x647b96}
 }[variant];
 const object=new THREE.Group();object.name='forge-dragon-crest-'+variant;
 const baseColor=new THREE.Color(options.color??preset.color);
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:variant==='crystal-ridge'?.48:.87,metalness:variant==='crystal-ridge'?.12:0});
 const pos=[],rgb=[],idx=[],color=new THREE.Color(),pitch=length/preset.n;
 const curve=z=>{const v=typeof options.backHeight==='function'?options.backHeight(z):0;return Number.isFinite(v)?v:0;};
 // Each spine has a buried, oval root and a solid swept blade, closed at both ends.
 // The negative root depth prevents a visible seam at the supplied dorsal surface.
 for(let i=0;i<preset.n;i++){
   const u=(i+.5)/preset.n,z=(u-.5)*length;
   const envelope=.36+.64*Math.pow(Math.sin(Math.PI*u),.65);
   const h=height*envelope*(.88+.24*rand()),sweep=h*preset.sweep*(.9+.2*rand());
   const halfZ=pitch*preset.span*.5,halfX=width*preset.thickness*.5;
   const base=pos.length/3,steps=variant==='crystal-ridge'?5:10,radial=variant==='crystal-ridge'?6:12;
   for(let k=0;k<=steps;k++){
     const t=k/steps, taper=Math.max(.015,Math.pow(1-t,.72));
     const bulge=variant==='bone-plates'?1+.48*Math.sin(Math.PI*t):1+.13*Math.sin(Math.PI*t);
     for(let j=0;j<radial;j++){
       const a=j*Math.PI*2/radial,zz=z+sweep*t*t+halfZ*taper*bulge*Math.sin(a);
       const x=halfX*taper*Math.cos(a);
       const ridge=variant==='crystal-ridge'?0:.045*Math.sin(a*3+t*8);
       const y=curve(zz)-height*.10+t*(h+height*.10)+ridge*h*Math.sin(Math.PI*t);
       pos.push(x,y,zz);
       color.copy(baseColor).multiplyScalar(.72+.4*t+.1*Math.cos(a*2)+.035*Math.sin(i*9+j*4));
       rgb.push(color.r,color.g,color.b);
     }
   }
   for(let k=0;k<steps;k++)for(let j=0;j<radial;j++){
     const a=base+k*radial+j,b=base+k*radial+(j+1)%radial,c=b+radial,d=a+radial;
     idx.push(a,d,b,b,d,c);
   }
   const bottom=pos.length/3;pos.push(0,curve(z)-height*.10,z);rgb.push(baseColor.r,baseColor.g,baseColor.b);
   const tip=pos.length/3;pos.push(0,curve(z+sweep)+h,z+sweep);rgb.push(baseColor.r,baseColor.g,baseColor.b);
   for(let j=0;j<radial;j++){
     const a=base+j,b=base+(j+1)%radial,c=a+steps*radial,d=b+steps*radial;
     idx.push(bottom,a,b,tip,d,c);
   }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
 geometry.setIndex(idx);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const mesh=new THREE.Mesh(geometry,mat);mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.userData.asciiMaterial='scale';object.add(mesh);
 const sockets={mount:{position:[0,curve(0),0],normal:[0,-1,0],type:'dragon-crest'}};
 object.userData.forgePart={id:'dragon-crest',variant,sockets};
 function dispose(){object.removeFromParent();geometry.dispose();mat.dispose();}
 return {object,sockets,variant,dispose};
}
