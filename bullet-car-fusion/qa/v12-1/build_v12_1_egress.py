"""Exact V12 only: one safe E route from both seated roles; no visual, audio, weapon or resource changes."""
import argparse,base64,hashlib,re,zlib
from pathlib import Path
SHA='a084d1989567b11eaf9f89393a8ffd56425d4fe43ad3f1e3624be764b78f3185'
PAT=rb'<script type="text/plain" id="code-ru">([A-Za-z0-9+/=\s]+)</script>'
def patch(src):
 def s(a,b):
  nonlocal src
  if src.count(a)!=1:raise ValueError('Egress source drift: '+a[:128])
  src=src.replace(a,b)
 s("    updateJourney(dt);\n  }\n  reliefDistance=routeM;","    updateJourney(dt);egressTick();\n  }\n  reliefDistance=routeM;")
 s("function fusionToggleView(){dualClear();fusionOverhead=","function fusionToggleView(){if(sortie){egressShowOverhead();return;}dualClear();fusionOverhead=")
 s("const requestedSpeed=accelerating?settings.maxSpeed:decelerating?settings.minSpeed:mode==='gunner'?aiDriveSpeed:0;",
   "const requestedSpeed=egressBraking()?0:accelerating?settings.maxSpeed:decelerating?settings.minSpeed:mode==='gunner'?aiDriveSpeed:0;")
 s("  const req=acc?st.maxSpeed:dec?st.minSpeed:mode==='gunner'?aiDriveSpeed:0;","  if(egressBraking())return {target:0,dec:true,max:st.maxSpeed};\n  const req=acc?st.maxSpeed:dec?st.minSpeed:mode==='gunner'?aiDriveSpeed:0;")
 s("function endSortie(failed){\n  if(!sortie)return;","function endSortie(failed){\n  if(!sortie)return;const seat=sortie.returnSeat;")
 s("v8Stats.doorCloses++;doorSound(false);yawT=pitchT=0;","v8Stats.doorCloses++;doorSound(false);yawT=pitchT=0;egressFinish(seat,failed);")
 s("""  if(e.code==='KeyE'&&!e.repeat){
    if(sortie&&mode==='drive'&&!sortie.bot){tryInteract();e.stopImmediatePropagation();return;}
    if(!sortie&&mode==='drive'&&fusionExitFromTruck()){e.stopImmediatePropagation();return;}
  }""",
   """  if(e.code==='KeyE'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target?.closest?.('input,textarea,select')&&egressAction()){
    e.preventDefault();e.stopImmediatePropagation();return;
  }""")
 s("if(door&&fusionCanExit()&&screenRayHit(e,[door])&&fusionExitFromTruck())","if(door&&fusionCanExit()&&screenRayHit(e,[door])&&egressBegin('drive'))")
 s("""doorBtn.addEventListener('pointerdown',e=>{e.stopPropagation();if(!started||paused||over)return;
  if(sortie){const d=doorPos();if(Math.hypot(sortie.walker.x-d.x,sortie.walker.z-d.z)<LOOT8.doorReach+.6)sortie.phase='enter';}
  else fusionExitFromTruck();});""",
   """doorBtn.addEventListener('pointerdown',e=>{e.stopPropagation();if(!started||paused||over)return;
  if(!sortie||mode==='gunner')egressAction();
  else if(sortie.phase==='loot'){const d=doorPos();if(Math.hypot(sortie.walker.x-d.x,sortie.walker.z-d.z)<LOOT8.doorReach)sortie.phase='enter';}
 });""")
 s("  doorBtn.classList.toggle('on',live&&(canExit||nearDoor||(!!lootPointNear()&&mode==='drive'&&!sortie)));doorBtn.classList.toggle('pulse',canExit||nearDoor);",
   """  const gunnerDoor=mode==='gunner'&&(egressReady()||(sortie&&sortie.phase==='loot'));
  doorBtn.classList.toggle('on',live&&(canExit||nearDoor||gunnerDoor||(!!lootPointNear()&&mode==='drive'&&!sortie)));
  doorBtn.classList.toggle('pulse',!egressWaiting&&(canExit||nearDoor||(gunnerDoor&&Math.abs(speed)<=FUSION_STOP_EPS)));
  const doorLabel=egressWaiting?'Машина тормозит':gunnerDoor?(sortie?'Взять управление водителем':'Остановиться и выйти'):'Дверь: выйти / сесть';
  if(doorBtn.getAttribute('aria-label')!==doorLabel)doorBtn.setAttribute('aria-label',doorLabel);""")
 s("const nearDoor=sortie&&mode==='drive'&&!sortie.bot&&Math.hypot(sortie.walker.x-doorPos().x,sortie.walker.z-doorPos().z)<LOOT8.doorReach+.6;",
   "const nearDoor=sortie&&sortie.phase==='loot'&&mode==='drive'&&!sortie.bot&&Math.hypot(sortie.walker.x-doorPos().x,sortie.walker.z-doorPos().z)<LOOT8.doorReach;")
 s("function cueFix(){\n  if(fusionOverheadActive()&&started&&!paused&&!over){",
   """function cueFix(){
  if(egressBraking()){survivalCue.textContent='Машина тормозит. Дверь откроется только после остановки.';survivalCue.style.display='block';return;}
  if(fusionOverheadActive()&&started&&!paused&&!over){
    if(sortie&&mode==='gunner'&&sortie.phase==='loot'){survivalCue.textContent=coarse?'Кнопка двери — управлять водителем.':'E — управлять водителем. Стрелок останется в кузове.';survivalCue.style.display='block';return;}""")
 s("Стрелок: оружие заклинило. WASD — идти; E — к двери.","Стрелок: оружие заклинило. WASD или стрелки — идти; E — к двери.")
 s("WASD — идти · мышь и ЛКМ — стрелок · E — ящик или дверь","WASD или стрелки — идти · мышь и ЛКМ — стрелок · E — ящик или дверь")
 s("'Напарник рядом с машиной. T — вернуться к нему.'","'E — управлять водителем. Стрелок останется в кузове.'")
 s("const resetV7=resetJourney;\nresetJourney=function(){","const resetV7=resetJourney;\nresetJourney=function(){\n  egressWaiting=false;egressBrakeTrace=null;")
 s("function toggleMenu(){if(!started)return;","function toggleMenu(){egressWaiting=false;if(!started)return;")
 s("help.textContent+=' V — вид сверху / из кабины.", "help.textContent+=' V — вид сверху / из кабины (в машине). У стрелка E сначала останавливает машину.")
 s("warmInstallFeedback();fusionMountWeaponHud();dualInit();",Path(__file__).with_name('egress_transition.js').read_text()+"\nwarmInstallFeedback();fusionMountWeaponHud();dualInit();")
 return src
def build(h):
 if hashlib.sha256(h).hexdigest()!=SHA:raise ValueError('Requires independently read back exact V12.')
 m=re.search(PAT,h);src=patch(zlib.decompress(base64.b64decode(m[1]),-15).decode()).encode()
 c=zlib.compressobj(9,zlib.DEFLATED,-15);b=base64.b64encode(c.compress(src)+c.flush())
 assert zlib.decompress(base64.b64decode(b),-15)==src
 return h[:m.start(1)]+b+h[m.end(1):],src
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('input',type=Path);p.add_argument('output',type=Path);p.add_argument('--js',type=Path);a=p.parse_args()
 if a.input.resolve()==a.output.resolve():raise SystemExit('Never overwrite accepted V12.')
 b,s=build(a.input.read_bytes());a.output.write_bytes(b)
 if a.js:a.js.write_bytes(s)
 print(hashlib.sha256(b).hexdigest(),len(b))
