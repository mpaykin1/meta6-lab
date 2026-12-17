// QA only: trusted browser mouse input, native GPU PNGs and actual camera uniforms.
const assert=require('node:assert/strict'),{writeFile}=require('node:fs/promises');
const path=require('node:path'),{pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const {captureVisibleForgeMask}=require('./visible-mask.cjs');
const {glyphDetail}=require('./glyph-detail.cjs');
async function recordForgeMotion(page,{name,output,captureFrame,worldColors,input=page.mouse,pointerType='mouse',cancelFirst=false}){
  const before=await page.evaluate(()=>window.Forge.state()),viewport=page.viewportSize();
  const creation={entity:before.entity,properties:before.properties,action:'build',seed:before.seed,variant:before.variant};
  const mask=async stage=>{
    const result=await captureVisibleForgeMask(page,creation,{depthStorageHint:name.startsWith('webkit')?'depth24':'depth24-stencil8'});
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
    const pairedMask=await captureVisibleForgeMask(page,creation,{depthStorageHint:name.startsWith('webkit')?'depth24':'depth24-stencil8',nativeFrameOnly:true,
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
  const report={viewport,frames,events,maxEyeDisplacement,startMask,endMask,renderPaths,qualitySamples,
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
  assert.equal(frames.length,13,'Expected13 sampled motion frames');
  assert.ok(['mouse','touch'].includes(pointerType),'Unsupported recorded pointer type');
  const embedded=value=>JSON.stringify(value).replace(/</g,'\\u003c');
  const sourceLabel=frames[0].file.replace(/-motion-.*$/,'');
  const delays=motionReplayDelays(frames),samples=frames.map(f=>{
    assert.ok(f.file&&f.maskFile&&f.glyphFile,'Missing paired motion images');
    return {file:f.file,maskFile:f.maskFile,glyphFile:f.glyphFile,phase:f.phase,capturedMs:f.capturedMs,
      filterMode:f.camera.filterMode,quality:f.camera.quality};
  });
  const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Native motion samples</title>
<style>body{background:#17201f;color:#ddd;font:16px system-ui}.panels{display:flex;flex-wrap:wrap;gap:12px}section{width:min(100%,${viewport.width}px);min-width:0}img{display:block;image-rendering:pixelated}#native,#mask{width:100%;height:min(75vh,${viewport.height}px);object-fit:contain}.crop{height:min(75vh,${viewport.height}px);overflow:auto}#glyph{width:auto;height:auto;max-width:none;max-height:none}h2{font-size:16px}</style>
<p>Capture <span id="capture-source"></span> · recorded ${pointerType} input · instrumented sample intervals · requires visual review · not game FPS</p>
<button id="play" disabled>Play</button><button id="next" disabled>Next</button><output></output>
<div class="panels"><section><h2>Native</h2><img id="native"></section><section><h2>Ownership mask</h2><img id="mask"></section><section><h2>Native glyph crop ×3 · PNG pixels unscaled</h2><div class="crop"><img id="glyph"></div></section></div>
<script>(()=>{'use strict';document.querySelector('#capture-source').textContent=${embedded(sourceLabel)};const frames=${embedded(samples)},delays=${embedded(delays)},native=document.querySelector('#native'),mask=document.querySelector('#mask'),glyph=document.querySelector('#glyph'),out=document.querySelector('output'),next=document.querySelector('#next'),play=document.querySelector('#play');let i=0,timer=null,playing=false;
function show(){const f=frames[i];native.src=f.file;mask.src=f.maskFile;glyph.src=f.glyphFile;out.dataset.index=String(i);out.textContent=(i+1)+' / '+frames.length+' · '+f.phase+' · '+(f.filterMode===1?'filtered':'direct')+' · quality '+f.quality+' · sample '+f.capturedMs.toFixed(1)+' ms';}
function stop(){clearTimeout(timer);timer=null;playing=false;play.textContent='Play';delete out.dataset.nextDelay;}
function schedule(){if(i>=frames.length-1){stop();return;}out.dataset.nextDelay=String(delays[i]);timer=setTimeout(()=>{i++;show();schedule();},delays[i]);}
next.onclick=()=>{stop();i=(i+1)%frames.length;show();};play.onclick=()=>{if(playing){stop();return;}if(i>=frames.length-1){i=0;show();}playing=true;play.textContent='Pause';schedule();};
Promise.all(frames.flatMap(f=>[f.file,f.maskFile,f.glyphFile].map(file=>{const image=new Image();image.src=file;return image.decode();}))).then(()=>{show();play.disabled=next.disabled=false;document.body.dataset.ready='true';}).catch(error=>{out.textContent='Cannot load paired images: '+error.message;document.body.dataset.error=error.message;});})();</script>`;
  const viewerFile=path.resolve(output,`${name}-motion.html`);await writeFile(viewerFile,html);
  const viewerContext=await page.context().browser().newContext({viewport});
  try{const viewer=await viewerContext.newPage();await viewer.goto(pathToFileURL(viewerFile).href);
    await viewer.waitForFunction(()=>document.body.dataset.ready||document.body.dataset.error);
    assert.equal(await viewer.evaluate(()=>document.body.dataset.error),undefined,'Viewer paired image load failed');
    assert.equal(await viewer.locator('#capture-source').textContent(),sourceLabel);
    const image=viewer.locator('#native'),before=await image.boundingBox();
    assert.match(await viewer.locator('output').textContent(),/^1 \/ 13/);await viewer.locator('#next').click();
    await image.evaluate(image=>image.decode());
    assert.match(await viewer.locator('output').textContent(),/^2 \/ 13/);assert.equal(await image.evaluate(image=>image.naturalWidth>0),true);
    for(let i=0;i<3;i++)await viewer.locator('#next').click();
    await image.evaluate(image=>image.decode());const after=await image.boundingBox();
    assert.deepEqual([after.width,after.height],[before.width,before.height],'Viewer must not shrink when adaptive framebuffer size changes');
    const glyph=await viewer.locator('#glyph').evaluate(img=>({width:img.getBoundingClientRect().width,height:img.getBoundingClientRect().height,naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight}));
    assert.deepEqual([glyph.width,glyph.height],[glyph.naturalWidth,glyph.naturalHeight],'Native glyph PNG must not be fitted or rescaled');
    for(let i=5;i<frames.length-1;i++)await viewer.locator('#next').click();
    await viewer.locator('#play').click();assert.equal(Number(await viewer.locator('output').getAttribute('data-next-delay')),delays.at(-1));
    await viewer.waitForFunction(()=>document.querySelector('output').dataset.index==='12'&&document.querySelector('#play').textContent==='Play',null,{timeout:Math.ceil(delays.at(-1))+3000});
    for(const [id,key] of [['native','file'],['mask','maskFile'],['glyph','glyphFile']])assert.equal(await viewer.locator('#'+id).getAttribute('src'),frames.at(-1)[key]);
  }finally{await viewerContext.close();await page.bringToFront();}
  return {file:path.basename(viewerFile),fixedCSSBox:true,controlsVerified:true,pairedPanels:true,glyphPNGUnscaled:true,replayTiming:'recorded instrumented sample intervals',stopsAtEnd:true};
}
function motionReplayDelays(frames){
  assert.ok(frames.length>1);for(const f of frames)assert.ok(Number.isFinite(f.capturedMs)&&f.capturedMs>=0,'Invalid recorded sample time');
  return frames.slice(1).map((f,i)=>{const gap=f.capturedMs-frames[i].capturedMs;assert.ok(gap>0,'Non-increasing recorded sample time');return gap;});
}
function validateMotionPair(mask,png,camera){
  for(const source of [camera,mask.sourceView]){
    assert.ok(source,'Missing motion source');
    for(const key of ['eye','fw','rt','up'])assert.ok(Array.isArray(source[key])&&source[key].length===3&&source[key].every(Number.isFinite),'Invalid motion source '+key);
    assert.ok(Number.isFinite(source.t)&&Number.isFinite(source.lens)&&source.lens>0,'Invalid motion source time/lens');
    for(const key of ['filterMode','quality'])assert.ok(source[key]===0||source[key]===1,'Invalid motion source '+key);
    assert.ok(Array.isArray(source.viewport)&&source.viewport.length===4&&source.viewport.every(Number.isInteger)&&source.viewport[2]>0&&source.viewport[3]>0,'Invalid motion source viewport');
  }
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
module.exports={recordForgeMotion,writeMotionViewer,validateMotionPair,validateMotionEvents,motionReplayDelays};
