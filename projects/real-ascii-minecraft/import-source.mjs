#!/usr/bin/env node
// Retrieve the exact upstream snapshot in a separate local directory.
// No writes to the upstream repository or existing source directory.
import {readFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const m=JSON.parse(readFileSync(new URL('./source-manifest.json',import.meta.url),'utf8'));
const dest=resolve(process.argv[2]||fileURLToPath(new URL('./upstream',import.meta.url)));
const git=(args,cwd)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:32*1024*1024}).trimEnd();
if(existsSync(dest))throw new Error('Refusing to overwrite: '+dest);
git(['clone','--no-checkout','--filter=blob:none',m.fork+'.git',dest]);
git(['checkout','--detach',m.commit],dest);
if(git(['rev-parse','HEAD^{tree}'],dest)!==m.tree)throw new Error('Tree mismatch');
const entries=git(['ls-tree','-r','-z','HEAD'],dest).split('\0').filter(Boolean);
const expected=new Map(m.files.map(x=>[x.path,x]));
for(const entry of entries){
 const tab=entry.indexOf('\t'); const [mode,type,sha]=entry.slice(0,tab).split(' ');
 const path=entry.slice(tab+1); const item=expected.get(path);
 if(type!=='blob'||!item||item.sha!==sha||item.mode!==mode)throw new Error('Unexpected tree entry: '+path);
 expected.delete(path);
}
if(expected.size)throw new Error('Missing '+expected.size+' files');
git(['fsck','--full'],dest);
console.log('Verified pinned Git snapshot: '+m.commit+' ('+m.fileCount+' files)');
