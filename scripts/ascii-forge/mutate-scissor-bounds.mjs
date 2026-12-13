import {readFile,mkdtemp,mkdir,copyFile,writeFile,rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../..',import.meta.url)),parent=path.dirname(root);
const testPath='ascii-forge/voxel/scissor-bounds.test.mjs',htmlPath='ascii-forge/voxel/index.html',referencePath='reference/atlas-lithium-3/index.html';
const html=await readFile(path.join(root,htmlPath),'utf8'),run=file=>spawnSync(process.execPath,['--test',file],{encoding:'utf8',timeout:10000});
const baseline=run(path.join(root,testPath));
if(baseline.status!==0)throw Error('Scissor baseline failed\n'+baseline.stdout+baseline.stderr);
for(const [name,from,to] of [['near-plane','if(z<=.1)return null;','if(z<.1)return null;'],
  ['per-frame-output','return scissorPixels;','return new Int32Array(scissorPixels);']]){
  if(html.split(from).length!==2)throw Error('Scissor mutation anchor drift');
  const temp=await mkdtemp(path.join(parent,'.f8-scissor-'));
  try{
    for(const file of [testPath,referencePath]){await mkdir(path.dirname(path.join(temp,file)),{recursive:true});await copyFile(path.join(root,file),path.join(temp,file));}
    // Validate both actual checkout byte forms before accepting mutant failures.
    const copiedReference=path.join(temp,referencePath);
    const referenceLF=(await readFile(copiedReference,'utf8')).replace(/\r\n/g,'\n');
    await writeFile(path.join(temp,htmlPath),html);
    for(const [encoding,text] of [['LF',referenceLF],['CRLF',referenceLF.replace(/\n/g,'\r\n')]]){
      await writeFile(copiedReference,text);const fixture=run(path.join(temp,testPath));
      if(fixture.status!==0)throw Error(encoding+' fixture baseline failed\n'+fixture.stdout+fixture.stderr);
    }
    await writeFile(path.join(temp,htmlPath),html.replace(from,to));
    const result=run(path.join(temp,testPath));
    if(result.status===0||!/(?:AssertionError|ERR_ASSERTION)/.test(result.stdout+result.stderr))throw Error('Scissor mutant not semantically killed: '+name);
    console.log(name+': killed');
  }finally{
    const target=path.resolve(temp);
    if(path.dirname(target)!==path.resolve(parent)||!path.basename(target).startsWith('.f8-scissor-'))throw Error('Unsafe scissor cleanup');
    await rm(target,{recursive:true,force:true});
  }
}
