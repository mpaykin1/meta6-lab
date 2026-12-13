// Diagnostic scope only. Observe native draws; do not schedule frames or render.
function installSourceDrawProbeInPage(){
  if(window.__forgeSourceDraw)throw Error('Source draw probe already installed');
  const gl=document.querySelector('#c').getContext('webgl2'),native=gl.drawArrays;
  const descriptor=Object.getOwnPropertyDescriptor(gl,'drawArrays'),programs=new Map();
  let serial=0,lastDraw=null,lastNative=null;
  const wrapper=function(...args){
    const result=native.apply(this,args),program=gl.getParameter(gl.CURRENT_PROGRAM);
    if(!programs.has(program)){
      const source=['cells','brickMask','t','filterMode','quality'].map(key=>gl.getUniformLocation(program,key));
      programs.set(program,source.every(v=>v!==null)?source:null);
    }
    const locations=programs.get(program);
    if(locations)lastDraw={volumeDrawSerial:++serial,hostShaderTime:gl.getUniform(program,locations[2]),
      filterMode:gl.getUniform(program,locations[3]),quality:gl.getUniform(program,locations[4]),
      viewport:Array.from(gl.getParameter(gl.VIEWPORT)),observedMs:performance.now()};
    return result;
  };
  gl.drawArrays=wrapper;
  window.__forgeSourceDraw={
    snapshot(){return {lastDraw,lastNative};},
    recordNative(){lastNative=lastDraw?{...lastDraw,capturedMs:performance.now()}:null;},
    restore(){
      if(gl.drawArrays!==wrapper)throw Error('Source draw probe ownership changed');
      if(descriptor)Object.defineProperty(gl,'drawArrays',descriptor);else delete gl.drawArrays;
      if(gl.drawArrays!==native||Object.hasOwn(gl,'drawArrays')!==Boolean(descriptor))throw Error('Source draw descriptor restoration failed');
      programs.clear();delete window.__forgeSourceDraw;
    }};
}
async function installSourceDrawProbe(page){return page.evaluate(installSourceDrawProbeInPage);}
module.exports={installSourceDrawProbe,installSourceDrawProbeInPage};
