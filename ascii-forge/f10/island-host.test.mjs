import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {attachIslandForgeHost,attachIslandForgeControls,acceptedIsland} from './island-host.mjs';

test('only the exact accepted distribution can expose its original host bindings',async()=>{
  assert.ok(process.env.F10_ISLAND_HTML,'F10_ISLAND_HTML is required');
  const source=await readFile(process.env.F10_ISLAND_HTML),before=Buffer.from(source);
  const candidate=attachIslandForgeHost(source);
  const interactive=attachIslandForgeControls(source).toString('utf8');
  assert.equal(interactive.replace('<script type="module" src="/ascii-forge/f10/camera-controls-entry.mjs"></script>',''),candidate.toString('utf8'),'controls must only append their module entry to separate copy');
  assert.deepEqual(source,before,'build helper changed the accepted input');
  assert.equal(createHash('sha256').update(source).digest('hex'),acceptedIsland.sha256);
  // Remove the one port property: all original game bytes must remain identical.
  const cleaned=candidate.toString('utf8').replace(/forgeHost:Object\.freeze\(\{THREE:[A-Za-z_$][\w$]*,renderer:[A-Za-z_$][\w$]*,composer:[A-Za-z_$][\w$]*,scene:[A-Za-z_$][\w$]*,camera:[A-Za-z_$][\w$]*,terrainHeight:In,terrainSize:Object\.freeze\(\[Xe,bt\]\),waterLevel:Ut\}\),/,'');
  assert.deepEqual(Buffer.from(cleaned),source);
  const drift=Buffer.from(source);drift[100]^=1;
  assert.throws(()=>attachIslandForgeHost(drift),/unchanged accepted/);
  assert.throws(()=>attachIslandForgeHost(source.subarray(1)),/unchanged accepted/);
});
