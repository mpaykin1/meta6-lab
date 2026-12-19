"""Build overhead weapon display and authored-feedback VFX without changing gameplay rules."""
import argparse,hashlib,pathlib,re,base64,zlib
V08_SHA='fa65ea0a2f075b17878d367daeaaf02b68e500c63b4e42f8c303d3006f897df8'
PATTERN=rb'<script type="text/plain" id="code-ru">([A-Za-z0-9+/=\s]+)</script>'
def patch(s):
 def swap(a,b):
  nonlocal s
  if s.count(a)!=1:raise RuntimeError('Unexpected source near '+repr(a[:120]))
  s=s.replace(a,b)
 source=pathlib.Path(__file__).with_name('weapon_fx.js').read_text()
 swap('shoot=function(){\n  if(ammo<=0||weaponChanging||looking||torchOnly)return;',
      source+'\nshoot=function(){\n  if(ammo<=0||weaponChanging||looking||torchOnly)return;')
 swap('  let hits=0;\n  const targets=monsters.filter', '  let hits=0,visualHits=0,shownTrails=0,contactX=null;const fx=fusionWeaponFX[row.id];\n  const targets=monsters.filter')
 swap('    if(nearest){\n      hits++;const m=nearest.entity;',
      '    if(nearest){\n      hits++;const m=nearest.entity;\n'
      '      if(overhead&&visualHits<(row.id===\'shotgun\'?3:1)){\n'
      '        fusionHitPoint.copy(origin).addScaledVector(direction,distance);\n'
      '        if(contactX===null)contactX=fusionHitPoint.x;\n'
      '        fusionShotParticles(fusionHitPoint,direction,fx.points,fx.spread,fx.impact,shotSerial*7+i+113,false);visualHits++;\n'
      '      }')
 swap("    if(row.id!=='crossbow'){\n      const tracer=tracers[ti=(ti+1)%tracers.length],a=tracer.geometry.attributes.position;",
      "    if(row.id!=='crossbow'&&(!overhead||row.id!=='shotgun'||((i%2===0||nearest)&&shownTrails<5))){\n"
      "      const tracer=tracers[ti=(ti+1)%tracers.length],a=tracer.geometry.attributes.position;shownTrails++;")
 swap('end=vO.clone().addScaledVector(direction,Math.min(distance,55));',
      'end=vO.clone().addScaledVector(direction,overhead?(nearest?distance:Math.min(distance,fx.limit)):Math.min(distance,55));')
 swap('      tracer.material.opacity=.55;',
      "      tracer.material.color.setHex(overhead?(row.id==='machinegun'&&shotSerial%2?0xffa965:fx.trace):0xffc070);\n"
      '      tracer.material.opacity=.55;')
 swap("    bolt.v.copy(original).multiplyScalar(62);bolt.life=1.5;\n    effect('wood');",
      "    bolt.v.copy(original).multiplyScalar(62);bolt.life=1.5;\n    if(overhead)fusionSoundWeapon(row.id);else effect('wood');")
 swap('    shotSnd();flashLife=.055;muzzleL.intensity=2.4;',
      '    if(overhead){fusionSoundWeapon(row.id);fusionShowWeaponMuzzle(row.id,vO,original);}else shotSnd();\n'
      '    flashLife=.055;muzzleL.intensity=2.4;')
 swap('  recoil=1;shake=Math.max(shake,row.id===\'shotgun\'?.24:.09);',
      '  if(overhead&&contactX!==null)fusionImpactSound(row.id,contactX);\n  recoil=1;shake=Math.max(shake,row.id===\'shotgun\'?.24:.09);')
 # The existing gunner partners and legacy shot callbacks tag their own tracer as original amber.
 for old in ['tr.material.opacity=.7;','tr.material.opacity=1;']:
  if s.count(old)<1:raise RuntimeError('Expected original tracer initializers.')
  s=s.replace(old,"tr.material.color.setHex(0xffc070);"+old)
 swap('  renderer.setRenderTarget(rt);fusionRenderScene();',
      '  fusionUpdateWeaponFlash();renderer.setRenderTarget(rt);fusionRenderScene();fusionRefreshWeaponHud();')
 swap('syncRelief();updateRoad();\nresize();unlock(\'gun\',true);',
      'fusionMountWeaponHud();\nsyncRelief();updateRoad();\nresize();unlock(\'gun\',true);')
 return s
def build(html):
 if hashlib.sha256(html).hexdigest()!=V08_SHA:raise ValueError('Not the reviewed v08 build.')
 m=re.search(PATTERN,html)
 if not m:raise ValueError('Missing script.')
 s=patch(zlib.decompress(base64.b64decode(m[1]),-15).decode()).encode()
 c=zlib.compressobj(9,zlib.DEFLATED,-15);payload=base64.b64encode(c.compress(s)+c.flush())
 if zlib.decompress(base64.b64decode(payload),-15)!=s:raise RuntimeError('Round trip mismatch.')
 return html[:m.start(1)]+payload+html[m.end(1):]
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('input',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args()
 if a.input.resolve()==a.out.resolve():raise SystemExit('Never overwrite v08.')
 b=build(a.input.read_bytes());a.out.write_bytes(b);print(hashlib.sha256(b).hexdigest(),len(b))
