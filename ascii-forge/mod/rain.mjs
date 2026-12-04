// ASCII Forge: rain glyphs in world space, one draw call, F1 renderer/clock.
export const rainForms = Object.freeze([
  'дождливый','дождливого','дождливому','дождливым','дождливом',
  'дождливая','дождливой','дождливую','дождливое','дождливые',
  'дождливых','дождливыми','дождь','дождя','дождём','дождем',
  'ливень','ливня','ливнем','rain','rainy','downpour'
]);

export function withRain(lexicon) {
  if (Object.hasOwn(lexicon.properties,'rain')) return lexicon;
  return {...lexicon,properties:{...lexicon.properties,rain:[...rainForms]}};
}

export function createRainModifier(THREE,{scene,count=460,seed=1}={}) {
  if (!scene?.isScene) throw new TypeError('Rain requires the F1 scene');
  const n=Math.max(1,Math.min(700,Math.floor(Number.isFinite(count)?count:460)));
  let state=(seed>>>0)||1;
  function random(){state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;}
  const positions=new Float32Array(n*3), colors=new Float32Array(n*3), speed=new Float32Array(n);
  const dark=new THREE.Color(0x75899d), light=new THREE.Color(0xb5c1cb), tint=new THREE.Color();
  for(let i=0;i<n;i++){
    positions[3*i]=(random()-.5)*48;
    positions[3*i+1]=random()*25;
    positions[3*i+2]=(random()-.5)*48;
    speed[i]=7+random()*5;
    tint.copy(dark).lerp(light,random()*.72);
    colors[3*i]=tint.r;colors[3*i+1]=tint.g;colors[3*i+2]=tint.b;
  }
  // Reuse ash's one-time glyph texture and PointsMaterial pipeline.
  // Thin slanted glyphs, never solid square particles.
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('Rain glyph canvas unavailable');
  ctx.font='27px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#fff';ctx.fillText('/',16,15);
  const map=new THREE.CanvasTexture(canvas);
  map.minFilter=map.magFilter=THREE.LinearFilter;map.generateMipmaps=false;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geometry.setAttribute('rainSpeed',new THREE.BufferAttribute(speed,1));
  const time={value:0},phase={value:(seed>>>0)%4093*.023};
  const material=new THREE.PointsMaterial({map,vertexColors:true,size:.58,
    sizeAttenuation:true,transparent:true,opacity:0,depthWrite:false,alphaTest:.012,fog:true});
  material.onBeforeCompile=shader=>{
    shader.uniforms.rainTime=time;shader.uniforms.rainPhase=phase;
    shader.vertexShader='uniform float rainTime;\nuniform float rainPhase;\nattribute float rainSpeed;\nvarying float vRainLife;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float hash=fract(sin(position.x*31.7+position.z*79.3+rainPhase)*43758.5453);
      float travel=rainTime*rainSpeed;
      transformed.y=mod(position.y+hash*25.0-travel,25.0)-2.0;
      transformed.x=mod(position.x+24.0+hash*8.0+rainTime*1.55,48.0)-24.0;
      transformed.z=mod(position.z+24.0+rainTime*.42,48.0)-24.0;
      vRainLife=smoothstep(-2.0,0.0,transformed.y)*(1.0-smoothstep(20.0,23.0,transformed.y));
      vRainLife*=smoothstep(0.0,3.0,24.0-abs(transformed.x))*smoothstep(0.0,3.0,24.0-abs(transformed.z));`);
    shader.fragmentShader='varying float vRainLife;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>','#include <color_fragment>\n diffuseColor.a *= vRainLife;');
  };
  material.customProgramCacheKey=()=> 'forge-rain-glyph-v1';
  const points=new THREE.Points(geometry,material);
  points.name='forge-rain-glyphs';points.userData.asciiSkip=true;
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
    material.opacity=.62*blend;
    points.visible=active||blend>0;
  }
  function dispose(){
    if(disposed)return;
    disposed=true;scene.remove(points);geometry.dispose();material.dispose();map.dispose();
  }
  return {setActive,update,dispose};
}
