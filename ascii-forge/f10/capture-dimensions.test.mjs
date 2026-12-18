import test from 'node:test';
import assert from 'node:assert/strict';
import {captureDimensions} from './capture-dimensions.mjs';
test('different adaptive rasters preserve full-frame aspect and reject offsets or unrelated images',()=>{
  const css={width:390,height:844};
  assert.deepEqual(captureDimensions([0,0,234,506],195,422,css).native,[195,422]);
  assert.deepEqual(captureDimensions([0,0,195,422],195,422,css).source,[195,422]);
  assert.throws(()=>captureDimensions([1,0,234,506],195,422,css),/full-frame/);
  assert.throws(()=>captureDimensions([0,0,234,506],422,195,css),/aspect/);
  assert.throws(()=>captureDimensions([0,0,0,506],195,422,css),/dimensions/);
});
