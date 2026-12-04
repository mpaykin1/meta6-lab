// ASCII Forge: load-bearing Gothic buttresses; X points away from the wall, Y up.
// Local wall plane x=0, floor y=0. Shared GPU Real ASCII material contract.
export const variants=Object.freeze(['stepped','flying','double-flying']);
export function createButtress(THREE,options={}){
  const bounded=(v,d,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
  let seed=(options.seed??1)>>>0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rand()*variants.length)];
  const h=bounded(options.height,6,2,24),d=bounded(options.depth,3,1,12);
  const w=bounded(options.width,.65,.25,Math.min(2,d*.6)),wear=bounded(options.wear,.25,0,1);
  const base=new THREE.Color(options.color??0x817785);
  const stones=Array.from({length:5},()=>new THREE.MeshStandardMaterial({color:base.clone().multiplyScalar(.91+rand()*.17),roughness:.92}));
  const root=new THREE.Group();root.name='forge-buttress-'+variant;
  function sculpt(points,width,name,mat=stones[0],bevel=Math.min(w*.035,h*.004)){
    const shape=new THREE.Shape();
    points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:width-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:1});
    geometry.translate(0,0,-(width-2*bevel)/2);
    const mesh=new THREE.Mesh(geometry,mat);mesh.name=name;mesh.userData.asciiMaterial='stone';root.add(mesh);return mesh;
  }
  const material=()=>stones[Math.floor(rand()*stones.length)];
  // Courses follow a continuous batter; tiny relief at the seams, no open gaps.
  function pier(x0,x1,top,count){
    for(let i=0;i<count;i++){
      const a=i/count,b=(i+1)/count;
      const inset=t=>(x1-x0)*(.08*t+.11*t*t);
      const left=t=>x0+inset(t),right=t=>x1-inset(t);
      const y0=a*top,y1=b*top,lip=Math.min(w*.035,(y1-y0)*.12);
      sculpt([[left(a),y0],[right(a),y0],[right(a)-lip,y0+lip],[right(b)-lip,y1-lip],[right(b),y1],[left(b),y1]],w*(1-.12*a),'battered-masonry-course',material(),0);
    }
  }
  function coping(x0,x1,y,width){
    sculpt([[x0,y],[x1,y],[x1-w*.18,y+w*.16],[x0+w*.18,y+w*.16]],width,'sloped-dripstone',stones[3]);
  }
  function finial(x,y){
    const r=w*.28;
    sculpt([[x-r,y],[x+r,y],[x+r*.75,y+w*.28],[x+r*.40,y+w*.65],[x,y+w*1.15],[x-r*.4,y+w*.65],[x-r*.75,y+w*.28]],w*.55,'carved-pinnacle',stones[2]);
    for(const side of [-1,1]){
      sculpt([[x+side*r*.25,y+w*.25],[x+side*r*1.18,y+w*.38],[x+side*r*.7,y+w*.55]],w*.27,'pinnacle-crocket',stones[4]);
    }
  }
  let contacts=[];
  if(variant==='stepped'){
    // Solid stepped buttress: broad foot, receding shoulders, close wall face.
    const steps=[[0,.0],[1,.0],[1,.24],[.78,.31],[.78,.49],[.52,.56],[.52,.72],[.30,.79],[.30,1],[0,1]];
    const profile=steps.map(([x,y])=>[x*d,y*h]);
    sculpt(profile,w,'continuous-stepped-stone-web',stones[1],0);
    for(const [fraction,level] of [[1,.24],[.78,.49],[.52,.72]]){
      const x=fraction*d,y=level*h;
      coping(Math.max(0,x-d*.24),x,y,w*1.1);
    }
    for(let i=1;i<12;i++){
      const y=h*i/12;
      const xmax=d*(y<h*.24?1:y<h*.49?.78:y<h*.72?.52:.30);
      sculpt([[0,y],[xmax,y],[xmax-w*.04,y+w*.035],[0,y+w*.035]],w*(1.015+wear*.008*rand()),'stone-course-relief',material(),0);
    }
    coping(0,d*.30,h,w*1.06);
    contacts=[{position:[0,h*.84,0],normal:[-1,0,0],radius:w*.46}];
  }else{
    const p0=d*.67,p1=d,pierTop=h*.61;
    pier(p0,p1,pierTop,12);coping(p0,p1,pierTop,w*1.15);finial((p0+p1)/2,pierTop+w*.14);
    // Each flyer is a closed, tapered curved masonry rib. Separate voussoirs meet
    // exactly at shared cross sections; the first and last blocks enter their abutments.
    function flyer(startY,endY,thickness,name){
      const span=d*.84;
      const curve=t=>startY+(endY-startY)*Math.pow(t,1.62);
      const band=t=>thickness*(1-.22*t);
      const n=18;
      for(let i=0;i<n;i++){
        const a=i/n,b=(i+1)/n,points=[];
        for(let j=0;j<=3;j++){const t=a+(b-a)*j/3;points.push([span*t,curve(t)+band(t)*.5]);}
        for(let j=3;j>=0;j--){const t=a+(b-a)*j/3;points.push([span*t,curve(t)-band(t)*.5]);}
        sculpt(points,w*.72,name+'-voussoir',material(),0);
      }
      const top=[],bottom=[];
      for(let i=0;i<=36;i++){const t=i/36,x=span*t,y=curve(t)+band(t)*.5;top.push([x,y+w*.08]);bottom.unshift([x,y]);}
      sculpt(top.concat(bottom),w*.85,name+'-drip-rib',stones[3],0);
      contacts.push({position:[0,startY,0],normal:[-1,0,0],radius:w*.36});
    }
    flyer(h*.86,h*.51,Math.min(h*.13,w*.8),'upper-flying-arch');
    if(variant==='double-flying')flyer(h*.57,h*.30,Math.min(h*.105,w*.67),'lower-flying-arch');
    // Wall-side stone springers maintain visible contact with the wall and ribs.
    for(const c of contacts){const y=c.position[1],s=w*.38;
      sculpt([[0,y-s],[d*.085,y-s],[d*.13,y],[d*.085,y+s],[0,y+s]],w*.95,'wall-springer',stones[2],0);
    }
  }
  const sockets={
    foundation:{position:[variant==='stepped'?d*.5:d*.835,0,0],normal:[0,-1,0],radius:w*.48},
    wall:contacts[0]
  };
  if(contacts.length>1)sockets.wallLower=contacts[1];
  root.userData.forgePart={id:'arch-buttress',variant,sockets};
  return {object:root,sockets,variant};
}
