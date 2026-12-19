// QA-only ordinary depth-writing triangles in the ORIGINAL scene.
const assert=require('node:assert/strict'),{writeFile}=require('node:fs/promises'),path=require('node:path');
async function probeTriangleOcclusion(page,{engine,output,frame}){
  await page.evaluate(()=>{
    const host=window.__isle.forgeHost,THREE=host.THREE,mesh=window.__f10SceneProbe.layer.mesh,gl=host.renderer.getContext();
    const geometry=new THREE.PlaneGeometry(20,20),material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,
      vertexShader:'precision highp float; uniform mat4 projectionMatrix,modelViewMatrix; in vec3 position; void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'precision highp float; out vec4 color; void main(){color=vec4(0.);}',
      side:THREE.DoubleSide,colorWrite:false,depthWrite:true,depthTest:true});
    const plane=new THREE.Mesh(geometry,material);plane.renderOrder=mesh.renderOrder-.5;plane.frustumCulled=false;plane.visible=false;host.scene.add(plane);
    const before=mesh.onBeforeRender,after=mesh.onAfterRender,depth=mesh.material.depthFunc;
    let query=null,requested=false,active=false,triangleDraws=0,released=0;
    plane.onAfterRender=()=>triangleDraws++;
    const beforeHook=function(...args){before.apply(this,args);if(!requested)return;
      if(mesh.material.depthFunc!==depth||gl.getQuery(gl.ANY_SAMPLES_PASSED,gl.CURRENT_QUERY))throw Error('Triangle control changed voxel depth or foreign query active');
      query=gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED,query);active=true;requested=false;};
    const afterHook=function(...args){try{if(active){gl.endQuery(gl.ANY_SAMPLES_PASSED);active=false;}}finally{after.apply(this,args);}};
    mesh.onBeforeRender=beforeHook;mesh.onAfterRender=afterHook;
    window.__f10Triangles={arm(blocked){
      if(query||requested)throw Error('Triangle query overlaps');plane.visible=blocked;
      plane.position.copy(host.camera.getWorldPosition(new THREE.Vector3())).addScaledVector(host.camera.getWorldDirection(new THREE.Vector3()),host.camera.near+.1);
      plane.quaternion.copy(host.camera.getWorldQuaternion(new THREE.Quaternion()));plane.updateMatrixWorld(true);requested=true;
    },ready(){return query&&!active&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE);},take(){
      if(!this.ready())throw Error('Triangle samples unavailable');const passed=Boolean(gl.getQueryParameter(query,gl.QUERY_RESULT)),owned=query;gl.deleteQuery(owned);released++;query=null;
      if(gl.isQuery(owned)||gl.getError()!==gl.NO_ERROR)throw Error('Triangle query cleanup failed');
      return {passed,triangleDraws,voxelDepthUnchanged:mesh.material.depthFunc===depth};
    },close(){
      if(active)gl.endQuery(gl.ANY_SAMPLES_PASSED);if(query)gl.deleteQuery(query);
      if(mesh.onBeforeRender!==beforeHook||mesh.onAfterRender!==afterHook)throw Error('Triangle probe ownership changed');
      mesh.onBeforeRender=before;mesh.onAfterRender=after;plane.removeFromParent();geometry.dispose();material.dispose();delete window.__f10Triangles;return {queriesReleased:released};
    }};
  });
  const samples=[];let cleanup;
  try{
    for(const blocked of [false,true,false]){
      const native=await frame(page,{triangleBlocked:blocked});
      await page.waitForFunction(()=>window.__f10Triangles.ready(),null,{polling:100,timeout:30000});
      const sample=await page.evaluate(()=>window.__f10Triangles.take());sample.blocked=blocked;
      sample.nativeFile=engine+'-triangles-'+samples.length+'.native.png';await writeFile(path.join(output,sample.nativeFile),native);samples.push(sample);
    }
    await writeFile(path.join(output,engine+'-triangle-observations.json'),JSON.stringify({engine,samples},null,2));
    assert.deepEqual(samples.map(s=>s.passed),[true,false,true]);assert.ok(samples.every(s=>s.voxelDepthUnchanged));
    assert.ok(samples[1].triangleDraws>samples[0].triangleDraws,'Actual diagnostic triangles were not submitted');
  }finally{cleanup=await page.evaluate(()=>window.__f10Triangles.close());}
  assert.equal(cleanup.queriesReleased,3);
  return {samples,...cleanup,trianglesOccludeVoxels:'PASS',voxelsOccludeTriangles:'UNVERIFIED',mutualOcclusionGate:'UNVERIFIED'};
}
module.exports={probeTriangleOcclusion};
