const assert = require('node:assert/strict');
const {readFile, mkdir, writeFile} = require('node:fs/promises');
const {createServer} = require('node:http');
const path = require('node:path');
const {chromium, webkit} = require(process.env.FORGE_PLAYWRIGHT || 'playwright');
const root = path.resolve(__dirname, '../..');
const {sampleRenderedFrames} = require('./frame-sample.cjs');
const {captureVisibleForgeMask} = require('./visible-mask.cjs');
const {glyphDetail} = require('./glyph-detail.cjs');
const {installResourceProbe} = require('./resource-probe.cjs');
const {createHeapProbe,summarizeHeapSamples} = require('./heap-probe.cjs');
const {recordForgeMotion} = require('./motion-replay.cjs');
const {chromiumTouchInput}=require('./touch-input.cjs');
const {tracePresentation}=require('./presentation-trace.cjs');
const {installSourceDrawProbe}=require('./source-draw-probe.cjs');
const {resizePresentation}=require('./resize-presentation.cjs');

async function completedFrame(page,withCamera=false) {
  await page.evaluate(withCamera => {
    const original = window.requestAnimationFrame;
    const descriptor=Object.getOwnPropertyDescriptor(window,'requestAnimationFrame');
    const state = {url:null,error:null,camera:null};
    const wrapper = callback => original.call(window, time => {
      const before=withCamera?window.__forgeMotionInput?.serial:null;
      state.active=true;
      try{callback(time);}finally{state.active=false;}
      if (state.url || state.error) return;
      if(withCamera&&window.__forgeMotionInput?.serial===before)return;
      try {
        const canvas = document.querySelector('#c'), gl = canvas.getContext('webgl2');
        if(gl.isContextLost() || gl.getParameter(gl.FRAMEBUFFER_BINDING) !== null) throw Error('No completed on-screen frame');
        gl.finish();state.url=canvas.toDataURL('image/png');
        window.__forgeSourceDraw?.recordNative();
        if(withCamera){if(!window.__forgeMotionInput?.camera)throw Error('Missing source camera');state.camera=window.__forgeMotionInput.camera;}
      } catch(error) {state.error=error.message;}
    });
    window.requestAnimationFrame=wrapper;
    window.__voxelFrameCapture={state,restore(){
      if(window.requestAnimationFrame !== wrapper) throw Error('Frame capture ownership changed');
      if(descriptor)Object.defineProperty(window,'requestAnimationFrame',descriptor);else delete window.requestAnimationFrame;
      if(window.requestAnimationFrame!==original||Object.hasOwn(window,'requestAnimationFrame')!==Boolean(descriptor))throw Error('Frame capture descriptor restoration failed');
      delete window.__voxelFrameCapture;
    }};
  },withCamera);
  let state;
  try {
    await page.waitForFunction(() => window.__voxelFrameCapture.state.url || window.__voxelFrameCapture.state.error,null,{polling:100,timeout:15000});
    state=await page.evaluate(() => window.__voxelFrameCapture.state);
  } finally {await page.evaluate(() => window.__voxelFrameCapture.restore());}
  assert.equal(state.error,null);
  const png=Buffer.from(state.url.split(',')[1],'base64');
  return withCamera?{png,camera:state.camera}:png;
}

async function worldColors(page,png) {
  return page.evaluate(async data => {
    const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const context=canvas.getContext('2d');context.drawImage(image,0,0);
    // Diagnostic PNG inspection only; this canvas never renders the game.
    const x=Math.round(image.width*20/390),y=Math.round(image.height*180/844);
    const pixels=context.getImageData(x,y,Math.round(image.width*350/390),Math.round(image.height*540/844)).data;
    const colors=new Set();for(let i=0;i<pixels.length;i+=16)colors.add((pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4));
    return colors.size;
  },png.toString('base64'));
}

async function resizeResourceProfile(page,viewport,name,output){
  const memory=await createHeapProbe(page,name,{collectBeforeSnapshot:process.env.FORGE_RETAINED_HEAP==='1'});let result;
  try{result=await resizeResources(page,viewport,name,output,memory);}finally{await memory.close();}
  result.memory.probeClosed=true;result.memory.cdpSessionDetached=memory.supported;return result;
}
async function resizeResources(page,viewport,name,output,memory){
  // The API exposes an initial seed before its scheduled first creation starts.
  // Profile an actual completed object, not that pre-creation boot interval.
  await page.waitForFunction(()=>window.Forge.state().entity&&window.Forge.state().cells>0&&!window.Forge.busy(),null,{timeout:90000});
  const durationMs=180000,rounds=6,start=performance.now();
  const snapshot=()=>page.evaluate(()=>window.__forgeResources.snapshot());
  const baseline=await snapshot(),initial=await page.evaluate(()=>window.Forge.state()),samples=[];
  const baselineMemory=await memory.snapshot();
  assert.equal(baseline.length,1,'Profile must observe the actual single world WebGL2 context');
  for(let i=0;i<rounds;i++){
    const to=i%2===0?{width:viewport.height,height:viewport.width}:viewport;
    await page.setViewportSize(to);
    await page.waitForTimeout(Math.max(0,start+durationMs*(i+1)/rounds-performance.now()));
    const memorySample=await memory.snapshot();
    const native=await completedFrame(page),colors=await worldColors(page,native);
    assert.ok(colors>=8,'Resize profile world blank');
    if(i===0||i===rounds-1)await writeFile(path.join(output,`${name}-resource-${i}.native.png`),native);
    const current=await snapshot();assert.equal(current.length,baseline.length,'Unexpected additional WebGL world context');
    const state=await page.evaluate(()=>window.Forge.state());
    for(const key of ['entity','properties','variant','mode','seed','cells','parts'])assert.deepEqual(state[key],initial[key],`Resource profile changed ${key}`);
    for(let c=0;c<current.length;c++){
      assert.equal(current[c].failedCreations,0,'WebGL resource allocation failed');
      for(const [kind,before] of Object.entries(baseline[c].kinds))
        assert.equal(current[c].kinds[kind].live,before.live,`Undeleted ${kind} handles changed after resize ${i}`);
    }
    samples.push({viewport:to,elapsedMs:performance.now()-start,resources:current,nativeWorldColors:colors,memory:memorySample});
    console.log(JSON.stringify({browser:name,resourceRound:i+1,elapsedMs:Math.round(performance.now()-start),
      textures:current[0].kinds.Texture.live,framebuffers:current[0].kinds.Framebuffer.live}));
  }
  const last=samples.at(-1).resources[0],first=baseline[0];
  const texturesCreated=last.kinds.Texture.created-first.kinds.Texture.created,
    framebuffersCreated=last.kinds.Framebuffer.created-first.kinds.Framebuffer.created;
  assert.ok(texturesCreated>0&&framebuffersCreated>0,'Resize target replacements were not exercised');
  assert.ok(performance.now()-start>=durationMs,'Three-minute profile incomplete');
  return {durationMs:performance.now()-start,rotations:rounds,baseline,samples,texturesCreated,framebuffersCreated,
    memory:{baseline:baselineMemory,summary:summarizeHeapSamples(baselineMemory,samples.map(sample=>sample.memory))},
    logicalHandleGate:'PASS',driverMemoryGate:'UNVERIFIED',jsHeapGate:'UNVERIFIED',physicalPhoneGate:'UNVERIFIED'};
}

async function main() {
  const viewport={'390x844':{width:390,height:844},'844x390':{width:844,height:390}}[process.env.FORGE_VIEWPORT||'390x844'];
  assert.ok(viewport,'FORGE_VIEWPORT must be 390x844 or 844x390');
  if(process.env.FORGE_REQUIRE_OBJECT_AREA==='1')assert.equal(process.env.FORGE_VISIBLE_MASK,'1','area gate requires a real GPU mask');
  if(process.env.FORGE_GLYPH_DETAILS==='1')assert.equal(process.env.FORGE_VISIBLE_MASK,'1','glyph detail crop requires the actual object mask');
  if(process.env.FORGE_ROTATE==='1')assert.equal(process.env.FORGE_VISIBLE_MASK,'1','rotation requires the actual object mask');
  const server = createServer(async (req, res) => {
    const relative = decodeURIComponent(req.url.split('?')[0]);
    const filename = path.resolve(root, '.' + relative);
    if (!filename.startsWith(root + path.sep)) return res.writeHead(403).end();
    try {
      const body = await readFile(filename.endsWith(path.sep) ? filename + 'index.html' : filename);
      const mime = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json'};
      res.writeHead(200, {'Content-Type':mime[path.extname(filename)] || 'application/octet-stream'}).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const output = process.env.FORGE_SCREENSHOTS || path.resolve(root, '../forge-voxel-captures');
  await mkdir(output, {recursive:true});
  try {
    for (const name of (process.env.FORGE_BROWSERS || 'chromium,webkit').split(',')) {
      const browser = await ({chromium,webkit}[name]).launch({headless:true,
        ...(name === 'chromium' && process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {})});
      let page;
      try {
        page = await browser.newPage({viewport,deviceScaleFactor:1,isMobile:true,hasTouch:true});
        if(process.env.FORGE_RESIZE_PROFILE==='1')await page.addInitScript(installResourceProbe);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
        page.on('response', response => { if(response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
        await page.addInitScript(() => {
          for (const key of ['t','P','g','W','H']) globalThis[key] = 'occupied-' + key;
        });
        if(process.env.FORGE_INITIAL_SEED){
          const seed=Number(process.env.FORGE_INITIAL_SEED);
          assert.ok(Number.isInteger(seed)&&seed>0&&seed<100000&&seed%2===1);
          const source=await readFile(path.join(__dirname,'index.html'),'utf8');
          assert.equal(source.split('Date.now()').length,2,'Pinned runtime must use Date.now only for its initial seed');
          await page.addInitScript(seed=>{
            const original=Date.now;Date.now=()=>seed;
            window.__forgeSeedClockRestore=()=>{Date.now=original;delete window.__forgeSeedClockRestore;};
          },seed);
        }
        await page.goto(`http://127.0.0.1:${server.address().port}/ascii-forge/voxel/index.html`);
        if(process.env.FORGE_INITIAL_SEED)await page.waitForFunction(()=>window.Forge);
        await page.evaluate(()=>window.__forgeSeedClockRestore?.());
        // Реальный ввод через меню ☰: собор, дракон, лес и второй вариант той же фразы (БЕЗ ПОВТОРОВ).
        await page.waitForFunction(() => window.Forge && !window.Forge.busy() && window.Forge.state().seed, null, {timeout:90000});
        if(process.env.FORGE_EARLY_MOTION==='1'){
          // Observe natural startup quality before the full matrix changes timing.
          // Keep the ordinary late motion and every existing scene check below.
          await page.waitForFunction(()=>window.Forge.state().entity&&window.Forge.state().cells>0&&!window.Forge.busy(),null,{timeout:90000});
          await recordForgeMotion(page,{name:name+'-early',output,captureFrame:completedFrame,worldColors});
        }
        if(process.argv.includes('--resize-presentation-only')){const report=await resizePresentation(page,{name,output,viewport,worldColors});assert.deepEqual(errors,[]);console.log(JSON.stringify({browser:name,...report}));continue;}
        const resources=process.env.FORGE_RESIZE_PROFILE==='1'?await resizeResourceProfile(page,viewport,name,output):null;
        if(resources)await writeFile(path.join(output,`${name}-resources.json`),JSON.stringify(resources,null,2));
        const profiler=process.env.FORGE_CPU_PROFILE==='1'&&name==='chromium'?await page.context().newCDPSession(page):null;
        if(profiler){await profiler.send('Profiler.enable');await profiler.send('Profiler.setSamplingInterval',{interval:1000});await profiler.send('Profiler.start');}
        const reports = [], seen = new Map();let lastCathedralSeed=null;
        for (const [variant, phrase] of ['построили готический собор','прилетел огненный дракон','вырос лес','построили готический собор'].entries()) {
          await page.locator('#forgeMenu').click();
          await page.locator('#forgePhrase').fill('');
          await page.locator('#forgePhrase').pressSequentially(phrase);
          assert.equal(await page.locator('#forgePhrase').inputValue(),phrase,'real typing must preserve spaces and letters');
          const frameSample = await sampleRenderedFrames(page,1500,async()=>{
            await page.getByRole('button', {name:'Создать',exact:true}).click();
            assert.equal(await page.locator('#forgePanel').isHidden(), true, 'меню закрывается после создания');
            await page.waitForFunction(() => !window.Forge.busy(), null, {timeout:90000});
          });
          if(profiler&&variant===0){
            const {profile}=await profiler.send('Profiler.stop');
            await writeFile(path.join(output,`${name}-creation.cpuprofile`),JSON.stringify(profile));
            await profiler.detach();
          }
          const report = {phrase, ...(await page.evaluate(() => window.Forge.state()))};
          report.testEnvironment={platform:process.platform,playwrightVersion:require((process.env.FORGE_PLAYWRIGHT||'playwright')+'/package.json').version,browserVersion:browser.version()};
          report.frameSample = frameSample;
          if(process.env.FORGE_VISIBLE_MASK==='1'){
            const entity=phrase.includes('дракон')?'dragon':phrase.includes('лес')?'forest':'city';
            const creation={entity:report.entity||entity,properties:report.properties||(entity==='dragon'?['fire']:[]),
              action:entity==='dragon'?'fly':'build',seed:report.seed,variant:report.variant};
            const depthStorageHint=name==='webkit'?'depth24':'depth24-stencil8';
            if(variant===0){
              const empty=await captureVisibleForgeMask(page,creation,{emptyOwnership:true,depthStorageHint});
              assert.equal(empty.visiblePixels,0,'empty ownership must reject the colored world');
              const hidden=await captureVisibleForgeMask(page,creation,{occlusionControl:true,depthStorageHint});
              assert.equal(hidden.visiblePixels,0,'depth occlusion control must reject the owned object');
              report.maskNegativeControls={emptyPixels:empty.visiblePixels,occludedPixels:hidden.visiblePixels};
            }
            const mask=await captureVisibleForgeMask(page,creation,{depthStorageHint}),{png,...metrics}=mask;
            await writeFile(path.join(output,`${name}-scene-${variant}.mask.png`),png);
            const required=process.env.FORGE_REQUIRE_OBJECT_AREA==='1';
            report.visibleObjectMask={...metrics,minimumFraction:.15,meetsMinimum:metrics.areaFraction>=.15,diagnosticOnly:!required};
            assert.ok(metrics.visiblePixels>0,'actual creation must have visible pixels');
            if(required){assert.ok(metrics.areaFraction>=.15,`actual visible object below15%: ${JSON.stringify(report.visibleObjectMask)}`);assert.equal(metrics.edgePixels,0,'object mask touches a frame edge');}
          }
          assert.ok(frameSample.maxDraws <= 150, `Draw budget exceeded: ${JSON.stringify(frameSample)}`);
          assert.ok(frameSample.maxTriangles <= 150000, `Triangle budget exceeded: ${JSON.stringify(frameSample)}`);
          assert.equal(frameSample.unknownUploads,0,'Unsupported upload signature must not silently pass');
          assert.ok(frameSample.maxBufferUploadBytes<=64000,`Geometry upload budget exceeded: ${JSON.stringify(frameSample)}`);
          assert.ok(frameSample.maxTextureUploadBytes<=128000,`Texture upload budget exceeded: ${JSON.stringify(frameSample)}`);
          if(phrase.includes('собор')){
            assert.equal(report.entity,'city');assert.equal(report.variant,'cathedral');
            assert.deepEqual(report.parts,['cathedral-foundation','cathedral-nave','cathedral-crown']);
            assert.ok(report.cells>500,'UI must build the actual stamp volume');
            if(lastCathedralSeed!==null)assert.notEqual(report.seed%3,lastCathedralSeed%3,'repeat cathedral must change a geometry variant, not only seed');
            lastCathedralSeed=report.seed;
          }
          assert.equal(await page.locator('#error').isVisible(), false);
          assert.deepEqual(await page.evaluate(() => ['t','P','g','W','H'].map(k => globalThis[k])), ['t','P','g','W','H'].map(k => 'occupied-' + k));
          const visibleText = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.offsetParent && !e.children.length && e.textContent.trim() && !e.closest('#forgePanel') && !e.closest('#controls') && e.id !== 'forgeMenu').length);
          assert.equal(visibleText, 0, 'ЧИСТЫЙ ЭКРАН: на игровом экране нет текста');
          if(process.env.FORGE_PRESENTATION_TRACE==='1')await installSourceDrawProbe(page);
          const native=await completedFrame(page);
          await writeFile(path.join(output,`${name}-scene-${variant}.native.png`),native);
          if(process.env.FORGE_GLYPH_DETAILS==='1'){
            const {png,metadata}=await glyphDetail(page,native,report.visibleObjectMask);
            await writeFile(path.join(output,`${name}-scene-${variant}.glyph3.png`),png);
            report.glyphDetail=metadata;
          }
          const screenshot=await page.screenshot({path:path.join(output, `${name}-scene-${variant}.png`)});
          report.pageWorldColors=await worldColors(page,screenshot);
          report.nativeWorldColors=await worldColors(page,native);
          if(process.env.FORGE_PRESENTATION_TRACE==='1'||report.nativeWorldColors<8||report.pageWorldColors<8){
            report.presentation=await tracePresentation(page,{output,label:`${name}-scene-${variant}`,
              primary:{native,page:screenshot},nativeColors:report.nativeWorldColors,pageColors:report.pageWorldColors,
              captureFrame:completedFrame,worldColors});
          }
          assert.ok(report.nativeWorldColors>=8,`Native world blank: ${JSON.stringify(report)}`);
          assert.ok(report.pageWorldColors>=8,`Page world blank: ${JSON.stringify(report)}`);
          if(report.presentation)assert.ok(report.presentation.records.every(r=>Object.values(r.colors).every(n=>n>=8)),`Presentation follow-up world blank: ${JSON.stringify(report.presentation)}`);
          if (seen.has(phrase)) assert.notEqual(seen.get(phrase), report.seed, 'та же фраза — другой seed и другая сборка');
          seen.set(phrase, report.seed);
          reports.push(report);
        }
        const motion=process.env.FORGE_MOTION==='1'?await recordForgeMotion(page,{name,output,captureFrame:completedFrame,worldColors}):null;
        let touchMotion=null;
        if(process.env.FORGE_TOUCH_MOTION==='1'){
          if(name==='chromium'){
            const input=await chromiumTouchInput(page);
            try{touchMotion=await recordForgeMotion(page,{name:name+'-touch',output,captureFrame:completedFrame,worldColors,input,pointerType:'touch'});}
            finally{await input.close();}
            touchMotion.transportReleased=true;
            const interrupted=await chromiumTouchInput(page);
            try{touchMotion.cancelRecovery=await recordForgeMotion(page,{name:name+'-touch-cancel',output,captureFrame:completedFrame,worldColors,input:interrupted,pointerType:'touch',cancelFirst:true});}
            finally{await interrupted.close();}
            touchMotion.cancelRecovery.transportReleased=true;
          }else{touchMotion={touchDragGate:'UNVERIFIED',reason:'No Chromium CDP touch transport for this engine',physicalPhoneGate:'UNVERIFIED'};
            await writeFile(path.join(output,name+'-touch-unsupported.json'),JSON.stringify(touchMotion,null,2));}
        }
        let rotation=null;
        if(process.env.FORGE_ROTATE==='1'){
          const before=await page.evaluate(()=>window.Forge.state()),to={width:viewport.height,height:viewport.width};
          // Arm before resizing: the first eligible GPU pass at the new viewport
          // is measured, without waiting for camera easing to hide clipping.
          const mask=await captureVisibleForgeMask(page,{entity:before.entity,properties:before.properties,
            action:'build',seed:before.seed,variant:before.variant},{depthStorageHint:name==='webkit'?'depth24':'depth24-stencil8',
            waitForViewport:to,onInstalled:()=>page.setViewportSize(to)});
          const {png,...metrics}=mask;
          await writeFile(path.join(output,`${name}-rotation.mask.png`),png);
          assert.ok(metrics.areaFraction>=.15,`Rotation object below15%: ${JSON.stringify(metrics)}`);
          assert.equal(metrics.edgePixels,0,`Rotation clips the object: ${JSON.stringify(metrics)}`);
          const after=await page.evaluate(()=>window.Forge.state());
          for(const key of ['entity','properties','variant','mode','seed','cells','parts'])assert.deepEqual(after[key],before[key],`Rotation changed ${key}`);
          const native=await completedFrame(page);await writeFile(path.join(output,`${name}-rotation.native.png`),native);
          const colors=await worldColors(page,native);assert.ok(colors>=8,'Rotation native world blank');
          rotation={from:viewport,to,seed:after.seed,cells:after.cells,visibleObjectMask:metrics,nativeWorldColors:colors};
          if(process.env.FORGE_GLYPH_DETAILS==='1'){
            const detail=await glyphDetail(page,native,metrics);await writeFile(path.join(output,`${name}-rotation.glyph3.png`),detail.png);
            rotation.glyphDetail=detail.metadata;
          }
        }
        assert.equal(errors.length, 0, errors.join('\n'));
        await page.evaluate(()=>window.__forgeResources?.restore());
        if(resources)resources.hooksRestored=true;
        await writeFile(path.join(output, `${name}-report.json`), JSON.stringify({viewport,reports,rotation,motion,touchMotion,resources,errors},null,2));
        console.log(JSON.stringify({browser:name,viewport,variants:reports,rotation,errors}));
      } finally {try{if(page)await page.evaluate(()=>window.__forgeResources?.restore());}finally{await browser.close();}}
    }
  } finally { await new Promise(resolve => server.close(resolve)); }
}
main().catch(error => {console.error(error);process.exitCode=1;});
