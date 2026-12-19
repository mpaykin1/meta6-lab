// Unconditional CLI: check the actual installed bundle before browser tests.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {checkPlaywright} from './playwright-version.mjs';
const require=createRequire(import.meta.url);
const clientFile=require.resolve((process.env.FORGE_PLAYWRIGHT||'playwright')+'/package.json');
const core=dirname(createRequire(clientFile).resolve('playwright-core/package.json'));
const client=JSON.parse(readFileSync(clientFile,'utf8'));
const corePackage=JSON.parse(readFileSync(resolve(core,'package.json'),'utf8'));
const webkit=JSON.parse(readFileSync(resolve(core,'browsers.json'),'utf8')).browsers.find(v=>v.name==='webkit');
console.log(JSON.stringify(checkPlaywright({clientVersion:client.version,coreVersion:corePackage.version,webkitRevision:Number(webkit?.revision)})));
