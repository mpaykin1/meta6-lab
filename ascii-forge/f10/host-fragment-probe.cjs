// QA witness inside the original scene draw. Boolean samples, not an area mask.
const assert=require('node:assert/strict'),{writeFile}=require('node:fs/promises'),path=require('node:path');
async function probeHostFragments(page,{frame,output,engine}){
  const {captureDimensions}=await import('./capture-dimensions.mjs');
  await page.evaluate(async()=>{
    const {colorReadLayout}=await import('/ascii-forge/f10/color-readback.mjs');
    const {rayCellWitness}=await import('/ascii-forge/f10/ray-cell-witness.mjs');
    const p=window.__f10SceneProbe,mesh=p.layer.mesh,gl=window.__isle.forgeHost.renderer.getContext();
    if(!mesh.material.fragmentShader.includes('if(h.m==0)discard;'))throw Error('Source miss must discard before sample witness');
    const before=mesh.onBeforeRender,after=mesh.onAfterRender,depth=mesh.material.depthFunc;
    let query=null,requested=false,active=false,pixels=null,contribution=null;
    function readColor(){
      const viewport=Array.from(gl.getParameter(gl.VIEWPORT)),read=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),draw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
      const pack=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING),keys=[gl.PACK_ALIGNMENT,gl.PACK_ROW_LENGTH,gl.PACK_SKIP_PIXELS,gl.PACK_SKIP_ROWS],values=keys.map(k=>gl.getParameter(k));
      try{
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,draw);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
        keys.forEach((k,i)=>gl.pixelStorei(k,i===0?1:0));
        const format=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT),type=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE);
        const {ArrayType,wordsPerPixel}=colorReadLayout(gl,format,type),data=new ArrayType(viewport[2]*viewport[3]*wordsPerPixel);
        gl.readPixels(...viewport,format,type,data);if(gl.getError()!==gl.NO_ERROR)throw Error('Original draw color readback failed');
        return {viewport,data,type,format,wordsPerPixel};
      }finally{keys.forEach((k,i)=>gl.pixelStorei(k,values[i]));gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pack);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,read);}
    }
    const beforeHook=function(...args){
      if(requested&&gl.getQuery(gl.ANY_SAMPLES_PASSED,gl.CURRENT_QUERY))throw Error('Foreign sample query active');
      if(requested)pixels=readColor();
      before.apply(this,args);if(!requested)return;
      query=gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED,query);active=true;requested=false;};
    const afterHook=function(...args){try{if(active){gl.endQuery(gl.ANY_SAMPLES_PASSED);active=false;
      const next=readColor();if(next.type!==pixels.type||next.format!==pixels.format||!next.viewport.every((v,i)=>v===pixels.viewport[i]))throw Error('Original draw viewport/read format changed');
      const [,,width,height]=next.viewport,mask=new Uint8ClampedArray(width*height*4);let changedPixels=0,edgePixels=0,witness=null,bestDistance=Infinity;
      for(let i=0;i<width*height;i++){
        let changed=false;for(let c=0;c<next.wordsPerPixel;c++)if(next.data[i*next.wordsPerPixel+c]!==pixels.data[i*next.wordsPerPixel+c])changed=true;
        const x=i%width,y=Math.floor(i/width),at=((height-1-y)*width+x)*4;mask[at+3]=255;
        if(changed){changedPixels++;mask[at]=mask[at+1]=mask[at+2]=255;if(x===0||y===0||x===width-1||y===height-1)edgePixels++;
          const distance=(x-width/2)**2+(y-height/2)**2;if(distance<bestDistance){bestDistance=distance;witness={pixel:[x,y]};}}
      }
      if(witness){
        const host=window.__isle.forgeHost,caster=new host.THREE.Raycaster(),[x,y]=witness.pixel;
        caster.setFromCamera(new host.THREE.Vector2((x+.5)/width*2-1,(y+.5)/height*2-1),host.camera);
        witness.origin=caster.ray.origin.toArray();witness.direction=caster.ray.direction.toArray();
        witness.hit=rayCellWitness({base:p.volume.base,size:p.volume.size,voxelSize:p.volume.voxelSize,cells:p.volume.textures.cells.image.data},witness.origin,witness.direction);
        if(!witness.hit)throw Error('Source color contribution has no occupied voxel witness');
        witness.time=window.__isle.G.time;
        witness.projectedDepth=new host.THREE.Vector3().fromArray(witness.hit.point).project(host.camera).z*.5+.5;
        witness.measurement='single analytic ray at a source-contributing GPU pixel; not GPU depth readback';
      }
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      canvas.getContext('2d').putImageData(new ImageData(mask,width,height),0,0);
      contribution={viewport:next.viewport,width,height,readFormat:next.format,readType:next.type,changedPixels,edgePixels,witness,contributionFraction:changedPixels/(width*height),mask:canvas.toDataURL('image/png')};pixels=null;
    }}finally{after.apply(this,args);}};
    mesh.onBeforeRender=beforeHook;mesh.onAfterRender=afterHook;
    window.__f10Fragments={
      arm(reject){if(query||requested)throw Error('Sample request overlaps');mesh.material.depthFunc=reject?window.__isle.forgeHost.THREE.NeverDepth:depth;requested=true;},
      ready(){return query&&!active&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE);},
      take(){if(!this.ready())throw Error('Samples unavailable');const passed=Boolean(gl.getQueryParameter(query,gl.QUERY_RESULT));
        const owned=query;gl.deleteQuery(owned);query=null;if(gl.isQuery(owned)||gl.getError()!==gl.NO_ERROR)throw Error('Sample query cleanup failed');return {passed,...contribution};},
      close(){if(mesh.onBeforeRender!==beforeHook||mesh.onAfterRender!==afterHook)throw Error('Sample hook ownership changed');
        if(active)gl.endQuery(gl.ANY_SAMPLES_PASSED);if(query)gl.deleteQuery(query);
        mesh.material.depthFunc=depth;mesh.onBeforeRender=before;mesh.onAfterRender=after;delete window.__f10Fragments;}
    };
  });
  const samples=[];
  try{
    for(const reject of [false,true,false]){
      const captured=await frame(page,{fragmentReject:reject,finalContribution:!reject});
      const native=reject?captured:captured.png;
      await page.waitForFunction(()=>window.__f10Fragments.ready(),null,{polling:100,timeout:30000});
      const {mask,...sample}=await page.evaluate(()=>window.__f10Fragments.take());
      assert.equal(native.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
      sample.rasterMapping=captureDimensions(sample.viewport,native.readUInt32BE(16),native.readUInt32BE(20),page.viewportSize());
      sample.maskFile=engine+'-fragments-'+samples.length+'.mask.png';
      sample.nativeFile=engine+'-fragments-'+samples.length+'.native.png';
      await writeFile(path.join(output,sample.nativeFile),native);
      if(!reject){
        const hidden=Buffer.from(captured.extra.hidden.split(',')[1],'base64'),recovery=Buffer.from(captured.extra.recovery.split(',')[1],'base64');
        sample.hiddenNativeFile=engine+'-fragments-'+samples.length+'.hidden.native.png';sample.recoveryNativeFile=engine+'-fragments-'+samples.length+'.recovery.native.png';
        await writeFile(path.join(output,sample.hiddenNativeFile),hidden);await writeFile(path.join(output,sample.recoveryNativeFile),recovery);
        assert.ok(recovery.equals(native),'Original ASCII path must recover exact native PNG at unchanged clock/camera');
        sample.finalCounterfactual={time:captured.extra.time,renderPath:captured.extra.renderPath,extraSourceRenders:2,exactNativeRecovery:true,ownershipGate:'UNVERIFIED'};
        const {mask:finalMask,...metrics}=await measureNativeContribution(page,native,hidden,mask);
        sample.finalCounterfactual.contribution=metrics;
        sample.finalCounterfactual.maskFile=engine+'-fragments-'+samples.length+'.native-contribution.mask.png';
        await writeFile(path.join(output,sample.finalCounterfactual.maskFile),Buffer.from(finalMask.split(',')[1],'base64'));
      }
      await writeFile(path.join(output,sample.maskFile),Buffer.from(mask.split(',')[1],'base64'));samples.push(sample);
    }
    await writeFile(path.join(output,engine+'-fragment-observations.json'),JSON.stringify({engine,samples,measurement:'source draw contribution; not final-native ownership'},null,2));
    assert.deepEqual(samples.map(s=>s.passed),[true,false,true],'Source voxel fragments must pass original depth, fail NeverDepth, then recover');
    assert.deepEqual(samples.map(s=>s.changedPixels>0),[true,false,true],'Color contribution must match depth rejection control');
  }finally{await page.evaluate(()=>window.__f10Fragments.close());}
  return {samples,originalSceneDraw:true,sourceMissDiscards:true,queriesReleased:3,
    visibleFragmentWitness:'PASS',contributionGate:'PASS',measurement:'same-draw color contribution before later draws/postprocessing; equal-color hits excluded',
    ownershipAreaGate:'UNVERIFIED',mutualOcclusionGate:'UNVERIFIED'};
}
async function measureNativeContribution(page,present,hidden,sourceMask){
  return page.evaluate(async({present,hidden,sourceMask})=>{
    // PNG inspection only. This canvas never draws the game.
    const images=await Promise.all([present,hidden,sourceMask].map(async url=>{const image=new Image();image.src=url;await image.decode();return image;}));
    const [width,height]=[images[0].width,images[0].height];
    if(images[1].width!==width||images[1].height!==height)throw Error('Native contribution dimensions differ');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');
    context.imageSmoothingEnabled=false;
    const pixels=images.map(image=>{context.clearRect(0,0,width,height);context.drawImage(image,0,0,width,height);return context.getImageData(0,0,width,height).data;});
    const mask=new Uint8ClampedArray(width*height*4);let nativeChangedPixels=0,sourceOverlapPixels=0;
    for(let i=0;i<mask.length;i+=4){const changed=pixels[0][i]!==pixels[1][i]||pixels[0][i+1]!==pixels[1][i+1]||pixels[0][i+2]!==pixels[1][i+2];
      if(changed)nativeChangedPixels++;mask[i+3]=255;
      if(changed&&pixels[2][i]>0){sourceOverlapPixels++;mask[i]=mask[i+1]=mask[i+2]=255;}}
    context.putImageData(new ImageData(mask,width,height),0,0);
    return {width,height,nativeChangedPixels,sourceOverlapPixels,sourceOverlapFraction:sourceOverlapPixels/(width*height),mask:canvas.toDataURL('image/png'),
      sourceMaskSize:[images[2].width,images[2].height],measurement:'native RGB effect intersected with nearest full-frame source color mask; not object-ID ownership'};
  },{present:'data:image/png;base64,'+present.toString('base64'),hidden:'data:image/png;base64,'+hidden.toString('base64'),sourceMask});
}
module.exports={probeHostFragments,measureNativeContribution};
