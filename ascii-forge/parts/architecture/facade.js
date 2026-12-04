// ASCII Forge — modular volumetric facade. Local +Y up, +Z front.
// Geometry only: the caller owns the renderer and applies Real ASCII.
export const variants = Object.freeze(['gothic','timber','baroque','brick','ruin']);
export function createFacade(THREE, options = {}) {
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const number=(v,f,a,b)=>Number.isFinite(v)?clamp(v,a,b):f;
  let state=(options.seed??1)>>>0;
  const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  const style=variants.includes(options.variant)?options.variant:variants[Math.floor(rnd()*variants.length)];
  const w=number(options.width,7,4,12), h=number(options.height,5,3,10);
  const d=number(options.depth,.48,.25,1), wear=number(options.wear,.3,0,1);
  const root=new THREE.Group();root.name='forge-facade-'+style;
  const colors={gothic:[0x746779,0xa39489,0x504a55],timber:[0xb1a18c,0x665047,0x392f35],baroque:[0xa99c8a,0xd0c0a7,0x73646b],brick:[0x865b54,0xb08775,0x59454a],ruin:[0x77716f,0x969089,0x50594c]}[style];
  const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.91});
  const wall=mat(options.color??colors[0]), trim=mat(colors[1]), dark=mat(colors[2]);
  const stone=Array.from({length:5},(_,i)=>{const c=new THREE.Color(options.color??colors[0]);c.multiplyScalar(.87+i*.055);return mat(c);});
  const add=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.userData.asciiMaterial=style==='timber'&&m===trim?'wood':'stone';root.add(o);return o;};
  const block=(x,y,z,sx,sy,sz,m=trim)=>add(new THREE.BoxGeometry(sx,sy,sz),m,x,y,z);
  const arch=(path,x,y,ww,hh,pointed)=>{const r=ww/2, shoulder=y+hh-(pointed?ww*.72:0);
    path.moveTo(x-r,y);path.lineTo(x+r,y);path.lineTo(x+r,shoulder);
    if(pointed){path.quadraticCurveTo(x+r*.9,shoulder+ww*.36,x,y+hh);path.quadraticCurveTo(x-r*.9,shoulder+ww*.36,x-r,shoulder);}
    else {path.lineTo(x-r,y+hh);}
    path.closePath();return path;};
  const extrude=(shape,depth)=>new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:12,steps:1});
  const n=w>=8?4:3, bay=w/n, ww=bay*.45, hh=h*.45, sill=h*.23;
  const pointed=style==='gothic'||style==='ruin';
  const xs=Array.from({length:n},(_,i)=>-w/2+bay*(i+.5));
  const shape=new THREE.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);
  if(style==='ruin'){shape.lineTo(w/2,h*.84);shape.lineTo(w*.34,h*.84);shape.lineTo(w*.30,h*.96);shape.lineTo(w*.12,h*.9);shape.lineTo(-w*.02,h);shape.lineTo(-w/2,h*.94);}
  else {shape.lineTo(w/2,h);shape.lineTo(-w/2,h);}
  shape.closePath();
  for(const x of xs)shape.holes.push(arch(new THREE.Path(),x,sill,ww,hh,pointed));
  add(extrude(shape,d),wall,0,0,-d/2);
  // Recessed reveals: actual apertures remain empty, not black planes.
  for(const x of xs){
    const surround=arch(new THREE.Shape(),x,sill-.095,ww+.20,hh+.19,pointed);
    surround.holes.push(arch(new THREE.Path(),x,sill,ww,hh,pointed));
    add(extrude(surround,.095),trim,0,0,d/2);
    block(x,sill-.12,d/2+.12,ww+.35,.12,.28,trim);
    if(style==='gothic'||style==='baroque'){
      block(x,sill+hh*.34,d/2-.04,.065,hh*.66,.10,trim);
      block(x,sill+hh*.35,d/2-.04,ww*.94,.065,.10,trim);
    }
  }
  // Projecting base courses and irregular masonry joints, leaving apertures open.
  block(0,.10,0,w+.08,.20,d+.18,trim);
  block(0,.29,d/2+.055,w+.03,.12,.11,dark);
  if(style!=='timber'){
    const rows=style==='brick'?16:9, step=h/rows;
    for(let i=1;i<rows;i++){
      const y=i*step; if(style==='ruin'&&y>h*.8)continue;
      const cuts=[[-w/2,w/2]];
      if(y>sill-.1&&y<sill+hh+.11){
        cuts.length=0;let start=-w/2;for(const x of xs){cuts.push([start,x-ww/2-.12]);start=x+ww/2+.12;}cuts.push([start,w/2]);
      }
      for(const [a,b] of cuts){
        let x=a;while(x<b-.035){const span=Math.min(b-x,bay*(.22+rnd()*.31));if(span>.035){
          block(x+span/2,y,d/2+.015,span-.025,step*.16,.035,stone[Math.floor(rnd()*stone.length)]);
        }x+=span;}
      }
    }
  }
  if(style==='timber'){
    for(let i=0;i<=n;i++){const x=-w/2+i*bay;block(x,h/2,d/2+.045,.15,h,.13,dark);}
    for(const y of [.18,sill-.23,sill+hh+.18,h-.12])block(0,y,d/2+.05,w,.14,.13,dark);
    for(const x of xs)for(const sign of [-1,1]){
      const beam=block(x+sign*bay*.25,(sill-.23)/2,d/2+.06,.11,Math.hypot(bay*.48,sill-.23),.15,dark);
      beam.rotation.z=sign*Math.atan2(bay*.48,sill-.23);
    }
  } else if(style==='gothic'||style==='baroque'){
    for(let i=0;i<=n;i++){const x=-w/2+i*bay;const ph=h*.88;
      const profile=style==='gothic'?[new THREE.Vector2(.13,0),new THREE.Vector2(.18,.12),new THREE.Vector2(.10,.25),new THREE.Vector2(.10,ph-.20),new THREE.Vector2(.19,ph-.12),new THREE.Vector2(.17,ph)]:[new THREE.Vector2(.22,0),new THREE.Vector2(.16,.2),new THREE.Vector2(.12,.36),new THREE.Vector2(.10,ph-.28),new THREE.Vector2(.21,ph-.12),new THREE.Vector2(.23,ph)];
      add(new THREE.LatheGeometry(profile,style==='gothic'?8:16),trim,x,.22,d/2+.04);
    }
  }
  if(style!=='ruin'){
    for(const [y,dy,extra] of [[h-.12,.17,.18],[h-.30,.09,.10]])block(0,y,0,w+.14,dy,d+extra,trim);
  }
  if(style==='ruin'){
    for(let i=0;i<Math.ceil(12*wear);i++){
      const x=(rnd()-.5)*w,y=.35+rnd()*h*.40;
      if(xs.some(c=>Math.abs(x-c)<ww*.65&&y>sill-.12))continue;
      const patch=new THREE.Shape();patch.moveTo(0,0);patch.lineTo(.20+rnd()*.24,.05);patch.lineTo(.14,.15+rnd()*.12);patch.lineTo(-.10,.12);patch.closePath();
      add(extrude(patch,.025),dark,x,y,d/2+.006);
    }
  }
  const sockets={foundation:{position:[0,0,0],normal:[0,-1,0]},roof:{position:[0,h,0],normal:[0,1,0]},left:{position:[-w/2,0,0],normal:[-1,0,0]},right:{position:[w/2,0,0],normal:[1,0,0]}};
  xs.forEach((x,i)=>sockets['window-'+i]={position:[x,sill,0],normal:[0,0,1],width:ww,height:hh});
  root.userData.forgePart={id:'arch-facade',variant:style,sockets};
  return {object:root,sockets,variant:style};
}
