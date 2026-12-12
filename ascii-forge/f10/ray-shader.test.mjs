import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {extractForgeRayShader} from './ray-shader.mjs';

const html=(await readFile(new URL('../voxel/index.html',import.meta.url),'utf8')).replace(/\r\n/g,'\n');
test('real source ray preserves traversal, material shading, depth and full notice',()=>{
  const bundle=extractForgeRayShader(html);
  const begin=html.indexOf(' Hit trace('),end=html.indexOf(' vec3 material(',begin);
  assert.ok(begin>0&&end>begin);
  assert.ok(bundle.fragment.includes(html.slice(begin,end)),'Actual brick/coarse traversal must remain exact');
  for(const source of ['float ggx(','col*=.88+.27*ink','gl_FragDepth=clamp(.5+.5*clip.z/clip.w,0.,1.)','uniform ivec3 dims;','vec3 rd=f10Ray(gl_FragCoord.xy);','vec4 project(vec3 p){return f10Project(p);}'])
    assert.ok(bundle.fragment.includes(source),source);
  assert.ok(!bundle.fragment.includes('layout(location=1) out'));
  assert.ok(bundle.notice.includes('Copyright 2026 Sam Berkebile')&&bundle.notice.includes('END OF TERMS AND CONDITIONS'));
  assert.ok(bundle.notice.includes(html.slice(html.indexOf('Lithium\nCopyright'),html.indexOf('-->',html.indexOf('<!-- Lithium attribution')))));
  assert.equal(extractForgeRayShader(html).fragment,bundle.fragment);
});
test('projection/source drift fails explicitly rather than compiling a different source',()=>{
  assert.throws(()=>extractForgeRayShader(html.replace('z*1.0001-.2','z*1.001-.2')),/source drift/);
  assert.throws(()=>extractForgeRayShader(html.replace('function createLithiumLayer()','function missingLayer()')),/layer missing/);
});
