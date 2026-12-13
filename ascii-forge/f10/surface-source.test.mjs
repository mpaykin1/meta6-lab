import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import * as THREE from '../../games/twilight-isles/lib/three.module.js';
import {build} from '../voxel/parts.js';
import {createForgeVolume} from './volume.mjs';
import {extractForgeSurfaceModule} from './surface-source.mjs';
const html=(await readFile(new URL('../voxel/index.html',import.meta.url),'utf8')).replace(/\r\n/g,'\n');
const generated=extractForgeSurfaceModule(html);
const {createForgeSurfaces}=await import('data:text/javascript;base64,'+Buffer.from(generated).toString('base64'));
function originalLight(volume){
  const [W,H,D]=volume.size,data=volume.textures.cells.image.data;
  const gl={createTexture(){},activeTexture(){},bindTexture(){},texImage3D(){},texParameteri(){},texSubImage3D(){}};
  const context=vm.createContext({W,H,D,gl,time:0,get:(x,y,z)=>data[x+W*(y+H*z)]});
  const start=html.indexOf(' const LX=W/4,'),end=html.indexOf(' const frag=',start);
  return vm.runInContext(html.slice(start,end)+'\nbakeLight();lightBytes',context);
}
test('source light bytes match city/dragon/forest and edited boundary materials; throttle and disposal',()=>{
  const previous=globalThis.document,drawn=[];
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText:(...args)=>drawn.push(args)})})};
  try{
    for(const entity of ['city','dragon','forest']){
      const cells=build(entity,[],'build',12,{cx:48,cz:39,y0:20,w:26,d:28,h:43}).cells;
      const volume=createForgeVolume(THREE,cells,{sourceOrigin:[48,20,39]});
      const surfaces=createForgeSurfaces(THREE,volume),texture=surfaces.textures.lightProbes;
      assert.equal(surfaces.update(0),true);
      assert.deepEqual(texture.image.data,new Uint8Array(originalLight(volume)));
      const bytes=texture.image.data,version=texture.version;
      assert.equal(surfaces.update(.5),false);assert.equal(texture.version,version);
      for(const [i,material] of [4,5,6,9,12,13].entries())volume.put(i,0,0,material);
      surfaces.markDirty();assert.equal(surfaces.update(.5),true);
      assert.deepEqual(bytes,new Uint8Array(originalLight(volume)));
      volume.put(0,0,0,0);surfaces.markDirty();
      assert.equal(surfaces.update(.89),false);assert.equal(surfaces.update(.91),true);
      assert.equal(texture.image.data,bytes);assert.deepEqual(bytes,new Uint8Array(originalLight(volume)));
      assert.throws(()=>surfaces.update(.8),/host time/);assert.throws(()=>surfaces.update(NaN),/host time/);
      assert.equal(surfaces.textures.glyphs.image.width,288);assert.equal(surfaces.textures.glyphs.image.height,32);
      assert.equal(surfaces.textures.glyphs.generateMipmaps,false);
      const atlas=surfaces.textures.uCausticAtlas;
      assert.equal(atlas.wrapS,THREE.RepeatWrapping);assert.equal(atlas.generateMipmaps,true);
      const originalAtlas=vm.runInNewContext(html.slice(html.indexOf('function makeCausticAtlas('),html.indexOf('// GLSL ES 3.00;'))+'makeCausticAtlas().data');
      assert.deepEqual(atlas.image.data,new Uint8Array(originalAtlas));
      let disposed=0;for(const t of Object.values(surfaces.textures))t.addEventListener('dispose',()=>disposed++);
      surfaces.dispose();surfaces.dispose();assert.equal(disposed,3);
      assert.throws(()=>surfaces.markDirty(),/disposed/);assert.throws(()=>surfaces.update(1),/disposed/);
      assert.ok(volume.put(0,0,0,1),'Surfaces must not dispose caller volume');volume.dispose();
    }
    assert.equal(drawn.length,36);assert.deepEqual(drawn.slice(0,12).map(v=>v[0]),[...'~-.#:/v,;*+=']);
  }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('generated adapter carries full attribution and rejects missing source',()=>{
  assert.match(generated,/Copyright 2026 Sam Berkebile/);assert.match(generated,/END OF TERMS AND CONDITIONS/);
  assert.throws(()=>extractForgeSurfaceModule(html.replace('function bakeLight(){','function changed(){')),/source drift/);
});
