// ASCII Forge: snow glyphs in world space, one draw call, F1 renderer/clock.
export const snowForms = Object.freeze(['снег','снега','снегу','снегом','снеге','снежный','снежного','снежному','снежным','снежном','снежная','снежной','снежную','снежное','снежные','снежных','снежными','снегопад','снегопада','метель','метели','метелью','snow','snowy','snowfall','blizzard']);

export function withSnow(lexicon) {
  if (Object.hasOwn(lexicon.properties,'snow')) return lexicon;
  return {...lexicon,properties:{...lexicon.properties,snow:[...snowForms]}};
}

export function createSnowModifier(THREE,{scene,count=360,seed=1}={}) {
  if (!scene?.isScene) throw new TypeError('Snow requires the F1 scene');
  const n=Math.max(1,Math.min(520,Math.floor(Number.isFinite(count)?count:360)));
  let state=(seed>>>0)||1;
  function random(){state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;}
  const positions=new Float32Array(n*3), colors=new Float32Array(n*3), speed=new Float32Array(n);
  const dark=new THREE.Color(0xaab9d5), light=new THREE.Color(0xe6e5ef), tint=new THREE.Color();
  for(let i=0;i<n;i++){
    positions[3*i]=(random()-.5)*48;
    positions[3*i+1]=random()*25;
    positions[3*i+2]=(random()-.5)*48;
    speed[i]=.55+random()*1.4;
    tint.copy(dark).lerp(light,random()*.72);
    colors[3*i]=tint.r;colors[3*i+1]=tint.g;colors[3*i+2]=tint.b;
  }
  // Reuse ash's one-time glyph texture and PointsMaterial pipeline.
  // Six-armed snowflake glyph with transparent edges; no solid point sprites.
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('Snow glyph canvas unavailable');
  ctx.font='25px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#fff';ctx.fillText('❄',16,15);
  const map=new THREE.CanvasTexture(canvas);
  map.minFilter=map.magFilter=THREE.LinearFilter;map.generateMipmaps=false;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geometry.setAttribute('snowSpeed',new THREE.BufferAttribute(speed,1));
  const time={value:0},phase={value:(seed>>>0)%4093*.023};
  const material=new THREE.PointsMaterial({map,vertexColors:true,size:.42,
    sizeAttenuation:true,transparent:true,opacity:0,depthWrite:false,alphaTest:.012,fog:true});
  material.onBeforeCompile=shader=>{
    shader.uniforms.snowTime=time;shader.uniforms.snowPhase=phase;
    shader.vertexShader='uniform float snowTime;\nuniform float snowPhase;\nattribute float snowSpeed;\nvarying float vSnowLife;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float hash=fract(sin(position.x*31.7+position.z*79.3+snowPhase)*43758.5453);
      float travel=snowTime*snowSpeed;
      float flutter=snowTime*(.55+hash*.8)+hash*6.2831853;
      transformed.y=mod(position.y+hash*25.0-travel,25.0)-2.0;
      transformed.x=mod(position.x+24.0+hash*8.0+snowTime*.38+sin(flutter)*.85,48.0)-24.0;
      transformed.z=mod(position.z+24.0+snowTime*.16+cos(flutter*.73)*.58,48.0)-24.0;
      vSnowLife=smoothstep(-2.0,0.0,transformed.y)*(1.0-smoothstep(20.0,23.0,transformed.y));
      vSnowLife*=smoothstep(0.0,3.0,24.0-abs(transformed.x))*smoothstep(0.0,3.0,24.0-abs(transformed.z));`);
    shader.fragmentShader='varying float vSnowLife;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>','#include <color_fragment>\n diffuseColor.a *= vSnowLife;');
  };
  material.customProgramCacheKey=()=> 'forge-snow-glyph-v1';
  const points=new THREE.Points(geometry,material);
  points.name='forge-snow-glyphs';points.userData.asciiSkip=true;
  points.visible=false;points.frustumCulled=false;scene.add(points);
  let active=false,blend=0,disposed=false;
  function setActive(value,nextSeed){
    if(disposed)return;
    active=Boolean(value);
    if(Number.isFinite(nextSeed))phase.value=(nextSeed>>>0)%4093*.023;
    if(active)points.visible=true;
  }
  function update(dt){
    if(disposed||(!active&&blend===0))return;
    const step=Math.min(.05,Math.max(0,Number.isFinite(dt)?dt:0));
    time.value+=step;
    blend+=((active?1:0)-blend)*(1-Math.exp(-2.4*step));
    if(!active&&blend<.001)blend=0;
    if(active&&blend>.999)blend=1;
    material.opacity=.82*blend;
    points.visible=active||blend>0;
  }
  function dispose(){
    if(disposed)return;
    disposed=true;scene.remove(points);geometry.dispose();material.dispose();map.dispose();
  }
  return {setActive,update,dispose};
}
