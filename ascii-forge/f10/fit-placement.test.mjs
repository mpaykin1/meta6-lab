import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../games/twilight-isles/lib/three.module.js';
import {fitPlacement} from './fit-placement.mjs';
test('occupied box fits original rotated camera in both orientations without camera edits',()=>{
  for(const aspect of [390/844,844/390]){
    const camera=new THREE.PerspectiveCamera(46,aspect,.1,900);
    camera.position.set(55,11,47);camera.lookAt(42,2,45);camera.updateMatrixWorld();
    const before=[...camera.matrixWorld.elements,...camera.projectionMatrix.elements];
    const size=[7.68,5.12,6.4],result=fitPlacement(THREE,camera,size);
    for(let i=0;i<8;i++){
      const p=new THREE.Vector3(...result.center);
      p.x+=(i&1?1:-1)*size[0]/2;p.y+=(i&2?1:-1)*size[1]/2;p.z+=(i&4?1:-1)*size[2]/2;p.project(camera);
      assert.ok(Math.abs(p.x)<=.840000001&&Math.abs(p.y)<=.840000001&&p.z>=-1&&p.z<=1);
    }
    assert.deepEqual([...camera.matrixWorld.elements,...camera.projectionMatrix.elements],before);
    assert.throws(()=>fitPlacement(THREE,camera,size,{maxDistance:1}),/does not fit/);
  }
});
