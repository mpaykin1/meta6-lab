import test from 'node:test';
import assert from 'node:assert/strict';
import {nearestChangedPixel} from './color-witness.mjs';
test('fresh readback replaces a stale pixel when contribution moves between source frames',()=>{
  const before=new Uint16Array(5*4*4),after=before.slice(),stale=[1,2];
  after[(3+2*5)*4+2]=0x3c00;
  const copy=after.slice();assert.deepEqual(nearestChangedPixel(before,after,5,4,4,stale),[3,2]);
  assert.equal(nearestChangedPixel(before,before,5,4,4,stale),null);assert.deepEqual(after,copy);
  assert.deepEqual(nearestChangedPixel(new Uint32Array([0,0]),new Uint32Array([0,9]),2,1,1,[0,0]),[1,0]);
  assert.throws(()=>nearestChangedPixel(before,after,4,4,4,stale),/readback/);
});
