"""Build the independently reviewed free exit + local loot readability update from v07."""
import argparse,hashlib,re,zlib,base64
from pathlib import Path
BASE_SHA='a8f10cf889c4baf5ce583c773d4f9f35f51fb30590d3649fb577981c7e80c95e'
PATTERN=rb'<script type="text/plain" id="code-ru">([A-Za-z0-9+/=\s]+)</script>'
def patch(source):
 def swap(a,b):
  nonlocal source
  if source.count(a)!=1:raise RuntimeError('Unexpected input near '+repr(a[:130]))
  source=source.replace(a,b,1)
 c=Path(__file__).with_name('free_exit_bridge.js').read_text()
 swap('function fusionRenderScene(){',c+'\nfunction fusionRenderScene(){\n fusionDrawCrateFocus();')
 swap("  point=point||lootPointNear();if(!point)return false;\n  speed=0;firing=false;\n  const side=point.side||1,n=point.kind==='settlement'?4:3,crates=[];",
      "  point=point||lootPointNear();if(!point||(!bot&&Math.abs(speed)>FUSION_STOP_EPS))return false;\n"
      "  const free=point.kind==='freeRoam';if(free&&!fusionCanExit())return false;\n"
      "  speed=0;firing=false;\n  const side=point.side||1,n=free?0:point.kind==='settlement'?4:3,crates=[];")
 swap("  for(const m of monsters)if(m.state==='chase'&&m.type!=='giant'){m.state='sortie';m.z=Math.min(m.z,-30);}",
      "  for(const m of monsters)if(m.state==='chase'&&m.type!=='giant'){m.state='sortie';if(!free)m.z=Math.min(m.z,-30);}")
 swap("  for(const m of monsters)if(m.state==='sortie'){m.state='chase';m.lane=clamp(m.x-carX,-3,3);m.z=Math.min(m.z,-12);m.biting=false;}",
      "  const free=sortie.point.kind==='freeRoam';\n"
      "  for(const m of monsters)if(m.state==='sortie'){m.state='chase';m.lane=clamp(m.x-carX,-3,3);if(free){m._cx=m.x;m._vx=0;}else m.z=Math.min(m.z,-12);m.biting=false;}")
 swap("    if(!sortie&&mode==='drive'&&Math.abs(speed)<2.5&&lootPointNear()){startSortie();e.stopImmediatePropagation();return;}",
      "    if(!sortie&&mode==='drive'&&fusionExitFromTruck()){e.stopImmediatePropagation();return;}")
 swap("    if(door&&(!fusionOverheadActive()||lootPointNear())&&screenRayHit(e,[door])){if(Math.abs(speed)<2.5&&lootPointNear())startSortie();else effect('tap');e.stopImmediatePropagation();return;}",
      "    if(door&&fusionCanExit()&&screenRayHit(e,[door])&&fusionExitFromTruck()){e.stopImmediatePropagation();return;}")
 swap("    }else if(s.bot||mode==='drive'){\n      // bot looter",
      "    }else if(s.point.kind!=='freeRoam'&&(s.bot||mode==='drive')){\n      // bot looter")
 swap("s.stalkT-=dt;if(s.phase==='loot'&&s.stalkT<=0)", "s.stalkT-=dt;if(s.point.kind!=='freeRoam'&&s.phase==='loot'&&s.stalkT<=0)")
 swap("  else if(Math.abs(speed)<2.5&&lootPointNear())startSortie();});",
      "  else fusionExitFromTruck();});")
 swap("  const canExit=!sortie&&mode==='drive'&&Math.abs(speed)<2.5&&!!lootPointNear();",
      "  const canExit=fusionCanExit();") if source.count("  const canExit=!sortie&&mode==='drive'&&Math.abs(speed)<2.5&&!!lootPointNear();")==1 else None
 a="  const canExit=!sortie&&mode==='drive'&&Math.abs(speed)<2.5&&!!lootPointNear();"
 if source.count(a)==2:source=source.replace(a,'  const canExit=fusionCanExit();')
 if a in source:raise RuntimeError('Unreplaced door affordance')
 swap("  if(!lootStop&&settlement&&Math.abs(settlement.z)<30&&ray.intersectObject(settlementMarker,true).length){speed=0;startLootStop();e.stopImmediatePropagation();return;}",
      "  if(fusionCanExit()&&settlement&&Math.abs(settlement.z)<30&&ray.intersectObject(settlementMarker,true).length){startLootStop();e.stopImmediatePropagation();return;}")
 swap("Math.abs(settlement.z)<30&&Math.abs(speed)<3&&keys.has('KeyE')","Math.abs(settlement.z)<30&&Math.abs(speed)<=FUSION_STOP_EPS&&keys.has('KeyE')")
 swap("if(settlement&&Math.abs(settlement.z)<30&&keys.has('KeyE')&&!lootStop){speed=0;startLootStop();}",
      "if(settlement&&Math.abs(settlement.z)<30&&keys.has('KeyE')&&!lootStop&&Math.abs(speed)<=FUSION_STOP_EPS){startLootStop();}")
 swap("    if(fusionOnFoot()&&!coarse){survivalCue.textContent='WASD — идти. E — открыть ящик или сесть в машину у двери.';return;}",
      "    if(sortie?.point.kind==='freeRoam'){survivalCue.textContent=mode==='gunner'?'Напарник рядом с машиной. T — вернуться к нему.':coarse?'Иди к двери, чтобы вернуться в машину.':'WASD — идти. E у двери — сесть обратно.';survivalCue.style.display='block';return;}\n"
      "    if(fusionOnFoot()&&!coarse){survivalCue.textContent='WASD — идти. E — открыть ящик или сесть в машину у двери.';return;}")
 swap("  if(live){let cue='';\n    if(sortie)", "  if(live){let cue='';\n    if(!sortie&&fusionCanExit()&&!lootPointNear())cue=coarse?'Машина стоит. Нажми на дверь, чтобы выйти.':'Машина стоит. E — выйти.';\n    if(sortie)")
 swap("function interact(){if(!started||paused||over||sortie)return;const near=nearest();",
      "function interact(quiet=false){if(!started||paused||over||sortie||lootStop)return false;const near=nearest();")
 swap("if(Math.abs(speed)>2.5||Math.abs(routeM-KEY)>18){message('ОСТАНОВИСЬ У ЗЕЛЁНОГО МЕХАНИЗМА');return;}clearThreats();speed=0;stage('load',D.slice(4,6));return;}",
      "if(Math.abs(speed)>2.5||Math.abs(routeM-KEY)>18){if(!quiet)message('ОСТАНОВИСЬ У ЗЕЛЁНОГО МЕХАНИЗМА');return false;}clearThreats();speed=0;stage('load',D.slice(4,6));return true;}")
 swap("else message('СДАЙ НАЗАД К НАПРАВЛЯЮЩИМ');return;}",
      "else if(!quiet)message('СДАЙ НАЗАД К НАПРАВЛЯЮЩИМ');return true;}")
 swap(" if(near&&Math.abs(near.at-routeM)<26&&Math.abs(speed)<2.5){if(startSortie({kind:'precisionSupply',side:near.side},mode==='gunner'))S.loot=near;}\n else if(near)message('ПРИТОРМОЗИ У ЯЩИКОВ. МОЖНО ВЕРНУТЬСЯ ЗАДНИМ ХОДОМ');\n}",
      " if(near&&Math.abs(near.at-routeM)<26&&Math.abs(speed)<=(mode==='drive'?FUSION_STOP_EPS:2.5)){if(startSortie({kind:'precisionSupply',side:near.side},mode==='gunner')){S.loot=near;return true;}}\n"
      " else if(near&&!quiet)message('ПРИТОРМОЗИ У ЯЩИКОВ. МОЖНО ВЕРНУТЬСЯ ЗАДНИМ ХОДОМ');\n return false;\n}\n"
      "fusionRoadStoryAction=()=>interact(true);")
 swap("if(ok){q([['d',point?.kind==='cache'", "if(ok&&point?.kind==='freeRoam'){q([['d','Остановились. Осмотрюсь рядом.'],['g','Я останусь у машины.']]);}\nelse if(ok){q([['d',point?.kind==='cache'")
 swap("E — выйти возле припасов; E у двери снаружи — сесть.", "E — выйти из стоящей машины почти в любом месте; E у двери снаружи — сесть. Во время сюжетной установки действуют её обычные ограничения.")
 return source
def build(h):
 if hashlib.sha256(h).hexdigest()!=BASE_SHA:raise ValueError('Not the reviewed v07 parent.')
 m=re.search(PATTERN,h)
 if not m:raise ValueError('Missing script payload.')
 s=zlib.decompress(base64.b64decode(m[1]),-15).decode()
 js=patch(s).encode()
 z=zlib.compressobj(9,zlib.DEFLATED,-15);encoded=base64.b64encode(z.compress(js)+z.flush())
 if zlib.decompress(base64.b64decode(encoded),-15)!=js:raise RuntimeError('Round trip mismatch.')
 return h[:m.start(1)]+encoded+h[m.end(1):]
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('v07',type=Path);p.add_argument('out',type=Path);a=p.parse_args()
 if a.out.resolve()==a.v07.resolve():raise SystemExit('Refusing to overwrite v07.')
 h=build(a.v07.read_bytes());a.out.write_bytes(h);print(hashlib.sha256(h).hexdigest(),len(h))
