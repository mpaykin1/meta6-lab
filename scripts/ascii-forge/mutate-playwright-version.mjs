// Permanent semantic traps; source modules are never edited by this runner.
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {dirname,join,resolve,basename} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
const directory=dirname(fileURLToPath(import.meta.url)),root=resolve(directory,'../..');
const testFile=join(directory,'check-playwright.test.mjs');
function run(file){return spawnSync(process.execPath,['--test',file],{cwd:root,encoding:'utf8',timeout:15000});}
const baseline=run(testFile);assert.equal(baseline.status,0,baseline.stdout+baseline.stderr);
const original=readFileSync(join(directory,'playwright-version.mjs'),'utf8'),tests=readFileSync(testFile,'utf8');
const parent=resolve(root,'..'),prefix='f8-playwright-version-',temporary=mkdtempSync(join(parent,prefix));
try{
  for(const [name,from,to] of [
    ['old-build-accepted','webkitRevision<2371','webkitRevision<0'],
    ['mixed-client-accepted','clientVersion!==coreVersion','false'],
    ['invalid-manifest-accepted','!Number.isInteger(webkitRevision)','false']
  ]){
    assert.equal(original.split(from).length,2,'Mutation anchor drift: '+name);
    const moduleFile=join(temporary,name+'.mjs'),caseFile=join(temporary,name+'.test.mjs');
    writeFileSync(moduleFile,original.replace(from,to));
    assert.equal(tests.split("'./playwright-version.mjs'").length,2,'Unit import drift');
    writeFileSync(caseFile,tests.replace("'./playwright-version.mjs'",JSON.stringify(pathToFileURL(moduleFile).href)));
    const result=run(caseFile);
    assert.equal(result.status,1,'Mutant survived/runner failed: '+name+'\n'+result.stdout+result.stderr);
    assert.match(result.stdout+result.stderr,/AssertionError/,'Mutant must fail assertions, not parsing/import: '+name);
    console.log('PLAYWRIGHT_VERSION_MUTATION_KILLED '+name);
  }
}finally{
  const target=resolve(temporary);
  assert.equal(dirname(target),parent);assert.ok(basename(target).startsWith(prefix));
  rmSync(target,{recursive:true,force:true});
}
