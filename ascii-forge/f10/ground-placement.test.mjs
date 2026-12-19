import test from 'node:test';
import assert from 'node:assert/strict';
import {groundPlacement} from './ground-placement.mjs';
test('occupied cells crossing height-map tile boundaries clear every intersected tile',()=>{
  const cells=[[0,0,0,1],[0,4,0,2],[2,-2,0,3]],seen=[];
  const options={sourceOrigin:[0,0,0],anchorXZ:[.9,.9],terrainSize:[8,8],voxelSize:.2,clearance:.1,
    heightAt:(x,z)=>{seen.push([x,z]);return x+z*3;}};
  const before=JSON.stringify(cells),result=groundPlacement(cells,options);
  assert.ok(Math.abs(result.anchor[1]-4.5)<1e-12);
  assert.equal(result.sampledTiles,4);assert.equal(seen.length,4,'query each tile once');
  assert.equal(JSON.stringify(cells),before);
  assert.throws(()=>groundPlacement(cells,{...options,anchorXZ:[7.9,.9]}),/outside/);
  assert.throws(()=>groundPlacement(cells,{...options,heightAt:()=>NaN}),/terrain height/);
});
