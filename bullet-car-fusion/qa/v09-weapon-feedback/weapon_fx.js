// Cosmetic adaptation of the owner's Mayhem shot, casing and contact FX contract.
// Gun rules, ammo, target selection, damage and native projectile mechanics remain in shoot().
const fusionWeaponFX=Object.freeze({
 machinegun:{name:'Пулемёт',fc:2350,noise:.105,edge:4300,edgeTime:.034,tone:155,tail:.088,gain:.20,trace:0xffbf74,ttl:.097,flash:.42,limit:45,points:3,spread:1.30,impact:[.89,.48,.16],wave:.046},
 crossbow:{name:'Арбалет',fc:970, noise:.069,edge:1750,edgeTime:.046,tone:414,tail:.105,gain:.064,trace:null,     ttl:0,    flash:0,  limit:0, points:2,spread:.75,impact:[.57,.44,.27],wave:.067},
 pistol:  {name:'Пистолет',fc:3450,noise:.065,edge:5400,edgeTime:.023,tone:198,tail:.083,gain:.22,trace:0xffe0a3,ttl:.102,flash:.43,limit:33,points:4,spread:1.15,impact:[.96,.74,.34],wave:.056},
 rifle:   {name:'Винтовка',fc:3100,noise:.164,edge:6300,edgeTime:.042,tone:112,tail:.194,gain:.24,trace:0xffca8d,ttl:.128,flash:.49,limit:55,points:6,spread:1.75,impact:[.94,.50,.22],wave:.085},
 shotgun: {name:'Дробовик',fc:1400,noise:.222,edge:3950,edgeTime:.066,tone:82, tail:.244,gain:.26,trace:0xffa65a,ttl:.115,flash:.69,limit:28,points:3,spread:1.95,impact:[.91,.46,.20],wave:.093}
});
let fusionWeaponHud=null,fusionWeaponHudKey='',fusionMuzzleFlash=null,fusionFlashAt=0,fusionFlashAge=0;
const fusionFxAnchor=new THREE.Vector3(),fusionHitPoint=new THREE.Vector3(),fusionFxAxis=new THREE.Vector3();
function fusionMountWeaponHud(){
 const box=document.createElement('div');box.id='fusionWeaponHud';box.setAttribute('aria-label','Оружие и патроны');
 box.hidden=true;box.innerHTML='<span class="fw-name"></span><span class="fw-ammo"></span><span class="fw-state"></span>';
 $('wrap').appendChild(box);fusionWeaponHud=box;
 const css=document.createElement('style');
 css.textContent='#fusionWeaponHud{position:absolute;z-index:6;top:max(56px,calc(env(safe-area-inset-top) + 47px));right:max(10px,env(safe-area-inset-right));pointer-events:none;display:flex;align-items:baseline;gap:.55em;max-width:min(44vw,210px);flex-wrap:wrap;background:#110f0ce5;color:#e6cf9c;border:1px solid #a894645e;border-radius:5px;padding:4px 7px;font:600 clamp(10px,1.85vw,14px)/1.22 monospace;white-space:nowrap;font-variant-numeric:tabular-nums;box-shadow:0 2px 5px #0007}' +
 '#fusionWeaponHud[hidden]{display:none!important}#fusionWeaponHud .fw-name{color:#eadfc4}#fusionWeaponHud .fw-ammo{color:#ffdc91;font-weight:800}#fusionWeaponHud .fw-state{display:none;width:100%;font-weight:600;line-height:1.12;color:#c7b692}' +
 '#fusionWeaponHud:not([data-state="ready"]) .fw-state{display:block}#fusionWeaponHud[data-state="jammed"] .fw-state,#fusionWeaponHud[data-state="no-reserve"] .fw-state{color:#ff9b77}' +
 '@media(max-width:500px){#fusionWeaponHud{top:max(72px,calc(env(safe-area-inset-top) + 61px));gap:.42em;max-width:46vw}}';
 document.head.appendChild(css);
}
function fusionRefreshWeaponHud(){
 if(!fusionWeaponHud)return;
 const live=started&&!paused&&!over&&mode==='gunner'&&!BC3.show?.on;
 if(!live){fusionWeaponHud.hidden=true;return;}
 fusionWeaponHud.hidden=false;
 const w=activeWeapon(),res=Number.isFinite(BC3.reserve?.[weaponIndex])?BC3.reserve[weaponIndex]:null;
 const state=weaponBroken?'jammed':weaponChanging>0?'switching':reload>0?'reloading':ammo<=0?(res===0?'no-reserve':'empty'):'ready';
 const status={jammed:'Заклинило · R',switching:'Меняем оружие',reloading:'Перезарядка',empty:'Магазин пуст', 'no-reserve':'Запаса нет',ready:''}[state];
 const k=[w.id,ammo,res,state].join('·');if(fusionWeaponHudKey===k)return;fusionWeaponHudKey=k;
 const h=fusionWeaponHud;h.querySelector('.fw-name').textContent=w.name;
 h.querySelector('.fw-ammo').textContent=res===null?String(ammo):ammo+' / '+res;
 h.querySelector('.fw-state').textContent=status;
 h.querySelector('.fw-ammo').setAttribute('aria-label',res===null?'Патроны в оружии: '+ammo:'В оружии '+ammo+'; в запасе '+res);
 h.dataset.state=state;h.dataset.weapon=w.id;
}
function fusionFxNoise(duration,hz,gain,kind,offset,pan=0,delay=0){
 if(!AC||muted)return;
 const t=AC.currentTime+delay,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
 s.buffer=AC.noise;f.type=kind;f.frequency.value=hz;f.Q.value=kind==='bandpass'?1.9:.8;
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 s.connect(f);f.connect(g);
 if(AC.createStereoPanner){const q=AC.createStereoPanner();q.pan.value=clamp(pan,-1,1);g.connect(q);q.connect(master);}else g.connect(master);
 s.start(t,Math.max(0,offset),duration+.020);
}
function fusionSoundWeapon(id){
 if(!AC||muted)return;
 const p=fusionWeaponFX[id];if(!p)return;
 if(id==='crossbow'){
  // The original "wood" event used one shared random value. Preserve that simulation RNG step.
  const jitter=R(.94,1.06);
  fusionFxNoise(.054,p.fc*jitter,.069,'bandpass',.17);
  vOsc('triangle',p.tone,155,.068,.043,'lowpass',1900,0);
 }else{
  // Same two random values as the legacy noiseBurst calls. Audio never adds random gameplay draws.
  const a=R(0,.8),b=R(0,.8);
  fusionFxNoise(p.noise,p.fc,p.gain*SOUND.shotGain,'lowpass',a);
  fusionFxNoise(p.edgeTime,p.edge,.077*SOUND.shotGain,'highpass',b,0,id==='shotgun'?.018:0);
  toneFall(p.tone,p.tail,(id==='rifle'?.30:.25)*SOUND.shotGain,id==='shotgun'?'sine':'triangle');
  if(mode==='gunner'){earLoad+=1;wildStats.shots++;if(earLoad>=SOUND.ringThreshold)earRing=Math.min(1,earRing+.19);}
 }
}
function fusionImpactSound(id,x){
 if(!AC||muted)return;
 const p=fusionWeaponFX[id],damageTone=id==='crossbow'?620:id==='rifle'?1270:id==='shotgun'?720:id==='pistol'?1580:1110;
 const pan=clamp((x-carX)*.18,-.65,.65);
 const idx=((shotSerial*97)%793)/1000;
 fusionFxNoise(p.wave,damageTone,id==='crossbow'?.041:.035,'bandpass',idx,pan,.014);
}
// One shared particle pool and an independent per-shot seed: cosmetic feedback cannot change spawning, damage or spread.
function fusionShotParticles(pos,axis,n,spread,color,seed,isSmoke){
 const pr=(i)=>(Math.imul(seed+i*11939,1664525)+1013904223>>>8)%4096/4096;
 for(let k=0;k<n;k++){
  const i=pi=(pi+1)%PN,j=i*3,a=pr(k*5+1)*Math.PI*2,f=.35+pr(k*5+2)*.75;
  pp[j]=pos.x;pp[j+1]=pos.y;pp[j+2]=pos.z;
  const v=pv[i];v.vx=Math.cos(a)*spread*f-axis.x*.7;v.vy=.35+pr(k*5+3)*(isSmoke?.52:.95)-axis.y*.35;
  v.vz=Math.sin(a)*spread*f-axis.z*.7;v.life=isSmoke?.23+pr(k*5+4)*.16:.10+pr(k*5+4)*.17;v.g=isSmoke?-.22:6;
  pc[j]=color[0]*f;pc[j+1]=color[1]*f;pc[j+2]=color[2]*f;
 }
 pGeo.attributes.color.needsUpdate=true;
}
function fusionShowWeaponMuzzle(id,origin,dir){
 if(id==='crossbow'||!fusionOverheadActive())return;
 if(!fusionMuzzleFlash){
  const c=document.createElement('canvas');c.width=c.height=48;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(24,24,0,24,24,23);
  g.addColorStop(0,'rgba(255,250,212,1)');g.addColorStop(.30,'rgba(255,214,141,.85)');g.addColorStop(.60,'rgba(223,104,34,.26)');g.addColorStop(1,'rgba(122,50,14,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,48,48);
  const mat=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,blending:THREE.AdditiveBlending,depthTest:true,depthWrite:false,fog:false});
  fusionMuzzleFlash=new THREE.Sprite(mat);fusionMuzzleFlash.name='fusion-real-muzzle-flash';fusionMuzzleFlash.visible=false;fusionMuzzleFlash.userData.tbtNoBatch=true;
  scene.add(fusionMuzzleFlash);
 }
 const p=fusionWeaponFX[id];fusionFxAnchor.copy(origin).addScaledVector(dir,.19);fusionMuzzleFlash.position.copy(fusionFxAnchor);
 fusionMuzzleFlash.scale.setScalar(p.flash);fusionMuzzleFlash.material.opacity=.66;fusionFlashAge=p.ttl;fusionFlashAt=time;fusionMuzzleFlash.visible=true;
 if((id==='machinegun'&&shotSerial%4===0)||id==='shotgun')fusionShotParticles(fusionFxAnchor,dir,id==='shotgun'?4:2,.36,[.29,.25,.20],shotSerial+929,true);
}
function fusionUpdateWeaponFlash(){
 if(!fusionMuzzleFlash)return;
 const age=time-fusionFlashAt,q=Math.max(0,1-age/Math.max(.01,fusionFlashAge));
 fusionMuzzleFlash.visible=fusionOverheadActive()&&mode==='gunner'&&q>.04&&!paused&&!over;
 fusionMuzzleFlash.material.opacity=q*q*.68;
}
