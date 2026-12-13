const test=require('node:test'),assert=require('node:assert/strict');
const {classifyPresentation}=require('./presentation-trace.cjs');
test('presentation mismatch remains distinct from empty GPU and nonblank pair',()=>{
  assert.equal(classifyPresentation(146,3),'GPU_NONBLANK_PAGE_BLANK');
  assert.equal(classifyPresentation(3,146),'GPU_BLANK');
  assert.equal(classifyPresentation(8,8),'BOTH_NONBLANK');
  assert.equal(classifyPresentation(8,7),'GPU_NONBLANK_PAGE_BLANK');
  for(const v of [NaN,null,-1,1.5])assert.throws(()=>classifyPresentation(v,12),/Invalid/);
});
test('successful follow-up observations cannot clear the primary failure; failed diagnostics keep it on disk',async()=>{
  const {mkdtemp,readFile,rm}=require('node:fs/promises'),path=require('node:path');
  const {tracePresentation}=require('./presentation-trace.cjs');
  const prefix=path.resolve(process.cwd(),'..','presentation-test-'),output=await mkdtemp(prefix);
  // Unit control-flow stubs only; these bytes are not game screenshots/evidence.
  const page={evaluate:async()=>({unitState:true}),screenshot:async()=>Buffer.from('unit-page')};
  const options={output,label:'unit',primary:{native:Buffer.from('unit-native'),page:Buffer.from('unit-blank')},
    nativeColors:146,pageColors:3,captureFrame:async()=>Buffer.from('unit-followup'),worldColors:async()=>12};
  try{
    const report=await tracePresentation(page,options);
    assert.equal(report.primaryRejected,true);assert.equal(report.retryCanPassPrimary,false);
    assert.equal(report.primary.classification,'GPU_NONBLANK_PAGE_BLANK');
    assert.ok(report.records.every(r=>r.afterClassification==='BOTH_NONBLANK'));
    await assert.rejects(tracePresentation(page,{...options,label:'failed',captureFrame:async()=>{throw Error('unit diagnostic failed');}}),/unit diagnostic failed/);
    const stored=JSON.parse(await readFile(path.join(output,'failed-presentation.json'),'utf8'));
    assert.equal(stored.primaryRejected,true);assert.equal(stored.diagnosticError,'unit diagnostic failed');
  }finally{assert.ok(path.resolve(output).startsWith(prefix));await rm(output,{recursive:true,force:true});}
});
