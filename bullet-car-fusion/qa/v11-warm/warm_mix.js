// Warm, differentiated procedural game audio. Visual/gameplay event timing and all authored scores are preserved.
let warmSeed=0x3246bd1a;
function warmRand(){warmSeed^=warmSeed<<13;warmSeed^=warmSeed>>>17;warmSeed^=warmSeed<<5;return (warmSeed>>>0)/4294967296;}
const warmCuePalette={
 loot:[310,422,.42,.074,740,.055],repair:[190,350,.49,.068,530,.060],
 doorOpen:[115,216,.31,.065,360,.061],doorShut:[137,92,.29,.062,300,.048],
 radio:[278,392,.36,.063,710,.054],menu:[224,294,.22,.048,550,.036],
 dry:[166,136,.16,.058,600,.025],empty:[205,118,.32,.064,480,.045],
 reload:[175,273,.36,.068,680,.080],swap:[286,234,.29,.058,620,.052],
 jam:[156,109,.40,.073,450,.062],stock:[127,93,.22,.067,390,.054],
 hoof:[115,83,.30,.052,380,.058],wood:[221,144,.33,.056,550,.070],
 splash:[185,95,.46,.054,645,.096],fault:[220,165,.29,.060,550,.056],
 tap:[244,203,.22,.046,670,.038],scream:[260,141,.46,.060,630,.080]
};
function warmCue(kind,weight=1,pan=0){
 if(!AC||muted)return;
 const q=warmCuePalette[kind]||warmCuePalette.tap,sel=(warmRand()*3)|0;
 const on=AC.currentTime,a=.89+warmRand()*.19,l=.88+warmRand()*.20;
 const o=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();
 o.type=sel===1?'sine':'triangle';f.type='lowpass';f.frequency.value=q[4]*(.92+.15*warmRand());f.Q.value=.6;
 o.frequency.setValueAtTime(q[0]*a,on);o.frequency.exponentialRampToValueAtTime(Math.max(32,q[1]*a),on+q[2]*.81);
 const vol=q[3]*Math.min(1.8,weight)*l;
 g.gain.setValueAtTime(.0001,on);g.gain.linearRampToValueAtTime(Math.max(.0002,vol),on+q[5]);g.gain.exponentialRampToValueAtTime(.0001,on+q[2]+.031);
 o.connect(f);f.connect(g);
 if(AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=clamp(pan,-.9,.9);g.connect(p);p.connect(master);}else g.connect(master);
 o.start(on);o.stop(on+q[2]+.041);
 if(kind==='loot'||kind==='repair'||kind==='menu'||kind==='empty'||kind==='jam'){
  const z=on+(kind==='empty'?.13:.08)+warmRand()*.05,m=AC.createOscillator(),a2=AC.createGain();
  m.type='sine';m.frequency.setValueAtTime((kind==='jam'?91:q[1]*.91)*a,z);
  a2.gain.setValueAtTime(.0001,z);a2.gain.linearRampToValueAtTime(vol*.48,z+.031);
  a2.gain.exponentialRampToValueAtTime(.0001,z+.17);m.connect(a2);a2.connect(master);m.start(z);m.stop(z+.19);
 }
}
function warmEvent(kind,legacyCalls=0,weight=1,pan=0){
 // Advance exactly the original audio use of the shared simulation RNG. Variations rely only on warmRand().
 if(AC&&!muted)for(let i=0;i<legacyCalls;i++)R(0,.8);
 warmCue(kind,weight,pan);
}
function warmTimbralCut(f){return Math.min(2350,Math.max(200,f*(f>1600?.61:.86)*(.91+warmRand()*.17)));}
function warmInstallFeedback(){
 const oldNoise=noiseBurst,oldVNoise=vNoise,oldOsc=vOsc,oldTone=toneFall,oldFusionNoise=fusionFxNoise;
 noiseBurst=function(d,f,g,t='lowpass',pan=0){return oldNoise(d,warmTimbralCut(f),g*.91,t==='highpass'?'bandpass':t,pan);};
 vNoise=function(d,f,g,t,pan,delay,q){return oldVNoise(d,warmTimbralCut(f),g*.93,t==='highpass'?'bandpass':t,pan,delay,Math.min(q||1,1.9));};
 vOsc=function(type,a,b,d,g,t,f,pan,delay,q){
  const shift=.88+warmRand()*.12;
  return oldOsc(type==='square'||type==='sawtooth'?(warmRand()<.42?'sine':'triangle'):type,a*shift,b*shift,d,g*.98,t==='highpass'?'bandpass':t,warmTimbralCut(f),pan,delay,Math.min(q||1,2.1));
 };
 toneFall=function(f,d,g,t='sine'){return oldTone(f*(.89+warmRand()*.085),d,g,t==='square'||t==='sawtooth'?'triangle':t);};
 fusionFxNoise=function(d,f,g,t,o,pan,delay){
  return oldFusionNoise(d,warmTimbralCut(f),g*.92,t==='highpass'?'bandpass':t,o,pan,delay);
 };
 const playAudio=audioInit;
 audioInit=function(){
  if(AC?.warmBus&&AC.state!=='closed'){if(!paused&&AC.state!=='running')AC.resume().catch(()=>{});return;}
  return playAudio.apply(this,arguments);
 };
 const menuSound=toggleMenu;
 toggleMenu=function(){
  const wasPaused=paused;
  const result=menuSound.apply(this,arguments);
  if(wasPaused&&!paused&&AC&&!muted)AC.resume().then(()=>warmCue('menu')).catch(()=>{});
  return result;
 };
}
let warmPrevJam=false;
function warmStatusCue(){
 if(!started||over){warmPrevJam=false;return;}
 if(paused)return;
 if(weaponBroken&&!warmPrevJam)warmCue('jam');
 warmPrevJam=weaponBroken;
}
