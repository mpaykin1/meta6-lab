// A single native door / walker path regardless of the previously selected seated role.
let egressWaiting=false,egressStartedAt=0,egressBrakeTrace=null;
function egressReady(){
 const phase=window.__precisionStory?.phase;
 return started&&!paused&&!over&&!sortie&&!lootStop&&!BC3.show?.on&&!['load','dock','install','finale'].includes(phase);
}
function egressShowOverhead(){
 if(fusionOverhead)return;
 fusionOverhead=true;fusionTrackedMode='';fusionViewLabel();
}
function egressFreshInput(){
 dualClear();firing=false;fireHeld=false;looking=false;inspectHeld=false;
 footKeys.clear();boost=braking=false;steering=0;
}
function egressBegin(prior){
 if(!egressReady()||Math.abs(speed)>FUSION_STOP_EPS)return false;
 const tm=modeTime;
 if(prior==='gunner'){mode='drive';modeTime=0;}
 const result=fusionExitFromTruck();
 if(result&&sortie){
  egressFreshInput();egressShowOverhead();
  sortie.bot=false;sortie.returnSeat=prior;
  if(prior==='gunner')journeyStats.switches++;
 }else if(prior==='gunner'){mode=prior;modeTime=tm;}
 return result;
}
function egressTakeWalker(){
 if(!sortie||sortie.phase==='enter'||!started||paused||over)return false;
 if(mode!=='drive'){
  mode='drive';modeTime=0;journeyStats.switches++;sortie.bot=false;egressFreshInput();
 }
 egressShowOverhead();return true;
}
function egressAction(){
 if(!started||paused||over)return false;
 if(sortie){
  if(sortie.phase!=='loot')return true;
  if(mode==='gunner')return egressTakeWalker();
  if(mode==='drive'&&!sortie.bot){tryInteract();return true;}
  return false;
 }
 if(!egressReady())return false;
 if(mode==='gunner'){
  if(Math.abs(speed)<=FUSION_STOP_EPS){egressWaiting=false;return egressBegin('gunner');}
  if(!egressWaiting){
   egressWaiting=true;egressStartedAt=elapsed;
   egressBrakeTrace={start:speed,best:Math.abs(speed),at:elapsed,stop:null};
   egressFreshInput();
  }
  return true;
 }
 if(mode==='drive'&&Math.abs(speed)<=FUSION_STOP_EPS)return egressBegin('drive');
 return false;
}
function egressBraking(){
 return egressWaiting&&mode==='gunner'&&egressReady();
}
function egressTick(){
 if(!egressWaiting)return;
 if(mode!=='gunner'||!egressReady()||elapsed-egressStartedAt>6){egressWaiting=false;return;}
 egressBrakeTrace.best=Math.min(egressBrakeTrace.best,Math.abs(speed));
 if(Math.abs(speed)>FUSION_STOP_EPS)return;
 egressBrakeTrace.stop=speed;egressWaiting=false;egressBegin('gunner');
}
function egressFinish(seat,failed){
 if(seat==='gunner'&&!failed&&!over){mode='gunner';modeTime=0;journeyStats.switches++;egressFreshInput();}
}
window.__fusionEgress=Object.freeze({get state(){
 return {mode,request:egressWaiting,speed,overhead:fusionOverhead,returnSeat:sortie?.returnSeat??null,
  bot:sortie?.bot??null,brakeTrace:egressBrakeTrace?{...egressBrakeTrace}:null};
}});
