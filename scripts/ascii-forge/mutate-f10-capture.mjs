import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../..',import.meta.url)),parent=path.dirname(root);
const sourceName='host-frame-capture.mjs',testName='host-frame-capture.test.mjs';
const folder=path.join(root,'ascii-forge/f10'),source=await readFile(path.join(folder,sourceName),'utf8'),unit=await readFile(path.join(folder,testName),'utf8');
const run=file=>spawnSync(process.execPath,['--test',file],{encoding:'utf8',timeout:10000});
if(run(path.join(folder,testName)).status!==0)throw Error('Capture baseline failed');
for(const [name,from,to] of [['unrelated-callback','||state.sceneSubmissions===before',''],
  ['queued-before-capture','callbackActive&&!prepared','!prepared'],
  ['foreign-scene','if(scene===host.scene&&camera===host.camera)','if(true)'],
  ['failed-submission','const result=nativeRender.call(this,scene,camera,...args);','state.sceneSubmissions++;const result=nativeRender.call(this,scene,camera,...args);']]){
  if(source.split(from).length!==2)throw Error('Capture mutation anchor drift');
  const temp=await mkdtemp(path.join(parent,'.f10-capture-'));
  try{
    await writeFile(path.join(temp,sourceName),source.replace(from,to));await writeFile(path.join(temp,testName),unit);
    const result=run(path.join(temp,testName)),output=result.stdout+result.stderr;
    if(result.status===0||!/(?:AssertionError|ERR_ASSERTION)/.test(output))throw Error('Capture mutant not semantically killed: '+name);
    console.log(name+': killed');
  }finally{
    const resolved=path.resolve(temp);
    if(path.dirname(resolved)!==path.resolve(parent)||!path.basename(resolved).startsWith('.f10-capture-'))throw Error('Unsafe mutation cleanup');
    await rm(resolved,{recursive:true,force:true});
  }
}
