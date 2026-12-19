import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../games/twilight-isles/lib/three.module.js';
import {createForgeView} from './view.mjs';

const volume={base:[-2,-1,-3],size:[24,24,24],voxelSize:.16};
function ray(view,x,y) {
  const u=view.uniforms,v=u.f10Viewport.value;
  const p=new THREE.Vector4((x-v.x)/v.z*2-1,(y-v.y)/v.w*2-1,-1,1)
    .applyMatrix4(u.f10InverseProjection.value).applyMatrix4(u.f10CameraWorld.value);
  return new THREE.Vector3(p.x/p.w,p.y/p.w,p.z/p.w).sub(u.f10Eye.value).normalize();
}

test('host matrices preserve Raycaster rays and original projected depth for both orientations and view offsets',()=>{
  const camera=new THREE.PerspectiveCamera(46,1,.1,900),parent=new THREE.Group();
  parent.position.set(11,2,-4);parent.rotation.y=.3;parent.add(camera);
  camera.position.set(0,1,8);camera.rotation.set(-.1,.2,.08);
  const view=createForgeView(THREE,volume),raycaster=new THREE.Raycaster();
  const identities=Object.values(view.uniforms).map(u=>u.value);
  for(const [w,h] of [[390,844],[844,390]])for(const offset of [false,true]){
    camera.aspect=w/h;camera.zoom=1.17;
    if(offset)camera.setViewOffset(w*2,h*2,w*.25,h*.1,w,h);else camera.clearViewOffset();
    camera.updateProjectionMatrix();camera.updateWorldMatrix(true,false);
    const before=[...camera.matrixWorld.elements,...camera.matrixWorldInverse.elements,...camera.projectionMatrix.elements];
    const viewport=new THREE.Vector4(17,23,w,h);view.update(camera,viewport);
    for(const [nx,ny] of [[0,0],[-.9,-.7],[.82,.93]]){
      raycaster.setFromCamera(new THREE.Vector2(nx,ny),camera);
      assert.ok(ray(view,17+(nx+1)*w/2,23+(ny+1)*h/2).distanceTo(raycaster.ray.direction)<1e-12);
      const point=raycaster.ray.at(13,new THREE.Vector3()),expected=point.clone().project(camera);
      const clip=new THREE.Vector4(point.x,point.y,point.z,1).applyMatrix4(view.uniforms.f10ViewProjection.value);
      assert.ok(Math.abs(clip.z/clip.w-expected.z)<1e-12);
      assert.ok(Math.abs(clip.x/clip.w-nx)<1e-12&&Math.abs(clip.y/clip.w-ny)<1e-12);
    }
    assert.deepEqual([...camera.matrixWorld.elements,...camera.matrixWorldInverse.elements,...camera.projectionMatrix.elements],before);
    assert.ok(Object.values(view.uniforms).every((u,i)=>u.value===identities[i]));
  }
});

test('scissor includes near-plane intersections and projected volume samples without clipping',()=>{
  const camera=new THREE.PerspectiveCamera(46,390/844,.1,900),vp=new THREE.Vector4(9,13,390,844);
  const view=createForgeView(THREE,volume);
  for(const position of [[0,0,9],[0,0,-1],[2,1,-3.05],[-5,0,1]]){
    camera.position.fromArray(position);camera.lookAt(0,0,-1);camera.updateWorldMatrix(true,false);
    const visible=view.update(camera,vp),s=view.scissor;
    let inFrame=0;
    for(let z=0;z<=12;z++)for(let y=0;y<=12;y++)for(let x=0;x<=12;x++){
      const p=new THREE.Vector3(volume.base[0]+x*.32,volume.base[1]+y*.32,volume.base[2]+z*.32).project(camera);
      if(Math.abs(p.x)>1||Math.abs(p.y)>1||Math.abs(p.z)>1)continue;
      inFrame++;assert.equal(visible,true);
      const px=vp.x+(p.x+1)*vp.z/2,py=vp.y+(p.y+1)*vp.w/2;
      assert.ok(px>=s.x&&px<=s.x+s.z&&py>=s.y&&py<=s.y+s.w,'Visible volume point clipped');
    }
    assert.ok(inFrame>0);
    assert.ok(s.x>=vp.x&&s.y>=vp.y&&s.x+s.z<=vp.x+vp.z&&s.y+s.w<=vp.y+vp.w);
  }
});

test('hidden volumes are culled and incompatible camera/pixel viewport rejected',()=>{
  const camera=new THREE.PerspectiveCamera(46,1,.1,20),vp=new THREE.Vector4(0,0,390,390);
  camera.updateWorldMatrix(true,false);
  for(const base of [[0,0,5],[0,0,-40],[100,0,-5],[0,0,-.09]]){
    const view=createForgeView(THREE,{base,size:[8,8,8],voxelSize:.001});
    assert.equal(view.update(camera,vp),false);assert.equal(view.scissor.z,0);
  }
  const view=createForgeView(THREE,volume);
  assert.throws(()=>view.update(new THREE.OrthographicCamera(),vp),/perspective/);
  assert.throws(()=>view.update(camera,new THREE.Vector4(0,0,390.1,844)),/framebuffer pixels/);
});
