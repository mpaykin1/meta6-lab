// ASCII Forge F-word-ash: airborne ash glyphs, one scene draw call, no second ASCII pass.
// Uses F1's existing frame clock and onBeforeCompile pattern; no extra lights.
// Forms follow F2's lexicon contract and the additive withDawn pattern.
export const ashForms = Object.freeze([
  'пепельный','пепельного','пепельному','пепельным','пепельном',
  'пепельная','пепельной','пепельную','пепельное','пепельные',
  'пепельных','пепельными','пепел','пепла','пеплом','ash','ashen'
]);

export function withAsh(lexicon) {
  if (Object.hasOwn(lexicon.properties, 'ash')) return lexicon;
  return {...lexicon, properties:{...lexicon.properties, ash:[...ashForms]}};
}

export function createAshModifier(THREE, {scene, count=280, seed=1}={}) {
  if (!scene?.isScene) throw new TypeError('Ash requires the F1 scene');
  const n=Math.max(1,Math.min(480,Math.floor(Number.isFinite(count)?count:280)));
  let state=(seed>>>0)||1;
  const random=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};
  const positions=new Float32Array(n*3), colors=new Float32Array(n*3);
  const cool=new THREE.Color(0x8e8191), warm=new THREE.Color(0xd0b5a1), tint=new THREE.Color();
  for(let i=0;i<n;i++){
    const k=i*3;
    positions[k]=(random()-.5)*48;
    positions[k+1]=random()*16;
    positions[k+2]=(random()-.5)*48;
    tint.copy(cool).lerp(warm,random()*.65);
    colors[k]=tint.r;colors[k+1]=tint.g;colors[k+2]=tint.b;
  }
  // A real small glyph, not a square particle or an additional ASCII conversion shader.
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d');
  if(!ctx) throw new Error('Ash glyph canvas unavailable');
  ctx.font='25px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#fff';ctx.fillText(',',16,15);
  const map=new THREE.CanvasTexture(canvas);
  map.minFilter=THREE.LinearFilter;map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=false;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const uniforms={time:{value:0}, phase:{value:(seed>>>0)%997*.037}};
  const material=new THREE.PointsMaterial({
    map,vertexColors:true,size:.48,sizeAttenuation:true,transparent:true,
    opacity:0,depthWrite:false,alphaTest:.015,fog:true
  });
  material.onBeforeCompile=shader=>{
    shader.uniforms.ashTime=uniforms.time;
    shader.uniforms.ashPhase=uniforms.phase;
    shader.vertexShader='uniform float ashTime;\nuniform float ashPhase;\nvarying float vAshLife;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float p=position.x*.13+position.z*.21+ashPhase;
      float age=ashTime*(.55+.45*fract(sin(p*41.7)*43758.5453));
      transformed.x=mod(position.x+24.0+age*.85,48.0)-24.0;
      transformed.y=mod(position.y-age*.65+16.0,16.0);
      transformed.z+=sin(ashTime*.47+p)*.65+sin(ashTime*.19+p*2.0)*.45;
      vAshLife=smoothstep(0.0,1.8,transformed.y)*(1.0-smoothstep(14.0,16.0,transformed.y));
      vAshLife*=smoothstep(0.0,3.0,24.0-abs(transformed.x));`);
    shader.fragmentShader='varying float vAshLife;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.a *= vAshLife;');
  };
  material.customProgramCacheKey=()=> 'forge-ash-glyph-v1';
  const points=new THREE.Points(geometry,material);
  points.name='forge-ash-glyphs';points.userData.asciiSkip=true;
  points.visible=false;points.frustumCulled=false;
  scene.add(points);
  let active=false,blend=0,disposed=false;
  function setActive(value, nextSeed){
    if(disposed)return;
    active=Boolean(value);
    if(Number.isFinite(nextSeed))uniforms.phase.value=(nextSeed>>>0)%997*.037;
    if(active)points.visible=true;
  }
  function update(dt){
    if(disposed||(!active&&blend===0))return;
    const step=Math.min(.05,Math.max(0,Number.isFinite(dt)?dt:0));
    uniforms.time.value+=step;
    blend+=((active?1:0)-blend)*(1-Math.exp(-2.2*step));
    if(!active&&blend<.001)blend=0;
    if(active&&blend>.999)blend=1;
    material.opacity=.72*blend;
    points.visible=active||blend>0;
  }
  function dispose(){
    if(disposed)return;
    disposed=true;scene.remove(points);geometry.dispose();material.dispose();map.dispose();
  }
  return {setActive,update,dispose};
}
