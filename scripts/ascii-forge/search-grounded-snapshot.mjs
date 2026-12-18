// Offline geometry analysis of an actual original-host artifact, not a render.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../../games/twilight-isles/lib/three.module.js';
import {build} from '../../ascii-forge/voxel/parts.js';
import {findGroundedFit} from '../../ascii-forge/f10/grounded-fit.mjs';
import {findDryRoute} from '../../ascii-forge/f10/dry-route.mjs';
const report=JSON.parse(await readFile(process.argv[2],'utf8'));
for(const matrix of [report.projection,report.cameraMatrixWorld])assert.ok(Array.isArray(matrix)&&matrix.length===16&&matrix.every(Number.isFinite));
const {size,heights}=report.originalTerrain;
assert.ok(Array.isArray(size)&&size.length===2&&size.every(n=>Number.isSafeInteger(n)&&n>0));
assert.equal(heights.length,size[0]*size[1]);assert.ok(heights.every(Number.isFinite));
const camera=new THREE.PerspectiveCamera(50,1,report.near,report.far);
camera.matrixAutoUpdate=false;camera.matrix.fromArray(report.cameraMatrixWorld);camera.updateMatrixWorld(true);
camera.projectionMatrix.fromArray(report.projection);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
const cells=build('city',[],'build',12,{cx:48,cz:39,y0:20,w:26,d:28,h:43}).cells;
const options={terrainSize:size,heightAt:(x,z)=>heights[x+z*size[0]],voxelSize:report.voxelSize};
const original=findGroundedFit(THREE,camera,cells,options);
assert.deepEqual(original,report.proposedGroundedFit,'Snapshot does not reproduce captured proposal');
const distances=Array.from({length:37},(_,i)=>8+i*2),offsets=[0];
for(let i=2;i<=30;i+=2)offsets.push(-i,i);
const expanded=findGroundedFit(THREE,camera,cells,{...options,distances,offsets});
const occupiedProposal=findGroundedFit(THREE,camera,cells,{...options,occupiedCorners:true});
const dryAreas=[];
if(report.originalTerrain.waterLevel!==undefined){
  assert.ok(Number.isFinite(report.originalTerrain.waterLevel));
  assert.ok(Array.isArray(report.playerPosition)&&report.playerPosition.length===3&&report.playerPosition.every(Number.isFinite));
  assert.equal(report.originalTerrain.stand.length,heights.length);assert.ok(report.originalTerrain.stand.every(Number.isFinite));
  for(let z=4;z<size[1]-4;z++)for(let x=4;x<size[0]-4;x++){
    let low=Infinity,high=-Infinity;
    for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){const h=heights[x+dx+(z+dz)*size[0]];low=Math.min(low,h);high=Math.max(high,h);}
    if(low>report.originalTerrain.waterLevel&&high-low<=1)dryAreas.push({x,z,low,high,distance:Math.hypot(x-report.playerPosition[0],z-report.playerPosition[2])});
  }
  dryAreas.sort((a,b)=>a.distance-b.distance);
}
const nearestDryAreas=dryAreas.slice(0,3).map(area=>({...area,route:findDryRoute(report.originalTerrain,
  [Math.floor(report.playerPosition[0]),Math.floor(report.playerPosition[2])],[area.x,area.z])}));
console.log(JSON.stringify({measurement:'offline projected bounds and stand-map route; not native visibility or physics traversal proof',capturedProposal:original,expandedCandidates:distances.length*offsets.length,expandedProposal:expanded,occupiedProposal,nearestDryAreas}));
