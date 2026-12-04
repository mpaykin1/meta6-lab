// ASCII Forge: dawn property. Uses existing F1 scene/lighting, no additional render pass.
// F1 source: ea78b56f6554d5837023dba226b92c0a09d80395 (camera easing and scene objects).
export const dawnForms = Object.freeze([
  'рассветный','рассветного','рассветному','рассветным','рассветном',
  'рассветная','рассветной','рассветную','рассветное','рассветные',
  'рассветных','рассветными','рассвет','рассвете','рассветом','заря','заре','зарю','dawn'
]);

// Merge only after F2/F6 integration; never overwrite the original lexicon.
export function withDawn(lexicon) {
  if (Object.hasOwn(lexicon.properties, 'dawn')) return lexicon;
  return {...lexicon, properties:{...lexicon.properties, dawn:[...dawnForms]}};
}

// F1's original scene, existing hemisphere light, sun and vertex-colored sky.
// The caller owns the frame clock and invokes update(dt) before ascii.update().
export function createDawnModifier(THREE, {scene, hemisphere, sun, sky}) {
  const fog=scene.fog, background=scene.background, skyTint=sky.material.color;
  if (!fog?.isFogExp2 || !background?.isColor || !skyTint?.isColor ||
      !hemisphere?.isHemisphereLight || !sun?.isDirectionalLight) {
    throw new TypeError('Dawn requires the original F1 scene and lights');
  }
  const fields=[
    [fog.color,new THREE.Color(0x976a83)],
    [background,new THREE.Color(0x68536d)],
    [hemisphere.color,new THREE.Color(0xe9bbcc)],
    [hemisphere.groundColor,new THREE.Color(0x634858)],
    [sun.color,new THREE.Color(0xffb079)],
    [skyTint,new THREE.Color().setRGB(1.65,1.10,0.83)]
  ];
  const targetPos=new THREE.Vector3(-35,13,-18);
  const capture=()=>({
    colors:fields.map(([value])=>value.clone()),
    density:fog.density, hemi:hemisphere.intensity, sun:sun.intensity,
    position:sun.position.clone()
  });
  let base=null, blend=0, active=false;
  const setActive=value=>{
    const next=Boolean(value);
    if(next===active)return;
    if(next && base===null)base=capture();
    active=next;
  };
  const mix=(a,b,t)=>a+(b-a)*t;
  function update(dt){
    if(base===null)return;
    const step=Math.min(.05,Math.max(0,Number.isFinite(dt)?dt:0));
    // Reuse the exponential easing convention from F1; no FPS-dependent jumps.
    blend+=((active?1:0)-blend)*(1-Math.exp(-1.45*step));
    if(!active && blend<.0005)blend=0;
    if(active && blend>.9995)blend=1;
    const t=blend*blend*(3-2*blend);
    for(let i=0;i<fields.length;i++){
      fields[i][0].copy(base.colors[i]).lerp(fields[i][1],t);
    }
    fog.density=mix(base.density,.027,t);
    hemisphere.intensity=mix(base.hemi,1.35,t);
    sun.intensity=mix(base.sun,2.2,t);
    sun.position.copy(base.position).lerp(targetPos,t);
    if(!active && blend===0)base=null;
  }
  return {setActive,update};
}
