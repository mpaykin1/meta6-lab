// QA observation only: never replace a failed primary screenshot with a later one.
const {writeFile}=require('node:fs/promises');
const path=require('node:path');
const {createHash}=require('node:crypto');
function classifyPresentation(nativeColors,pageColors){
  if(![nativeColors,pageColors].every(v=>Number.isInteger(v)&&v>=0))throw Error('Invalid presentation color count');
  return nativeColors<8?'GPU_BLANK':pageColors<8?'GPU_NONBLANK_PAGE_BLANK':'BOTH_NONBLANK';
}
async function presentationState(page){
  return page.evaluate(()=>{
    const canvas=document.querySelector('#c'),gl=canvas.getContext('webgl2'),rect=canvas.getBoundingClientRect();
    const style=getComputedStyle(canvas),viewport=window.visualViewport;
    return {timeMs:performance.now(),visibility:document.visibilityState,focused:document.hasFocus(),
      viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio,
        visual:viewport?{width:viewport.width,height:viewport.height,scale:viewport.scale,offsetLeft:viewport.offsetLeft,offsetTop:viewport.offsetTop}:null},
      canvas:{width:canvas.width,height:canvas.height,rect:{x:rect.x,y:rect.y,width:rect.width,height:rect.height},
        display:style.display,visibility:style.visibility,opacity:style.opacity,transform:style.transform,zIndex:style.zIndex},
      centerStack:document.elementsFromPoint(innerWidth/2,innerHeight/2).map(e=>({tag:e.tagName,id:e.id})),
      gpu:{lost:gl.isContextLost(),width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,
        viewport:Array.from(gl.getParameter(gl.VIEWPORT)),defaultDrawFramebuffer:gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null,
        attributes:gl.getContextAttributes()},
      captureHookPresent:Boolean(window.__voxelFrameCapture),creation:window.Forge.state(),
      sourceDraw:window.__forgeSourceDraw?.snapshot()??null};
  });
}
async function tracePresentation(page,{output,label,primary,nativeColors,pageColors,captureFrame,worldColors}){
  const {installSourceDrawProbe}=require('./source-draw-probe.cjs');
  const records=[],hash=bytes=>createHash('sha256').update(bytes).digest('hex');
  const report={method:'Sequential compositor/GPU observations, not atomic frame parity',
    status:'OBSERVATIONS_ONLY',primary:{classification:classifyPresentation(nativeColors,pageColors),
      nativeColors,pageColors,nativeSHA256:hash(primary.native),pageSHA256:hash(primary.page)},
    primaryRejected:nativeColors<8||pageColors<8,retryCanPassPrimary:false,records};
  const json=path.join(output,label+'-presentation.json');
  // Persist the original failure even if collecting follow-up diagnostics fails.
  try{
    await writeFile(json,JSON.stringify(report,null,2));
    if(!await page.evaluate(()=>Boolean(window.__forgeSourceDraw)))await installSourceDrawProbe(page);
    report.primarySourceState=await presentationState(page);
    for(let i=0;i<2;i++){
      const stateBefore=await presentationState(page);
      const before=await page.screenshot(),stateAfterFirstScreenshot=await presentationState(page);
      const native=await captureFrame(page),after=await page.screenshot();
      const stateAfter=await presentationState(page),prefix=`${label}-presentation-${i}`;
      const files={before:prefix+'.before.png',native:prefix+'.native.png',after:prefix+'.after.png'};
      for(const [key,png] of Object.entries({before,native,after}))await writeFile(path.join(output,files[key]),png);
      const colors={before:await worldColors(page,before),native:await worldColors(page,native),after:await worldColors(page,after)};
      records.push({files,colors,stateBefore,stateAfterFirstScreenshot,stateAfter,
        beforeClassification:classifyPresentation(colors.native,colors.before),
        afterClassification:classifyPresentation(colors.native,colors.after),
        sha256:{before:hash(before),native:hash(native),after:hash(after)}});
      await writeFile(json,JSON.stringify(report,null,2));
    }
  }catch(error){report.diagnosticError=error.message;await writeFile(json,JSON.stringify(report,null,2));throw error;}finally{await page.evaluate(()=>window.__forgeSourceDraw?.restore());}
  report.sourceDrawProbeRestored=true;await writeFile(json,JSON.stringify(report,null,2));
  return report;
}
module.exports={tracePresentation,presentationState,classifyPresentation};
