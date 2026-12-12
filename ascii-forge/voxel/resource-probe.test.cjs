const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {installResourceProbe}=require('./resource-probe.cjs');
test('actual API forwarding counts successful unique handles and restores descriptors',()=>{
  const calls=[],base={createTexture(value){calls.push(value);return value;},deleteTexture(value){if(value==='fail')throw Error('native failure');},
    createFramebuffer(){return {};},deleteFramebuffer(){}};
  const gl=Object.create(base),texture={};
  class Canvas{getContext(name){return name==='webgl2'?gl:null;}}
  const descriptor=Object.getOwnPropertyDescriptor(Canvas.prototype,'getContext'),window={};
  vm.runInNewContext('('+installResourceProbe.toString()+')()',{HTMLCanvasElement:Canvas,window});
  const canvas=new Canvas();assert.equal(canvas.getContext('2d'),null);assert.equal(canvas.getContext('webgl2'),gl);
  canvas.getContext('webgl2');gl.createTexture(texture);gl.createTexture(null);
  const fb=gl.createFramebuffer();gl.deleteFramebuffer(fb);gl.deleteFramebuffer(fb);
  gl.deleteTexture({});assert.throws(()=>gl.deleteTexture('fail'),/native failure/);
  let stats=window.__forgeResources.snapshot();assert.equal(stats.length,1);
  assert.equal(stats[0].failedCreations,1);assert.equal(stats[0].kinds.Texture.live,1);
  assert.equal(stats[0].kinds.Framebuffer.created,1);assert.equal(stats[0].kinds.Framebuffer.deleted,1);
  gl.deleteTexture(texture);stats=window.__forgeResources.snapshot();assert.equal(stats[0].kinds.Texture.live,0);
  assert.deepEqual(calls,[texture,null]);window.__forgeResources.restore();
  assert.deepEqual(Object.getOwnPropertyDescriptor(Canvas.prototype,'getContext'),descriptor);
  assert.equal(gl.createTexture,base.createTexture);assert.equal(Object.hasOwn(gl,'createTexture'),false);
  assert.equal(window.__forgeResources,undefined);
});
test('foreign replacement is rejected instead of being overwritten',()=>{
  class Canvas{getContext(){return null;}}
  const window={};vm.runInNewContext('('+installResourceProbe.toString()+')()',{HTMLCanvasElement:Canvas,window});
  const foreign=()=>null;Canvas.prototype.getContext=foreign;
  assert.throws(()=>window.__forgeResources.restore(),/ownership changed/);assert.equal(Canvas.prototype.getContext,foreign);
});
