// Windows WebKit display-buffer resize fix: WebKit#75957 / Playwright#43085.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export function checkPlaywright({clientVersion,coreVersion,webkitRevision}){
  if(typeof clientVersion!=='string'||!clientVersion||clientVersion!==coreVersion)
    throw Error('Playwright client/core versions must match');
  if(!Number.isInteger(webkitRevision)||webkitRevision<2371)
    throw Error('WebKit build2371 or newer required: https://github.com/microsoft/playwright/issues/42885');
  return {clientVersion,coreVersion,webkitRevision};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const require=createRequire(import.meta.url);
  const clientFile=require.resolve((process.env.FORGE_PLAYWRIGHT||'playwright')+'/package.json');
  const core=dirname(createRequire(clientFile).resolve('playwright-core/package.json'));
  const client=JSON.parse(readFileSync(clientFile,'utf8'));
  const corePackage=JSON.parse(readFileSync(resolve(core,'package.json'),'utf8'));
  const webkit=JSON.parse(readFileSync(resolve(core,'browsers.json'),'utf8')).browsers.find(v=>v.name==='webkit');
  console.log(JSON.stringify(checkPlaywright({clientVersion:client.version,coreVersion:corePackage.version,webkitRevision:Number(webkit?.revision)})));
}
