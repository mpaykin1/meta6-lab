// One original-scene object. Source ray/surface bundles carry Lithium NOTICE.
import {createForgeView} from './view.mjs';
export function createForgeMesh(THREE,host,{volume,surfaces,uploader,shader,getTime,quality=0}){
  if(!host.renderer?.isWebGLRenderer||!host.scene?.isScene||!host.camera?.isPerspectiveCamera||
    typeof getTime!=='function'||!shader.notice||![0,1].includes(quality))throw Error('Invalid original Forge host');
  const renderer=host.renderer,gl=renderer.getContext(),view=createForgeView(THREE,volume),viewport=new THREE.Vector4();
  const uniforms={...view.uniforms,eye:view.uniforms.f10Eye,t:{value:0},scene:{value:0},
    dims:{value:new Int32Array(volume.size)},vBase:{value:new THREE.Vector3().fromArray(volume.base)},
    voxelSize:{value:volume.voxelSize},quality:{value:quality},filterMode:{value:0},farLOD:{value:0},
    cells:{value:volume.textures.cells},brickMask:{value:volume.textures.bricks},coarseCells:{value:volume.textures.coarse},
    ...Object.fromEntries(Object.entries(surfaces.textures).map(([key,value])=>[key,{value}]))};
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:shader.vertex,
    fragmentShader:shader.fragment,uniforms,depthTest:true,depthWrite:true,depthFunc:THREE.LessEqualDepth});
  material.userData.lithiumNotice=shader.notice;
  const mesh=new THREE.Mesh(geometry,material);mesh.name='Forge voxel ray';mesh.userData.asciiSkip=true;mesh.frustumCulled=false;mesh.renderOrder=1;
  let saved=null,enabled=false,disposed=false,submissions=0,lastTime=null;
  const live=()=>{if(disposed)throw Error('Forge mesh disposed');};
  function restore(){if(!saved)return;gl.scissor(saved[0],saved[1],saved[2],saved[3]);
    enabled?gl.enable(gl.SCISSOR_TEST):gl.disable(gl.SCISSOR_TEST);saved=null;}
  mesh.onBeforeRender=(current,scene,camera)=>{
    live();if(current!==renderer||scene!==host.scene||camera!==host.camera)throw Error('Forge used outside original scene/camera');
    if(saved)throw Error('Forge scissor scope is not reentrant');
    const time=getTime();if(!Number.isFinite(time))throw Error('Invalid original game clock');
    if(volume.dirtyBricks)uploader.flush();surfaces.update(time);uniforms.t.value=time;
    renderer.getCurrentViewport(viewport);
    // RenderTarget.viewport may be fractional; WebGL viewport arguments are GLint.
    viewport.set(viewport.x|0,viewport.y|0,viewport.z|0,viewport.w|0);view.update(camera,viewport);
    uniforms.farLOD.value=view.uniforms.f10Eye.value.y>40?1:0;
    // Query actual GL state: getScissor() is the default-target CSS rectangle,
    // not necessarily the active composer's framebuffer-pixel scissor.
    saved=gl.getParameter(gl.SCISSOR_BOX);enabled=gl.isEnabled(gl.SCISSOR_TEST);
    try{const s=view.scissor;gl.scissor(s.x,s.y,s.z,s.w);gl.enable(gl.SCISSOR_TEST);lastTime=time;}
    catch(error){restore();throw error;}
  };
  mesh.onAfterRender=()=>{restore();submissions++;};
  return {mesh,view,get submissions(){return submissions;},get lastTime(){return lastTime;},
    put(x,y,z,material){live();const changed=volume.put(x,y,z,material);if(changed)surfaces.markDirty();return changed;},
    dispose(){if(disposed)return;if(saved)throw Error('Cannot dispose during Forge draw');disposed=true;
      mesh.removeFromParent();geometry.dispose();material.dispose();}
  };
}
