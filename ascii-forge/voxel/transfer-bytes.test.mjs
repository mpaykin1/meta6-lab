import test from 'node:test';
import assert from 'node:assert/strict';
import {createTransferCounter} from './transfer-bytes.mjs';
// WebGL enums used by actual Forge uploads, plus deliberately unknown formats.
const gl={RED:0x1903,RED_INTEGER:0x8d94,RGBA:0x1908,RGBA_INTEGER:0x8d99,
  UNSIGNED_BYTE:0x1401,FLOAT:0x1406,UNSIGNED_SHORT_5_6_5:0x8363};
const count=createTransferCounter(gl);
test('upload bytes use source ranges, texture extents and type rather than backing capacity',()=>{
  const floats=new Float32Array(200);
  assert.equal(count('bufferData',[0,floats,0,5,7]).buffer,28);
  assert.equal(count('bufferSubData',[0,128,floats,5,7]).buffer,28);
  assert.equal(count('bufferSubData',[0,128,floats,5,0]).buffer,780);
  assert.deepEqual(count('bufferData',[0,65536,0]),{buffer:0,texture:0,allocation:65536,unknown:0});
  assert.equal(count('texSubImage3D',[0,0,0,0,0,8,8,8,gl.RED_INTEGER,gl.UNSIGNED_BYTE,new Uint8Array(4096)]).texture,512);
  assert.equal(count('texImage3D',[0,0,0,4,4,4,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(256)]).texture,256);
  assert.equal(count('texImage2D',[0,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,{width:10,height:20}]).texture,800);
  assert.equal(count('texSubImage2D',[0,0,0,0,10,20,gl.RGBA,gl.FLOAT,new Float32Array(800)]).texture,3200);
  assert.equal(count('texImage2D',[0,0,0,10,20,0,gl.RGBA,gl.UNSIGNED_BYTE,null]).allocation,800);
  assert.equal(count('texSubImage2D',[0,0,0,0,10,20,gl.RGBA,gl.UNSIGNED_SHORT_5_6_5,new Uint16Array(200)]).texture,400);
});
test('unsupported calls or formats never silently become zero-byte success',()=>{
  assert.equal(count('compressedTexSubImage3D',[]).unknown,1);
  assert.equal(count('texSubImage3D',[0,0,0,0,0,8,8,8,123456,gl.UNSIGNED_BYTE,new Uint8Array(4096)]).unknown,1);
  assert.equal(count('bufferSubData',[0,0,new Float32Array(2),3]).unknown,1);
  assert.equal(count('texSubImage3D',[0,0,0,0,0,8,8,8,gl.RED_INTEGER,undefined,new Uint8Array(4096)]).unknown,1);
});
