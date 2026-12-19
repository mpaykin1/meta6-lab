import test from 'node:test';
import assert from 'node:assert/strict';
import {rayCellWitness} from './ray-cell-witness.mjs';
test('single witness ray finds actual occupied entry, including parallel axes and inside origins',()=>{
  const volume={base:[10,2,-4],size:[3,2,2],voxelSize:.5,cells:new Uint8Array(12)};
  volume.cells[1]=7;
  const before=volume.cells.slice(),hit=rayCellWitness(volume,[9,2.25,-3.75],[1,0,0]);
  assert.deepEqual(hit,{cell:[1,0,0],material:7,t:1.5,point:[10.5,2.25,-3.75]});
  assert.equal(rayCellWitness(volume,[9,4,-3.75],[1,0,0]),null);
  assert.equal(rayCellWitness(volume,[10.75,2.25,-3.75],[1,0,0]).t,0);
  assert.equal(rayCellWitness(volume,[12,2.25,-3.75],[1,0,0]),null);
  assert.deepEqual(volume.cells,before);assert.throws(()=>rayCellWitness(volume,[9,2,0],[0,0,0]),/Invalid/);
});
