import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from './parts.js';
import {fitForgeCamera} from './camera-fit.mjs';
test('real city, all cathedral variants, dragon and forest fit both orientations without clipping',()=>{
  const zone={cx:48,cz:39,y0:20,w:26,d:28,h:43};
  for(const [entity,variant] of [['city',undefined],['city','cathedral'],['dragon',undefined],['forest',undefined]])
  for(const seed of variant?[12,13,14]:[12])for(const aspect of [390/844,844/390]){
    const {cells}=build(entity,[],entity==='dragon'?'fly':'build',seed,zone,{variant});
    const frame=fitForgeCamera(cells,{aspect,entity}),F=frame.direction.map(n=>-n),R=[-F[2],0,F[0]];
    assert.ok(frame.distance*frame.direction[1]>=2.2-1e-8,'source minimum eye offset must not alter the fitted direction');
    const length=Math.hypot(...R);for(let i=0;i<3;i++)R[i]/=length;
    const U=[-R[2]*F[1],R[2]*F[0]-R[0]*F[2],R[0]*F[1]];
    for(const c of cells)for(let corner=0;corner<8;corner++){
      const p=c.slice(0,3).map((n,i)=>(n+(corner&(1<<i)?1:0)-frame.target[i])*.16);
      const dot=a=>p.reduce((sum,n,i)=>sum+n*a[i],0),depth=frame.distance+dot(F);
      assert.ok(depth>=.3-1e-8);
      assert.ok(Math.abs(dot(R)*frame.lens/(depth*aspect))<=frame.margin+1e-8);
      assert.ok(Math.abs(dot(U)*frame.lens/depth)<=frame.margin+1e-8);
    }
  }
});
