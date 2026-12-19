import test from 'node:test';
import assert from 'node:assert/strict';
import {installHostFrameCapture} from './host-frame-capture.mjs';
test('probe arming belongs to the captured callback, excluding already queued and foreign submissions',()=>{
  const queue=[],scene={},camera={},order=[];
  const renderer={render(){order.push('render');},getContext:()=>({FRAMEBUFFER_BINDING:1,isContextLost:()=>false,getParameter:()=>null,finish(){}}),domElement:{toDataURL:()=>{order.push('png');return 'unit';}}};
  const window={requestAnimationFrame:callback=>queue.push(callback),__isle:{forgeHost:{renderer,scene,camera}}};
  // A source RAF already queued before interception must not arm a new probe.
  window.requestAnimationFrame(()=>renderer.render(scene,camera));
  const capture=installHostFrameCapture(window,{beforeScene:()=>order.push('arm'),afterFrame:()=>{order.push('after-png');return 19;}});
  try{
    queue.shift()(1);assert.deepEqual(order,['render']);assert.equal(capture.state.png,null);
    window.requestAnimationFrame(()=>renderer.render({},camera));queue.shift()(2);
    assert.deepEqual(order,['render','render']);assert.equal(capture.state.png,null);
    window.requestAnimationFrame(()=>renderer.render(scene,camera));queue.shift()(3);
    assert.deepEqual(order,['render','render','arm','render','png','after-png']);assert.equal(capture.state.png,'unit');assert.equal(capture.state.extra,19);
  }finally{capture.restore();}
});

test('failed original submission is never counted or captured and hooks restore',()=>{
  const queue=[],scene={},camera={};let finishes=0,captures=0;
  const failure=new Error('original render failed');
  const render=()=>{throw failure;},raf=callback=>queue.push(callback);
  const renderer={render,getContext:()=>({finish(){finishes++;}}),
    domElement:{toDataURL(){captures++;return 'invalid';}}};
  const window={requestAnimationFrame:raf,__isle:{forgeHost:{renderer,scene,camera}}};
  const beforeRender=Object.getOwnPropertyDescriptor(renderer,'render');
  const beforeRAF=Object.getOwnPropertyDescriptor(window,'requestAnimationFrame');
  const capture=installHostFrameCapture(window);
  try{
    window.requestAnimationFrame(()=>renderer.render(scene,camera));
    assert.throws(()=>queue.shift()(1),error=>error===failure);
    assert.equal(capture.state.sceneSubmissions,0);
    assert.equal(capture.state.png,null);
    assert.equal(capture.state.error,failure.message);
    assert.equal(finishes,0);assert.equal(captures,0);
  }finally{capture.restore();}
  assert.deepEqual(Object.getOwnPropertyDescriptor(renderer,'render'),beforeRender);
  assert.deepEqual(Object.getOwnPropertyDescriptor(window,'requestAnimationFrame'),beforeRAF);
});
test('unrelated RAF and postprocess draws cannot supply the original-scene capture',()=>{
  // Unit callback/GL stubs, not game screenshots or GPU evidence.
  const queue=[],scene={},camera={};let calls=0,finishes=0;
  const render=function(){calls++;return 73;},raf=callback=>queue.push(callback);
  const renderer={render,getContext:()=>({FRAMEBUFFER_BINDING:1,isContextLost:()=>false,getParameter:()=>null,finish(){finishes++;}}),
    domElement:{toDataURL:()=>'unit-native-'+calls}};
  const window={requestAnimationFrame:raf,__isle:{forgeHost:{renderer,scene,camera}}};
  const capture=installHostFrameCapture(window);
  window.requestAnimationFrame(()=>{});queue.shift()(1);assert.equal(capture.state.png,null);
  window.requestAnimationFrame(()=>renderer.render({},camera));queue.shift()(2);assert.equal(capture.state.png,null);
  window.requestAnimationFrame(()=>{assert.equal(renderer.render(scene,camera),73);renderer.render({},camera);});queue.shift()(3);
  assert.equal(capture.state.png,'unit-native-3');assert.equal(capture.state.sceneSubmissions,1);assert.equal(finishes,1);
  capture.restore();assert.equal(renderer.render,render);assert.equal(window.requestAnimationFrame,raf);
});
