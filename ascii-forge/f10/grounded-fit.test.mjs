import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../games/twilight-isles/lib/three.module.js';
import {findGroundedFit} from './grounded-fit.mjs';
test('grounded search preserves original camera and returns no invented fit when range is impossible',()=>{
  for(const aspect of [390/844,844/390]){
    const camera=new THREE.PerspectiveCamera(50,aspect,.1,200);camera.position.set(50,12,80);camera.lookAt(50,0,50);camera.updateMatrixWorld();
    const matrix=camera.matrixWorld.toArray(),cells=[[0,0,0,1],[4,8,4,3]],options={terrainSize:[100,100],heightAt:()=>0,voxelSize:.5};
    const fit=findGroundedFit(THREE,camera,cells,options);assert.ok(fit&&fit.projectedBoxFraction>0);assert.equal(fit.anchor[1],.16);
    assert.deepEqual(camera.matrixWorld.toArray(),matrix);
    assert.equal(findGroundedFit(THREE,camera,cells,{...options,distances:[.2],offsets:[0]}),null);
  }
});
test('lateral search escapes high ground blocking every forward-only candidate',()=>{
  const camera=new THREE.PerspectiveCamera(50,844/390,.1,200);camera.position.set(50,12,80);camera.lookAt(50,0,50);camera.updateMatrixWorld();
  const cells=[[0,0,0,1],[4,8,4,3]],options={terrainSize:[100,100],voxelSize:.5,heightAt:x=>x>=45&&x<=55?30:0};
  assert.equal(findGroundedFit(THREE,camera,cells,{...options,offsets:[0]}),null);
  const candidate=findGroundedFit(THREE,camera,cells,options);
  assert.ok(candidate);assert.notEqual(candidate.offset,0);
});
test('occupied mode keeps every real cell corner inside original projection',()=>{
  const camera=new THREE.PerspectiveCamera(50,844/390,.1,200);camera.position.set(50,12,80);camera.lookAt(50,0,50);camera.updateMatrixWorld();
  const cells=[[0,0,0,1],[4,8,4,3]],voxelSize=.5;
  const fit=findGroundedFit(THREE,camera,cells,{terrainSize:[100,100],heightAt:()=>0,voxelSize,occupiedCorners:true});assert.ok(fit);
  const point=new THREE.Vector3();
  for(const c of cells)for(let i=0;i<8;i++){
    point.set(fit.anchor[0]+(c[0]+(i&1?1:0))*voxelSize,fit.anchor[1]+(c[1]+(i&2?1:0))*voxelSize,fit.anchor[2]+(c[2]+(i&4?1:0))*voxelSize).project(camera);
    assert.ok(Math.abs(point.x)<=.84+1e-12&&Math.abs(point.y)<=.84+1e-12&&point.z>=-1&&point.z<=1);
  }
});
