// Compare unchanged-buffer and real viewport-resize presentation after source JS
// callbacks. No readPixels/finish/toDataURL before screenshots: those can hide it.
const assert=require('node:assert/strict'),path=require('node:path'),{writeFile}=require('node:fs/promises');
async function resizePresentation(page,{name,output,viewport,worldColors}){
  await page.waitForFunction(()=>window.Forge.state().entity&&window.Forge.state().cells>0&&!window.Forge.busy(),null,{timeout:90000});
  const creation=await page.evaluate(()=>window.Forge.state());
  await page.evaluate(()=>{
    if(window.__forgeResizeFrame)throw Error('Resize callback observer already installed');
    const native=requestAnimationFrame,descriptor=Object.getOwnPropertyDescriptor(window,'requestAnimationFrame');
    const gl=document.querySelector('#c').getContext('webgl2'),finish=gl.finish,finishDescriptor=Object.getOwnPropertyDescriptor(gl,'finish');
    const state={serial:0,last:null,error:null,finishCalls:0,finishMs:0,maxFinishMs:0,callbackMs:[]};
    const finishWrapper=function(...args){const start=performance.now();try{return finish.apply(this,args);}finally{const ms=performance.now()-start;state.finishCalls++;state.finishMs+=ms;state.maxFinishMs=Math.max(state.maxFinishMs,ms);}};
    gl.finish=finishWrapper;
    const wrapper=callback=>native.call(window,time=>{
      const started=performance.now();try{callback(time);}catch(error){state.error=error.message;throw error;}
      if(callback.name!=='render')return;state.callbackMs.push(performance.now()-started);
      const canvas=document.querySelector('#c');
      state.last={serial:++state.serial,observedMs:performance.now(),width:canvas.width,height:canvas.height,cssWidth:innerWidth,cssHeight:innerHeight};
    });
    window.requestAnimationFrame=wrapper;
    window.__forgeResizeFrame={state,restore(){
      if(window.requestAnimationFrame!==wrapper)throw Error('Resize callback ownership changed');
      if(descriptor)Object.defineProperty(window,'requestAnimationFrame',descriptor);else delete window.requestAnimationFrame;
      if(window.requestAnimationFrame!==native)throw Error('Resize callback restoration failed');
      if(gl.finish!==finishWrapper)throw Error('Resize finish ownership changed');
      if(finishDescriptor)Object.defineProperty(gl,'finish',finishDescriptor);else delete gl.finish;
      if(gl.finish!==finish)throw Error('Resize finish restoration failed');delete window.__forgeResizeFrame;
    }};
  });
  const samples=[];let current=viewport,metrics;
  const json=path.join(output,`${name}-resize-presentation.json`);
  async function sample(kind,round,target){
    const before=await page.evaluate(()=>({serial:window.__forgeResizeFrame.state.serial,width:document.querySelector('#c').width,height:document.querySelector('#c').height}));
    if(kind==='resize')await page.setViewportSize(target);
    await page.waitForFunction(({serial,target})=>{
      const s=window.__forgeResizeFrame.state;
      return s.error||(s.last?.serial>serial&&s.last.cssWidth===target.width&&s.last.cssHeight===target.height);
    },{serial:before.serial,target},{timeout:30000,polling:50});
    const ready=await page.evaluate(()=>window.__forgeResizeFrame.state);
    assert.equal(ready.error,null);
    const file=`${name}-resize-${round}-${kind}.page.png`,png=await page.screenshot({path:path.join(output,file)});
    const after=await page.evaluate(()=>({frame:window.__forgeResizeFrame.state.last,creation:window.Forge.state()}));
    for(const key of ['entity','properties','mode','variant','seed','cells','parts'])assert.deepEqual(after.creation[key],creation[key],`Resize changed creation ${key}`);
    samples.push({kind,round,target,before,ready:ready.last,after:after.frame,colors:await worldColors(page,png),file});
    await writeFile(json,JSON.stringify({samples,diagnosticOnly:true,preScreenshotGPUWait:false},null,2));
  }
  try{
    for(let round=0;round<6;round++){
      await sample('control',round,current);
      current={width:current.height,height:current.width};await sample('resize',round,current);
    }
  }finally{metrics=await page.evaluate(()=>{const p=window.__forgeResizeFrame,s=p.state;const result={finishCalls:s.finishCalls,finishMs:s.finishMs,maxFinishMs:s.maxFinishMs,callbackMs:s.callbackMs};p.restore();return result;});}
  const report={samples,metrics,testEnvironment:{platform:process.platform,engine:name,browserVersion:page.context().browser().version(),
      playwrightVersion:require((process.env.FORGE_PLAYWRIGHT||'playwright')+'/package.json').version},hooksRestored:true,diagnosticOnly:true,preScreenshotGPUWait:false,
    controlBlanks:samples.filter(s=>s.kind==='control'&&s.colors<8).length,
    resizeBlanks:samples.filter(s=>s.kind==='resize'&&s.colors<8).length};
  await writeFile(json,JSON.stringify(report,null,2));
  assert.equal(metrics.finishCalls,0,'Resize presentation must not be accepted through blocking GPU finish');
  assert.ok(samples.every(s=>s.colors>=8),`Resize presentation blank: ${JSON.stringify(report)}`);
  return report;
}
module.exports={resizePresentation};
