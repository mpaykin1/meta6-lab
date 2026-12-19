import test from 'node:test';
import assert from 'node:assert/strict';
import {createGPUTimer} from './gpu-timer.mjs';
function fixture(){
  let current=null,lost=false,disjoint=false,ready=true,result=2e6;const deleted=[],ended=[],live=new Set();
  const ext={TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2};
  const gl={CURRENT_QUERY:3,QUERY_RESULT_AVAILABLE:4,QUERY_RESULT:5,
    getExtension:()=>ext,isContextLost:()=>lost,getParameter:()=>disjoint,
    getQuery:()=>current,createQuery:()=>({}),beginQuery:(_,q)=>{assert.equal(current,null);current=q;live.add(q);},
    endQuery:()=>{ended.push(current);current=null;},deleteQuery:q=>{deleted.push(q);live.delete(q);},isQuery:q=>live.has(q),
    getQueryParameter:(_,key)=>key===4?ready:result};
  return {gl,deleted,ended,set:options=>{if('current'in options)current=options.current;
    if('lost'in options)lost=options.lost;if('disjoint'in options)disjoint=options.disjoint;
    if('ready'in options)ready=options.ready;if('result'in options)result=options.result;}};
}
test('valid GPU samples convert nanoseconds, discard drawless callbacks and release queries',async()=>{
  const f=fixture(),timer=createGPUTimer(f.gl);
  timer.end(timer.begin(),false);
  for(const ms of [1,2,4]){f.set({result:ms*1e6});timer.end(timer.begin());await timer.collect(0);}
  const r=await timer.collect(0);assert.equal(r.status,'VALID');assert.equal(r.samples,3);
  assert.equal(r.meanMs,7/3);assert.equal(r.medianMs,2);assert.equal(r.p95Ms,4);
  timer.dispose();timer.dispose();assert.equal(f.deleted.length,4);assert.equal(f.ended.length,4);
});
test('pending, invalid or disjoint clocks never produce a duration verdict',async()=>{
  for(const mode of ['ready','result','disjoint','lost']){
    const f=fixture(),timer=createGPUTimer(f.gl);f.set({ready:false});timer.end(timer.begin());
    f.set(mode==='ready'?{ready:false}:mode==='result'?{ready:true,result:0}:mode==='disjoint'?{disjoint:true}:{lost:true});
    const r=await timer.collect(0);assert.equal(r.valid,false);assert.equal(r.meanMs,null);
    assert.equal(r.status,{ready:'PENDING',result:'INVALID_RESULT',disjoint:'DISJOINT',lost:'CONTEXT_LOST'}[mode]);
    timer.dispose();assert.equal(f.deleted.length,1);
  }
});
test('unavailable extension and foreign active queries remain unverified and untouched',async()=>{
  const f=fixture(),foreign={foreign:true};f.set({current:foreign});
  const timer=createGPUTimer(f.gl);assert.equal(timer.begin(),null);assert.equal((await timer.collect(0)).status,'FOREIGN_QUERY');
  timer.dispose();assert.deepEqual(f.ended,[]);assert.deepEqual(f.deleted,[]);
  const no=createGPUTimer({...f.gl,getExtension:()=>null});assert.equal(no.begin(),null);
  assert.equal((await no.collect(0)).status,'UNAVAILABLE');no.dispose();
});
test('query ownership drift never ends a foreign query',()=>{
  const f=fixture(),timer=createGPUTimer(f.gl),q=timer.begin();
  f.set({current:{foreign:true}});assert.throws(()=>timer.end(q),/ownership changed/);
  timer.dispose();assert.deepEqual(f.ended,[]);assert.deepEqual(f.deleted,[q]);
});
test('passing an unowned handle to end never deletes it or the active owned query',()=>{
  const f=fixture(),timer=createGPUTimer(f.gl),q=timer.begin();
  assert.throws(()=>timer.end({foreign:true}),/ownership changed/);assert.deepEqual(f.deleted,[]);assert.deepEqual(f.ended,[]);
  timer.end(q,false);timer.dispose();assert.deepEqual(f.deleted,[q]);
});
test('disabled profiling does not request an extension',async()=>{
  const f=fixture(),timer=createGPUTimer({...f.gl,getExtension(){assert.fail('disabled extension request');}},{enabled:false});
  assert.equal(timer.begin(),null);assert.equal((await timer.collect(0)).status,'DISABLED');timer.dispose();
});
