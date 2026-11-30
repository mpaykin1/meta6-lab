import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verify} from './verify-personal-world-isolation.mjs';
const clean=readFileSync(new URL('../../telegram-mini-app/personal-world.js',import.meta.url),'utf8');
assert.equal(verify(clean),true);
const mutants=[
 ['cross-account legacy import',"!inTG&&user==='browser'&&scopedRaw===null","!cloud&&scopedRaw===null"],
 ['unscoped fallback at entry','else write(worldKey,data.world);','else if(data.world!==null)write(worldKey,data.world);'],
 ['close loses standalone save','write(worldKey,backup);if(wasVisit)','if(wasVisit)write(worldKey,backup);if(wasVisit)'],
 ['deceptive fixed account',"String(tg?.initDataUnsafe?.user?.id||'browser')","String(tg?'710001':'browser')"]
];
for(const [name,before,after] of mutants){
 assert.ok(clean.includes(before),'mutation target changed: '+name);
 assert.throws(()=>verify(clean.replace(before,after)),undefined,'mutation escaped: '+name);
}
console.log('PASS: four account isolation mutations rejected');
