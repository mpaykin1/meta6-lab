// Detachable rigid armor for the dragon torso (+Y up, +Z forward).
// Body profile matches parts/dragons/body.js; no duplicate creature or renderer.
export const variants=Object.freeze(['lamellar','forged','bone','ceremonial','saddle']);
const bodyProfiles={slender:[2.5,.56,.67],massive:[2.8,.83,.92],serpentine:[3.5,.38,.43],armored:[2.7,.72,.78],bony:[2.6,.48,.69]};
const sections=[[-.50,.37,.40],[-.43,.65,.67],[-.31,.91,.87],[-.17,1,.98],[0,.91,1],[.16,.82,.94],[.31,.77,.78],[.42,.62,.59],[.50,.43,.39]];
const styles={lamellar:[7,0x596a76,0xb09b74,.65],forged:[4,0x363f49,0x82786c,.85],bone:[5,0xa89a7c,0x645343,.58],ceremonial:[6,0x695843,0xc7a360,.72],saddle:[3,0x654939,0x9a754a,.70]};
export function createDragonArmor(THREE,options={}){
 let seed=(options.seed??1)>>>0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
 const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rand()*variants.length)];
 const [count,base,edge,span]=styles[variant];
 const profile=bodyProfiles[options.bodyVariant]??bodyProfiles.slender;
 const size=clamp(options.size,1,.25,4),L=profile[0]*size*clamp(options.length,1,.75,1.4);
 const W=profile[1]*size*clamp(options.thickness,1,.75,1.3),H=profile[2]*size;
 const wear=clamp(options.wear,.25,0,1),gauge=clamp(options.gauge,.035,.018,.065)*size;
 const object=new THREE.Group();object.name='forge-dragon-armor-'+variant;
 const pos=[],cols=[],idx=[],color=new THREE.Color(),metal=new THREE.Color(options.color??base),trim=new THREE.Color(edge);
 function shape(t){
   const z=t-.5;let i=0;while(i<sections.length-2&&z>sections[i+1][0])i++;
   const a=sections[i],b=sections[i+1],u=(z-a[0])/(b[0]-a[0]),s=u*u*(3-2*u);
   return [a[1]+(b[1]-a[1])*s,a[2]+(b[2]-a[2])*s];
 }
 // Curved beveled shells, paired below the dorsal crest; leave wing roots clear.
 function plate(t0,t1,side,n){
   const nu=10,nv=8,offset=pos.length/3,phase=rand()*6.283;
   const stride=(nu+1)*(nv+1),start=.24,finish=start+span;
   for(let shell=0;shell<2;shell++)for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
     const u=i/nu,v=j/nv,arch=Math.sin(Math.PI*u),tip=Math.sin(Math.PI*v);
     const t=t0+(t1-t0)*v+(variant==='bone'?.022:.012)*(1-arch)*Math.cos(v*Math.PI);
     const a=start+(finish-start)*u;
     const angle=side>0?a:Math.PI-a;
     const [w,h]=shape(t);
     const bevel=Math.min(1,Math.min(u,1-u,v,1-v)*10);
     const relief=variant==='lamellar'?Math.sin(v*Math.PI*3)**2*.018:variant==='bone'?tip*arch*.065:variant==='forged'?tip*arch*.035:tip*arch*.025;
     // Stand off from scales and breathing envelope. The inner surface is also closed.
     const gap=.105*size+(shell===0?gauge*(.65+.35*bevel)+relief*size:0);
     pos.push(side*(W*w*Math.cos(a)+gap*Math.cos(a)),H*h*Math.sin(angle)+.13*H*Math.sin(Math.PI*t)+gap*Math.sin(a),(t-.5)*L);
     const border=bevel<.7?.62:0;
     color.copy(metal).lerp(trim,border+(variant==='ceremonial'?.16*arch:0));
     color.multiplyScalar(1-.12*wear*(.5+.5*Math.sin(i*2.4+j*1.3+phase))+(shell===0?.06*arch:0));
     cols.push(color.r,color.g,color.b);
   }
   const k=(i,j,s=0)=>offset+s*stride+j*(nu+1)+i;
   const tri=(a,b,c,flip)=>idx.push(a,...(flip?[c,b]:[b,c]));
   for(let s=0;s<2;s++)for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
     const a=k(i,j,s),b=k(i+1,j,s),c=k(i+1,j+1,s),d=k(i,j+1,s),flip=(side<0)!==(s===1);
     tri(a,b,d,flip);tri(b,c,d,flip);
   }
   const perimeter=[];
   for(let i=0;i<=nu;i++)perimeter.push(k(i,0));
   for(let j=1;j<=nv;j++)perimeter.push(k(nu,j));
   for(let i=nu-1;i>=0;i--)perimeter.push(k(i,nv));
   for(let j=nv-1;j>0;j--)perimeter.push(k(0,j));
   for(let i=0;i<perimeter.length;i++){
     const a=perimeter[i],b=perimeter[(i+1)%perimeter.length];
     tri(b,a,a+stride,side<0);tri(b,a+stride,b+stride,side<0);
   }
 }
 // Avoid leg and wing joints: mount between rear shoulder and forward wing sockets.
 const lo=.31,hi=.59;
 for(let n=0;n<count;n++){
   const step=(hi-lo)/count,t0=lo+n*step,t1=t0+step*.88;
   plate(t0,t1,1,n);plate(t0,t1,-1,n);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
 geometry.setIndex(idx);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:variant==='bone'||variant==='saddle'?.83:.54,metalness:variant==='bone'||variant==='saddle'?.04:.52});
 const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.asciiMaterial='armor';object.add(mesh);
 const sockets={body:{position:[0,0,0],normal:[0,1,0],type:'dragon-body-armor'}};
 if(variant==='saddle')sockets.rider={position:[0,H+.24*size,-.05*L],normal:[0,1,0],type:'rider'};
 object.userData.forgePart={id:'dragon-armor',variant,sockets};
 // Rigid attachment follows its parent torso; no independent idle wobble.
 function update(){}
 function dispose(){object.removeFromParent();geometry.dispose();material.dispose();}
 return {object,sockets,variant,update,dispose};
}
