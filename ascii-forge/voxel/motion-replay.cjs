// QA only: trusted browser mouse input, native GPU PNGs and actual camera uniforms.
const assert=require('node:assert/strict'),{writeFile}=require('node:fs/promises');
const path=require('node:path'),{pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const {captureVisibleForgeMask}=require('./visible-mask.cjs');
const {glyphDetail}=require('./glyph-detail.cjs');
async function recordForgeMotion(page,{name,output,captureFrame,worldColors,input=page.mouse,pointerType='mouse',cancelFirst=false}){
  const before=await page.evaluate(()=>window.Forge.state()),viewport=page.viewportSize();
  const creation={entity:before.entity,properties:before.properties,action:'build',seed:before.seed,variant:before.variant};
  const mask=async stage=>{
    const result=await captureVisibleForgeMask(page,creation,{depthStorageHint:name==='webkit'?'depth24':'depth24-stencil8'});
    const {png,...metrics}=result;assert.ok(metrics.areaFraction>=.15,'Motion endpoint object below15%');assert.equal(metrics.edgePixels,0,'Motion endpoint clips object');
    await writeFile(path.join(output,`${name}-motion-${stage}.mask.png`),png);return metrics;
  };
  const startMask=await mask('start');
  await page.evaluate(async()=>{
    const {motionUniforms}=await import('/ascii-forge/voxel/motion-uniforms.mjs');
    if(window.__forgeMotionInput)throw Error('Motion observer already installed');
    const canvas=document.querySelector('#c'),gl=canvas.getContext('webgl2'),native=gl.drawArrays;
    const descriptor=Object.getOwnPropertyDescriptor(gl,'drawArrays'),programs=new Map(),events=[];
    const state={serial:0,camera:null,events};
    const event=e=>events.push({type:e.type,trusted:e.isTrusted,pointerType:e.pointerType,x:e.clientX,y:e.clientY,buttons:e.buttons,timeMs:e.timeStamp});
    for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])canvas.addEventListener(type,event,{capture:true,passive:true});
    const wrapper=function(...args){const result=native.apply(this,args),program=gl.getParameter(gl.CURRENT_PROGRAM);
      if(!programs.has(program)){
        programs.set(program,motionUniforms(gl,program));
      }
      const locations=programs.get(program);
      if(locations){const camera={serial:++state.serial,viewport:Array.from(gl.getParameter(gl.VIEWPORT))};
        for(const [key,location] of Object.entries(locations)){const value=gl.getUniform(program,location);camera[key]=ArrayBuffer.isView(value)?Array.from(value):value;}
        state.camera=camera;
      }return result;
    };
    gl.drawArrays=wrapper;
    state.restore=()=>{
      if(gl.drawArrays!==wrapper)throw Error('Motion draw ownership changed');
      if(descriptor)Object.defineProperty(gl,'drawArrays',descriptor);else delete gl.drawArrays;
      if(gl.drawArrays!==native||Object.hasOwn(gl,'drawArrays')!==Boolean(descriptor))throw Error('Motion descriptor restoration failed');
      for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])canvas.removeEventListener(type,event,true);
      programs.clear();delete window.__forgeMotionInput;
    };window.__forgeMotionInput=state;
  });
  const frames=[],start=performance.now();let events,down=false;
  async function capture(phase){
    const index=frames.length;let native;
    const pairedMask=await captureVisibleForgeMask(page,creation,{depthStorageHint:name==='webkit'?'depth24':'depth24-stencil8',nativeFrameOnly:true,
      onInstalled:async()=>{native=await captureFrame(page,true);}});
    const {png,camera}=native;
    const {png:maskPng,...visibleObjectMask}=pairedMask;
    const maskFile=`${name}-motion-${String(index).padStart(2,'0')}.mask.png`;await writeFile(path.join(output,maskFile),maskPng);
    const file=`${name}-motion-${String(index).padStart(2,'0')}.native.png`;await writeFile(path.join(output,file),png);
    await writeFile(path.join(output,`${name}-motion-${String(index).padStart(2,'0')}.pair.json`),JSON.stringify({phase,camera,visibleObjectMask,file,maskFile},null,2));
    validateMotionPair(pairedMask,png,camera);
    const glyph=await glyphDetail(page,png,visibleObjectMask);
    const glyphFile=`${name}-motion-${String(index).padStart(2,'0')}.glyph3.png`;await writeFile(path.join(output,glyphFile),glyph.png);
    assert.ok(camera&&Number.isFinite(camera.t)&&camera.eye.length===3&&camera.eye.every(Number.isFinite));
    for(const key of ['filterMode','quality'])assert.ok(camera[key]===0||camera[key]===1,`Missing/invalid actual GPU ${key}`);
    const colors=await worldColors(page,png);assert.ok(colors>=8,'Motion native world blank');
    frames.push({file,maskFile,glyphFile,visibleObjectMask,glyphDetail:glyph.metadata,phase,capturedMs:performance.now()-start,camera,nativeWorldColors:colors,sha256:createHash('sha256').update(png).digest('hex')});
  }
  const x=viewport.width*.38,y=viewport.height*.46;
  try{
    await capture('before');await input.move(x,y);await input.down();down=true;
    for(let i=1;i<=4;i++){await input.move(x+i*4,y+i);await capture('drag-out');}
    if(cancelFirst)await input.cancel();else await input.up();down=false;
    await capture(cancelFirst?'cancel':'release');await capture(cancelFirst?'after-cancel':'release');
    await input.down();down=true;for(let i=3;i>=0;i--){await input.move(x+i*4,y+i);await capture('drag-back');}
    await input.up();down=false;await capture('settle');await capture('settle');
    events=await page.evaluate(()=>window.__forgeMotionInput.events);
  }finally{
    try{if(down)await input.up();}finally{await page.evaluate(()=>window.__forgeMotionInput.restore());}
  }
  validateMotionEvents(events,pointerType,cancelFirst);
  const recoveryDisplacement=Math.hypot(...frames[10].camera.eye.map((v,i)=>v-frames[6].camera.eye[i]));
  assert.ok(recoveryDisplacement>.01,'Second drag did not move actual GPU camera');
  for(let i=1;i<frames.length;i++){
    assert.ok(frames[i].camera.serial>frames[i-1].camera.serial,'Motion reused a source draw');
    assert.ok(frames[i].camera.t>frames[i-1].camera.t,'Motion froze the game clock');
  }
  const eye=frames[0].camera.eye,maxEyeDisplacement=Math.max(...frames.map(f=>Math.hypot(...f.camera.eye.map((v,i)=>v-eye[i]))));
  assert.ok(maxEyeDisplacement>.01,'Trusted drag did not move the actual GPU camera');
  assert.ok(new Set(frames.map(frame=>frame.sha256)).size>=4,'Motion PNG sequence frozen');
  const after=await page.evaluate(()=>window.Forge.state());
  for(const key of ['entity','properties','variant','mode','seed','cells','parts','target','dist'])assert.deepEqual(after[key],before[key],`Motion changed creation ${key}`);
  const endMask=await mask('end'),lastNative=await captureFrame(page);
  const detail=await glyphDetail(page,lastNative,endMask);await writeFile(path.join(output,`${name}-motion-end.glyph3.png`),detail.png);
  const renderPaths=Object.fromEntries([0,1].map(mode=>[mode===1?'filtered':'direct',frames.filter(f=>f.camera.filterMode===mode).length]));
  const qualitySamples=Object.fromEntries([0,1].map(quality=>[quality,frames.filter(f=>f.camera.quality===quality).length]));
  const report={frames,events,maxEyeDisplacement,startMask,endMask,renderPaths,qualitySamples,
    sampledFrameVisibilityGate:'PASS',sameCallbackPairing:true,instrumentedMasksAffectTiming:true,glyphContinuityGate:'UNVERIFIED',bothRenderPathsObserved:renderPaths.filtered>0&&renderPaths.direct>0,hooksRestored:true,
    input:pointerType==='touch'?'Chromium protocol trusted touch drag; not a physical phone':'Playwright trusted mouse drag; not a physical touch drag',
    touchDragGate:pointerType==='touch'?'PASS_CHROMIUM_PROTOCOL':'UNVERIFIED',
    cancelFirst,recoveryDisplacement,cancelRecoveryGate:cancelFirst?'PASS_CHROMIUM_PROTOCOL':'NOT_REQUESTED',
    physicalPhoneGate:'UNVERIFIED',requiresVisualReview:true};
  await writeFile(path.join(output,`${name}-motion.json`),JSON.stringify(report,null,2));
  report.viewer=await writeMotionViewer(page,{name,output,viewport,frames,pointerType});
  await writeFile(path.join(output,`${name}-motion.json`),JSON.stringify(report,null,2));
  return report;
}
async function writeMotionViewer(page,{name,output,viewport,frames,pointerType='mouse'}){
  const html=`<!doctype html><meta charset="utf-8"><title>Native motion samples</title>
<style>body{background:#17201f;color:#ddd;font:16px system-ui}img{display:block;width:min(100%,${viewport.width}px);height:min(75vh,${viewport.height}px);object-fit:contain;image-rendering:pixelated}</style>
<p>Sampled native GPU frames · ${pointerType} input · requires visual review · not presented FPS</p>
<button id="play">Play</button><button id="next">Next</button><output></output><img>
<script>(()=>{'use strict';const frames=${JSON.stringify(frames)},img=document.querySelector('img'),out=document.querySelector('output'),next=document.querySelector('#next'),play=document.querySelector('#play');let i=0,timer;
function show(){img.src=frames[i].file;out.textContent=(i+1)+' / '+frames.length+' · '+frames[i].phase+' · '+(frames[i].camera.filterMode===1?'filtered':'direct')+' · quality '+frames[i].camera.quality;}
next.onclick=()=>{i=(i+1)%frames.length;show()};play.onclick=()=>{if(timer){clearInterval(timer);timer=null;play.textContent='Play'}else{timer=setInterval(()=>next.click(),250);play.textContent='Pause'}};show();})();</script>`;
  const viewerFile=path.resolve(output,`${name}-motion.html`);await writeFile(viewerFile,html);
  const viewerContext=await page.context().browser().newContext({viewport});
  try{const viewer=await viewerContext.newPage();await viewer.goto(pathToFileURL(viewerFile).href);await viewer.locator('img').evaluate(image=>image.decode());
    const before=await viewer.locator('img').boundingBox();
    assert.match(await viewer.locator('output').textContent(),/^1 \/ 13/);await viewer.locator('#next').click();
    await viewer.locator('img').evaluate(image=>image.decode());
    assert.match(await viewer.locator('output').textContent(),/^2 \/ 13/);assert.equal(await viewer.locator('img').evaluate(image=>image.naturalWidth>0),true);
    for(let i=0;i<3;i++)await viewer.locator('#next').click();
    await viewer.locator('img').evaluate(image=>image.decode());const after=await viewer.locator('img').boundingBox();
    assert.deepEqual([after.width,after.height],[before.width,before.height],'Viewer must not shrink when adaptive framebuffer size changes');
  }finally{await viewerContext.close();await page.bringToFront();}
  return {file:path.basename(viewerFile),fixedCSSBox:true,controlsVerified:true};
}
function validateMotionPair(mask,png,camera){
  assert.ok(mask.areaFraction>=.15,'Motion sampled object below15%');assert.equal(mask.edgePixels,0,'Motion sampled object clips frame');
  assert.equal(png.readUInt32BE(16),mask.width,'Motion native/mask width differs');
  assert.equal(png.readUInt32BE(20),mask.height,'Motion native/mask height differs');
  assert.deepEqual(camera.viewport,mask.sourceView.viewport,'Motion native/mask viewport differs');
  for(const key of ['eye','fw','rt','up','lens','t','filterMode','quality'])
    assert.deepEqual(camera[key],mask.sourceView[key],`Motion native/mask source ${key} differs`);
}
function validateMotionEvents(events,pointerType,cancelFirst=false){
  assert.ok(events.length>0&&events.every(e=>e.trusted),'Motion must use trusted browser input');
  assert.ok(events.every(e=>e.pointerType===pointerType),'Motion pointer type differs from requested input');
  assert.equal(events.filter(e=>e.type==='pointerdown').length,2);
  assert.equal(events.filter(e=>e.type==='pointerup').length,cancelFirst?1:2);
  assert.equal(events.filter(e=>e.type==='pointercancel').length,cancelFirst?1:0);
  let active=false;const terminals=[];
  for(const event of events){
    if(event.type==='pointerdown'){assert.equal(active,false,'Overlapping motion contacts');active=true;}
    else if(event.type==='pointerup'||event.type==='pointercancel'){
      assert.equal(active,true,'Motion terminal without active contact');active=false;terminals.push(event.type);
    }else if(event.type==='pointermove'&&event.buttons===1)assert.equal(active,true,'Pressed move after terminal');
  }
  assert.equal(active,false,'Motion contact left active');
  assert.deepEqual(terminals,[cancelFirst?'pointercancel':'pointerup','pointerup'],'Motion terminal order differs');
  assert.ok(events.filter(e=>e.type==='pointermove'&&e.buttons===1).length>=8,'Motion has insufficient pressed moves');
}
module.exports={recordForgeMotion,writeMotionViewer,validateMotionPair,validateMotionEvents};
