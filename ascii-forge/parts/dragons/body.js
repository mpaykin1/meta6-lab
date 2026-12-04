// Closed sculpted dragon torso. +Y up, +Z forward; socket coordinates are local.
export const variants=Object.freeze(['slender','massive','serpentine','armored','bony']);
const profiles={
 slender:{length:2.5,width:.56,height:.67,color:0x586b5d,crest:.16},
 massive:{length:2.8,width:.83,height:.92,color:0x69584e,crest:.19},
 serpentine:{length:3.5,width:.38,height:.43,color:0x47736b,crest:.12},
 armored:{length:2.7,width:.72,height:.78,color:0x4e5968,crest:.23},
 bony:{length:2.6,width:.48,height:.69,color:0x9b927d,crest:.20}
};
export function createDragonBody(THREE,options={}){
 let seed=(options.seed??1)>>>0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const bounded=(v,d,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
 const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rand()*variants.length)];
 const p=profiles[variant],size=bounded(options.size,1,.25,4);
 const L=p.length*bounded(options.length,1,.75,1.4)*size;
 const W=p.width*bounded(options.thickness,1,.75,1.3)*size,H=p.height*size;
 const wear=bounded(options.wear,.25,0,1),phase=rand()*Math.PI*2;
 const object=new THREE.Group();object.name='forge-dragon-body-'+variant;
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.87});
 const skin=new THREE.Color(options.color??p.color),belly=skin.clone().lerp(new THREE.Color(0xb4a08a),.35),ridge=skin.clone().multiplyScalar(.60);
 const sections=[[-.50,.37,.40],[-.43,.65,.67],[-.31,.91,.87],[-.17,1,.98],[0,.91,1],[.16,.82,.94],[.31,.77,.78],[.42,.62,.59],[.50,.43,.39]];
 const radial=48,axial=64,positions=[],colors=[],indices=[],breath=[];
 const color=new THREE.Color();
 function section(t){
   const z=t-.5;let i=0;while(i<sections.length-2&&z>sections[i+1][0])i++;
   const a=sections[i],b=sections[i+1],u=(z-a[0])/(b[0]-a[0]),s=u*u*(3-2*u);
   return [a[1]+(b[1]-a[1])*s,a[2]+(b[2]-a[2])*s];
 }
 function envelope(t){return Math.sin(Math.PI*t)**2;}
 function surface(t,a){
   const [w,h]=section(t),wave=envelope(t),top=Math.max(0,Math.sin(a)),side=Math.abs(Math.cos(a));
   const scalePattern=Math.cos(a*16+Math.sin(t*29)*1.1)*Math.cos(t*83+a*3);
   const rib=variant==='bony'?.065*Math.cos(t*55)*side:0;
   const plates=variant==='armored'?.06*Math.pow(Math.max(0,Math.cos(t*50+a*2)),4):0;
   const r=1+wave*(scalePattern*(.018+wear*.013)+rib+plates);
   const dorsal=p.crest*size*wave*Math.pow(top,14)*Math.pow(Math.max(0,Math.cos(t*38)),4);
   return [W*w*Math.cos(a)*r,H*h*Math.sin(a)*r+.13*H*Math.sin(Math.PI*t)+dorsal,(t-.5)*L];
 }
 for(let i=0;i<=axial;i++){
   const t=i/axial;
   for(let j=0;j<radial;j++){
     const a=j*Math.PI*2/radial,pt=surface(t,a),bottom=Math.max(0,-Math.sin(a));
     positions.push(...pt);
     // A subtle GPU morph breathes without moving the front/rear attachment rings.
     const fixedRings=[.25,.64,.68];
     const clearance=Math.min(...fixedRings.map(x=>Math.min(1,Math.abs(t-x)/.12)));
     const breathing=.022*envelope(t)*clearance**2*Math.pow(Math.abs(Math.cos(a)),2);
     breath.push(pt[0]*(1+breathing),pt[1]+H*breathing*.2,pt[2]);
     color.copy(skin).lerp(belly,bottom**2*.7).lerp(ridge,Math.max(0,Math.sin(a))**9*.48);
     color.multiplyScalar(1+.045*Math.sin(a*16+t*61+phase)+.025*Math.sin(a*37-t*92));
     colors.push(color.r,color.g,color.b);
   }
 }
 for(let i=0;i<axial;i++)for(let j=0;j<radial;j++){
   const a=i*radial+j,b=i*radial+(j+1)%radial,c=b+radial,d=a+radial;
   indices.push(a,b,d,b,c,d);
 }
 for(const i of [0,axial]){
   const t=i/axial,k=positions.length/3,pt=[0,0,(t-.5)*L];
   positions.push(...pt);breath.push(...pt);colors.push(skin.r,skin.g,skin.b);
   for(let j=0;j<radial;j++){const a=i*radial+j,b=i*radial+(j+1)%radial;indices.push(...(i===0?[k,b,a]:[k,a,b]));}
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 geometry.morphAttributes.position=[new THREE.Float32BufferAttribute(breath,3)];
 geometry.computeBoundingSphere();
 const body=new THREE.Mesh(geometry,mat);body.castShadow=true;body.receiveShadow=true;body.userData.asciiMaterial='scale';object.add(body);
 function sideSocket(t,a,normal,type){return {position:surface(t,a),normal,type};}
 const sockets={
   neck:{position:[0,0,L/2],normal:[0,0,1]},
   tail:{position:[0,0,-L/2],normal:[0,0,-1]},
   wingLeft:sideSocket(.64,Math.PI*.72,[-1,.4,0],'dragon-wing'),
   wingRight:sideSocket(.64,Math.PI*.28,[1,.4,0],'dragon-wing'),
   frontLegLeft:sideSocket(.68,Math.PI*1.22,[-.6,-1,0],'dragon-leg'),
   frontLegRight:sideSocket(.68,Math.PI*1.78,[.6,-1,0],'dragon-leg'),
   rearLegLeft:sideSocket(.25,Math.PI*1.22,[-.6,-1,0],'dragon-leg'),
   rearLegRight:sideSocket(.25,Math.PI*1.78,[.6,-1,0],'dragon-leg')
 };
 function update(time){const t=Number.isFinite(time)?time:0;body.morphTargetInfluences[0]=.5+.5*Math.sin(t*1.65+phase);}
 function dispose(){object.removeFromParent();geometry.dispose();mat.dispose();}
 object.userData.forgePart={id:'dragon-body',variant,sockets};
 update(0);
 return {object,sockets,variant,update,dispose};
}
