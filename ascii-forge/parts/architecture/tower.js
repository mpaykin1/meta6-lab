// ASCII Forge: solid architectural towers. +Y up, +Z front. Renderer owned by caller.
export const variants=Object.freeze(['gothic','lighthouse','minaret']);
export function createTower(THREE,options={}){
  const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
  let seed=(options.seed??1)>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(random()*variants.length)];
  const r=clamp(options.radius,1.55,.65,4),h=clamp(options.height,8,3,20);
  const wear=clamp(options.wear,.25,0,1);
  const root=new THREE.Group();root.name='forge-tower-'+variant;
  const base=options.color??({gothic:0x666375,lighthouse:0x9a8778,minaret:0x967b61}[variant]);
  const material=(color)=>new THREE.MeshStandardMaterial({color,roughness:.89});
  const stone=material(base),trim=material(new THREE.Color(base).multiplyScalar(1.22));
  const dark=material(0x292630),roof=material(variant==='gothic'?0x424858:0x5b584d);
  const shades=Array.from({length:4},(_,i)=>material(new THREE.Color(base).multiplyScalar(.80+i*.12)));
  const add=(g,m,name)=>{const o=new THREE.Mesh(g,m);o.name=name;o.userData.asciiMaterial='stone';root.add(o);return o;};
  const sides=variant==='gothic'?8:24;
  const polar=(a,y,radius)=>[Math.sin(a)*radius,y,Math.cos(a)*radius];
  // Closed surface of revolution, including bottom and top caps.
  function solid(profile,segments,mat,name){
    const pts=profile.map(([radius,y])=>new THREE.Vector2(radius,y));
    const g=new THREE.LatheGeometry(pts,segments);return add(g,mat,name);
  }
  const top=h*(variant==='gothic'?.74:variant==='lighthouse'?.83:.81);
  const upper=r*(variant==='lighthouse'?.68:variant==='minaret'?.73:.84);
  const bodyRadius=y=>r+(upper-r)*Math.max(0,Math.min(1,(y-h*.09)/(top-h*.09)));
  solid([[0,0],[r*1.16,0],[r*1.16,h*.045],[r*1.04,h*.075],[r,h*.09],[upper,top],[0,top]],sides,stone,'closed-tapered-masonry');
  // Relief blocks follow actual polygon faces, no transparent overlay or texture card.
  const buckets=[[],[],[],[]], rows=Math.max(8,Math.min(32,Math.round(h/.36)));
  const quad=(arr,a,b,c,d)=>arr.push(...a,...b,...c,...a,...c,...d);
  for(let j=0;j<rows;j++){
    const y0=h*.095+(top-h*.095)*j/rows,y1=h*.095+(top-h*.095)*(j+1)/rows;
    for(let i=0;i<sides;i++){
      const a=i*2*Math.PI/sides,b=(i+1)*2*Math.PI/sides;
      const segments=variant==='gothic'?3:1;
      for(let k=0;k<segments;k++){
        const u0=(k+.04)/segments,u1=(k+.96)/segments;
        const p=(u,y,off)=>{
          const x=polar(a,y,bodyRadius(y)+off),z=polar(b,y,bodyRadius(y)+off);
          return x.map((v,n)=>v+(z[n]-v)*u);
        };
        const off=.018*r+random()*wear*.012*r;
        const lo=y0+(y1-y0)*.035,hi=y1-(y1-y0)*.035;
        const bucket=buckets[Math.floor(random()*4)];
        quad(bucket,p(u0,lo,off),p(u1,lo,off),p(u1,hi,off),p(u0,hi,off));
      }
    }
  }
  buckets.forEach((v,i)=>{if(!v.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();add(g,shades[i],'stone-relief-'+i);});
  function band(y,rad,depth){solid([[0,y],[rad,y],[rad*1.035,y+depth*.25],[rad*1.035,y+depth*.75],[rad,y+depth],[0,y+depth]],sides,trim,'carved-cornice');}
  band(h*.08,r*1.05,h*.025);band(top-h*.035,upper*1.09,h*.025);
  // Framed, recessed-looking opaque alcoves. No fake transparent openings.
  function arch(angle,y,width,height,rad){
    const shape=new THREE.Shape();
    shape.moveTo(-width/2,0);shape.lineTo(width/2,0);shape.lineTo(width/2,height*.58);
    shape.quadraticCurveTo(width*.40,height*.82,0,height);
    shape.quadraticCurveTo(-width*.40,height*.82,-width/2,height*.58);shape.closePath();
    const g=new THREE.ExtrudeGeometry(shape,{depth:r*.045,bevelEnabled:false,curveSegments:8});
    const panel=add(g,dark,'opaque-arched-niche');panel.rotation.y=angle;panel.position.set(...polar(angle,y,rad));
    const points=[[-width*.58,0],[-width*.58,height*.59],[-width*.40,height*.83],[0,height*1.05],[width*.40,height*.83],[width*.58,height*.59],[width*.58,0]];
    const curve=new THREE.CurvePath();
    for(let i=1;i<points.length;i++)curve.add(new THREE.LineCurve3(new THREE.Vector3(...points[i-1],r*.07),new THREE.Vector3(...points[i],r*.07)));
    const frame=add(new THREE.TubeGeometry(curve,24,r*.043,6,false),trim,'stone-arch-frame');frame.rotation.y=angle;frame.position.copy(panel.position);
  }
  const count=variant==='gothic'?4:6;
  for(const f of [.28,.53])for(let i=0;i<count;i++){
    const a=(i+.5)*2*Math.PI/count,y=h*f;
    const height=h*.15;
    arch(a,y,r*.34,height,bodyRadius(y+height*.5)+r*.035);
  }
  let apex=h;
  if(variant==='gothic'){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const shape=new THREE.Shape();shape.moveTo(-r*.13,0);shape.lineTo(r*.13,0);shape.lineTo(r*.085,h*.59);shape.lineTo(-r*.085,h*.59);shape.closePath();
      const buttress=add(new THREE.ExtrudeGeometry(shape,{depth:r*.25,bevelEnabled:true,bevelSize:r*.035,bevelThickness:r*.035,bevelSegments:1,steps:1}),trim,'tapered-buttress');
      buttress.rotation.y=a;buttress.position.set(...polar(a,0,r*.86));
    }
    band(top,upper*1.13,h*.027);
    solid([[0,top],[upper*1.08,top],[upper*.92,top+h*.065],[upper*.18,h*.96],[0,h]],8,roof,'faceted-spire');
  }else if(variant==='lighthouse'){
    band(top,upper*1.28,h*.025);
    solid([[0,top],[upper*.78,top],[upper*.78,h*.95],[0,h*.95]],24,material(0x9a8056),'lantern-core');
    for(let i=0;i<8;i++){const a=i*Math.PI/4;const y=top+h*.02;const p=polar(a,y,upper*.8);const o=add(new THREE.CylinderGeometry(r*.045,r*.065,h*.085,6),trim,'lantern-mullion');o.position.set(p[0],y+h*.0425,p[2]);}
    solid([[0,h*.94],[upper*1.05,h*.94],[upper*.72,h*.97],[0,h]],24,roof,'lantern-cap');
  }else{
    band(top,upper*1.32,h*.026);band(h*.60,bodyRadius(h*.60)*1.18,h*.018);
    solid([[0,top],[upper*.64,top],[upper*.64,h*.91],[upper*.83,h*.93],[upper*.63,h*.97],[0,h]],24,roof,'onion-crown');
  }
  const sockets={foundation:{position:[0,0,0],normal:[0,-1,0],radius:r*1.16},crest:{position:[0,apex,0],normal:[0,1,0]},facade:{position:[0,h*.18,r],normal:[0,0,1]}};
  root.userData.forgePart={id:'arch-tower',variant,sockets};
  return {object:root,sockets,variant};
}
