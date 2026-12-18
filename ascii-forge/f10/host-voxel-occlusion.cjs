// QA: ordinary triangles just behind one actual contributing voxel surface.
const assert=require('node:assert/strict'),{writeFile}=require('node:fs/promises'),path=require('node:path');
async function probeVoxelOcclusion(page,{engine,output,frame,sourceSample}){
  assert.ok(sourceSample.witness,'Need a real source-contributing pixel');
  await page.evaluate(async sample=>{
    const {rayCellWitness}=await import('/ascii-forge/f10/ray-cell-witness.mjs');
    const host=window.__isle.forgeHost,THREE=host.THREE,p=window.__f10SceneProbe,mesh=p.layer.mesh,gl=host.renderer.getContext();
    const originalWrite=mesh.material.depthWrite,originalTest=mesh.material.depthTest,originalFunc=mesh.material.depthFunc;
    const geometry=new THREE.PlaneGeometry(.5,.5),material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,
      vertexShader:'precision highp float; uniform mat4 projectionMatrix,modelViewMatrix; in vec3 position; void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'precision highp float; out vec4 color; void main(){color=vec4(0.);}',side:THREE.DoubleSide,colorWrite:false,depthWrite:false,depthTest:true});
    const plane=new THREE.Mesh(geometry,material);plane.renderOrder=mesh.renderOrder+.5;plane.frustumCulled=false;host.scene.add(plane);
    let query=null,requested=false,active=false,saved,enabled,pixel,witness,released=0;
    plane.onBeforeRender=()=>{if(!requested)return;
      if(gl.getQuery(gl.ANY_SAMPLES_PASSED,gl.CURRENT_QUERY))throw Error('Foreign reverse-depth query active');
      saved=gl.getParameter(gl.SCISSOR_BOX);enabled=gl.isEnabled(gl.SCISSOR_TEST);gl.scissor(pixel[0],pixel[1],1,1);gl.enable(gl.SCISSOR_TEST);
      query=gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED,query);requested=false;active=true;
    };
    plane.onAfterRender=()=>{if(!active)return;gl.endQuery(gl.ANY_SAMPLES_PASSED);active=false;
      gl.scissor(...saved);enabled?gl.enable(gl.SCISSOR_TEST):gl.disable(gl.SCISSOR_TEST);saved=null;};
    window.__f10VoxelDepth={arm(write){
      if(query||requested)throw Error('Reverse-depth sample overlaps');mesh.material.depthWrite=write;
      host.camera.getWorldPosition(new THREE.Vector3());const v=gl.getParameter(gl.VIEWPORT);
      const x=Math.min(v[2]-1,Math.floor((sample.witness.pixel[0]+.5)/sample.width*v[2]));
      const y=Math.min(v[3]-1,Math.floor((sample.witness.pixel[1]+.5)/sample.height*v[3]));pixel=[v[0]+x,v[1]+y];
      const caster=new THREE.Raycaster();caster.setFromCamera(new THREE.Vector2((x+.5)/v[2]*2-1,(y+.5)/v[3]*2-1),host.camera);
      const origin=caster.ray.origin.toArray(),direction=caster.ray.direction.toArray();
      const hit=rayCellWitness({base:p.volume.base,size:p.volume.size,voxelSize:p.volume.voxelSize,cells:p.volume.textures.cells.image.data},origin,direction);
      if(!hit)throw Error('Current reverse-depth ray misses occupied cells');
      plane.position.copy(caster.ray.at(hit.t+.002,new THREE.Vector3()));plane.quaternion.copy(host.camera.getWorldQuaternion(new THREE.Quaternion()));plane.updateMatrixWorld(true);
      witness={pixel,hit,behindOffset:.002,time:window.__isle.G.time};requested=true;
    },ready(){return query&&!active&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE);},take(){
      if(!this.ready())throw Error('Reverse-depth query unavailable');const passed=Boolean(gl.getQueryParameter(query,gl.QUERY_RESULT)),owned=query;gl.deleteQuery(owned);query=null;released++;
      if(gl.isQuery(owned)||gl.getError()!==gl.NO_ERROR)throw Error('Reverse-depth query cleanup failed');
      return {passed,witness,voxelDepthWrite:mesh.material.depthWrite,voxelTestUnchanged:mesh.material.depthTest===originalTest&&mesh.material.depthFunc===originalFunc};
    },close(){
      if(active)gl.endQuery(gl.ANY_SAMPLES_PASSED);if(query)gl.deleteQuery(query);
      if(saved){gl.scissor(...saved);enabled?gl.enable(gl.SCISSOR_TEST):gl.disable(gl.SCISSOR_TEST);}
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
