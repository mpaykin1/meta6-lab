import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {build} from './parts.js';

const baseline=await readFile(new URL('../../reference/atlas-lithium-3/index.html',import.meta.url),'utf8');
const candidate=await readFile(new URL('./index.html',import.meta.url),'utf8');
function bake(source,data){
  const start=source.indexOf('function bakeLight(){'),end=source.indexOf(' const frag=',start);
  assert.ok(start>0&&end>start,'real source light function is required');
  const LX=24,LY=16,LZ=20,LN=LX*LY*LZ;
  const context={LX,LY,LZ,LN,li:(x,y,z)=>x+LX*(y+LY*z),
    get:(x,y,z)=>data[x+96*(y+64*z)],
    lightBytes:new Uint8Array(LN*4),occ:new Float32Array(LN),emit:new Float32Array(LN),
    skyVis:new Float32Array(LN),lightA:new Float32Array(LN),lightB:new Float32Array(LN),
    time:123,lightDirty:true,lastLight:0,lt:{},
    gl:{activeTexture(){},bindTexture(){},texSubImage3D(){}}};
  const run=vm.runInNewContext('('+source.slice(start,end).trim()+')',context);
  run();assert.equal(context.lightDirty,false);assert.equal(context.lastLight,123);
  return context;
}
test('optimized light bake matches the immutable source bytes and probe fields',()=>{
  const zone={cx:48,cz:39,y0:20,w:26,d:28,h:43};
  for(const entity of ['city','dragon','forest']){
    const data=new Uint8Array(96*64*80);
    const {cells}=build(entity,entity==='dragon'?['fire']:[],'build',12,zone,{variant:entity==='city'?'cathedral':undefined});
    for(const [x,y,z,m] of cells)data[x+96*(y+64*z)]=m;
    // Exercise propagation at every outer face, opaque and emissive materials.
    for(let z=0;z<80;z+=7)for(let y=0;y<64;y+=5)for(let x=0;x<96;x+=11)
      data[x+96*(y+64*z)]=(x+y+z)%3===0?4:((x+y+z)%3===1?9:1);
    const a=bake(baseline,data),b=bake(candidate,data);
    for(const key of ['lightBytes','occ','emit','skyVis','lightA','lightB'])
      assert.deepEqual(b[key],a[key],`${entity}: ${key} changed`);
  }
});
