// ASCII Forge — balcony modules. Y up, facade at z=0, outward +Z.
// Real ASCII is supplied by the caller; this module only creates solid meshes.
export const variants=Object.freeze(['gothic','baroque','timber','iron','ruined']);
export function createBalcony(THREE,options={}){
  const clamp=(v,d,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
  let seed=(options.seed??1)>>>0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const variant=variants.includes(options.variant)?options.variant:variants[Math.floor(rand()*variants.length)];
  const w=clamp(options.width,3.2,1.5,9),d=clamp(options.depth,1.25,.65,3.5);
  const h=clamp(options.railHeight,.95,.6,1.5),wear=clamp(options.wear,.2,0,1);
  const root=new THREE.Group();root.name='forge-balcony-'+variant;
  const timber=variant==='timber',iron=variant==='iron',baroque=variant==='baroque',ruined=variant==='ruined';
  const c=new THREE.Color(options.color??(timber?0x66503b:0x817b79));
  const stone=new THREE.MeshStandardMaterial({color:c,roughness:.92});
  const trim=new THREE.MeshStandardMaterial({color:c.clone().multiplyScalar(1.16),roughness:.88});
  const metal=new THREE.MeshStandardMaterial({color:0x353b3c,metalness:.55,roughness:.55});
  const rail=iron?metal:trim;
  const add=(geo,mat,name)=>{const m=new THREE.Mesh(geo,mat);m.name=name;root.add(m);return m;};
  const outline=(inset=0)=>{
    const a=w/2-inset,b=d-inset,k=Math.min(a*.22,b*.23);
    const s=new THREE.Shape();s.moveTo(-a,-inset);s.lineTo(a,-inset);
    s.lineTo(a,-b+k);
    if(baroque)s.quadraticCurveTo(a,-b,a-k,-b);
    else s.lineTo(a-k,-b);
    s.lineTo(-a+k,-b);
    if(baroque)s.quadraticCurveTo(-a,-b,-a,-b+k);
    else s.lineTo(-a,-b+k);
    s.closePath();return s;
  };
  // Beveled, shaped stone landing and cornice; upper face is y=0.
  const thickness=.15;
  for(const [offset,t,y,mat] of [[0,thickness,-thickness,stone],[.025,.075,-thickness-.075,trim]]){
    const mesh=add(new THREE.ExtrudeGeometry(outline(offset),{depth:t,bevelEnabled:true,bevelSize:.025,bevelThickness:.018,bevelSegments:2,curveSegments:8}),mat,'carved-landing');
    mesh.rotation.x=-Math.PI/2;mesh.position.y=y;
  }
  // Deep curved corbels, seated against facade and underside of landing.
  for(const x of [-w*.34,0,w*.34]){
    const s=new THREE.Shape(),reach=d*.82,drop=d*.65;
    s.moveTo(0,-.19);s.lineTo(reach,-.19);s.lineTo(reach*.92,-.31);
    s.quadraticCurveTo(reach*.30,-.35,reach*.14,-drop);
    s.lineTo(0,-drop-.10);s.closePath();
    const b=add(new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,curveSegments:12}),stone,'load-bearing-corbel');
    b.rotation.y=-Math.PI/2;b.position.x=x+.08;
  }
  const tube=(points,r,material,name)=>{
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    return add(new THREE.TubeGeometry(curve,Math.max(8,points.length*4),r,8,false),material,name);
  };
  const a=w/2-.11,b=d-.11,k=Math.min(a*.22,b*.23);
  const perimeter=[[-a,.07],[-a,b-k],[-a+k,b],[a-k,b],[a,b-k],[a,.07]];
  const post=(x,z)=>{
    const profile=[[0,.09],[.06,.09],[.10,.055],[.23,.043],[.48,baroque?.085:.045],[.70,.045],[.87,.063],[.92,.09],[1,.075]];
    const mesh=add(new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y*h)),12),rail,'turned-baluster');
    mesh.position.set(x,0,z);
  };
  const railRadius=iron?.026:timber?.065:.055;
  for(let edge=0;edge<perimeter.length-1;edge++){
    const [x0,z0]=perimeter[edge],[x1,z1]=perimeter[edge+1];
    const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/.42));
    const p=(u,y)=>[x0+(x1-x0)*u,y,z0+(z1-z0)*u];
    if(edge===0)post(x0,z0);
    for(let i=0;i<n;i++){
      const u=i/n,v=(i+1)/n,mid=(u+v)/2;
      const missing=ruined&&edge===2&&i===Math.floor(n/2);
      if(!missing){
        tube([p(u,h),p(mid,h),p(v,h)],railRadius,rail,'continuous-handrail');
        if(variant==='gothic'||ruined||iron){
          const rise=h*.82;
          tube([p(u,.10),p(u+(v-u)*.12,rise*.72),p(mid,rise),p(v-(v-u)*.12,rise*.72),p(v,.10)],iron?.018:.032,rail,'pointed-tracery');
        }else if(timber){
          tube([p(u,.12),p(mid,h*.45),p(v,h*.84)],.04,rail,'cross-brace');
          tube([p(u,h*.84),p(mid,h*.45),p(v,.12)],.04,rail,'cross-brace');
        }else{
          post(...[p(mid,0)[0],p(mid,0)[2]]);
        }
      }
      post(p(v,0)[0],p(v,0)[2]);
    }
  }
  // Incised-looking raised paving seams, deterministic sparse wear.
  const tileMat=new THREE.MeshStandardMaterial({color:c.clone().multiplyScalar(.78),roughness:1});
  const rows=Math.max(2,Math.ceil(d/.32)),cols=Math.max(3,Math.ceil(w/.42));
  for(let j=1;j<rows;j++){
    const z=d*j/rows;
    tube([[-w*.43,.019,z],[0,.019,z],[w*.43,.019,z]],.006,tileMat,'stone-joint');
    for(let i=1;i<cols;i++){
      const x=-w*.43+w*.86*(i-(j%2)*.45)/cols;
      tube([[x,.019,z-d/rows],[x,.019,z]],.006,tileMat,'staggered-joint');
    }
  }
  for(let i=0;i<Math.floor(wear*12);i++){
    const x=(rand()-.5)*w*.76,z=.16+rand()*(d-.4);
    tube([[x,.023,z],[x+.035,.023,z+.035],[x+.08,.023,z+.025]],.008,tileMat,'weathered-stone');
  }
  const sockets={
    facade:{position:[0,0,0],normal:[0,0,-1],width:w},
    deck:{position:[0,.025,d*.5],normal:[0,1,0],width:w,depth:d},
    left:{position:[-w/2,0,d*.5],normal:[-1,0,0]},
    right:{position:[w/2,0,d*.5],normal:[1,0,0]}
  };
  root.userData.forgePart={id:'arch-balcony',variant,sockets};
  return {object:root,sockets,variant};
}
