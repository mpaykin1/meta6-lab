// GSF-VOLUME-002. Original small geometry recipes. Units are visual, never collision.
// Coordinates: +x nose/forward, +y actor's right, +z up. Camera v+ is near.
// This is a teaching module, not a replacement game loop or a claim of matching pixels.
const TAU = 2*Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const finite=(...x)=>x.every(Number.isFinite);
const RAD=Math.PI/180;
function ok(t,why){if(!t)throw new TypeError(why);}
export function makeView({heading=0,yaw=0,tilt=30*RAD,px=0,py=0,scale=1}={}){
  ok(finite(heading,yaw,tilt,px,py,scale)&&scale>0&&tilt>=0&&tilt<Math.PI/2,'invalid view');
  const a=heading-yaw, c=Math.cos(a),s=Math.sin(a),cy=Math.cos(tilt),sz=Math.sin(tilt);
  // Depth for a painter's sort increases towards the camera.
  return {p(x,y,z){const v=s*x+c*y;return {x:px+(c*x-s*y)*scale,
    y:py+(v*cy-z*sz)*scale,d:v*sz+z*cy};},
    faceToCamera(nx,ny,nz){return (s*nx+c*ny)*sz+nz*cy;},
    nearSign: c>=0?1:-1,sideExposure:Math.abs(c)*sz};
}
const srcProfiles={
 // Normalized contour sections tail→nose: longitudinal station, half width, upper-edge height.
 sports:[[-.50,.31,.31],[-.44,.45,.40],[-.29,.49,.45],[-.14,.40,.36],
         [.12,.40,.34],[.29,.50,.43],[.43,.44,.37],[.50,.29,.25]],
 police:[[-.50,.36,.34],[-.40,.45,.39],[-.29,.47,.44],[-.12,.45,.40],
         [.12,.45,.40],[.29,.47,.44],[.42,.43,.38],[.50,.36,.32]],
 taxi:  [[-.50,.35,.34],[-.40,.43,.40],[-.29,.47,.44],[-.12,.44,.40],
         [.12,.44,.40],[.29,.47,.44],[.42,.43,.38],[.50,.34,.32]]};
export function vehicleProfile(kind,L,W,axleX=[-.29*L,.29*L]){
  ok(srcProfiles[kind]&&finite(L,W,...axleX)&&L>0&&W>0&&axleX.length===2&&axleX[0]<axleX[1],'vehicle');
  const r=Math.min(.17*W,.09*L),ra=r*1.20;
  ok(axleX[0]-ra>-.5*L&&axleX[1]+ra<.5*L&&axleX[1]-axleX[0]>2*ra,'wheel wells');
  return {kind,L,W,axleX:[...axleX],r,ra,sill:.10*W,
    sections:srcProfiles[kind].map(([x,b,h])=>[x*L,b*W,h*W])};
}
function at(s,x,k){
  for(let i=1;i<s.length;i++)if(x<=s[i][0]){
    const [a,b]=[s[i-1],s[i]],t=clamp((x-a[0])/(b[0]-a[0]),0,1);return a[k]+(b[k]-a[k])*t;}
  return s[s.length-1][k];
}
export function sillHeight(m,x){
  let z=m.sill;
  for(const axle of m.axleX){const dx=Math.abs(x-axle);
    if(dx<=m.ra)z=Math.max(z,m.r+Math.sqrt(Math.max(0,m.ra*m.ra-dx*dx)));}
  return z;
}
function panel(m,side){
  const xs=[...new Set([...m.sections.map(s=>s[0]),...m.axleX.flatMap(a=>
    [-m.ra-.001,...Array.from({length:17},(_,i)=>m.ra*Math.cos(i*Math.PI/16)),m.ra+.001].map(x=>a+x))])].sort((a,b)=>a-b);
  const lower=xs.map(x=>[x,side*at(m.sections,x,1),sillHeight(m,x)]);
  return [...lower,...m.sections.slice().reverse().map(([x,b,z])=>[x,side*b,z])];
}
// Normal = sign*Y for wheel face. Project a circle in the longitudinal/vertical plane,
// not a ball sitting ON the roof. Perspective foreshortening follows the camera.
export function wheelFace(m,axle,side,r=m.r){
  const y=side*(at(m.sections,axle,1)-.016*m.W);
  return Array.from({length:24},(_,i)=>{const a=TAU*i/24;return [axle+r*Math.cos(a),y,m.r+r*Math.sin(a)];});
}
const poly=(g,v,pts,color)=>{g.beginPath();pts.forEach((a,i)=>{const q=v.p(...a);
  if(i)g.lineTo(q.x,q.y);else g.moveTo(q.x,q.y);});g.closePath();g.fillStyle=color;g.fill();};
export function paintCarSideStudy(g,v,m,body='#9c3845'){
  // Partial side-wall sample ONLY. In a real model render far wheels/body/far faces
  // first, then this near-side stage before the high sill lip. End-on near side culls.
  const s=v.nearSign;if(v.sideExposure<.002)return;
  for(const axle of m.axleX){poly(g,v,wheelFace(m,axle,s),'#171820');poly(g,v,wheelFace(m,axle,s,m.r*.42),'#59606a');}
  poly(g,v,panel(m,s),body); // transparent arch is a notch in the polygon; never erase the scene.
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const unit=a=>{const k=Math.hypot(...a);ok(k>1e-7,'zero axis');return a.map(x=>x/k);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(x,y,t)=>x+(y-x)*t;
const rgb=(c,f)=>'rgb('+c.map(k=>Math.round(clamp(k*f,0,255))).join(',')+')';
function skin(rings,color,tag){
  const out=[];for(let j=0;j<rings.length-1;j++){const lo=rings[j],hi=rings[j+1];
    for(let i=0;i<lo.length;i++){const k=(i+1)%lo.length;out.push({pts:[lo[i],lo[k],hi[k],hi[i]],color,tag});}}
  out.push({pts:rings[0].slice().reverse(),color,tag},{pts:rings[rings.length-1],color,tag});return out;
}
// Example shell between EXISTING rig points. Input points and game state are not moved.
// Radii are station-specific: do not replace a sleeve or trousers with an unvarying rod.
export function taperedSegment(A,B,sections,color,tag){
  const len=Math.hypot(...sub(B,A));if(len<1e-5)return [];const axis=unit(sub(B,A));
  const u=unit(cross(Math.abs(axis[2])>.9?[1,0,0]:[0,0,1],axis)),v=cross(axis,u);
  const rings=sections.map(([t,ru,rv])=>Array.from({length:10},(_,i)=>{const a=i*TAU/10;
    return A.map((x,j)=>mix(x,B[j],t)+ru*Math.cos(a)*u[j]+rv*Math.sin(a)*v[j]);}));
  return skin(rings,color,tag);
}
// In-game supply the skeleton's original support/gait phase, sole, shoulder, elbow and wrist
// and per-role colors. No new walk clock, root motion, attack, collision or randomness.
export function armShell({shoulder,elbow,wrist,shirt,skin:skinColor,width=1}){
  ok([shoulder,elbow,wrist,shirt,skinColor].every(v=>v?.length===3&&finite(...v))&&finite(width)&&width>0,'arm');
  const s=n=>n*width;
  return [...taperedSegment(shoulder,elbow,[[0,s(.90),s(.78)],[.38,s(1.18),s(.90)],[1,s(.72),s(.66)]],shirt,'sleeve'),
    ...taperedSegment(elbow,wrist,[[0,s(.69),s(.65)],[.31,s(.78),s(.71)],[1,s(.42),s(.36)]],skinColor,'forearm')];
}
// Valid for opaque, non-intersecting convex parts; split crossing limbs at their joint
// and use a real depth buffer/mask when parts intersect. An object-level Y sort alone fails.
export function paintOpaqueStudy(g,view,faces,localLight=[-.35,.35,.87]){
  const L=unit(localLight),list=[];
  faces.forEach((f,id)=>{const [a,b,c]=f.pts;
    const raw=cross(sub(b,a),sub(c,a));if(Math.hypot(...raw)<1e-7)return;
    const n=unit(raw);if(view.faceToCamera(...n)<=0)return;
    const d=f.pts.reduce((sum,p)=>sum+view.p(...p).d,0)/f.pts.length;
    list.push({f,id,d,m:.52+.45*Math.max(0,dot(n,L))});});
  list.sort((a,b)=>a.d-b.d||a.id-b.id);
  for(const o of list)poly(g,view,o.f.pts,rgb(o.f.color,o.m));
  return list.length;
}
// A key for *invariant* art. Dynamic light, wetness, blinking indicators and dirt
// belong in a masked pass, unless separately bounded/quantized into the key.
export function atlasKey({model,revision,direction,nDirs=16,pose,palette,material,projection,lod}){
  ok([model,revision,pose,palette,material,projection,lod].every(x=>typeof x==='string'&&x.length>0)
    &&Number.isInteger(nDirs)&&nDirs>=4&&nDirs<=64&&Number.isFinite(direction),'cache key');
  const idx=((Math.round(direction/TAU*nDirs)%nDirs)+nDirs)%nDirs;
  return JSON.stringify([model,revision,nDirs,idx,pose,palette,material,projection,lod]);
}
