import test from 'node:test';
import assert from 'node:assert/strict';
import {colorReadLayout} from './color-readback.mjs';
const gl={RGBA:6408,RGB:6407,UNSIGNED_BYTE:5121,FLOAT:5126,HALF_FLOAT:5131,UNSIGNED_SHORT:5123,
  UNSIGNED_SHORT_4_4_4_4:32819,UNSIGNED_SHORT_5_5_5_1:32820,UNSIGNED_SHORT_5_6_5:33635,UNSIGNED_INT_2_10_10_10_REV:33640};
test('actual host RGBA16F readback preserves half bits; packed formats use one word per pixel',()=>{
  for(const [format,type,ctor,words] of [[gl.RGBA,gl.HALF_FLOAT,Uint16Array,4],
    [gl.RGB,gl.UNSIGNED_BYTE,Uint8Array,3],[gl.RGBA,gl.FLOAT,Float32Array,4],
    [gl.RGB,gl.UNSIGNED_SHORT_5_6_5,Uint16Array,1],[gl.RGBA,gl.UNSIGNED_INT_2_10_10_10_REV,Uint32Array,1]]){
    const layout=colorReadLayout(gl,format,type);assert.equal(layout.ArrayType,ctor);assert.equal(layout.wordsPerPixel,words);
    assert.equal(new layout.ArrayType(6*layout.wordsPerPixel).byteLength,6*words*ctor.BYTES_PER_ELEMENT);
  }
  assert.throws(()=>colorReadLayout(gl,gl.RGB,gl.UNSIGNED_SHORT_4_4_4_4),/Unsupported/);
  assert.throws(()=>colorReadLayout(gl,0,gl.HALF_FLOAT),/Unsupported/);
});
