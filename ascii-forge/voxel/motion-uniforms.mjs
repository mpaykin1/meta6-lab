// QA observer only: object-ID shaders must never replace the source camera.
export function motionUniforms(gl,program){
  if(!program||gl.getUniformLocation(program,'cells')===null||gl.getUniformLocation(program,'brickMask')===null||
    gl.getUniformLocation(program,'qaObjectIDs')!==null)return null;
  const locations=Object.fromEntries(['eye','fw','rt','up','lens','t','filterMode','quality'].map(key=>[key,gl.getUniformLocation(program,key)]));
  return Object.values(locations).every(value=>value!==null)?locations:null;
}
