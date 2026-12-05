// ASCII Forge: sculpted, closed 3D head; forward +Z, neck attachment at origin.
// Use the caller's GPU Real ASCII pass. No sprite, text or screen-space geometry.
export const HEAD_VARIANTS=Object.freeze(['angular','round','weathered','long','broad']);
const profiles={
 angular:{w:.082,h:.246,j:.91,n:1.1,b:1.1},
 round:{w:.091,h:.229,j:1.07,n:.85,b:.85},
 weathered:{w:.083,h:.249,j:.86,n:1.18,b:1.25},
 long:{w:.075,h:.272,j:.87,n:1.15,b:1},
 broad:{w:.098,h:.239,j:1.12,n:.93,b:1.05}
};
export function createHead(THREE,options={}){
 let seed=(Number(options.seed)>>>0)||0x91c4e63b;
 const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
 const variant=HEAD_VARIANTS.includes(options.variant)?options.variant:HEAD_VARIANTS[Math.floor(rnd()*HEAD_VARIANTS.length)];
 const p=profiles[variant], clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const scale=Number.isFinite(options.height)?clamp(options.height,1.2,2.6)/1.8:1;
 const W=p.w*(.97+rnd()*.06), H=p.h, D=W*1.12;
 const root=new THREE.Group();root.name='character-head:'+variant;root.scale.setScalar(scale);
 const owned=[], geos=[];
 function mat(color){const m=new THREE.MeshStandardMaterial({color,roughness:.95});owned.push(m);return m;}
 const skin=options.material||mat(options.color??0xa88a72);
 const crease=mat(0x49362e), eye=mat(0x242724);
 // Cross sections: neck, jaw, cheeks, temples, forehead and crown.
 const rows=[[0,.65,.64,-.012],[.13,.67,.68,-.011],[.24,.72*p.j,.82,.006],[.34,.88*p.j,.91,.005],[.46,.98,.98,0],[.58,1,1,-.005],[.70,.98,1.04,-.008],[.82,.92,1,-.011],[.92,.68,.75,-.014],[1,.002,.002,-.014]];
 function profile(v){
   let k=0;while(k<rows.length-2&&v>rows[k+1][0])k++;
   const a=rows[k],b=rows[k+1],f=clamp((v-a[0])/(b[0]-a[0]),0,1);
   return [1,2,3].map(i=>a[i]+(b[i]-a[i])*f);
 }
 const g=(x,c,s)=>Math.exp(-(((x-c)/s)**2));
 function point(t,v,offset=0){
   const [rx,rz,zc]=profile(v),sn=Math.sin(t),cs=Math.cos(t);
   let x=W*rx*sn,z=D*rz*cs+zc;
   const front=Math.max(0,cs)**5, u=sn*rx;
   // Nose bridge and tip, recessed orbital sockets, brow, cheekbones, lips and chin.
   z+=front*(.019*p.n*g(u,0,.20)*g(v,.49,.14)
      +.014*p.n*g(u,0,.22)*g(v,.425,.055)
      -.011*(g(u,.44,.22)+g(u,-.44,.22))*g(v,.585,.047)
      +.009*p.b*(g(u,.40,.28)+g(u,-.40,.28))*g(v,.655,.044)
      +.010*(g(u,.62,.23)+g(u,-.62,.23))*g(v,.47,.09)
      +.008*g(u,0,.40)*g(v,.33,.035)
      +.009*g(u,0,.43)*g(v,.245,.055));
   // Ears are continuous folded lobes on the lateral surface.
   x+=Math.sign(sn)*.014*g(Math.abs(sn),1,.075)*g(v,.54,.105);
   z-=.005*g(Math.abs(sn),1,.07)*g(v,.55,.046);
   return [x+sn*offset,H*v,z+cs*offset];
 }
 function mesh(name,positions,indices,material){
   const geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
   geo.setIndex(indices);geo.computeVertexNormals();geos.push(geo);
   const obj=new THREE.Mesh(geo,material);obj.name=name;obj.castShadow=obj.receiveShadow=true;root.add(obj);return obj;
 }
 const pos=[],idx=[],N=72,M=64;
 for(let j=0;j<=M;j++)for(let i=0;i<N;i++)pos.push(...point(i/N*Math.PI*2,j/M));
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){
   const a=j*N+i,b=j*N+(i+1)%N,c=a+N,d=b+N;
   idx.push(a,b,c,b,d,c);
 }
 for(let i=1;i<N-1;i++){idx.push(0,i+1,i);idx.push(M*N,M*N+i,M*N+i+1);}
 mesh('anatomical-head',pos,idx,skin);
 // Surface-conforming tapered ribbons, not floating facial decals.
 function ribbon(name,t,v,span,thickness,curve,material){
   const a=[],b=[],segments=24;
   for(let i=0;i<=segments;i++){
     const u=i/segments*2-1, width=thickness*Math.max(.04,Math.sqrt(1-u*u));
     const y=v+curve*(1-u*u);
     a.push(...point(t+u*span,y-width,.0009),...point(t+u*span,y+width,.0009));
     if(i<segments){const k=i*2;b.push(k,k+2,k+1,k+1,k+2,k+3);}
   }
   mesh(name,a,b,material);
 }
 for(const sign of [-1,1]){
   ribbon('eye:'+sign,sign*.46,.582,.23,.021,.008,eye);
   ribbon('brow:'+sign,sign*.46,.653,.25,.009,.015,crease);
   ribbon('nostril:'+sign,sign*.13,.421,.095,.006,-.002,crease);
 }
 ribbon('mouth',0,.333,.40,.007,-.013,crease);
 if(variant==='weathered'){
   ribbon('old-scar',.69,.475,.10,.004,.035,crease);
   ribbon('forehead-fold',0,.76,.42,.003,.009,crease);
 }
 const socket=(position,normal,type)=>({position:position.map(x=>x*scale),normal,type});
 const sockets=Object.freeze({
   neck:socket([0,0,0],[0,-1,0],'character.head'),
   hair:socket([0,H*.86,-.012],[0,1,0],'character.hair'),
   headwear:socket([0,H*.94,-.013],[0,1,0],'character.headwear'),
   face:socket([0,H*.53,D],[0,0,1],'character.face')
 });
 root.userData.head={variant,sockets,staticCandidate:true};
 return {object:root,sockets,variant,dispose(){geos.forEach(x=>x.dispose());owned.forEach(x=>x.dispose());}};
}
