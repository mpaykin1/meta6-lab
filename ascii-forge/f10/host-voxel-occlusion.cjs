// QA: ordinary triangles just behind one actual contributing voxel surface.
const assert=require('node:assert/strict'),{writeFile}=require('node:fs/promises'),path=require('node:path');
async function probeVoxelOcclusion(page,{engine,output,frame,sourceSample}){
  assert.ok(sourceSample.witness,'Need a real source-contributing pixel');
  await page.evaluate(async sample=>{
    const {rayCellWitness}=await import('/ascii-forge/f10/ray-cell-witness.mjs');
    const {colorReadLayout}=await import('/ascii-forge/f10/color-readback.mjs');
    const {nearestChangedPixel}=await import('/ascii-forge/f10/color-witness.mjs');
    const host=window.__isle.forgeHost,THREE=host.THREE,p=window.__f10SceneProbe,mesh=p.layer.mesh,gl=host.renderer.getContext();
    const originalWrite=mesh.material.depthWrite,originalTest=mesh.material.depthTest,originalFunc=mesh.material.depthFunc;
    const geometry=new THREE.PlaneGeometry(.5,.5),material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,
      vertexShader:'precision highp float; uniform mat4 projectionMatrix,modelViewMatrix; in vec3 position; void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'precision highp float; out vec4 color; void main(){color=vec4(0.);}',side:THREE.DoubleSide,colorWrite:false,depthWrite:false,depthTest:true});
    const plane=new THREE.Mesh(geometry,material);plane.renderOrder=mesh.renderOrder+.5;plane.frustumCulled=false;host.scene.add(plane);
    let query=null,requested=false,active=false,saved,enabled,pixel,witness,released=0,pixels=null;
    const voxelBefore=mesh.onBeforeRender,voxelAfter=mesh.onAfterRender;
    function readColor(){
      const viewport=Array.from(gl.getParameter(gl.VIEWPORT)),read=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),draw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),pack=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
      const keys=[gl.PACK_ALIGNMENT,gl.PACK_ROW_LENGTH,gl.PACK_SKIP_PIXELS,gl.PACK_SKIP_ROWS],values=keys.map(k=>gl.getParameter(k));
      try{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,draw);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);keys.forEach((k,i)=>gl.pixelStorei(k,i===0?1:0));
        const format=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT),type=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE),{ArrayType,wordsPerPixel}=colorReadLayout(gl,format,type);
        const data=new ArrayType(viewport[2]*viewport[3]*wordsPerPixel);gl.readPixels(...viewport,format,type,data);
        if(gl.getError()!==gl.NO_ERROR)throw Error('Reverse witness color readback failed');return {viewport,data,format,type,wordsPerPixel};
      }finally{keys.forEach((k,i)=>gl.pixelStorei(k,values[i]));gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pack);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,read);}
    }
    const beforeHook=function(...args){if(requested)pixels=readColor();return voxelBefore.apply(this,args);};
    const afterHook=function(...args){try{if(requested){
      const next=readColor(),v=next.viewport;
      if(next.format!==pixels.format||next.type!==pixels.type||!v.every((n,i)=>n===pixels.viewport[i]))throw Error('Reverse witness readback changed layout');
      const target=new THREE.Vector3(...sample.witness.hit.cell.map((n,a)=>p.volume.base[a]+(n+.5)*p.volume.voxelSize)).project(host.camera);
      const selected=nearestChangedPixel(pixels.data,next.data,v[2],v[3],next.wordsPerPixel,[(target.x+1)*v[2]/2,(target.y+1)*v[3]/2]);
      if(!selected)throw Error('No fresh source contribution for reverse-depth witness');
      const [x,y]=selected;pixel=[v[0]+x,v[1]+y];const caster=new THREE.Raycaster();
      caster.setFromCamera(new THREE.Vector2((x+.5)/v[2]*2-1,(y+.5)/v[3]*2-1),host.camera);
      const hit=rayCellWitness({base:p.volume.base,size:p.volume.size,voxelSize:p.volume.voxelSize,cells:p.volume.textures.cells.image.data},caster.ray.origin.toArray(),caster.ray.direction.toArray());
      if(!hit)throw Error('Fresh contributing ray misses occupied cells');
      plane.position.copy(caster.ray.at(hit.t+.002,new THREE.Vector3()));plane.quaternion.copy(host.camera.getWorldQuaternion(new THREE.Quaternion()));plane.updateMatrixWorld(true);
      witness={pixel,hit,behindOffset:.002,time:window.__isle.G.time,freshSameDraw:true};pixels=null;
    }}finally{voxelAfter.apply(this,args);}};
    mesh.onBeforeRender=beforeHook;mesh.onAfterRender=afterHook;
    plane.onBeforeRender=()=>{if(!requested)return;
      if(gl.getQuery(gl.ANY_SAMPLES_PASSED,gl.CURRENT_QUERY))throw Error('Foreign reverse-depth query active');
      saved=gl.getParameter(gl.SCISSOR_BOX);enabled=gl.isEnabled(gl.SCISSOR_TEST);gl.scissor(pixel[0],pixel[1],1,1);gl.enable(gl.SCISSOR_TEST);
      query=gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED,query);requested=false;active=true;
    };
    plane.onAfterRender=()=>{if(!active)return;gl.endQuery(gl.ANY_SAMPLES_PASSED);active=false;
      gl.scissor(...saved);enabled?gl.enable(gl.SCISSOR_TEST):gl.disable(gl.SCISSOR_TEST);saved=null;};
    window.__f10VoxelDepth={arm(write){
      if(query||requested)throw Error('Reverse-depth sample overlaps');mesh.material.depthWrite=write;
      witness=null;requested=true;
    },ready(){return query&&!active&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE);},take(){
      if(!this.ready())throw Error('Reverse-depth query unavailable');const passed=Boolean(gl.getQueryParameter(query,gl.QUERY_RESULT)),owned=query;gl.deleteQuery(owned);query=null;released++;
      if(gl.isQuery(owned)||gl.getError()!==gl.NO_ERROR)throw Error('Reverse-depth query cleanup failed');
      return {passed,witness,voxelDepthWrite:mesh.material.depthWrite,voxelTestUnchanged:mesh.material.depthTest===originalTest&&mesh.material.depthFunc===originalFunc};
    },close(){
      if(active)gl.endQuery(gl.ANY_SAMPLES_PASSED);if(query)gl.deleteQuery(query);
      if(saved){gl.scissor(...saved);enabled?gl.enable(gl.SCISSOR_TEST):gl.disable(gl.SCISSOR_TEST);}
      if(mesh.onBeforeRender!==beforeHook||mesh.onAfterRender!==afterHook)throw Error('Reverse witness hook ownership changed');
      mesh.onBeforeRender=voxelBefore;mesh.onAfterRender=voxelAfter;
      mesh.material.depthWrite=originalWrite;plane.removeFromParent();geometry.dispose();material.dispose();delete window.__f10VoxelDepth;return {queriesReleased:released,depthWriteRestored:mesh.material.depthWrite===originalWrite};
    }};
  },sourceSample);
  const samples=[];let cleanup;
  try{
    for(const write of [true,false,true]){
      const native=await frame(page,{voxelDepthWrite:write});await page.waitForFunction(()=>window.__f10VoxelDepth.ready(),null,{polling:100,timeout:30000});
      const sample=await page.evaluate(()=>window.__f10VoxelDepth.take());sample.nativeFile=engine+'-voxel-depth-'+samples.length+'.native.png';
      await writeFile(path.join(output,sample.nativeFile),native);samples.push(sample);
    }
    await writeFile(path.join(output,engine+'-voxel-depth-observations.json'),JSON.stringify({engine,samples},null,2));
    assert.deepEqual(samples.map(s=>s.passed),[false,true,false],'Voxel depth must reject behind triangles, allow them without voxel depth writes, reject on restoration');
    assert.ok(samples.every(s=>s.voxelTestUnchanged));
  }finally{cleanup=await page.evaluate(()=>window.__f10VoxelDepth.close());}
  assert.equal(cleanup.queriesReleased,3);assert.equal(cleanup.depthWriteRestored,true);
  return {samples,...cleanup,voxelsOccludeTriangles:'PASS_AT_WITNESS',worldDepthRetained:true};
}
module.exports={probeVoxelOcclusion};
