import test from 'node:test';
import assert from 'node:assert/strict';
import {findDryRoute} from './dry-route.mjs';
test('dry route avoids water, cliffs and diagonal corner cutting without changing source map',()=>{
  const map={size:[4,3],waterLevel:1,stand:[2,0,2,2,2,0,7,2,2,2,2,2]},before=JSON.stringify(map);
  const route=findDryRoute(map,[0,0],[3,0]);assert.ok(route);
  for(let i=1;i<route.length;i++)assert.equal(Math.abs(route[i][0]-route[i-1][0])+Math.abs(route[i][1]-route[i-1][1]),1);
  assert.ok(route.some(([x,z])=>x===2&&z===2));assert.equal(JSON.stringify(map),before);
  assert.equal(findDryRoute(map,[1,0],[3,0]),null);
  assert.equal(findDryRoute({size:[2,2],waterLevel:1,stand:[2,0,0,2]},[0,0],[1,1]),null);
  assert.throws(()=>findDryRoute(map,[-1,0],[3,0]),/endpoints/);
});
