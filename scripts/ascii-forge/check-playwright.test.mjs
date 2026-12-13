import test from 'node:test';
import assert from 'node:assert/strict';
import {checkPlaywright} from './playwright-version.mjs';
test('known broken Windows bundles and mixed clients fail before browser tests',()=>{
  for(const webkitRevision of [2248,2336,2370,NaN])assert.throws(()=>checkPlaywright({clientVersion:'1.62.1',coreVersion:'1.62.1',webkitRevision}),/2371/);
  assert.throws(()=>checkPlaywright({clientVersion:'1.58.2',coreVersion:'1.66.0',webkitRevision:2405}),/must match/);
});
test('fixed minimum and installed current revision pass without claiming physical-phone acceptance',()=>{
  assert.equal(checkPlaywright({clientVersion:'1.65.0',coreVersion:'1.65.0',webkitRevision:2371}).webkitRevision,2371);
  assert.equal(checkPlaywright({clientVersion:'1.66.0',coreVersion:'1.66.0',webkitRevision:2405}).webkitRevision,2405);
});
