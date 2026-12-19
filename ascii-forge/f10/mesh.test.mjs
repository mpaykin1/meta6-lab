import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../games/twilight-isles/lib/three.module.js';
import {createForgeMesh} from './mesh.mjs';
test('one original-scene mesh preserves active pixel scissor, clock and caller resources',()=>{
  let box=[7,9,30,40],enabled=true,time=1,dirty=0,updates=[],flush=0;
  const gl={SCISSOR_BOX:1,SCISSOR_TEST:2,getParameter:()=>box.slice(),isEnabled:()=>enabled,
    scissor:(...v)=>box=v,enable:()=>enabled=true,disable:()=>enabled=false};
  const renderer={isWebGLRenderer:true,getContext:()=>gl,getCurrentViewport:v=>v.set(0,0,390.8,844.9)};
  const camera=new THREE.PerspectiveCamera(46,390/844,.1,900);camera.position.set(0,0,8);camera.updateMatrixWorld();
  const host={renderer,camera,scene:new THREE.Scene()},matrices=[camera.matrixWorld.clone(),camera.projectionMatrix.clone()];
  const volume={base:[-1,-1,-1],size:[16,16,16],voxelSize:.16,dirtyBricks:1,textures:{cells:{},bricks:{},coarse:{}},put:()=>true};
  const surfaces={textures:{lightProbes:{},glyphs:{},uCausticAtlas:{}},update:t=>updates.push(t),markDirty:()=>dirty++};
  const layer=createForgeMesh(THREE,host,{volume,surfaces,uploader:{flush:()=>{flush++;volume.dirtyBricks=0;}},
    shader:{vertex:'void main(){}',fragment:'void main(){}',notice:'unit source notice'},getTime:()=>time});
  host.scene.add(layer.mesh);assert.equal(layer.mesh.userData.asciiSkip,true);assert.equal(layer.mesh.geometry.attributes.position.count,3);
  for(let i=0;i<3;i++){
    enabled=i%2===0;box=[7,9,30,40];const was=enabled;
    layer.mesh.onBeforeRender(renderer,host.scene,camera);assert.equal(enabled,true);
    assert.throws(()=>layer.mesh.onBeforeRender(renderer,host.scene,camera),/reentrant/);
    layer.mesh.onAfterRender();assert.deepEqual(box,[7,9,30,40]);assert.equal(enabled,was);time+=.1;
  }
  assert.deepEqual(layer.view.uniforms.f10Viewport.value.toArray(),[0,0,390,844]);
  assert.equal(flush,1);assert.equal(updates.length,3);assert.equal(layer.submissions,3);
  assert.equal(layer.mesh.material.uniforms.t.value,layer.lastTime);
  assert.ok(matrices[0].equals(camera.matrixWorld)&&matrices[1].equals(camera.projectionMatrix));
  layer.put(0,0,0,1);assert.equal(dirty,1);
  let releases=0;layer.mesh.geometry.addEventListener('dispose',()=>releases++);layer.mesh.material.addEventListener('dispose',()=>releases++);
  layer.dispose();layer.dispose();assert.equal(layer.mesh.parent,null);assert.equal(releases,2);
  assert.throws(()=>layer.put(0,0,0,1),/disposed/);
});
