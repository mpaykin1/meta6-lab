import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../games/twilight-isles/lib/three.module.js';
import {build} from '../voxel/parts.js';
import {createForgeVolume} from './volume.mjs';

test('real catalog objects retain every material and anchored coordinates in host Three textures', () => {
  const zone = {cx:48,cz:39,y0:20,w:26,d:28,h:43}, anchor = [12,4,-7];
  for (const entity of ['city','dragon','forest']) {
    const {cells} = build(entity, [], 'build', 12, zone);
    const origin = [zone.cx,zone.y0,zone.cz];
    const volume = createForgeVolume(THREE,cells,{sourceOrigin:origin,anchor});
    const [w,h,d] = volume.size, low = volume.sourceMinimum;
    for (const [x,y,z,m] of cells) {
      assert.equal(volume.textures.cells.image.data[x-low[0]+w*(y-low[1]+h*(z-low[2]))],m);
      for (let axis=0;axis<3;axis++) assert.ok(Math.abs(volume.base[axis]+([x,y,z][axis]-low[axis])*.16-(anchor[axis]+([x,y,z][axis]-origin[axis])*.16))<1e-9);
    }
    assert.ok(w*h*d<=96*64*80);
    for (const texture of Object.values(volume.textures)) {
      assert.equal(texture.isData3DTexture,true); assert.equal(texture.internalFormat,'R8UI');
      assert.equal(texture.minFilter,THREE.NearestFilter);assert.equal(texture.generateMipmaps,false);
    }
    assert.equal(volume.dirtyBricks,0); volume.dispose();
  }
});

test('dirty edits reuse bounded brick packets, update mask/coarse and never mark full textures dirty', () => {
  const v=createForgeVolume(THREE,[[0,0,0,1],[8,0,0,2]],{sourceOrigin:[0,0,0]});
  const versions=Object.values(v.textures).map(texture=>texture.version);
  assert.equal(v.put(8,0,0,0),true);assert.equal(v.put(8,0,0,0),false);
  assert.equal(v.put(-1,0,0,1),false);assert.equal(v.dirtyBricks,1);
  let packet;
  assert.equal(v.uploadDirty(p=>{packet=p;assert.deepEqual(p.cellOrigin,[8,0,0]);assert.equal(p.cells.length,512);assert.equal(p.coarse.length,64);assert.equal(p.brick[0],0);assert.ok(p.cells.every(m=>m===0));}),1);
  assert.equal(v.uploadDirty(()=>assert.fail('unchanged volume uploaded')),0);
  assert.deepEqual(Object.values(v.textures).map(texture=>texture.version),versions);
  v.put(8,0,0,6);v.put(9,0,0,6);
  v.uploadDirty(p=>{assert.equal(p,packet);assert.equal(p.brick[0],1);assert.equal(p.coarse[0],6);});
  v.put(0,0,0,0);v.put(8,0,0,0);
  assert.equal(v.dirtyBricks,2);
  assert.throws(()=>v.uploadDirty(()=>{throw Error('sink unavailable');}),/sink unavailable/);
  assert.equal(v.dirtyBricks,2,'failed sink retains pending edits for safe retry');
  assert.throws(()=>v.uploadDirty(()=>Promise.resolve()),/Synchronous brick uploader/);
  assert.equal(v.dirtyBricks,2,'Promise sink cannot acknowledge reusable packets');
  assert.throws(()=>v.uploadDirty(()=>({then(){}})),/Synchronous brick uploader/);
  assert.equal(v.dirtyBricks,2,'custom thenable sink cannot clear pending edits');
  assert.equal(v.uploadDirty(()=>{}),2);
  let disposed=0;for(const t of Object.values(v.textures))t.addEventListener('dispose',()=>disposed++);
  v.dispose();v.dispose();assert.equal(disposed,3);assert.throws(()=>v.put(0,0,0,1),/disposed/);
});

test('invalid or oversize sources fail before allocating a host texture', () => {
  const options={sourceOrigin:[0,0,0]};
  assert.throws(()=>createForgeVolume(THREE,[],options),/configuration/);
  assert.throws(()=>createForgeVolume(THREE,[[0,0,0,1],[0,0,0,2]],options),/Duplicate/);
  assert.throws(()=>createForgeVolume(THREE,[[0,0,0,1],[100,0,0,1]],options),/budget/);
  assert.throws(()=>createForgeVolume(THREE,[[0,.5,0,1]],options),/material cell/);
});
