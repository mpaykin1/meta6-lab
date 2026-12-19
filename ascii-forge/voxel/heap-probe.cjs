// QA only: native CDP counters; optional explicit collection is intrusive, never a leak verdict.
const assert=require('node:assert/strict');
async function createHeapProbe(page,engine,{collectBeforeSnapshot=false}={}){
  assert.equal(typeof collectBeforeSnapshot,'boolean');
  assert.ok(engine==='chromium'||engine==='webkit');
  if(engine==='webkit')return {supported:false,
    snapshot:async()=>({status:'UNAVAILABLE',reason:'Chromium CDP counters unavailable in WebKit',usedBytes:null,totalBytes:null,dom:null}),
    close:async()=>{}};
  const session=await page.context().newCDPSession(page);let closed=false;
  try{await session.send('Performance.enable');}catch(error){
    try{await session.detach();}catch(cleanup){throw new AggregateError([error,cleanup],'Memory probe setup and detach failed');}
    throw error;
  }
  return {supported:true,async snapshot(){
    assert.equal(closed,false,'Heap probe closed');const startedMs=performance.now();
    if(collectBeforeSnapshot)await session.send('HeapProfiler.collectGarbage');
    const [{metrics},dom]=await Promise.all([session.send('Performance.getMetrics'),session.send('Memory.getDOMCounters')]);
    const values=new Map(metrics.map(metric=>[metric.name,metric.value]));
    const usedBytes=values.get('JSHeapUsedSize'),totalBytes=values.get('JSHeapTotalSize');
    assert.ok(Number.isSafeInteger(usedBytes)&&usedBytes>=0,'Missing or invalid JSHeapUsedSize');
    assert.ok(Number.isSafeInteger(totalBytes)&&totalBytes>=usedBytes,'Missing or invalid JSHeapTotalSize');
    for(const key of ['documents','nodes','jsEventListeners'])assert.ok(Number.isSafeInteger(dom[key])&&dom[key]>=0,'Invalid DOM counter '+key);
    return {status:'OBSERVED',forcedGC:collectBeforeSnapshot,usedBytes,totalBytes,dom,readDurationMs:performance.now()-startedMs};
  },async close(){
    if(closed)return;closed=true;const errors=[];
    try{await session.send('Performance.disable');}catch(error){errors.push(error);}
    try{await session.detach();}catch(error){errors.push(error);}
    if(errors.length)throw new AggregateError(errors,'Memory probe cleanup failed');
  }};
}
function summarizeHeapSamples(baseline,samples){
  const common={forcedGC:false,includesDiagnosticAllocations:true,leakVerdict:'UNVERIFIED',driverMemoryGate:'UNVERIFIED',physicalPhoneGate:'UNVERIFIED'};
  if(baseline.status==='UNAVAILABLE'){
    assert.ok(samples.every(sample=>sample.status==='UNAVAILABLE'));
    return {...common,status:'UNAVAILABLE',reason:baseline.reason,sampleCount:0,minimumUsedBytes:null,maximumUsedBytes:null,finalMinusBaselineBytes:null};
  }
  assert.equal(baseline.status,'OBSERVED');assert.ok(samples.length>0&&samples.every(sample=>sample.status==='OBSERVED'));
  const forcedGC=baseline.forcedGC===true;
  assert.ok(samples.every(sample=>(sample.forcedGC===true)===forcedGC),'Cannot mix collected and uncollected heap samples');
  const all=[baseline,...samples],last=all.at(-1);
  return {...common,forcedGC,measurement:forcedGC?'post-explicit-GC JS heap; intrusive diagnostic':'unforced JS heap counters',status:'OBSERVED',sampleCount:all.length,
    minimumUsedBytes:Math.min(...all.map(sample=>sample.usedBytes)),maximumUsedBytes:Math.max(...all.map(sample=>sample.usedBytes)),
    finalMinusBaselineBytes:last.usedBytes-baseline.usedBytes,
    observedDecreases:samples.filter((sample,i)=>sample.usedBytes<all[i].usedBytes).length,
    domDelta:Object.fromEntries(['documents','nodes','jsEventListeners'].map(key=>[key,last.dom[key]-baseline.dom[key]]))};
}
module.exports={createHeapProbe,summarizeHeapSamples};
