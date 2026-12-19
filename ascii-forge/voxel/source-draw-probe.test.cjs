const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {installSourceDrawProbeInPage}=require('./source-draw-probe.cjs');
function fixture(){
  let draws=0,time=1,current='source';
  const native=function(...args){assert.deepEqual(args,[4,0,3]);draws++;return 17;};
  const prototype={drawArrays:native},gl=Object.assign(Object.create(prototype),{
    CURRENT_PROGRAM:1,VIEWPORT:2,getParameter:k=>k===1?current:[0,0,390,844],
    getUniformLocation:(program,key)=>program==='source'?key:null,
    getUniform:(program,key)=>key==='t'?time:key==='filterMode'?1:0});
  const context=vm.createContext({window:{},document:{querySelector:()=>({getContext:()=>gl})},performance:{now:()=>100}});
  vm.runInContext('('+installSourceDrawProbeInPage.toString()+')()',context);
  return {gl,native,context,get probe(){return context.window.__forgeSourceDraw;},get draws(){return draws;},advance(){time++;},other(){current='other';}};
}
test('native forwarding, actual uniforms and same-callback native metadata survive later draws; own descriptor restores',()=>{
  const f=fixture();assert.equal(f.gl.drawArrays(4,0,3),17);assert.equal(f.draws,1);
  f.probe.recordNative();f.advance();f.gl.drawArrays(4,0,3);
  const s=f.probe.snapshot();assert.equal(s.lastNative.volumeDrawSerial,1);assert.equal(s.lastNative.hostShaderTime,1);
  assert.equal(s.lastDraw.volumeDrawSerial,2);assert.equal(s.lastDraw.hostShaderTime,2);
  f.other();f.gl.drawArrays(4,0,3);assert.equal(f.probe.snapshot().lastDraw.volumeDrawSerial,2);
  f.probe.restore();assert.equal(f.gl.drawArrays,f.native);assert.equal(Object.hasOwn(f.gl,'drawArrays'),false);
  assert.equal(f.context.window.__forgeSourceDraw,undefined);
});
test('foreign hook ownership is rejected',()=>{
  const f=fixture();f.gl.drawArrays=()=>{};assert.throws(()=>f.probe.restore(),/ownership changed/);
});
