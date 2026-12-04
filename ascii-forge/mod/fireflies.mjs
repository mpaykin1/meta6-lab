// Reuses the F-word-ash particle lifecycle and F1 frame clock; no additional ASCII pass or lights.
export const fireflyForms=Object.freeze(['светлячок','светлячка','светлячку','светлячком','светлячке','светлячки','светлячков','светлячкам','светлячками','светлячках','firefly','fireflies']);
export function withFireflies(lexicon){
  if(Object.hasOwn(lexicon.properties,'fireflies'))return lexicon;
  return {...lexicon,properties:{...lexicon.properties,fireflies:[...fireflyForms]}};
}
export function createFirefliesModifier(THREE,{scene,height,count=144,seed=1}={}){
  if(!scene?.isScene||typeof height!=='function')throw new TypeError('Fireflies require the original scene and terrain height');
  const n=Math.max(1,Math.min(240,Math.floor(Number.isFinite(count)?count:144)));
  const positions=new Float32Array(n*3),colors=new Float32Array(n*3),params=new Float32Array(n*3);
  const amber=new THREE.Color(0xffc66c),green=new THREE.Color(0xcce58d),tint=new THREE.Color();
  const geometry=new THREE.BufferGeometry();
  const pos=new THREE.BufferAttribute(positions,3),rgb=new THREE.BufferAttribute(colors,3),motion=new THREE.BufferAttribute(params,3);
  geometry.setAttribute('position',pos);geometry.setAttribute('color',rgb);geometry.setAttribute('flyMotion',motion);
  let currentSeed=null;
  function populate(value){
    const s=(value>>>0)||1;
    if(currentSeed===s)return;
    currentSeed=s;
    let state=s;
    const random=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};
    for(let i=0;i<n;i++){
      const k=i*3,angle=random()*Math.PI*2,r=Math.sqrt(.06+random()*.94)*13;
      const x=Math.cos(angle)*r,z=Math.sin(angle)*r;
      // Sample the local flight envelope rather than putting insects underground.
      let ground=0;
      for(let ix=-1;ix<=1;ix++)for(let iz=-1;iz<=1;iz++)ground=Math.max(ground,height(x+ix*.85,z+iz*.85));
      positions[k]=x;positions[k+1]=ground+.65+random()*2.6;positions[k+2]=z;
      params[k]=random()*Math.PI*2;params[k+1]=.65+random()*.85;params[k+2]=.75+random()*.5;
      tint.copy(amber).lerp(green,random()*.85);
      colors[k]=tint.r;colors[k+1]=tint.g;colors[k+2]=tint.b;
    }
    pos.needsUpdate=rgb.needsUpdate=motion.needsUpdate=true;
  }
  populate(seed);
  // Soft bioluminescence surrounding a tiny four-point glyph, no square sprite.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Firefly glyph canvas unavailable');
  const glow=ctx.createRadialGradient(32,32,0,32,32,31);
  glow.addColorStop(0,'rgba(255,255,255,0.72)');glow.addColorStop(.18,'rgba(255,255,255,0.32)');
  glow.addColorStop(.45,'rgba(255,255,255,0.07)');glow.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=glow;ctx.fillRect(0,0,64,64);
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(32,21);ctx.quadraticCurveTo(34,30,43,32);
  ctx.quadraticCurveTo(34,34,32,43);ctx.quadraticCurveTo(30,34,21,32);
  ctx.quadraticCurveTo(30,30,32,21);ctx.closePath();ctx.fill();
  const map=new THREE.CanvasTexture(canvas);map.minFilter=THREE.LinearFilter;map.magFilter=THREE.LinearFilter;map.generateMipmaps=false;
  const time={value:0};
  const material=new THREE.PointsMaterial({map,vertexColors:true,size:.66,sizeAttenuation:true,transparent:true,opacity:0,depthWrite:false,alphaTest:.008,fog:true});
  material.onBeforeCompile=shader=>{
    shader.uniforms.flyTime=time;
    shader.vertexShader='uniform float flyTime;\nattribute vec3 flyMotion;\nvarying float vFlyGlow;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float p=flyMotion.x,t=flyTime*flyMotion.y;
      transformed.x+=.56*sin(t*.71+p)+.19*sin(t*1.73+p*2.0);
      transformed.z+=.57*cos(t*.65+p)+.18*sin(t*1.31+p*3.0);
      transformed.y+=.22*sin(t*1.17+p)+.10*cos(t*2.13+p);
      float flash=pow(.5+.5*sin(t*1.25+p),4.0);
      vFlyGlow=.065+.935*flash;`)
      .replace('gl_PointSize = size;','gl_PointSize = size * flyMotion.z;');
    shader.fragmentShader='varying float vFlyGlow;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.a *= vFlyGlow;');
  };
  material.customProgramCacheKey=()=> 'forge-firefly-v1';
  const points=new THREE.Points(geometry,material);points.name='forge-fireflies';points.userData.asciiSkip=true;
  points.visible=false;points.frustumCulled=false;scene.add(points);
  let active=false,blend=0,disposed=false;
  function setActive(value,nextSeed){
    if(disposed)return;
    active=Boolean(value);
    if(Number.isFinite(nextSeed))populate(nextSeed);
    if(active)points.visible=true;
  }
  function update(dt){
    if(disposed||(!active&&blend===0))return;
    const step=Math.min(.05,Math.max(0,Number.isFinite(dt)?dt:0));
    time.value+=step;
    blend+=((active?1:0)-blend)*(1-Math.exp(-2.1*step));
    if(!active&&blend<.001)blend=0;
    if(active&&blend>.999)blend=1;
    material.opacity=.88*blend;points.visible=active||blend>0;
  }
  function dispose(){if(disposed)return;disposed=true;scene.remove(points);geometry.dispose();material.dispose();map.dispose();}
  return {setActive,update,dispose};
}
