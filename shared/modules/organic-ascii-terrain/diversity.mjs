// Organic ASCII Terrain: diverse cartographic materials, preserves v1.1 coastline and collision.
import {generateChunk} from "./terrain.mjs";
export * from "./terrain.mjs";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const VERT=`#version 300 es
precision highp float;
layout(location=0) in vec3 tile;
uniform vec2 camera,view;
uniform float size;
out vec2 local;flat out int layer;out vec2 world;
void main(){vec2 corners[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(0,1),vec2(0,1),vec2(1,0),vec2(1,1));
local=corners[gl_VertexID]*size;world=tile.xy+local;layer=int(tile.z);
vec2 p=(world-camera)*2./view;gl_Position=vec4(p.x,-p.y,0,1);}
`;
const FRAG=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;
in vec2 local;in vec2 world;flat in int layer;
uniform sampler2DArray maps;uniform sampler2D glyphs;
uniform vec2 camera,view,css;
uniform float time,cell,quality,cellPx,worldSeed;
uniform float glyphAvg[12];
out vec4 color;
vec3 readMap(ivec2 p){vec4 s=texelFetch(maps,ivec3(p,layer),0);return vec3((s.r*65280.+s.g*255.)/65535.*2.-1.,(floor(s.b*255.+.5)/255.-.5)*64.,s.a);}
vec3 field(vec2 p){vec2 a=p+1.;ivec2 i=ivec2(floor(a));vec2 f=fract(a);
return mix(mix(readMap(i),readMap(i+ivec2(1,0)),f.x),mix(readMap(i+ivec2(0,1)),readMap(i+ivec2(1,1)),f.x),f.y);}
uint ih(ivec2 q){uvec2 p=uvec2(q)*uvec2(1597334677u,3812015801u);uint n=(p.x^p.y)*1597334677u;return n^(n>>16);}
float h21(vec2 p){return float(ih(ivec2(floor(p))))/4294967295.;}
float vnoise(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*(3.-2.*f);
return mix(mix(h21(i),h21(i+vec2(1,0)),u.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x),u.y);}
float coastNoise(vec2 p){return (vnoise(p*.21+vec2(31.7,-12.3))-.5)*1.5+(vnoise(p*.63+vec2(-7.1,5.9))-.5)*.75+(vnoise(p*1.9+vec2(3.3,8.1))-.5)*.3;}
float wfbm(vec2 p){float v=0.,a=.5;for(int k=0;k<3;k++){v+=a*vnoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(17.3,9.1);a*=.5;}return v;}
float ink(vec2 g,float idx){vec2 f=clamp(fract(g),.03,.97);return texture(glyphs,(vec2(idx,0.)+f)/vec2(12.,1.)).r;}

float B(float x,float a,float b){return smoothstep(a,b,x);}
float stroke(float x,float w,float aa){return 1.-smoothstep(w,w+aa,abs(x));}
float rect(vec2 p,vec2 b,float aa){return stroke(max(abs(p.x)-b.x,abs(p.y)-b.y),.3,aa);}
vec3 diversity(vec2 p,float h,float d,float light,float aa,out float mat,out vec3 glow){
 vec2 u=p+vec2(mod(worldSeed,997.)*.31,mod(worldSeed,991.)*.19);
 float n=vnoise(u*.048),f=vnoise(u*.12+vec2(11.,8.));
 float t=.75*vnoise(u*.009+vec2(11.,43.))+.25*vnoise(u*.021);
 float m=.75*vnoise(u*.012+vec2(91.,-17.))+.25*vnoise(u*.032);
 float cold=1.-B(t,.32,.44),dry=1.-B(m,.32,.47),wet=B(m,.62,.77);
 float ridge=1.-abs(2.*vnoise(u*.04+vec2(n,f))-1.);
 float mt=B(h+.32*ridge,.23,.48)*B(vnoise(u*.015+vec2(4.,-9.)),.32,.58);
 float rock=B(mt,.31,.75),snow=B(mt+cold*.53,.65,.94),ice=B(cold+snow*.5,.63,.86);
 float forest=B(m,.40,.63)*(1.-rock)*(1.-cold),old=forest*B(n,.46,.68);
 float autumn=B(vnoise(u*.018+vec2(44.,72.)),.53,.70);
 float blossom=forest*B(vnoise(u*.024+vec2(12.,83.)),.68,.83);
 float purple=B(vnoise(u*.022+vec2(57.,21.)),.67,.83)*(1.-dry)*(1.-cold)*(1.-rock);
 float volcano=B(vnoise(u*.018+vec2(-81.,51.)),.65,.82)*B(mt,.13,.48)*(1.-cold);
 float canyon=dry*B(vnoise(u*.026+vec2(21.,51.)),.41,.70);
 float dune=.5+.5*sin(u.x*.52+u.y*.29+n*8.),strata=.5+.5*sin(h*55.+n*3.+mt*6.);
 float cliff=B(1.-light,.34,.68),shade=clamp(light*(.82+.33*f)+.15*(n-.5),.28,1.18);
 vec3 earth=mix(vec3(.18,.35,.13),vec3(.55,.66,.23),n);
 earth=mix(earth,mix(vec3(.38,.35,.12),vec3(.83,.67,.29),n),dry*.85);
 vec3 woods=mix(vec3(.035,.15,.10),vec3(.22,.43,.20),f);
 woods=mix(woods,vec3(.68,.29,.07)*(.7+.45*f),autumn);
 woods=mix(woods,vec3(.10,.40,.30),old*.45);
 earth=mix(earth,woods,forest);
 earth=mix(earth,vec3(.78,.36,.56)*(.7+.4*f),blossom);
 earth=mix(earth,vec3(.48,.29,.65)*(.7+.4*f),purple);
 earth=mix(earth,vec3(.13,.30,.24)*(.65+.5*n),wet*(1.-rock));
 earth=mix(earth,mix(vec3(.57,.36,.15),vec3(.98,.80,.45),.45*n+.55*dune),dry*B(t,.43,.64)*(1.-rock));
 earth=mix(earth,mix(vec3(.38,.13,.08),vec3(.85,.43,.20),strata),canyon);
 earth=mix(earth,mix(vec3(.23,.25,.27),vec3(.69,.66,.60),ridge),rock);
 earth=mix(earth,mix(vec3(.38,.63,.75),vec3(.97,.99,1.),f),snow);
 earth=mix(earth,mix(vec3(.55,.70,.76),vec3(.92,.96,.96),dune),cold*(1.-rock));
 earth=mix(earth,vec3(.095,.074,.085)*(.65+.65*n),volcano);
 earth*=shade*(1.-canyon*cliff*.32);
 earth+=vec3(.13,.10,.06)*rock*strata*.38;
 float fissure=stroke(vnoise(u*.21+vec2(n,12.))-.5,.014,.026)*volcano;
 glow=vec3(1.,.22,.025)*fissure*(.78+.16*sin(time*1.4+n*8.));
 float crevasse=stroke(vnoise(u*.15+vec2(6.,n))-.5,.018,.032)*ice*B(mt,.3,.6);
 earth=mix(earth,vec3(.15,.34,.49),crevasse*.85);
 float river=stroke(vnoise(u*.026+vec2(n*.24,7.))-.5,.009,.018)*B(m,.39,.57)*(1.-B(mt,.67,.95));
 float lake=B(vnoise(u*.039+vec2(65.,91.)),.72,.86)*B(m,.48,.65);
 float delta=river*B(10.-d,0.,7.)*wet;
 float tributary=stroke(vnoise(u*.065+vec2(12.,n))-.5,.008,.023)*delta;
 float fresh=max(max(river,lake),tributary);
 vec3 water=mix(vec3(.025,.30,.38),vec3(.19,.64,.66),B(f,.3,.8));
 water=mix(water,vec3(.49,.82,.92),ice);
 earth=mix(earth,water,fresh*.98);
 float cascade=river*B(cliff+mt*.5,.45,.85);
 earth=mix(earth,vec3(.80,.95,.98),cascade*(.45+.55*pow(.5+.5*sin(u.y*.8+u.x*.16-time*3.),3.)));
 float oasis=dry*B(t,.48,.68)*B(vnoise(u*.043+vec2(15.,-47.)),.73,.88);
 earth=mix(earth,vec3(.15,.52,.29),oasis);
 earth=mix(earth,vec3(.06,.65,.69),B(oasis,.48,.88));
 float detail=B(quality,.3,.7);
 vec2 tree=fract(u*.48)-.5;
 float canopy=1.-smoothstep(.14,.42,length(tree+vec2(f-.5,0.)*.25));
 earth*=1.-forest*canopy*.25*detail;
 glow+=vec3(.03,.46,.35)*old*B(vnoise(u*.035+vec2(91.,42.)),.66,.86)*canopy*.6;
 vec2 c=(fract(u*.23)-.5)*4.;
 float crystal=(1.-smoothstep(.70,.82,max(abs(c.x+c.y*.2)*2.8+max(c.y,0.)*.4,abs(c.y)*.88)))*purple*B(f,.45,.72);
 earth=mix(earth,vec3(.43,.53,.96),crystal);
 glow+=vec3(.30,.19,.86)*crystal*.6;
 // Landmark SDFs: twelve families in stable cells, fine details only within their bounds.
 vec2 zone=floor(u/48.);
 vec2 q=mod(u,48.)-24.-(vec2(h21(zone+vec2(2.,9.)),h21(zone+vec2(17.,2.)))-.5)*10.;
 float r=length(q),metal=0.,em=0.;
 int kind=int(ih(ivec2(zone)+ivec2(731,211))%12u);
 if(r<17.&&d>2.){
  float a=atan(q.y,q.x),ring=stroke(r-11.,.45,aa),inner=stroke(r-8.6,.36,aa);
  float spokes=stroke(sin(a*8.)*r,.36,aa)*B(r,3.,5.)*(1.-B(r,9.,11.));
  float teeth=stroke(r-12.4,.85,aa)*B(cos(a*18.),.05,.48);
  float pillars=stroke(r-10.,1.3,aa)*B(cos(a*10.),.72,.92);
  float hub=1.-B(r,1.7,3.);
  if(kind==0){metal=max(max(ring,inner),max(spokes,pillars));em=hub+inner*.35;}
  else if(kind==1){metal=max(max(teeth,ring),stroke(sin((a-time*.19)*6.)*r,.48,aa)*B(r,2.,4.)*(1.-B(r,10.,12.)));em=hub*.6;}
  else if(kind==2){metal=max(ring,max(stroke(r-14.,.4,aa),pillars));em=inner*.7+hub;}
  else if(kind==3){metal=max(stroke(length(q*vec2(.73,1.3))-9.,.9,aa),pillars);em=inner*.65;}
  else if(kind==4){metal=max(stroke(max(abs(q.x)*1.5,abs(q.y)*.46)-3.6,.6,aa),max(spokes,pillars));em=1.-B(length(q*vec2(2.,.6)),.7,2.3);}
  else if(kind==5){metal=max(max(ring,teeth),max(inner,rect(q,vec2(4.5),aa)));em=hub+spokes*.35;}
  else if(kind==6){float arch=abs(fract((q.x+17.)/5.)-.5)*5.;metal=(stroke(q.y-3.,.45,aa)+stroke(q.y+3.,.45,aa)+stroke(arch-1.9,.27,aa)*(1.-B(abs(q.y),2.,3.5)))*(1.-B(abs(q.x),14.,16.));}
  else if(kind==7){float bridge=abs(q.y-.25*q.x);metal=(stroke(bridge-2.,.5,aa)+stroke(bridge,.28,aa)*.55)*(1.-B(abs(q.x),12.,15.));}
  else if(kind==8){metal=max(pillars,ring*B(sin(a*3.),-.3,.3));earth=mix(earth,vec3(.08,.38,.43),1.-B(r,8.,11.));}
  else if(kind==9){metal=max(max(inner,teeth*.65),max(spokes,rect(q,vec2(6.,9.),aa)));em=hub+spokes*.45;}
  else if(kind==10){metal=max(max(ring,inner),max(stroke(r-14.,.35,aa),stroke(r-5.,.48,aa)));em=inner*.45+hub;earth=mix(earth,vec3(.17,.13,.11),(1.-B(r,13.,16.))*.7);earth=mix(earth,vec3(.04,.48,.48),1.-B(r,4.,6.));}
  else {metal=max(pillars,max(ring*B(cos(a*4.),-.4,.3),stroke(q.x-5.,.55,aa)*(1.-B(abs(q.y),6.,9.))));}
  float edge=B(d,2.,5.);
  earth*=1.-(1.-B(r,12.,16.))*.17*edge;
  metal=clamp(metal,0.,1.)*edge;
  vec3 stone=mix(vec3(.30,.26,.20),vec3(.93,.75,.43),clamp(.66+.32*cos(a+.8)+.18*f,.25,1.));
  if(kind==3||kind==8)stone=mix(stone,vec3(.48,.82,.86),.6);
  earth=mix(earth,stone,metal*.96);
  glow+=vec3(.20,.80,.94)*clamp(em,0.,1.)*edge*(.75+.25*sin(time*1.3+float(kind)));
 }
 float beach=1.6+2.4*vnoise(p*.08+vec2(-3.,11.));
 earth=mix(vec3(.69,.60,.42)*light,earth,B(d,beach*.45,beach*1.5));
 float fog=B(vnoise(u*.015+vec2(time*.012,-time*.008)),.64,.86)*(wet*.4+mt*.34);
 float smoke=volcano*B(vnoise(u*.044+vec2(time*.09,-time*.025)),.58,.85)*.35;
 earth=mix(earth,vec3(.64,.72,.73),fog*.50);
 earth=mix(earth,vec3(.27,.26,.28),smoke);
 mat=forest>.5?1.:dry>.55?2.:rock>.5||cold>.55?3.:0.;
 if(fresh>.45)mat=4.;
 if(metal>.25)mat=5.;
 if(crystal>.35||fissure>.35)mat=6.;
 return earth;
}

void main(){
vec3 m=field(local);float h=m.x,light=m.z;
float d=m.y+coastNoise(world);
float aa=max(fwidth(d),.2);float land=smoothstep(-aa,aa,d);
float grain=h21(world*2.);
// Water: owner sketch palette, depth by shore distance, fbm (not sines) for ripples and foam.
// h/|grad h| overestimates shallowness above underwater ridges; depth also follows height.
float dw=min(d,h*90.+coastNoise(world));
float depth=smoothstep(-26.,-.5,dw);
vec3 water=mix(mix(vec3(.15,.29,.34),vec3(.184,.353,.4),smoothstep(-32.,-18.,dw)),vec3(.255,.439,.482),smoothstep(-18.,-8.,dw));
water=mix(water,vec3(.435,.612,.608),smoothstep(-8.,-2.5,dw));
water=mix(water,vec3(.655,.725,.627),smoothstep(-2.5,-.3,dw));
water*=.94+.12*vnoise(world*.05+vec2(51.,7.));
vec3 still=water;
vec2 flow=vec2(time*.35,-time*.22);
if(d<aa){
float rip=wfbm(world*.18+flow)-wfbm(world*.18-flow*.7+vec2(4.2,1.3));
water+=vec3(.03,.045,.045)*rip*(.4+.6*depth);
float surf=d+1.1+(wfbm(world*.22+vec2(time*.5,0.))-.5)*1.6;
float foam=exp(-abs(surf)*1.4)*smoothstep(.25,.6,wfbm(world*.6+flow*1.7))*smoothstep(-5.,-1.2,dw);
water=mix(water,vec3(.91,.902,.839),clamp(foam*.85,0.,1.));
water=mix(water,vec3(.788,.553,.424),smoothstep(.9,.98,vnoise(world*.9+flow*3.))*.25*depth);
}
float material=0.;vec3 emission=vec3(0.),earth=vec3(.28,.39,.22);
if(d> -aa)earth=diversity(world,h,d,light,max(.10,aa*.35),material,emission);
vec3 rgb=mix(water,earth+emission,land);
// ASCII layer: world-anchored cells; glyph choice from the static colour (no flicker),
// 4-tap footprint filter + fade to the glyph's mean ink when cells get tiny (no shimmer).
vec2 grid=world*css/view/vec2(cell,cell*1.4);
float stat=dot(mix(still,earth,land),vec3(.2126,.7152,.0722));
float rnd=h21(grid);
float idx=floor(clamp(stat*1.15+rnd*.26,0.,.999)*12.);
if(land>.99){
 if(material==1.)idx=rnd<.50?5.:7.;
 else if(material==2.)idx=rnd<.55?2.:3.;
 else if(material==3.)idx=rnd<.55?4.:8.;
 else if(material==4.)idx=rnd<.5?2.:4.;
 else if(material==5.)idx=rnd<.5?5.:9.;
 else if(material==6.)idx=rnd<.5?6.:8.;
}
vec2 fw=fwidth(grid)*.25;
float k=.25*(ink(grid+vec2(-fw.x,-fw.y),idx)+ink(grid+vec2(fw.x,-fw.y),idx)+ink(grid+vec2(-fw.x,fw.y),idx)+ink(grid+vec2(fw.x,fw.y),idx));
k=mix(glyphAvg[int(idx)],k,smoothstep(3.,6.,cellPx));
rgb*=.78+k*.47;
color=vec4(clamp(rgb,0.,1.),1.);}
`;
function compile(gl,type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e)}return s}
function program(gl){const p=gl.createProgram(),v=compile(gl,gl.VERTEX_SHADER,VERT),f=compile(gl,gl.FRAGMENT_SHADER,FRAG);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
const GLYPHS=" .:-=+*o%#▓█";
function glyphAtlas(gl){
  const canvas=document.createElement("canvas");canvas.width=192;canvas.height=24;
  const c=canvas.getContext("2d",{willReadFrequently:true});c.fillStyle="#000";c.fillRect(0,0,192,24);c.fillStyle="#fff";c.font="20px monospace";c.textAlign="center";c.textBaseline="middle";
  Array.from(GLYPHS).forEach((g,i)=>c.fillText(g,i*16+8,12));
  const px=c.getImageData(0,0,192,24).data,avg=new Float32Array(12);
  for(let y=0;y<24;y++)for(let x=0;x<192;x++)avg[x>>4]+=px[(y*192+x)*4]/255/384;
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return {t,avg};
}
const KEY=(i,j)=>(i+1048576)*2097152+(j+1048576);
export function createTerrainRenderer(canvas,{seed=2718,size=64,capacity=96,erosion=3,mobile=matchMedia("(pointer: coarse)").matches}={}){
  if(![64,128].includes(size))throw Error("size must be 64 or 128");
  const gl=canvas.getContext("webgl2",{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
  if(!gl)throw Error("WebGL2 required");
  capacity=Math.floor(clamp(capacity,16,Math.min(192,gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS))));
  const options={seed,size,erosion},n=size+2,span=Math.max(1,Math.floor(Math.sqrt(capacity))-2);
  // Everything below is allocated once; render() creates no arrays, objects or strings.
  const resident=new Map(),pending=new Set(),ready=new Map(),visible=new Set(),wanted=new Set(),free=[];
  const side=span+5,pool=Array.from({length:side*side},()=>({id:0,x:0,y:0,priority:0}));
  const items=[],queue=[],instances=new Float32Array(capacity*3),uploaded=new Float32Array(capacity*3);
  const byPriority=(a,b)=>a.priority-b.priority;
  let p,vao,buf,atlas,tex,u={},lost=false;
  let worker=null,busy=0,disposed=false,frame=0,last=0,avg=16.7,level=2,lastAdapt=0,count=0,needed=0,drawn=0,uploadedCount=-1,previousX=0,previousY=0,qHead=0,cellScale=1;
  function initGL(){
    p=program(gl);vao=gl.createVertexArray();buf=gl.createBuffer();atlas=glyphAtlas(gl);tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,n,n,capacity);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,capacity*12,gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);gl.vertexAttribDivisor(0,1);
    gl.useProgram(p);u={};for(const name of ["camera","view","css","size","maps","glyphs","time","cell","quality","cellPx","glyphAvg","worldSeed"])u[name]=gl.getUniformLocation(p,name);
    gl.uniform1f(u.worldSeed,seed);gl.uniform1i(u.maps,0);gl.uniform1i(u.glyphs,1);gl.uniform1f(u.size,size);gl.uniform1fv(u.glyphAvg,atlas.avg);gl.disable(gl.DEPTH_TEST);
    resident.clear();free.length=0;for(let i=0;i<capacity;i++)free.push(i);uploadedCount=-1;
  }
  initGL();
  const onLost=e=>{e.preventDefault();lost=true;resident.clear()};
  const onRestored=()=>{lost=false;initGL()};
  canvas.addEventListener("webglcontextlost",onLost);canvas.addEventListener("webglcontextrestored",onRestored);
  try{worker=new Worker(new URL("./terrain.mjs",import.meta.url),{type:"module"});}catch{}
  function accept(id,c){if(!pending.delete(id))return;busy--;if(!disposed&&wanted.has(id)&&!c.error)ready.set(id,c);pump()}
  function dropWorker(){worker?.terminate();worker=null;pending.clear();busy=0}
  if(worker){worker.onmessage=e=>accept(e.data.id,e.data);worker.onerror=dropWorker;worker.onmessageerror=dropWorker}
  function pump(){
    if(disposed||document.hidden)return;
    while(busy<(worker?2:1)&&qHead<queue.length){const item=queue[qHead++],id=item.id;
      if(!wanted.has(id)||resident.has(id)||ready.has(id)||pending.has(id))continue;
      pending.add(id);busy++;
      if(worker)worker.postMessage({type:"terrain",id,cx:item.x,cy:item.y,options});
      else{const cx=item.x,cy=item.y;setTimeout(()=>{try{accept(id,generateChunk(cx,cy,options))}catch(e){accept(id,{error:String(e)})}},0)}
    }
  }
  function upload(id,c){
    if(!free.length){
      let vk=0,vv=null;for(const [k,v] of resident)if(!visible.has(k)&&(!vv||v.stamp<vv.stamp)){vk=k;vv=v}
      if(!vv)return false;resident.delete(vk);free.push(vv.layer);
    }
    const layer=free.pop();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,layer,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,c.data);
    resident.set(id,{layer,stamp:frame});return true;
  }
  function render(x,y,zoom=5,now=performance.now()){
    if(disposed||lost||document.hidden||gl.isContextLost()){last=0;return}
    if(!Number.isFinite(x+y+zoom)||zoom<=0)throw Error("Invalid camera");
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    if(last){const dt=now-last;if(dt<250)avg=mix(avg,dt,.06)}last=now;frame++;
    // Resolution and glyph cell size step together, rarely (3 s hysteresis): a cell size that
    // drifted every frame would make every glyph crawl (БЕЗ РЯБИ).
    if(now-lastAdapt>3000){if(avg>23&&level>0){level--;lastAdapt=now}else if(avg<18&&level<2){level++;lastAdapt=now}}
    cellScale=[1.2,1.1,1][level];
    const dpr=Math.min(2,devicePixelRatio||1)*[.65,.8,1][level];
    const bw=Math.max(1,Math.round(w*dpr)),bh=Math.max(1,Math.round(h*dpr));
    if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh}
    // Bound visible tile count to the texture-layer budget, including tile-edge alignment.
    zoom=Math.max(zoom,Math.max(w,h)/(size*span));
    const vw=w/zoom,vh=h/zoom,l=Math.floor((x-vw/2)/size),r=Math.floor((x+vw/2)/size),t=Math.floor((y-vh/2)/size),b=Math.floor((y+vh/2)/size);
    const dx=Math.sign(x-previousX),dy=Math.sign(y-previousY);previousX=x;previousY=y;
    visible.clear();wanted.clear();items.length=0;let used=0;
    for(let j=t-1-(dy<0?1:0);j<=b+1+(dy>0?1:0);j++)for(let i=l-1-(dx<0?1:0);i<=r+1+(dx>0?1:0);i++){
      if(used>=pool.length)break;
      const id=KEY(i,j),isVisible=i>=l&&i<=r&&j>=t&&j<=b,it=pool[used++];
      if(isVisible)visible.add(id);
      it.id=id;it.x=i;it.y=j;it.priority=(isVisible?0:10000)+Math.hypot(i+.5-x/size,j+.5-y/size);items.push(it);
    }
    items.sort(byPriority);for(let q=0;q<items.length&&q<capacity;q++)wanted.add(items[q].id);
    for(const id of ready.keys())if(!wanted.has(id))ready.delete(id);
    for(const id of wanted){const c=resident.get(id);if(c)c.stamp=frame}
    // 128 KiB per-frame texture budget, including one-pixel seam halo.
    let budget=131072;
    for(const item of items){const c=ready.get(item.id);if(c&&budget>=c.data.byteLength&&upload(item.id,c)){budget-=c.data.byteLength;ready.delete(item.id)}}
    queue.length=0;qHead=0;for(const a of items)if(wanted.has(a.id)&&!resident.has(a.id)&&!ready.has(a.id)&&!pending.has(a.id))queue.push(a);pump();
    let k=0,changed=false;needed=visible.size;
    for(const item of items)if(visible.has(item.id)){const a=resident.get(item.id);if(!a)continue;
      instances[k]=item.x*size;instances[k+1]=item.y*size;instances[k+2]=a.layer;
      if(uploaded[k]!==instances[k]||uploaded[k+1]!==instances[k+1]||uploaded[k+2]!==instances[k+2])changed=true;k+=3}
    gl.viewport(0,0,bw,bh);gl.clearColor(.15,.29,.34,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(p);gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,atlas.t);
    if(changed||k!==uploadedCount){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,instances,0,k);uploaded.set(instances.subarray(0,k));uploadedCount=k;count=k/3}
    const cell=(mobile?3.6:3)*cellScale;
    gl.uniform2f(u.camera,x,y);gl.uniform2f(u.view,vw,vh);gl.uniform2f(u.css,w,h);
    gl.uniform1f(u.time,(now*.001)%3600);gl.uniform1f(u.cell,cell);gl.uniform1f(u.cellPx,cell*dpr);gl.uniform1f(u.quality,[.35,.7,1][level]);
    gl.drawArraysInstanced(gl.TRIANGLES,0,6,count);drawn=k/3;
  }
  return {render,stats:()=>({fpsEstimate:1000/avg,quality:level,cellScale,visibleTiles:needed,drawnTiles:drawn,resident:resident.size,pending:pending.size,worker:!!worker,drawCalls:1}),dispose(){
    disposed=true;worker?.terminate();queue.length=0;ready.clear();resident.clear();pending.clear();
    canvas.removeEventListener("webglcontextlost",onLost);canvas.removeEventListener("webglcontextrestored",onRestored);
    if(!gl.isContextLost()){gl.deleteTexture(tex);gl.deleteTexture(atlas.t);gl.deleteBuffer(buf);gl.deleteVertexArray(vao);gl.deleteProgram(p)}
  }};
}
