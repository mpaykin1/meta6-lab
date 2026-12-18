// Actual original-scene integration, not a substitute renderer or game acceptance.
const assert=require('node:assert/strict'),{writeFile}=require('node:fs/promises'),path=require('node:path');
const {probeHostFragments}=require('./host-fragment-probe.cjs');
const {probeTriangleOcclusion}=require('./host-triangle-occlusion.cjs');
const {probeVoxelOcclusion}=require('./host-voxel-occlusion.cjs');
async function probeHostMesh(page,{engine,output,frame,worldColors}){
  // Wait for the original title-to-play camera transition, never set its clock.
  await page.waitForFunction(()=>window.__isle.G.time>=4,null,{timeout:90000});
  try{await page.evaluate(async()=>{
    const host=window.__isle.forgeHost,THREE=host.THREE;
    const {build}=await import('/ascii-forge/voxel/parts.js');
    const {createForgeVolume}=await import('/ascii-forge/f10/volume.mjs');
    const {createForgeUploader}=await import('/ascii-forge/f10/upload.mjs');
    const {createForgeSurfaces}=await import('/forge-surfaces.mjs');
    const {createForgeMesh}=await import('/ascii-forge/f10/mesh.mjs');
    const {findGroundedFit}=await import('/ascii-forge/f10/grounded-fit.mjs');
    const shader=await fetch('/forge-ray.json').then(r=>r.json());
    const cells=build('city',[],'build',12,{cx:48,cz:39,y0:20,w:26,d:28,h:43}).cells;
    const fit=findGroundedFit(THREE,host.camera,cells,{terrainSize:host.terrainSize,heightAt:host.terrainHeight});
    if(!fit){
      window.__f10FailedPlacement={projection:host.camera.projectionMatrix.toArray(),cameraMatrixWorld:host.camera.matrixWorld.toArray(),near:host.camera.near,far:host.camera.far,voxelSize:.16,proposedGroundedFit:null,playerPosition:window.__isle.player.pos.toArray(),originalTerrain:{size:Array.from(host.terrainSize),heights:Array.from(window.__isle.world.hgt)}};
      throw Error('No grounded original-camera creation candidate');
    }
    const anchor=fit.anchor;
    const volume=createForgeVolume(THREE,cells,{sourceOrigin:[0,0,0],anchor});
    const surfaces=createForgeSurfaces(THREE,volume),uploader=createForgeUploader(THREE,host.renderer,volume);
    const layer=createForgeMesh(THREE,host,{volume,surfaces,uploader,shader,getTime:()=>window.__isle.G.time});
    const renderer=host.renderer,gl=renderer.getContext(),nativeRender=renderer.render,records=[];
    let active=null,savedBox,savedEnabled;
    const before=layer.mesh.onBeforeRender,after=layer.mesh.onAfterRender;
    layer.mesh.onBeforeRender=function(...args){
      if(!active)throw Error('Forge mesh draw outside original scene submission');
      savedBox=gl.getParameter(gl.SCISSOR_BOX);savedEnabled=gl.isEnabled(gl.SCISSOR_TEST);
      before.apply(this,args);
      const gpuViewport=gl.getParameter(gl.VIEWPORT),copied=layer.view.uniforms.f10Viewport.value;
      if(!gpuViewport.every((v,i)=>v===copied.getComponent(i)))throw Error('Forge viewport differs from actual GPU');
    };
    layer.mesh.onAfterRender=function(...args){
      after.apply(this,args);const actual=gl.getParameter(gl.SCISSOR_BOX);
      if(!savedBox.every((v,i)=>v===actual[i])||savedEnabled!==gl.isEnabled(gl.SCISSOR_TEST))throw Error('Forge scissor state leaked');
      active.meshDraws++;active.scissorRestored=true;
    };
    const wrapper=function(scene,camera,...args){
      if(scene!==host.scene||camera!==host.camera)return nativeRender.call(this,scene,camera,...args);
      if(active)throw Error('Unexpected recursive original scene submission');
      const record={time:window.__isle.G.time,meshDraws:0,scissorRestored:false};active=record;
      try{return nativeRender.call(this,scene,camera,...args);}finally{records.push(record);active=null;}
    };
    renderer.render=wrapper;host.scene.add(layer.mesh);
    window.__f10SceneProbe={layer,volume,surfaces,uploader,records,sourceCells:cells,placement:fit,
      close(){
        if(renderer.render!==wrapper)throw Error('Scene probe renderer ownership changed');renderer.render=nativeRender;
        const textures=renderer.info.memory.textures,geometries=renderer.info.memory.geometries;
        layer.dispose();surfaces.dispose();uploader.dispose();volume.dispose();
        const released={textures:textures-renderer.info.memory.textures,geometries:geometries-renderer.info.memory.geometries};
        delete window.__f10SceneProbe;return released;
      }};
  });
  }catch(error){
    const failed=await page.evaluate(()=>{const value=window.__f10FailedPlacement;delete window.__f10FailedPlacement;return value||null;});
    if(failed)await writeFile(path.join(output,engine+'-failed-placement.json'),JSON.stringify(failed));
    throw error;
  }
  let report,released;
  try{
  // Persist placement before GPU assertions can fail and dispose the probe.
  const placement=await page.evaluate(async()=>{
    const {fitPlacement}=await import('/ascii-forge/f10/fit-placement.mjs');
    const {groundPlacement}=await import('/ascii-forge/f10/ground-placement.mjs');
    const {findGroundedFit}=await import('/ascii-forge/f10/grounded-fit.mjs');
    const p=window.__f10SceneProbe,host=window.__isle.forgeHost,camera=host.camera;
    const terrainFootprint=[];
    for(const x of [0,.5,1])for(const z of [0,.5,1]){
      const wx=p.volume.base[0]+x*p.volume.size[0]*p.volume.voxelSize;
      const wz=p.volume.base[2]+z*p.volume.size[2]*p.volume.voxelSize;
      const inside=wx>=0&&wz>=0&&wx<host.terrainSize[0]&&wz<host.terrainSize[1];
      const ground=inside?host.terrainHeight(wx,wz):null;
      if(inside&&!Number.isFinite(ground))throw Error('Original terrain height invalid');
      if(inside&&ground!==window.__isle.world.hgt[Math.floor(wx)+Math.floor(wz)*host.terrainSize[0]])throw Error('Terrain query differs from original height map');
      terrainFootprint.push({x:wx,z:wz,inside,ground,baseClearance:inside?p.volume.base[1]-ground:null});
    }
    return {time:window.__isle.G.time,base:p.volume.base,size:p.volume.size,
      voxelSize:p.volume.voxelSize,eye:camera.getWorldPosition(new window.__isle.forgeHost.THREE.Vector3()).toArray(),
      projection:camera.projectionMatrix.toArray(),cameraMatrixWorld:camera.matrixWorld.toArray(),near:camera.near,far:camera.far,terrainFootprint,
      playerPosition:window.__isle.player.pos.toArray(),
      originalTerrain:{size:host.terrainSize,heights:Array.from(window.__isle.world.hgt),waterLevel:host.waterLevel,stand:Array.from(window.__isle.world.stand)},
      proposedGroundedFit:findGroundedFit(host.THREE,camera,p.sourceCells,{terrainSize:host.terrainSize,heightAt:host.terrainHeight,voxelSize:p.volume.voxelSize}),
      proposedGroundPlacement:groundPlacement(p.sourceCells,{sourceOrigin:[0,0,0],
        anchorXZ:[p.volume.base[0]-p.volume.sourceMinimum[0]*p.volume.voxelSize,p.volume.base[2]-p.volume.sourceMinimum[2]*p.volume.voxelSize],
        terrainSize:host.terrainSize,heightAt:host.terrainHeight,voxelSize:p.volume.voxelSize}),
      proposedBoxFit:fitPlacement(window.__isle.forgeHost.THREE,camera,p.volume.size.map(n=>n*p.volume.voxelSize)),
      initialGroundedFit:p.placement,
      appliedPlacement:'original terrain/camera bounded candidate; native ownership remains unverified'};
  });
  await writeFile(path.join(output,engine+'-placement.json'),JSON.stringify(placement,null,2));
    for(let i=0;i<3;i++){
      const png=await frame(page);await writeFile(path.join(output,engine+`-mesh-${i}.native.png`),png);
      assert.ok(await worldColors(page,png)>=8,'Original scene with Forge mesh blank');
    }
    await page.evaluate(()=>{
      const p=window.__f10SceneProbe,[w,h]=p.volume.size,data=p.volume.textures.cells.image.data;
      const at=data.findIndex(v=>v>0),x=at%w,y=Math.floor(at/w)%h,z=Math.floor(at/(w*h)),material=data[at]%20+1;
      if(!p.layer.put(x,y,z,material))throw Error('Mesh API edit did not change cell');
      p.expectedEdit={x,y,z,material};
    });
    const edited=await frame(page);await writeFile(path.join(output,engine+'-mesh-edit.native.png'),edited);
    await page.evaluate(()=>{
      const p=window.__f10SceneProbe,renderer=window.__isle.forgeHost.renderer,gl=renderer.getContext(),e=p.expectedEdit;
      const read=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),draw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),fb=gl.createFramebuffer();
      try{
        if(p.volume.dirtyBricks!==0)throw Error('Original frame did not flush mesh edit');
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,renderer.properties.get(p.volume.textures.cells).__webglTexture,0,e.z);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Mesh edit GPU layer incomplete');
        const value=new Uint8Array(1);gl.readPixels(e.x,e.y,1,1,gl.RED_INTEGER,gl.UNSIGNED_BYTE,value);
        if(value[0]!==e.material||gl.getError()!==gl.NO_ERROR)throw Error('Original-frame mesh edit GPU mismatch');
      }finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,read);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,draw);gl.deleteFramebuffer(fb);}
    });
    const fragments=await probeHostFragments(page,{frame,output,engine});
    const triangleOcclusion=await probeTriangleOcclusion(page,{frame,output,engine});
    const voxelOcclusion=await probeVoxelOcclusion(page,{frame,output,engine,sourceSample:fragments.samples[0]});
    report=await page.evaluate(()=>{
      const p=window.__f10SceneProbe;
      return {records:p.records,submissions:p.layer.submissions,lastTime:p.layer.lastTime,
        sourceCells:p.volume.textures.cells.image.data.reduce((n,v)=>n+Boolean(v),0),
        sourceScene:true,sourceCamera:true,oneMesh:true,originalFrameEditGPUReadback:true,
        scissor:p.layer.view.scissor.toArray(),base:p.volume.base,size:p.volume.size,eye:p.layer.view.uniforms.f10Eye.value.toArray(),
        visibleObjectGate:'UNVERIFIED',depthOcclusionGate:'UNVERIFIED'};
    });
    report.fragments=fragments;
    report.triangleOcclusion=triangleOcclusion;
    report.voxelOcclusion=voxelOcclusion;
    report.depthOcclusionGate='PASS_GPU_CONTROLS_AT_WITNESS';
    report.mutualOcclusionScope='near-camera ordinary triangles before voxels; ordinary triangles 2mm behind one contributing occupied-surface ray; not native ownership area';
    assert.ok(report.records.length>=3&&report.submissions>=3);
    assert.ok(report.records.every(r=>r.meshDraws===1&&r.scissorRestored),'Expected one state-safe voxel draw per original scene render');
  }finally{released=await page.evaluate(()=>window.__f10SceneProbe.close());}
  assert.deepEqual(released,{textures:6,geometries:1});
  return {...report,released};
}
module.exports={probeHostMesh};
