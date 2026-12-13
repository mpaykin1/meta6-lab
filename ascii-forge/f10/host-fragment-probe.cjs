// QA witness inside the original scene draw. Boolean samples, not an area mask.
const assert=require('node:assert/strict');
async function probeHostFragments(page,{frame}){
  await page.evaluate(()=>{
    const p=window.__f10SceneProbe,mesh=p.layer.mesh,gl=window.__isle.forgeHost.renderer.getContext();
    if(!mesh.material.fragmentShader.includes('if(h.m==0)discard;'))throw Error('Source miss must discard before sample witness');
    const before=mesh.onBeforeRender,after=mesh.onAfterRender,depth=mesh.material.depthFunc;
    let query=null,requested=false,active=false;
    const beforeHook=function(...args){
      if(requested&&gl.getQuery(gl.ANY_SAMPLES_PASSED,gl.CURRENT_QUERY))throw Error('Foreign sample query active');
      before.apply(this,args);if(!requested)return;
      query=gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED,query);active=true;requested=false;};
    const afterHook=function(...args){try{if(active){gl.endQuery(gl.ANY_SAMPLES_PASSED);active=false;}}finally{after.apply(this,args);}};
    mesh.onBeforeRender=beforeHook;mesh.onAfterRender=afterHook;
    window.__f10Fragments={
      arm(reject){if(query||requested)throw Error('Sample request overlaps');mesh.material.depthFunc=reject?window.__isle.forgeHost.THREE.NeverDepth:depth;requested=true;},
      ready(){return query&&!active&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE);},
      take(){if(!this.ready())throw Error('Samples unavailable');const passed=Boolean(gl.getQueryParameter(query,gl.QUERY_RESULT));
        const owned=query;gl.deleteQuery(owned);query=null;if(gl.isQuery(owned)||gl.getError()!==gl.NO_ERROR)throw Error('Sample query cleanup failed');return passed;},
      close(){if(mesh.onBeforeRender!==beforeHook||mesh.onAfterRender!==afterHook)throw Error('Sample hook ownership changed');
        if(active)gl.endQuery(gl.ANY_SAMPLES_PASSED);if(query)gl.deleteQuery(query);
        mesh.material.depthFunc=depth;mesh.onBeforeRender=before;mesh.onAfterRender=after;delete window.__f10Fragments;}
    };
  });
  const samples=[];
  try{
    for(const reject of [false,true,false]){
      await page.evaluate(reject=>window.__f10Fragments.arm(reject),reject);
      await frame(page);
      await page.waitForFunction(()=>window.__f10Fragments.ready(),null,{polling:100,timeout:30000});
      samples.push(await page.evaluate(()=>window.__f10Fragments.take()));
    }
    assert.deepEqual(samples,[true,false,true],'Source voxel fragments must pass original depth, fail NeverDepth, then recover');
  }finally{await page.evaluate(()=>window.__f10Fragments.close());}
  return {samples,originalSceneDraw:true,sourceMissDiscards:true,queriesReleased:3,
    visibleFragmentWitness:'PASS',ownershipAreaGate:'UNVERIFIED',mutualOcclusionGate:'UNVERIFIED'};
}
module.exports={probeHostFragments};
