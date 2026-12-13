const test=require('node:test'),assert=require('node:assert/strict');
const {validateMotionPair,validateMotionEvents,motionReplayDelays}=require('./motion-replay.cjs');
test('native/mask pairing rejects stale time, camera, viewport and undersized or clipped objects',()=>{
  // Unit protocol header only, not a generated game screenshot.
  const png=Buffer.alloc(24);png.writeUInt32BE(390,16);png.writeUInt32BE(844,20);
  const camera={viewport:[0,0,390,844],eye:[1,2,3],fw:[0,0,-1],rt:[1,0,0],up:[0,1,0],lens:1,t:4,filterMode:1,quality:1};
  const mask={width:390,height:844,areaFraction:.2,edgePixels:0,sourceView:structuredClone(camera)};
  validateMotionPair(mask,png,camera);
  for(const key of ['eye','fw','rt','up','lens','t','filterMode','quality','viewport']){
    const absent=structuredClone(camera);delete absent[key];
    assert.throws(()=>validateMotionPair({...mask,sourceView:absent},png,absent),/Invalid motion source/);
  }
  for(const patch of [{eye:[NaN,2,3]},{lens:0},{t:Infinity},{viewport:[0,0,390,0]},{quality:2}]){
    const invalid={...camera,...patch};
    assert.throws(()=>validateMotionPair({...mask,sourceView:invalid},png,invalid),/Invalid motion source/);
  }
  for(const key of ['eye','fw','rt','up','lens','t','filterMode','quality','viewport']){
    const stale=structuredClone(mask);stale.sourceView[key]=key==='viewport'?[0,0,389,844]:Array.isArray(camera[key])?[8,8,8]:['quality','filterMode'].includes(key)?0:99;
    assert.throws(()=>validateMotionPair(stale,png,camera),/differs/);
  }
  assert.throws(()=>validateMotionPair({...mask,areaFraction:.149},png,camera),/below15/);
  assert.throws(()=>validateMotionPair({...mask,edgePixels:1},png,camera),/clips/);
  assert.throws(()=>validateMotionPair({...mask,width:389},png,camera),/width differs/);
});
test('review replay uses measured sample gaps and rejects unknown or reversed timing',()=>{
  assert.deepEqual(motionReplayDelays([125,725,1925].map(capturedMs=>({capturedMs}))),[600,1200]);
  for(const values of [[0,0],[5,2],[0,Infinity]])assert.throws(()=>motionReplayDelays(values.map(capturedMs=>({capturedMs}))),/sample time/);
});
test('touch acceptance rejects synthetic DOM events, mouse substitution and tap-only input',()=>{
  // Protocol-shaped unit records only. Real trust is checked by the browser replay.
  const events=['pointerdown',...Array(4).fill('pointermove'),'pointerup','pointerdown',...Array(4).fill('pointermove'),'pointerup']
    .map(type=>({type,pointerType:'touch',trusted:true,buttons:type==='pointerup'?0:1}));
  validateMotionEvents(events,'touch');
  assert.throws(()=>validateMotionEvents(events.map(e=>({...e,trusted:false})),'touch'),/trusted/);
  assert.throws(()=>validateMotionEvents(events.map(e=>({...e,pointerType:'mouse'})),'touch'),/pointer type/);
  assert.throws(()=>validateMotionEvents(events.filter(e=>e.type!=='pointermove'),'touch'),/insufficient/);
  const cancelled=events.map((e,i)=>i===5?{...e,type:'pointercancel'}:e);
  validateMotionEvents(cancelled,'touch',true);
  assert.throws(()=>validateMotionEvents(events,'touch',true));
  assert.throws(()=>validateMotionEvents(cancelled,'touch'));
  const wrongOrder=structuredClone(cancelled);[wrongOrder[0],wrongOrder[5]]=[wrongOrder[5],wrongOrder[0]];
  assert.throws(()=>validateMotionEvents(wrongOrder,'touch',true),/without active/);
});
