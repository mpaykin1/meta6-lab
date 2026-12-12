const assert = require('node:assert/strict');

// Count source RAF callbacks which actually submit GL draws. Browser polling
// callbacks have no draws and are excluded. Optional GPU command-window timing
// is reported separately and can include queue idle; no physical-device FPS verdict.
// Restore every temporary hook.
async function sampleRenderedFrames(page, milliseconds = 1500, action) {
  assert.ok(Number.isInteger(milliseconds) && milliseconds >= 1000 && milliseconds <= 10000);
  await page.evaluate(async ({gpuEnabled}) => {
    if(window.__forgeFrameSample)throw Error('Frame sample already installed');
    const canvas=document.querySelector('#c'),gl=canvas.getContext('webgl2');
    const raf=window.requestAnimationFrame, original={}, wrappers={}, descriptors={};
    const {createTransferCounter}=await import('/ascii-forge/voxel/transfer-bytes.mjs');
    const {createGPUTimer}=await import('/ascii-forge/voxel/gpu-timer.mjs');
    const gpu=createGPUTimer(gl,{enabled:gpuEnabled});
    const transfer=createTransferCounter(gl);
    const state={start:performance.now(),draws:0,triangles:0,buffer:0,texture:0,allocation:0,unknown:0,frames:[],active:true};
    const triangles=(mode,n,instances)=>mode===gl.TRIANGLES?n/3*instances:
      mode===gl.TRIANGLE_STRIP||mode===gl.TRIANGLE_FAN?Math.max(0,n-2)*instances:0;
    for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) {
      original[name]=gl[name];
      descriptors[name]=Object.getOwnPropertyDescriptor(gl,name);
      wrappers[name]=function(...args){
        if(state.active){
          const count=args[name.startsWith('drawArrays')?2:1];
          const instances=name.endsWith('Instanced')?args[name.startsWith('drawArrays')?3:4]:1;
          state.draws++;state.triangles+=triangles(args[0],count,instances);
        }
        return original[name].apply(this,args);
      };
      gl[name]=wrappers[name];
    }
    for(const name of ['bufferData','bufferSubData','texImage2D','texSubImage2D','texImage3D','texSubImage3D',
      'compressedTexImage2D','compressedTexSubImage2D','compressedTexImage3D','compressedTexSubImage3D']) {
      original[name]=gl[name];descriptors[name]=Object.getOwnPropertyDescriptor(gl,name);
      wrappers[name]=function(...args){
        if(state.active){const bytes=transfer(name,args);for(const key of ['buffer','texture','allocation','unknown'])state[key]+=bytes[key];}
        return original[name].apply(this,args);
      };
      gl[name]=wrappers[name];
    }
    const lastTransfer={buffer:0,texture:0,allocation:0,unknown:0};
    const wrappedRAF=callback=>raf.call(window,time=>{
      const draws=state.draws,tris=state.triangles;
      const query=state.active?gpu.begin():null;
      try{callback(time);}finally{gpu.end(query,state.active&&state.draws>draws);}
      if(state.active&&state.draws>draws){
        // Include uploads made by input/event handlers between rendered frames.
        const frame={time:performance.now(),draws:state.draws-draws,triangles:state.triangles-tris};
        for(const key of ['buffer','texture','allocation','unknown']){frame[key]=state[key]-lastTransfer[key];lastTransfer[key]=state[key];}
        state.frames.push(frame);
      }
    });
    window.requestAnimationFrame=wrappedRAF;
    window.__forgeFrameSample={state,async finish(){
      state.active=false;const end=performance.now(),gpuTiming=await gpu.collect();
      return {...state,end,gpuTiming};
    },restore(){
      state.active=false;
      gpu.dispose();
      if(window.requestAnimationFrame!==wrappedRAF)throw Error('RAF sample ownership changed');
      window.requestAnimationFrame=raf;
      for(const name of Object.keys(original)){
        if(gl[name]!==wrappers[name])throw Error('GL sample ownership changed: '+name);
        if(descriptors[name])Object.defineProperty(gl,name,descriptors[name]);
        else delete gl[name];
        if(gl[name]!==original[name]||Object.hasOwn(gl,name)!==Boolean(descriptors[name]))throw Error('GL hook restoration failed: '+name);
      }
      delete window.__forgeFrameSample;
    }};
  },{gpuEnabled:process.env.FORGE_GPU_TIMING==='1'});
  let sample;
  try {
    // The already-queued source RAF predates our wrapper. Wait for its next
    // wrapped render before clicking, so the first creation frame is covered.
    await page.waitForFunction(()=>window.__forgeFrameSample.state.frames.length>=1,null,{polling:100,timeout:30000});
    if(action)await action();
    await page.waitForTimeout(milliseconds);
    await page.waitForFunction(()=>window.__forgeFrameSample.state.frames.length>=3,null,{polling:100,timeout:30000});
    sample=await page.evaluate(()=>window.__forgeFrameSample.finish());
  } finally {await page.evaluate(()=>window.__forgeFrameSample.restore());}
  assert.ok(sample.frames.length>=3 && sample.draws>=sample.frames.length);
  const intervals=sample.frames.slice(1).map((frame,i)=>frame.time-sample.frames[i].time).sort((a,b)=>a-b);
  const elapsed=sample.end-sample.start;
  assert.ok(elapsed>0 && intervals.every(time=>Number.isFinite(time)&&time>0));
  return {completedRenderCallbacks:sample.frames.length,elapsedMs:elapsed,
    submissionFps:sample.frames.length*1000/elapsed,
    frameIntervalMedianMs:intervals[Math.floor(intervals.length/2)],
    frameIntervalP95Ms:intervals[Math.min(intervals.length-1,Math.floor(intervals.length*.95))],
    maxDraws:Math.max(...sample.frames.map(frame=>frame.draws)),
    maxTriangles:Math.max(...sample.frames.map(frame=>frame.triangles)),
    maxBufferUploadBytes:Math.max(...sample.frames.map(frame=>frame.buffer)),
    maxTextureUploadBytes:Math.max(...sample.frames.map(frame=>frame.texture)),
    maxUploadAllocationBytes:Math.max(...sample.frames.map(frame=>frame.allocation)),
    transferAccounting:'logical upload bytes; bufferData/texImage allocation reported separately',
    unknownUploads:sample.unknown,
    samplePhase:action?'creation-and-settled':'settled',
    hooksRestored:true,gpuTiming:sample.gpuTiming,
    gpuDurationMs:sample.gpuTiming.valid?sample.gpuTiming.meanMs:null,physicalPhoneGate:'UNVERIFIED'};
}

module.exports={sampleRenderedFrames};
