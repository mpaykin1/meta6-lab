import test from 'node:test';
import assert from 'node:assert/strict';
import {motionUniforms} from './motion-uniforms.mjs';
test('source camera uniforms exclude ID diagnostics even when their linker retains common uniforms',()=>{
  const gl={getUniformLocation:(program,key)=>program==='mask'||key!=='qaObjectIDs'?key:null};
  assert.equal(motionUniforms(gl,'mask'),null);
  assert.equal(motionUniforms(gl,'source').t,'t');
  assert.equal(motionUniforms(gl,null),null);
  for(const absent of ['cells','brickMask','t','eye','quality','filterMode']){
    const missing={getUniformLocation:(p,key)=>key===absent?null:gl.getUniformLocation(p,key)};
    assert.equal(motionUniforms(missing,'source'),null);
  }
});
