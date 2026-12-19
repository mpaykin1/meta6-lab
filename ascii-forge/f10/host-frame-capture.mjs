// QA capture after a completed original-scene submission in the same callback.
export function installHostFrameCapture(window,{beforeScene,afterFrame}={}){
  if(beforeScene!==undefined&&typeof beforeScene!=='function')throw Error('Invalid source capture hook');
  if(afterFrame!==undefined&&typeof afterFrame!=='function')throw Error('Invalid completed-frame hook');
  const host=window.__isle.forgeHost,renderer=host.renderer;
  const original=window.requestAnimationFrame,rafDescriptor=Object.getOwnPropertyDescriptor(window,'requestAnimationFrame');
  const nativeRender=renderer.render,renderDescriptor=Object.getOwnPropertyDescriptor(renderer,'render');
  const state={png:null,error:null,sceneSubmissions:0};
  let callbackActive=false,prepared=false;
  const renderWrapper=function(scene,camera,...args){
    if(callbackActive&&!prepared&&!state.png&&!state.error&&scene===host.scene&&camera===host.camera){prepared=true;beforeScene?.();}
    const result=nativeRender.call(this,scene,camera,...args);
    if(scene===host.scene&&camera===host.camera)state.sceneSubmissions++;
    return result;
  };
  const wrapper=callback=>original.call(window,time=>{
    const before=state.sceneSubmissions;
    prepared=false;callbackActive=true;
    try{callback(time);}catch(error){state.error=error.message;throw error;}finally{callbackActive=false;}
    if(state.png||state.error||state.sceneSubmissions===before)return;
    try{
      const gl=renderer.getContext();
      if(gl.isContextLost()||gl.getParameter(gl.FRAMEBUFFER_BINDING)!==null)throw Error('No completed host canvas frame');
      gl.finish();state.png=renderer.domElement.toDataURL('image/png');
      if(afterFrame)state.extra=afterFrame();
    }catch(error){state.error=error.message;}
  });
  renderer.render=renderWrapper;window.requestAnimationFrame=wrapper;
  return {state,restore(){
    if(window.requestAnimationFrame!==wrapper||renderer.render!==renderWrapper)throw Error('Host capture ownership changed');
    if(rafDescriptor)Object.defineProperty(window,'requestAnimationFrame',rafDescriptor);else delete window.requestAnimationFrame;
    if(renderDescriptor)Object.defineProperty(renderer,'render',renderDescriptor);else delete renderer.render;
    if(window.requestAnimationFrame!==original||renderer.render!==nativeRender)throw Error('Host capture restoration failed');
  }};
}
