const test=require('node:test'),assert=require('node:assert/strict');
const {createHeapProbe,summarizeHeapSamples}=require('./heap-probe.cjs');
function mock({missing=false,disableFailure=false,enableFailure=false}={}){
  const commands=[];let detaches=0;
  const session={async send(name){commands.push(name);
    if(name==='Performance.enable'&&enableFailure)throw Error('enable failed');
    if(name==='Performance.disable'&&disableFailure)throw Error('disable failed');
    if(name==='Performance.getMetrics')return {metrics:missing?[]:[{name:'JSHeapUsedSize',value:400},{name:'JSHeapTotalSize',value:800}]};
    if(name==='Memory.getDOMCounters')return {documents:1,nodes:25,jsEventListeners:8};
  },async detach(){detaches++;}};
  return {page:{context:()=>({newCDPSession:async()=>session})},commands,detaches:()=>detaches};
}
test('native counters are read without GC commands and owned session closes once',async()=>{
  const state=mock(),probe=await createHeapProbe(state.page,'chromium'),sample=await probe.snapshot();
  assert.equal(sample.usedBytes,400);assert.equal(sample.totalBytes,800);assert.equal(sample.dom.nodes,25);
  await probe.close();await probe.close();assert.equal(state.detaches(),1);
  assert.deepEqual(state.commands,['Performance.enable','Performance.getMetrics','Memory.getDOMCounters','Performance.disable']);
  await assert.rejects(()=>probe.snapshot(),/closed/);
});
test('missing data is rejected and cleanup detaches even when disable fails',async()=>{
  const state=mock({missing:true,disableFailure:true}),probe=await createHeapProbe(state.page,'chromium');
  await assert.rejects(()=>probe.snapshot(),/JSHeapUsedSize/);await assert.rejects(()=>probe.close(),/cleanup failed/);
  assert.equal(state.detaches(),1);
  const setup=mock({enableFailure:true});await assert.rejects(()=>createHeapProbe(setup.page,'chromium'),/enable failed/);assert.equal(setup.detaches(),1);
});
test('WebKit reports unavailable without attempting CDP and summaries never claim leak PASS',async()=>{
  const probe=await createHeapProbe({context(){throw Error('CDP must not be attempted');}},'webkit');
  const unavailable=await probe.snapshot();assert.equal(unavailable.usedBytes,null);
  assert.equal(summarizeHeapSamples(unavailable,[unavailable]).status,'UNAVAILABLE');await probe.close();
  const sample=n=>({status:'OBSERVED',usedBytes:n,totalBytes:1000,dom:{documents:1,nodes:20,jsEventListeners:5}});
  const result=summarizeHeapSamples(sample(400),[sample(700),sample(300)]);
  assert.equal(result.minimumUsedBytes,300);assert.equal(result.maximumUsedBytes,700);assert.equal(result.finalMinusBaselineBytes,-100);
  assert.equal(result.observedDecreases,1);assert.equal(result.forcedGC,false);assert.equal(result.leakVerdict,'UNVERIFIED');
});

test('explicit collection precedes counters and collected summaries cannot mix modes',async()=>{
  const state=mock(),probe=await createHeapProbe(state.page,'chromium',{collectBeforeSnapshot:true});
  const first=await probe.snapshot(),last=await probe.snapshot();await probe.close();
  assert.deepEqual(state.commands.slice(1,4),['HeapProfiler.collectGarbage','Performance.getMetrics','Memory.getDOMCounters']);
  assert.equal(state.commands.filter(x=>x==='HeapProfiler.collectGarbage').length,2);
  assert.equal(first.forcedGC,true);const summary=summarizeHeapSamples(first,[last]);
  assert.equal(summary.forcedGC,true);assert.equal(summary.leakVerdict,'UNVERIFIED');assert.equal(summary.driverMemoryGate,'UNVERIFIED');
  assert.throws(()=>summarizeHeapSamples(first,[{...last,forcedGC:false}]),/mix/);
});
