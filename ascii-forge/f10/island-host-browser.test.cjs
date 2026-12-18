const assert=require('node:assert/strict');
const {readFile,mkdir,writeFile}=require('node:fs/promises');
const {createHash}=require('node:crypto');
const {createServer}=require('node:http');
const path=require('node:path');
const {chromium,webkit}=require(process.env.F10_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'../..');
const {probeHostMesh}=require('./host-mesh-probe.cjs');
const {probeDryRoute}=require('./host-route.cjs');
const {browserBundle,phoneViewport}=require('./browser-bundle.cjs');

async function frame(page,{fragmentReject,finalContribution=false,triangleBlocked,voxelDepthWrite}={}){
  await page.evaluate(async({fragmentReject,finalContribution,triangleBlocked,voxelDepthWrite})=>{
    const {installHostFrameCapture}=await import('/ascii-forge/f10/host-frame-capture.mjs');
    const options=fragmentReject===undefined?{}:{beforeScene:()=>window.__f10Fragments.arm(fragmentReject)};
    if(triangleBlocked!==undefined)options.beforeScene=()=>window.__f10Triangles.arm(triangleBlocked);
    if(voxelDepthWrite!==undefined)options.beforeScene=()=>window.__f10VoxelDepth.arm(voxelDepthWrite);
    if(finalContribution)options.afterFrame=()=>{
      const host=window.__isle.forgeHost,mesh=window.__f10SceneProbe.layer.mesh,depth=mesh.material.depthFunc;
      const time=window.__isle.G.time,matrix=host.camera.matrixWorld.toArray(),projection=host.camera.projectionMatrix.toArray(),gl=host.renderer.getContext();
      if(typeof window.__realAscii?.captureView!=='function')throw Error('Original ASCII frame path unavailable');
      let hidden,recovery;
      try{mesh.material.depthFunc=host.THREE.NeverDepth;window.__realAscii.captureView(false);gl.finish();hidden=host.renderer.domElement.toDataURL('image/png');}
      finally{mesh.material.depthFunc=depth;}
      window.__realAscii.captureView(false);gl.finish();recovery=host.renderer.domElement.toDataURL('image/png');
      if(time!==window.__isle.G.time||!matrix.every((v,i)=>v===host.camera.matrixWorld.elements[i])||!projection.every((v,i)=>v===host.camera.projectionMatrix.elements[i]))throw Error('Counterfactual changed original clock/camera');
      return {hidden,recovery,time,renderPath:'original captureView(false) / Av(0)',extraSourceRenders:2};
    };
    window.__f10Capture=installHostFrameCapture(window,options);
  },{fragmentReject,finalContribution,triangleBlocked,voxelDepthWrite});
  let state;
  try{
    await page.waitForFunction(()=>window.__f10Capture.state.png||window.__f10Capture.state.error,null,{polling:100,timeout:90000});
    state=await page.evaluate(()=>window.__f10Capture.state);
  }finally{await page.evaluate(()=>{window.__f10Capture.restore();delete window.__f10Capture;});}
  assert.equal(state.error,null);const png=Buffer.from(state.png.split(',')[1],'base64');
  return finalContribution?{png,extra:state.extra}:png;
}
async function worldColors(page,png){
  return page.evaluate(async encoded=>{
    const image=new Image();image.src='data:image/png;base64,'+encoded;await image.decode();
    const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
    const context=c.getContext('2d');context.drawImage(image,0,0);
    // Diagnostic readback of the central world only, excluding the HUD edges.
    const data=context.getImageData(Math.floor(c.width*.15),Math.floor(c.height*.2),Math.floor(c.width*.7),Math.floor(c.height*.6)).data;
    const colors=new Set();for(let i=0;i<data.length;i+=16)colors.add((data[i]>>4)*256+(data[i+1]>>4)*16+(data[i+2]>>4));return colors.size;
  },png.toString('base64'));
}
async function main(){
  const viewport=phoneViewport(process.env.F10_VIEWPORT),bundle=browserBundle(process.env.F10_PLAYWRIGHT);
  assert.ok(process.env.F10_ISLAND_HTML,'F10_ISLAND_HTML must name the pinned accepted ASCII distribution');
  const {attachIslandForgeControls,acceptedIsland}=await import('./island-host.mjs');
  const {extractForgeRayShader}=await import('./ray-shader.mjs');
  const {extractForgeSurfaceModule}=await import('./surface-source.mjs');
  const surfaceModule=extractForgeSurfaceModule(await readFile(path.join(root,'ascii-forge/voxel/index.html'),'utf8'));
  const rayShader=extractForgeRayShader(await readFile(path.join(root,'ascii-forge/voxel/index.html'),'utf8'));
  const source=await readFile(process.env.F10_ISLAND_HTML),modified=attachIslandForgeControls(source);
  // Explicit diagnostic control, never used by the full CI integration gate.
  const baseline=process.argv.includes('--baseline-boot'),candidate=baseline?source:modified;
  const output=process.env.F10_SCREENSHOTS||path.resolve(root,'../f10-host-captures');await mkdir(output,{recursive:true});
  const server=createServer(async(req,res)=>{
    if(req.url==='/island')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(candidate);
    if(req.url==='/favicon.ico')return res.writeHead(204).end();
    if(req.url==='/forge-surfaces.mjs')return res.writeHead(200,{'Content-Type':'text/javascript'}).end(surfaceModule);
    if(req.url==='/forge-ray.json')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(rayShader));
    const filename=path.resolve(root,'.'+req.url.split('?')[0]);
    if(!filename.startsWith(root+path.sep))return res.writeHead(403).end();
    try{res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'}).end(await readFile(filename));}catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    for(const engine of (process.env.F10_BROWSERS||'chromium,webkit').split(',')){
      const browser=await ({chromium,webkit}[engine]).launch({headless:true,
        ...(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
      let page;const errors=[],external=[];
      const environment={...bundle,browserVersion:browser.version(),viewport,
        baselineBootOnly:baseline,servedBytes:candidate.length,servedSHA256:createHash('sha256').update(candidate).digest('hex'),
        chromiumExecutableOverride:engine==='chromium'&&Boolean(process.env.CHROMIUM_PATH)};
      await writeFile(path.join(output,engine+'-environment.json'),JSON.stringify(environment,null,2));
      try{
        page=await browser.newPage({viewport,deviceScaleFactor:1,isMobile:true,hasTouch:true});
        page.on('pageerror',e=>{errors.push(e.message);console.error(JSON.stringify({engine,pageError:e.message}));});
        page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(JSON.stringify({engine,consoleError:m.text().slice(0,1200)}));}});
        await page.route(/^https?:/,route=>{
          if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
          external.push(route.request().url());return route.abort();
        });
        await page.addInitScript(()=>{
          for(const key of ['t','P','g','W','H'])window[key]='occupied-'+key;
          const state={lost:false,error:null},lost=()=>state.lost=true,error=e=>state.error=e.message;
          document.addEventListener('webglcontextlost',lost,true);window.addEventListener('error',error);
          window.__f10Boot={state,restore(){document.removeEventListener('webglcontextlost',lost,true);window.removeEventListener('error',error);delete window.__f10Boot;}};
        });
        try{await page.goto(`http://127.0.0.1:${server.address().port}/island`,{waitUntil:'domcontentloaded',timeout:120000});}
        catch(error){console.error(JSON.stringify({engine,errors,external}));throw error;}
        try{
          await page.waitForFunction(baseline=>(baseline?window.__isle:window.__isle?.forgeHost)||window.__f10Boot.state.lost||window.__f10Boot.state.error,baseline,{polling:100,timeout:90000});
          assert.deepEqual(await page.evaluate(()=>window.__f10Boot.state),{lost:false,error:null},'Original host boot failed');
        }finally{await page.evaluate(()=>window.__f10Boot.restore());}
        if(baseline){assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
          const report={engine,environment,unchangedAccepted:true,baselineBootOnly:true,errors,external};
          await writeFile(path.join(output,engine+'-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));continue;}
        await page.locator('#btnStart').tap({timeout:90000});
        await page.getByRole('button',{name:'Пропустить заставку',exact:true}).tap({timeout:90000});
        // The original game enters play before its natural fade-in is complete.
        // Observe source readiness once, without changing time, fade or camera.
        await page.waitForFunction(()=>window.__isle.G.state==='play'&&window.__isle.G.fade===1,null,{timeout:90000});
        const before=await frame(page);await writeFile(path.join(output,engine+'-before.native.png'),before);
        const beforeColors=await worldColors(page,before);
        await writeFile(path.join(output,engine+'-before-observations.json'),JSON.stringify({engine,environment,worldColors:{before:beforeColors},errors,external},null,2));
        assert.ok(beforeColors>=8,engine+' original host world must remain visible: before='+beforeColors);
        const result=await page.evaluate(async()=>{
          const {forgeHost:host}=window.__isle,THREE=host.THREE,renderer=host.renderer,gl=renderer.getContext();
          const {build}=await import('/ascii-forge/voxel/parts.js');
          const {createForgeVolume}=await import('/ascii-forge/f10/volume.mjs');
          const {createForgeUploader}=await import('/ascii-forge/f10/upload.mjs');
          const {createForgeView}=await import('/ascii-forge/f10/view.mjs');
          const {createForgeSurfaces}=await import('/forge-surfaces.mjs');
          const check=(ok,message)=>{if(!ok)throw Error(message);};
          const shader=await fetch('/forge-ray.json').then(r=>r.json());
          const ownedShaders=[],program=gl.createProgram();
          let linkedUniforms;
          try{
            for(const [type,source] of [[gl.VERTEX_SHADER,shader.vertex],[gl.FRAGMENT_SHADER,shader.fragment]]){
              const handle=gl.createShader(type);ownedShaders.push(handle);
              gl.shaderSource(handle,'#version 300 es\n'+source);gl.compileShader(handle);
              check(gl.getShaderParameter(handle,gl.COMPILE_STATUS),'Forge source GLSL compile: '+gl.getShaderInfoLog(handle));
              gl.attachShader(program,handle);
            }
            gl.linkProgram(program);check(gl.getProgramParameter(program,gl.LINK_STATUS),'Forge source GLSL link: '+gl.getProgramInfoLog(program));
            linkedUniforms=[];
            for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++)linkedUniforms.push(gl.getActiveUniform(program,i).name);
            for(const name of ['cells','brickMask','coarseCells','lightProbes','glyphs','dims','f10ViewProjection','f10InverseProjection','f10CameraWorld','f10Viewport'])
              check(linkedUniforms.includes(name),'Missing source ray uniform '+name);
          }finally{
            for(const handle of ownedShaders){gl.detachShader(program,handle);gl.deleteShader(handle);}
            gl.deleteProgram(program);
          }
          check(!gl.isProgram(program)&&ownedShaders.every(handle=>!gl.isShader(handle)),'Source shader resources leaked');
          check(gl.getError()===gl.NO_ERROR,'Source ray compile generated GL error');
          check(THREE.REVISION==='160'&&host.scene===window.__isle.scene&&host.camera===window.__isle.camera,'Wrong original host bindings');
          check(host.composer.renderer===renderer,'Uploader is not using the original composer renderer');
          const count=renderer.info.memory.textures,zone={cx:48,cz:39,y0:20,w:26,d:28,h:43};
          const cells=build('city',[],'build',12,zone).cells;
          const volume=createForgeVolume(THREE,cells,{sourceOrigin:[48,20,39],anchor:window.__isle.player.pos.toArray()});
          const view=createForgeView(THREE,volume),viewport=new THREE.Vector4().fromArray(gl.getParameter(gl.VIEWPORT));
          const cameraBefore=host.camera.matrixWorld.clone(),projectionBefore=host.camera.projectionMatrix.clone();
          view.update(host.camera,viewport);
          const caster=new THREE.Raycaster();caster.setFromCamera(new THREE.Vector2(.3,-.2),host.camera);
          const point=caster.ray.at(12,new THREE.Vector3()),expected=point.clone().project(host.camera);
          const clip=new THREE.Vector4(point.x,point.y,point.z,1).applyMatrix4(view.uniforms.f10ViewProjection.value);
          check(Math.abs(clip.z/clip.w-expected.z)<1e-10&&Math.abs(clip.x/clip.w-.3)<1e-10&&Math.abs(clip.y/clip.w+.2)<1e-10,'Original host projection mismatch');
          check(cameraBefore.equals(host.camera.matrixWorld)&&projectionBefore.equals(host.camera.projectionMatrix),'Forge mutated host camera');
          const uploader=createForgeUploader(THREE,renderer,volume);
          const surfaces=createForgeSurfaces(THREE,volume);
          check(surfaces.update(window.__isle.G.time),'Initial source light bake skipped');
          for(const texture of Object.values(surfaces.textures))renderer.initTexture(texture);
          const sourceCell=cells[0],at=sourceCell.slice(0,3).map((v,i)=>v-volume.sourceMinimum[i]),material=sourceCell[3]%20+1;
          const read=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),draw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),fb=gl.createFramebuffer();
          try{
            volume.put(...at,material);check(uploader.flush()===1,'Real host sparse edit did not upload');
            // renderer.properties is used only by this independent GPU readback.
            const handle=renderer.properties.get(volume.textures.cells).__webglTexture;
            gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,handle,0,at[2]);
            check(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE,'Host integer texture layer incomplete');
            const value=new Uint8Array(1);gl.readPixels(at[0],at[1],1,1,gl.RED_INTEGER,gl.UNSIGNED_BYTE,value);
            check(value[0]===material,'Host GPU material mismatch');check(gl.getError()===gl.NO_ERROR,'Real host GL error');
            const light=surfaces.textures.lightProbes,image=light.image,layer=new Uint8Array(image.width*image.height*4);
            const lightHandle=renderer.properties.get(light).__webglTexture;
            for(let z=0;z<image.depth;z++){
              gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,lightHandle,0,z);
              check(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE,'Light probe layer incomplete');
              gl.readPixels(0,0,image.width,image.height,gl.RGBA,gl.UNSIGNED_BYTE,layer);
              check(layer.every((v,i)=>v===image.data[z*layer.length+i]),'Actual GPU light probe bytes differ');
            }
            const caustic=surfaces.textures.uCausticAtlas,atlas=caustic.image,atlasBytes=new Uint8Array(atlas.data.length);
            gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,renderer.properties.get(caustic).__webglTexture,0);
            check(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE,'Caustic atlas incomplete');
            gl.readPixels(0,0,atlas.width,atlas.height,gl.RGBA,gl.UNSIGNED_BYTE,atlasBytes);
            check(atlasBytes.every((v,i)=>v===atlas.data[i]),'Actual GPU caustic bytes differ');
            const glyph=surfaces.textures.glyphs,glyphBytes=new Uint8Array(288*32*4);
            gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,renderer.properties.get(glyph).__webglTexture,0);
            check(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE,'Glyph atlas incomplete');
            gl.readPixels(0,0,288,32,gl.RGBA,gl.UNSIGNED_BYTE,glyphBytes);
            check(glyphBytes.some((v,i)=>i%4===0&&v>200)&&glyphBytes.some((v,i)=>i%4===0&&v===0),'Glyph atlas has no real ink');
            check(gl.getError()===gl.NO_ERROR,'Source surfaces generated GL error');
          }finally{
            gl.bindFramebuffer(gl.READ_FRAMEBUFFER,read);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,draw);gl.deleteFramebuffer(fb);
            surfaces.dispose();uploader.dispose();volume.dispose();
          }
          check(renderer.info.memory.textures===count,'F10 host textures leaked: '+renderer.info.memory.textures+' vs '+count);
          check(['t','P','g','W','H'].every(k=>window[k]==='occupied-'+k),'Occupied global collision');
          return {threeRevision:THREE.REVISION,originalRenderer:true,originalScene:true,originalComposer:true,
            sourceCells:cells.length,hostGPUReadback:true,texturesReleased:true,originalCameraProjection:true,
            sourceSurfaceGPUReadback:true,surfaceTexturesReleased:true,sourceRayLinked:true,linkedUniforms,shaderResourcesReleased:true,raySourceSHA256:shader.sourceSHA256};
        });
        // Real source-game input, never mutate player/camera coordinates.
        await page.evaluate(()=>{
          const events=[],samples=[],start=performance.now(),listener=e=>{if(e.code==='KeyA')events.push({type:e.type,trusted:e.isTrusted,code:e.code});};
          const before=window.__isle.player.pos.toArray();
          const sample=()=>{const p=window.__isle.player;samples.push({wallMs:performance.now()-start,time:window.__isle.G.time,state:window.__isle.G.state,
            position:p.pos.toArray(),safe:p.safe.toArray(),hp:p.hp,inWater:p.inWater,respawn:p.respawn,onGround:p.onGround});};
          sample();
          window.addEventListener('keydown',listener,true);window.addEventListener('keyup',listener,true);
          window.__f10Walk={sample,close(){sample();window.removeEventListener('keydown',listener,true);window.removeEventListener('keyup',listener,true);
            const value={before,after:window.__isle.player.pos.toArray(),events,samples};delete window.__f10Walk;return value;}};
        });
        try{await page.keyboard.down('a');for(let i=0;i<5;i++){await page.waitForTimeout(100);await page.evaluate(()=>window.__f10Walk.sample());}}
        finally{try{await page.keyboard.up('a');}finally{result.navigation=await page.evaluate(()=>window.__f10Walk.close());}}
        await writeFile(path.join(output,engine+'-navigation.json'),JSON.stringify(result.navigation,null,2));
        assert.ok(result.navigation.events.some(e=>e.type==='keydown'&&e.trusted)&&result.navigation.events.some(e=>e.type==='keyup'&&e.trusted),'Original game needs trusted key press/release');
        assert.ok(Math.hypot(result.navigation.after[0]-result.navigation.before[0],result.navigation.after[2]-result.navigation.before[2])>.05,'Original player did not move horizontally under real input');
        assert.ok(result.navigation.samples.every(s=>s.state==='play'&&Number.isFinite(s.time)&&s.position.every(Number.isFinite)),'Invalid live navigation sample');
        for(let i=1;i<result.navigation.samples.length;i++)assert.ok(result.navigation.samples[i].time>=result.navigation.samples[i-1].time,'Original navigation clock reversed');
        result.route=await probeDryRoute(page,{engine,output});
        // Mobile WebKit has no wheel API. Exercise its supported ORIGINAL
        // accessible zoom buttons instead; this is input in mobile emulation,
        // not touch/physical-phone acceptance. Never synthesize DOM events.
        const cameraMode=process.env.F10_CAMERA_INPUT||(engine==='webkit'?'buttons':'wheel');
        await page.evaluate(mode=>{
          const events=[],rig=window.__isle.rig,before=mode==='drag'?rig.pitchT:rig.distT;
          const types=mode==='drag'?['pointerdown','pointermove','pointerup']:mode==='buttons'?['click']:['wheel'];
          const listener=e=>events.push({type:e.type,trusted:e.isTrusted,buttons:e.buttons,deltaY:e.deltaY,target:e.target.tagName});
          types.forEach(t=>window.addEventListener(t,listener,true));
          window.__f10CameraInput={close(){types.forEach(t=>window.removeEventListener(t,listener,true));const value={mode,before,after:mode==='drag'?rig.pitchT:rig.distT,events};delete window.__f10CameraInput;return value;}};
        },cameraMode);
        try{
          await page.mouse.move(viewport.width*.5,viewport.height*.3);
          if(cameraMode==='drag'){
            await page.mouse.down({button:'right'});
            try{await page.mouse.move(viewport.width*.5,viewport.height*.3+110,{steps:11});await page.waitForTimeout(250);}
            finally{await page.mouse.up({button:'right'});}
            await page.waitForFunction(()=>Math.abs(window.__isle.rig.pitch-window.__isle.rig.pitchT)<.02,null,{timeout:15000});
          }else if(cameraMode==='buttons'){
            for(let i=0;i<8;i++)await page.getByRole('button',{name:'Отдалить',exact:true}).tap();
            await page.waitForFunction(()=>Math.abs(window.__isle.rig.dist-window.__isle.rig.distT)<.2,null,{timeout:15000});
          }else{
            assert.equal(cameraMode,'wheel');
            for(let i=0;i<8;i++){await page.mouse.wheel(0,120);await page.waitForTimeout(40);}
            await page.waitForFunction(()=>Math.abs(window.__isle.rig.dist-window.__isle.rig.distT)<.2,null,{timeout:15000});
          }
        }finally{result.cameraInput=await page.evaluate(()=>window.__f10CameraInput.close());}
        await writeFile(path.join(output,engine+'-camera-input.json'),JSON.stringify(result.cameraInput,null,2));
        assert.ok(result.cameraInput.events.length>=8&&result.cameraInput.events.every(e=>e.trusted),'Original camera needs trusted input');
        if(cameraMode==='drag')assert.ok(['pointerdown','pointermove','pointerup'].every(t=>result.cameraInput.events.some(e=>e.type===t)),'Original camera needs full pointer gesture');
        assert.ok(result.cameraInput.after>result.cameraInput.before,'Original camera did not respond');
        result.sceneMesh=await probeHostMesh(page,{engine,output,frame,worldColors});
        const after=await frame(page);await writeFile(path.join(output,engine+'-after.native.png'),after);
        const screenshot=await page.screenshot({path:path.join(output,engine+'-page.png')});
        result.worldColors={before:await worldColors(page,before),after:await worldColors(page,after),page:await worldColors(page,screenshot)};
        await writeFile(path.join(output,engine+'-observations.json'),JSON.stringify({engine,environment,...result,errors,external},null,2));
        for(const [stage,colors] of Object.entries(result.worldColors))assert.ok(colors>=8,engine+' original host world must remain visible: '+stage+'='+colors);
        assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
        await writeFile(path.join(output,engine+'-report.json'),JSON.stringify({engine,environment,...result,errors,external},null,2));
        console.log(JSON.stringify({engine,...result,errors,external}));
      }catch(error){
        await writeFile(path.join(output,engine+'-failure.json'),JSON.stringify({engine,environment,error:error.message,errors,external},null,2));
        console.error(JSON.stringify({engine,errors,external}));
        if(page)try{await page.screenshot({path:path.join(output,engine+'-failure.png'),timeout:5000});}catch{}
        throw error;
      }finally{await browser.close();}
    }
  }finally{await new Promise(resolve=>server.close(resolve));}
  assert.equal(createHash('sha256').update(await readFile(process.env.F10_ISLAND_HTML)).digest('hex'),acceptedIsland.sha256,'Accepted source was modified');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
