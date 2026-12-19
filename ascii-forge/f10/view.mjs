// Original host camera -> voxel ray/depth uniforms. No renderer, pass or RAF.
// Call in the original scene's onBeforeRender, after camera matrices are current.
export const forgeViewGLSL = `
uniform mat4 f10ViewProjection, f10InverseProjection, f10CameraWorld;
uniform vec4 f10Viewport;
uniform vec3 f10Eye;
vec3 f10Ray(vec2 fragment) {
  vec2 ndc = (fragment-f10Viewport.xy)/f10Viewport.zw*2.-1.;
  vec4 p = f10CameraWorld*f10InverseProjection*vec4(ndc,-1.,1.);
  return normalize(p.xyz/p.w-f10Eye);
}
vec4 f10Project(vec3 world) { return f10ViewProjection*vec4(world,1.); }
`;

const edges = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
export function createForgeView(THREE, volume) {
  const uniforms = {
    f10ViewProjection:{value:new THREE.Matrix4()},
    f10InverseProjection:{value:new THREE.Matrix4()},
    f10CameraWorld:{value:new THREE.Matrix4()},
    f10Viewport:{value:new THREE.Vector4()}, f10Eye:{value:new THREE.Vector3()}
  };
  const corners = Array.from({length:8},()=>new THREE.Vector4()), intersection = new THREE.Vector4();
  const scissor = new THREE.Vector4();
  let left,right,bottom,top;
  function include(p) {
    if(p.w<=1e-9)return;
    const x=p.x/p.w,y=p.y/p.w;
    left=Math.min(left,x);right=Math.max(right,x);bottom=Math.min(bottom,y);top=Math.max(top,y);
  }
  return {uniforms,scissor,
    update(camera,viewport) {
      if(!camera.isPerspectiveCamera||camera.coordinateSystem!==THREE.WebGLCoordinateSystem)
        throw Error('Forge requires the original WebGL perspective camera');
      if(!Number.isInteger(viewport.x)||!Number.isInteger(viewport.y)||
          !Number.isInteger(viewport.z)||!Number.isInteger(viewport.w)||viewport.z<=0||viewport.w<=0)
        throw Error('Forge viewport must use framebuffer pixels');
      uniforms.f10ViewProjection.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      uniforms.f10InverseProjection.value.copy(camera.projectionMatrixInverse);
      uniforms.f10CameraWorld.value.copy(camera.matrixWorld);
      uniforms.f10Viewport.value.copy(viewport);
      uniforms.f10Eye.value.setFromMatrixPosition(camera.matrixWorld);
      left=bottom=Infinity;right=top=-Infinity;let beyondFar=0;
      for(let i=0;i<8;i++) {
        const p=corners[i];
        p.set(volume.base[0]+(i&1?volume.size[0]*volume.voxelSize:0),
          volume.base[1]+(i&2?volume.size[1]*volume.voxelSize:0),
          volume.base[2]+(i&4?volume.size[2]*volume.voxelSize:0),1)
          .applyMatrix4(uniforms.f10ViewProjection.value);
        if(p.z>p.w)beyondFar++;
        if(p.z+p.w>=0)include(p);
      }
      // Project clipped edges too: projecting only eight corners crops volumes
      // crossing the near plane, including when walking inside a creation.
      for(let i=0;i<edges.length;i++) {
        const a=corners[edges[i][0]],b=corners[edges[i][1]],da=a.z+a.w,db=b.z+b.w;
        if((da<0)!==(db<0))include(intersection.lerpVectors(a,b,da/(da-db)));
      }
      if(beyondFar===8||right< -1||left>1||top< -1||bottom>1||left===Infinity) {
        scissor.set(0,0,0,0);return false;
      }
      const x=Math.max(viewport.x,Math.floor(viewport.x+(left+1)*viewport.z*.5)-1);
      const y=Math.max(viewport.y,Math.floor(viewport.y+(bottom+1)*viewport.w*.5)-1);
      const x1=Math.min(viewport.x+viewport.z,Math.ceil(viewport.x+(right+1)*viewport.z*.5)+1);
      const y1=Math.min(viewport.y+viewport.w,Math.ceil(viewport.y+(top+1)*viewport.w*.5)+1);
      scissor.set(x,y,Math.max(0,x1-x),Math.max(0,y1-y));return scissor.z>0&&scissor.w>0;
    }
  };
}
