// Permanent regressions: an unrelated projection/ray/volume size must not pass.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {join,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=new URL('../../',import.meta.url),parent=fileURLToPath(new URL('../',root));
const source=await readFile(new URL('ascii-forge/f10/ray-shader.mjs',root),'utf8');
const suite=await readFile(new URL('ascii-forge/f10/ray-shader.test.mjs',root),'utf8');
const directory=await mkdtemp(join(parent,'f10-ray-mutations-'));
assert.ok(directory.startsWith(parent.endsWith(sep)?parent:parent+sep));
function run(file){const r=spawnSync(process.execPath,['--test',file],{encoding:'utf8',timeout:30000});assert.ok(!r.error,r.error?.message);return r;}
try{
  const baseline=run(fileURLToPath(new URL('ascii-forge/f10/ray-shader.test.mjs',root)));
  assert.equal(baseline.status,0,baseline.stdout+baseline.stderr);
  for(const [name,from,to] of [
    ['wrong-projection','return f10Project(p);','return vec4(p,1.);'],
    ['wrong-ray','vec3 rd=f10Ray(gl_FragCoord.xy);','vec3 rd=normalize(fw);'],
    ['fixed-volume','uniform ivec3 dims;','const ivec3 dims=ivec3(96,64,80);']
  ]){
    assert.equal(source.split(from).length,2,'Mutation must alter one real source expression');
    const module=join(directory,name+'.mjs'),test=join(directory,name+'.test.mjs');
    await writeFile(module,source.replace(from,to).replace("'./view.mjs'",JSON.stringify(new URL('ascii-forge/f10/view.mjs',root).href)));
    await writeFile(test,suite.replace("'./ray-shader.mjs'",JSON.stringify(pathToFileURL(module).href))
      .replace("new URL('../voxel/index.html',import.meta.url)",'new URL('+JSON.stringify(new URL('ascii-forge/voxel/index.html',root).href)+')'));
    const result=run(test);assert.notEqual(result.status,0,name+' survived');
    assert.match(result.stdout+result.stderr,/AssertionError/,name+' must fail a real assertion');
    console.log('F10 ray mutation rejected: '+name);
  }
}finally{await rm(directory,{recursive:true,force:true});}
