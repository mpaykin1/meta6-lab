import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../..',import.meta.url)),parent=path.dirname(root);
const folder=path.join(root,'ascii-forge/voxel'),test='motion-replay.test.cjs';
const run=file=>spawnSync(process.execPath,['--test',file],{encoding:'utf8',timeout:10000});
const baseline=run(path.join(folder,test));
if(baseline.status!==0)throw Error('Motion baseline failed\n'+baseline.stdout+baseline.stderr);
const source=await readFile(path.join(folder,'motion-replay.cjs'),'utf8');
for(const [name,from,to] of [
  ['missing-schema','for(const source of [camera,mask.sourceView]){','for(const source of []){'],
  ['missing-pair-equality',"assert.deepEqual(camera[key],mask.sourceView[key],`Motion native/mask source ${key} differs`);",'void key;']
]){
  if(source.split(from).length!==2)throw Error('Motion mutation anchor drift');
  const temp=await mkdtemp(path.join(parent,'.f8-motion-pair-'));
  try{
    for(const file of [test,'visible-mask.cjs','glyph-detail.cjs'])await writeFile(path.join(temp,file),await readFile(path.join(folder,file)));
    await writeFile(path.join(temp,'motion-replay.cjs'),source.replace(from,to));
    const result=run(path.join(temp,test));
    if(result.status===0||!/(?:AssertionError|ERR_ASSERTION)/.test(result.stdout+result.stderr))throw Error('Motion mutant not semantically killed: '+name);
    console.log(name+': killed');
  }finally{
    const target=path.resolve(temp);
    if(path.dirname(target)!==path.resolve(parent)||!path.basename(target).startsWith('.f8-motion-pair-'))throw Error('Unsafe motion fixture cleanup');
    await rm(target,{recursive:true,force:true});
  }
}
