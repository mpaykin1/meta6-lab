"""Build Bullet Car Fusion overhead interaction repair from the authorized v06."""
import argparse,base64,hashlib,re,zlib
from pathlib import Path
BASE_SHA='676facf08dd27ac1884610558a26bcbf23b7b121c06a8485d5f22bd8d4d495ae'
PATTERN=rb'<script type="text/plain" id="code-ru">([A-Za-z0-9+/=\s]+)</script>'
def patch(source):
 def swap(a,b):
  nonlocal source
  if source.count(a)!=1: raise RuntimeError('Unexpected source layout near '+repr(a[:140]))
  source=source.replace(a,b,1)
 a='// BULLET CAR FUSION: standalone overhead driving camera. The gameplay camera is unchanged.'
 i=source.index(a);j=source.index('function drawCabin()',i)
 source=source[:i]+Path(__file__).with_name('camera_bridge.js').read_text()+'\n'+source[j:]
 swap('  applyView(dt);\n  // firing','  applyView(dt);fusionUpdateFraming(dt);\n  // firing')
 # In the original, a slow 50 ms frame subtracts .9 from a player tracer of alpha .55
 # before the very first draw. Retain a brief visible trace in the top-down mode only.
 swap("  tracers.forEach(tr=>tr.material.opacity=Math.max(0,tr.material.opacity-dt*18));",
      "  tracers.forEach(tr=>tr.material.opacity=Math.max(0,tr.material.opacity-dt*(fusionOverheadActive()?5.2:18)));")
 swap('  muzzleTip.getWorldPosition(muzzleL.position);','  if(fusionOverheadActive()&&mode===\'gunner\')fusionShotOrigin(muzzleL.position);else muzzleTip.getWorldPosition(muzzleL.position);')
 # Keep the original ammo, range, spread, collision/knockback, recoil and effects. Unify click aim and hit origin.
 swap('  model.muzzle.getWorldPosition(vO);camera.getWorldDirection(vD);\n  const original=vD.clone();let hits=0;',
      '  const overhead=fusionOverheadActive()&&!!fusionView;\n  let hits=0;')
 swap("  if(horned)targets.push({entity:horned,rig:horned.rig,kind:'horned'});\n  for(let i=0;i<row.pellets;i++){",
      "  if(horned)targets.push({entity:horned,rig:horned.rig,kind:'horned'});\n"
      "  if(overhead){fusionShotOrigin(vO);if(!fusionAimDirection(vO,vD,targets))return;}\n"
      "  else{model.muzzle.getWorldPosition(vO);camera.getWorldDirection(vD);}\n"
      "  const original=vD.clone(),origin=overhead?vO:camera.getWorldPosition(new THREE.Vector3());\n"
      "  for(let i=0;i<row.pellets;i++){")
 swap('    ray.set(camera.getWorldPosition(new THREE.Vector3()),direction);ray.far=row.range;',
      '    ray.set(origin,direction);ray.far=row.range;')
 swap('    bolt.root.quaternion.copy(camera.getWorldQuaternion(new THREE.Quaternion()));bolt.v.copy(original).multiplyScalar(62);bolt.life=1.5;',
      '    if(overhead)bolt.root.quaternion.setFromUnitVectors(fusionShotForward,original);else bolt.root.quaternion.copy(camera.getWorldQuaternion(new THREE.Quaternion()));\n'
      '    bolt.v.copy(original).multiplyScalar(62);bolt.life=1.5;')
 swap('  muzzleTip.getWorldPosition(vO);gun.getWorldQuaternion(q);vD.set(0,0,-1).applyQuaternion(q);\n  let tt=',
      '  if(fusionOverheadActive()&&fusionView){fusionShotOrigin(vO);if(!fusionAimDirection(vO,vD))return;}\n'
      '  else{muzzleTip.getWorldPosition(vO);gun.getWorldQuaternion(q);vD.set(0,0,-1).applyQuaternion(q);}\n  let tt=')
 # No invisible cabin pick occludes top-down controls. Genuine buttons/keyboard remain available.
 swap("  if (clinger && clinger.t>=5.5) {\n    pointer.set(px/overlay.width*2-1,1-py/overlay.height*2);\n    ray.setFromCamera(pointer,camera);",
      "  if (clinger && clinger.t>=5.5) {\n    pointer.set(px/overlay.width*2-1,1-py/overlay.height*2);\n    ray.setFromCamera(pointer,fusionScreenCamera());")
 swap("  if (mode === 'drive' && ray.intersectObject(cockpit.repair,true).length) {",
      "  if (mode === 'drive' && !fusionOverheadActive() && ray.intersectObject(cockpit.repair,true).length) {")
 swap("  if(!started||paused||over||mode!=='drive'||e.target.closest('button'))return;\n  const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);ray.setFromCamera(pointer,camera);\n  if(dirtAmount",
      "  if(!started||paused||over||mode!=='drive'||e.target.closest('button')||fusionOverheadActive())return;\n  const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);ray.setFromCamera(pointer,camera);\n  if(dirtAmount")
 swap("if(e.code==='KeyV'&&!e.repeat&&started&&!paused&&!over)toggleWipers();",
      "if(e.code==='KeyB'&&!e.repeat&&started&&!paused&&!over)toggleWipers();")
 for word in ["if(mode==='gunner'&&ray.intersectObject(navigator3D,true).length)", "if(!lootStop&&settlement&&Math.abs(settlement.z)<30&&ray.intersectObject(settlementMarker,true).length)"]:
  st="const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);ray.setFromCamera(pointer,camera);\n  "+word
  new=st if 'navigator3D' in word else st.replace('pointer,camera','pointer,fusionScreenCamera()')
  if 'navigator3D' in word: new="if(fusionOverheadActive())return;\n  "+new
  swap(st,new)
 swap("ray.setFromCamera(pointer,camera);ray.far=60;for(const o of objects)if(o&&ray.intersectObject(o,true).length){ray.far=Infinity;return o;}ray.far=Infinity;return null;}",
      "ray.setFromCamera(pointer,fusionScreenCamera());ray.far=60;for(const o of objects)if(o){o.updateWorldMatrix(true,true);if(ray.intersectObject(o,true).length){ray.far=Infinity;return o;}}ray.far=Infinity;return null;}")
 swap("    if(screenRayHit(e,[innerDoorHit])){if(Math.abs(speed)<2.5&&lootPointNear())startSortie();else effect('tap');e.stopImmediatePropagation();return;}",
      "    const door=fusionOverheadActive()?fusionView?.door:innerDoorHit;\n"
      "    if(door&&(!fusionOverheadActive()||lootPointNear())&&screenRayHit(e,[door])){if(Math.abs(speed)<2.5&&lootPointNear())startSortie();else effect('tap');e.stopImmediatePropagation();return;}")
 # Interact and walk in the visible world, leave the fallback camera's movement convention intact.
 swap("    if(crateHit){const c=sortie.crates.find(c=>c.g===crateHit);if(c&&Math.hypot(c.x-sortie.walker.x,c.z-sortie.walker.z)<LOOT8.reach+.6){c.opening=true;return;}}",
      "    if(crateHit){const c=sortie.crates.find(c=>c.g===crateHit);if(c&&Math.hypot(c.x-sortie.walker.x,c.z-sortie.walker.z)<LOOT8.reach+.4&&!c.opened){c.opening=true;return;}}")
 swap("      const yw=gunYaw;mx=-Math.sin(yw)*f+Math.cos(yw)*st;mz=-Math.cos(yw)*f-Math.sin(yw)*st;",
      "      const yw=fusionOverheadActive()?0:gunYaw;mx=-Math.sin(yw)*f+Math.cos(yw)*st;mz=-Math.cos(yw)*f-Math.sin(yw)*st;\n"
      "      if(fusionOverheadActive()&&Math.hypot(mx,mz)>.1)w.face=Math.atan2(-mx,-mz);")
 swap("  sortie=null;v8Stats.doorCloses++;doorSound(false);yawT=pitchT=0;",
      "  sortie=null;footStick=footLook=null;footVec.x=footVec.y=0;stickEl.classList.remove('on');stickEl.firstChild.style.transform='';\n"
      "  v8Stats.doorCloses++;doorSound(false);yawT=pitchT=0;")
 # The campaign's K/visible action remains, E can invoke the same valid context rather than an alternate simulation.
 swap("addEventListener('keydown',e=>{if(e.code==='KeyK'&&!e.repeat)interact();});",
      "addEventListener('keydown',e=>{if(!e.repeat&&(e.code==='KeyK'||(e.code==='KeyE'&&mode==='drive'&&!sortie)))interact();});")
 swap("act.id='pgStoryAction';$('wrap').append(act);",
      "act.id='pgStoryAction';act.title='Взаимодействие · E (водитель) / K';$('wrap').append(act);")
 swap('Режим «Смена ролей»: переключение только верхней кнопкой.',
      'Режим «Смена ролей»: переключение T или верхней кнопкой.')
 swap('V или грязное стекло — дворники.', 'B или грязное стекло в кабине — дворники.')
 swap("fixBtn.classList.toggle('on',live&&myBroken&&!sortie);",
      "fixBtn.classList.toggle('on',live&&myBroken&&(!sortie||mode==='gunner'));")
 swap('E — сменить роль.', 'T — сменить место в режиме двух ролей, E — взаимодействовать. Удерживай пробел или ЛКМ за стрелка.')
 swap("const roleButton=document.createElement('button');roleButton.id='characterSwitch';",
      "const roleButton=document.createElement('button');roleButton.id='characterSwitch';roleButton.title='Сменить место · T';")
 swap("const live=coarse&&started&&!over&&!paused&&!sortie;\n  for(const id of ['left','right','gas','brake'])TC[id].classList.toggle('on',live&&mode==='drive');",
      "const live=coarse&&started&&!over&&!paused;\n  for(const id of ['left','right','gas','brake'])TC[id].classList.toggle('on',live&&!sortie&&mode==='drive');")
 swap("function cueFix(){// in swap mode the partner bot now handles everything — no more \"switch roles\" pressure\n  const t=survivalCue.textContent;",
      "function cueFix(){\n"
      "  if(fusionOverheadActive()&&started&&!paused&&!over){\n"
      "    if(mode==='gunner'&&weaponBroken){survivalCue.textContent=rearSnag?(coarse?'Кузов зацепился! Удерживай кнопку починки.':'Кузов зацепился! Удерживай R, чтобы освободить подачу.'):(coarse?'Оружие заклинило! Удерживай кнопку починки.':'Оружие заклинило! Удерживай R для починки.');survivalCue.style.display='block';return;}\n"
      "    if(situation?.kind==='roof'&&!sortie){survivalCue.textContent=mode==='gunner'?(coarse?'Тварь на крыше! Прицелься и стреляй.':'Тварь на крыше! Мышь — прицел; ЛКМ или пробел — огонь.'):(gameMode==='swap'?'Тварь на крыше! Т — встать за стрелка.':'Тварь на крыше — напарник прикроет.');return;}\n"
      "    if(fusionOnFoot()&&!coarse){survivalCue.textContent='WASD — идти. E — открыть ящик или сесть в машину у двери.';return;}\n"
      "  }\n  const t=survivalCue.textContent;")
 # Real hit tests and projected helper overlays must use the displayed camera, not a hidden camera.
 swap('    box.setFromObject(c.rig.root);if(box.isEmpty())return null;', '    const presented=fusionScreenCamera();box.setFromObject(c.rig.root);if(box.isEmpty())return null;')
 swap(').project(camera);\n      if(v.z>1)continue;',').project(presented);\n      if(v.z>1)continue;')
 swap('    clinger.rig.head.getWorldPosition(hv).project(camera);','    clinger.rig.head.getWorldPosition(hv).project(fusionScreenCamera());')
 swap('    wp.set(w.x,y+1.2,w.z).project(camera);const vis=', '    wp.set(w.x,y+1.2,w.z).project(fusionScreenCamera());const vis=')
 # Use the player's marker coordinate for the upper reticle; retain the original cab reticle.
 cross="    cross.classList.toggle('on',live);if(!live)return;"
 swap("#bc3Cross.fire{transform:scale(.8)}",
      "#bc3Cross.fire{transform:scale(.8)}#bc3Cross.blocked{color:#d8b780;opacity:.7;filter:drop-shadow(0 0 3px #120d07);transform:none}#bc3Cross.blocked::after{content:\"!\";position:absolute;right:-9px;bottom:-4px;font:13px/1 monospace}body:not(.v10touch) #bc3Cross.blocked::after{content:\"R\";color:#ffe4a2;font-weight:bold}")
 swap(cross,cross+"\n"
      "    cross.classList.toggle('blocked',!!weaponBroken);if(weaponBroken){cross.classList.remove('hot','fire');hotT=0;}\n"
      "    if(fusionOverheadActive()&&fusionView){\n"
      "      const r=canvas.getBoundingClientRect();cross.style.left=(r.left+(fusionPointer.x*.5+.5)*r.width)+'px';cross.style.top=(r.top+(.5-fusionPointer.y*.5)*r.height)+'px';\n"
      "      if((++frameN&3)===0){ray3.setFromCamera(fusionPointer,fusionView.view);ray3.far=90;hotT=aimTargets().some(o=>fusionTargetInFrame(o,4)&&ray3.intersectObject(o,true).length)?.25:0;}\n"
      "      cross.classList.toggle('hot',hotT>0&&!weaponBroken);cross.classList.toggle('fire',!!firing&&!weaponBroken);return;\n"
      "    }")
 swap('const pad=Math.min(r.width,r.height)*.06;', 'const pad=Math.min(r.width,r.height)*(fusionOverheadActive()?.025:.06);')
 swap('const nearHead=Math.hypot(e.clientX-hx,e.clientY-hy)<Math.min(r.width,r.height)*.2;',
      'const nearHead=Math.hypot(e.clientX-hx,e.clientY-hy)<Math.min(r.width,r.height)*(fusionOverheadActive()?.06:.2);')
 swap("monsters.filter(m=>m.rig.root.visible&&m.state!=='dying').map(m=>({id:m.type,root:m.rig.head,z:m.z}))",
      "monsters.filter(m=>(m.rig.root.visible||fusionOverheadActive())&&m.state!=='dying').map(m=>({id:m.type,root:m.rig.head.parent?m.rig.head:m.rig.root,z:m.z}))")
 swap('const point=target.root.getWorldPosition(new THREE.Vector3()).project(camera);',
      'const point=target.root.getWorldPosition(new THREE.Vector3()).project(fusionScreenCamera());')
 swap('const p=activeHint.target.root.getWorldPosition(new THREE.Vector3()).project(camera);',
      'const p=activeHint.target.root.getWorldPosition(new THREE.Vector3()).project(fusionScreenCamera());')
 swap("syncRelief();updateRoad();\nresize();unlock('gun',true);",
      "help.textContent+=' V — вид сверху / из кабины. B — дворники, F — фонарь стрелка, G — сигнальная ракета после открытия. E — выйти возле припасов; E у двери снаружи — сесть. K — сюжетное действие.';\n"
      "syncRelief();updateRoad();\nresize();unlock('gun',true);")
 return source
def build(html):
 if hashlib.sha256(html).hexdigest()!=BASE_SHA:raise ValueError('Not the authorized v06 input.')
 m=re.search(PATTERN,html)
 if m is None:raise ValueError('Missing embedded game.')
 src=zlib.decompress(base64.b64decode(m[1]),-15).decode()
 revised=patch(src).encode()
 encoder=zlib.compressobj(9,zlib.DEFLATED,-15);chunk=base64.b64encode(encoder.compress(revised)+encoder.flush())
 if zlib.decompress(base64.b64decode(chunk),-15)!=revised:raise RuntimeError('Round trip failed.')
 return html[:m.start(1)]+chunk+html[m.end(1):]
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('v06',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
 if a.v06.resolve()==a.output.resolve():raise SystemExit('Refusing to overwrite input.')
 out=build(a.v06.read_bytes());a.output.write_bytes(out);print(hashlib.sha256(out).hexdigest(),len(out))
