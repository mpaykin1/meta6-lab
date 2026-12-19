const assert=require('node:assert/strict');

// Diagnostic-only pass. Reuse the actual source trace()/project(), actual cell
// textures and same-frame Atlas depth. ID=1 only at this seeded creation's cells;
// original terrain, terrace, trees and unrelated raster models never get IDs.
async function captureVisibleForgeMask(page,creation,{emptyOwnership=false,occlusionControl=false,depthStorageHint,waitForViewport=null,onInstalled,nativeFrameOnly=false}={}){
  assert.ok(['depth24','depth24-stencil8'].includes(depthStorageHint),'Explicit tested backend depth storage required');
  await page.evaluate(async({creation,emptyOwnership,occlusionControl,depthStorageHint,waitForViewport,nativeFrameOnly})=>{
    if(window.__forgeVisibleMask)throw Error('Mask capture already installed');
    const {build}=await import('/ascii-forge/voxel/parts.js');
    const zone={cx:48,cz:39,y0:20,w:26,d:28,h:43};
    const built=build(creation.entity,creation.properties,creation.action,creation.seed,zone,{variant:creation.variant});
    const canvas=document.querySelector('#c'),gl=canvas.getContext('webgl2');
    if(!gl||gl.isContextLost())throw Error('Mask requires live WebGL2');
    const ids=new Uint8Array(96*64*80);
    if(!emptyOwnership)for(const c of built.cells){
      if(c[0]<0||c[0]>=96||c[1]<0||c[1]>=64||c[2]<0||c[2]>=80)throw Error('Mask cell outside pinned volume');
      ids[c[0]+96*(c[1]+64*c[2])]=1;
    }
    const descriptor=Object.getOwnPropertyDescriptor(gl,'drawArrays'),original=gl.drawArrays;
    const state={result:null,error:null,sourceCells:built.cells.length};
    const programs=new Map();let primary=null;
    const inspect=program=>{
      if(programs.has(program))return programs.get(program);
      const shaders=gl.getAttachedShaders(program),fragment=shaders.find(s=>gl.getShaderParameter(s,gl.SHADER_TYPE)===gl.FRAGMENT_SHADER);
      const source=gl.getShaderSource(fragment);
      const kind=source.includes('Hit h=trace(eye,rd,250.,260)')?'volume':
        source.includes('gl_FragDepth=')&&source.includes('currentGeo')&&source.includes('glyphs')?'compose':null;
      const info={kind,source,shaders};programs.set(program,info);return info;
    };
    function measure(sourceProgram,info){
      const saved={program:gl.getParameter(gl.CURRENT_PROGRAM),vao:gl.getParameter(gl.VERTEX_ARRAY_BINDING),
        read:gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),draw:gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),
        renderbuffer:gl.getParameter(gl.RENDERBUFFER_BINDING),active:gl.getParameter(gl.ACTIVE_TEXTURE),
        viewport:gl.getParameter(gl.VIEWPORT),scissor:gl.getParameter(gl.SCISSOR_BOX),
        scissorEnabled:gl.isEnabled(gl.SCISSOR_TEST),depth:gl.isEnabled(gl.DEPTH_TEST),blend:gl.isEnabled(gl.BLEND),
        depthMask:gl.getParameter(gl.DEPTH_WRITEMASK),depthFunc:gl.getParameter(gl.DEPTH_FUNC),
        colorMask:gl.getParameter(gl.COLOR_WRITEMASK),clearColor:gl.getParameter(gl.COLOR_CLEAR_VALUE),clearDepth:gl.getParameter(gl.DEPTH_CLEAR_VALUE)};
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,resources={textures:[],shaders:[]};
      gl.activeTexture(gl.TEXTURE15);saved.tex2=gl.getParameter(gl.TEXTURE_BINDING_2D);saved.tex3=gl.getParameter(gl.TEXTURE_BINDING_3D);
      const alignment=gl.getParameter(gl.UNPACK_ALIGNMENT);
      try{
        const marker='void main(){';if(info.source.split(marker).length!==2)throw Error('Source volume main anchor changed');
        if(!info.source.includes('ivec3(96,64,80)'))throw Error('Pinned volume dimensions changed');
        const prefix=info.source.slice(0,info.source.indexOf(marker));
        const fragment=prefix+`uniform highp usampler3D qaObjectIDs;
void main(){vec2 uv=(2.*gl_FragCoord.xy-res)/res.y;vec3 rd=normalize(fw+(uv.x*rt+uv.y*up)/lens);
Hit h=trace(eye,rd,250.,260);if(h.m==0)discard;vec3 p=eye+rd*h.d;
ivec3 c=ivec3(clamp(floor((p-vBase-h.n*.002)/voxelSize),vec3(0),vec3(dims)-1.));
if(texelFetch(qaObjectIDs,c,0).r==0u)discard;frag=vec4(1.);
vec4 clip=project(p);if(clip.w<=0.)discard;gl_FragDepth=clamp(.5+.5*clip.z/clip.w,0.,1.);}`;
        const shader=gl.createShader(gl.FRAGMENT_SHADER);resources.shaders.push(shader);
        gl.shaderSource(shader,fragment);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
        const program=resources.program=gl.createProgram();
        gl.attachShader(program,info.shaders.find(s=>gl.getShaderParameter(s,gl.SHADER_TYPE)===gl.VERTEX_SHADER));
        gl.attachShader(program,shader);gl.linkProgram(program);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
        const attributes=Array.from({length:gl.getProgramParameter(program,gl.ACTIVE_ATTRIBUTES)},(_,i)=>gl.getActiveAttrib(program,i).name);
        if(attributes.some(name=>!name.startsWith('gl_')))throw Error('Mask expects source gl_VertexID triangle: '+attributes.join(','));
        gl.useProgram(program);
        for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
          const uniform=gl.getActiveUniform(program,i),to=gl.getUniformLocation(program,uniform.name);
          if(uniform.name==='qaObjectIDs'){gl.uniform1i(to,15);continue;}
          const from=gl.getUniformLocation(sourceProgram,uniform.name);if(from===null)throw Error('Missing source uniform '+uniform.name);
          const value=gl.getUniform(sourceProgram,from);
          if(uniform.name==='farLOD'&&value!==0)throw Error('Fine-cell ownership requires near source LOD');
          if(uniform.type===gl.FLOAT)gl.uniform1f(to,value);
          else if(uniform.type===gl.FLOAT_VEC2)gl.uniform2fv(to,value);
          else if(uniform.type===gl.FLOAT_VEC3)gl.uniform3fv(to,value);
          else if([gl.INT,gl.BOOL,gl.SAMPLER_2D,gl.SAMPLER_3D,gl.UNSIGNED_INT_SAMPLER_3D].includes(uniform.type))gl.uniform1i(to,value);
          else throw Error('Unsupported source uniform '+uniform.name);
        }
        {const error=gl.getError();if(error!==gl.NO_ERROR)throw Error('Mask uniforms GL '+error);}
        const own=gl.createTexture();resources.textures.push(own);gl.bindTexture(gl.TEXTURE_3D,own);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
        gl.texImage3D(gl.TEXTURE_3D,0,gl.R8UI,96,64,80,0,gl.RED_INTEGER,gl.UNSIGNED_BYTE,ids);
        for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,key,gl.NEAREST);
        for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,key,gl.CLAMP_TO_EDGE);
        const color=gl.createTexture();resources.textures.push(color);gl.bindTexture(gl.TEXTURE_2D,color);
        gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);
        const fb=resources.framebuffer=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
        const depth=resources.depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
        // Default context has antialias:false; copy its actual depth precision.
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);const bits=gl.getParameter(gl.DEPTH_BITS),stencil=gl.getParameter(gl.STENCIL_BITS);
        if(stencil!==0||![16,24,32].includes(bits))throw Error('Unsupported source depth attachment');
        // The caller names its tested backend storage. Do not guess a format
        // by issuing invalid blits, suppress GL errors or drop source depth.
        const formats=[bits===24?(depthStorageHint==='depth24-stencil8'?gl.DEPTH24_STENCIL8:gl.DEPTH_COMPONENT24):bits===16?gl.DEPTH_COMPONENT16:gl.DEPTH_COMPONENT32F];
        let copied=false,depthStorage=null;
        for(const format of formats){
          gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.RENDERBUFFER,null);
          gl.renderbufferStorage(gl.RENDERBUFFER,format,w,h);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER,format===gl.DEPTH24_STENCIL8?gl.DEPTH_STENCIL_ATTACHMENT:gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
          gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
          if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Mask framebuffer incomplete');
          gl.disable(gl.SCISSOR_TEST);gl.colorMask(true,true,true,true);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);
          {const error=gl.getError();if(error!==gl.NO_ERROR)throw Error('Mask attachments GL '+error);}
          gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
          const error=gl.getError();
          if(error===gl.NO_ERROR){copied=true;depthStorage=format;break;}
          if(error!==gl.INVALID_OPERATION)throw Error('Source Atlas depth copy GL '+error);
        }
        if(!copied)throw Error('No compatible same-precision source depth attachment');
        if(occlusionControl){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.depthMask(true);gl.clearDepth(0);gl.clear(gl.DEPTH_BUFFER_BIT);}
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
        gl.depthFunc(saved.depthFunc);gl.depthMask(false);
        gl.bindVertexArray(saved.vao);gl.useProgram(program);original.call(gl,gl.TRIANGLES,0,3);
        const pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        if(gl.getError()!==gl.NO_ERROR)throw Error('Mask draw/readback failed');
        const rect=canvas.getBoundingClientRect(),overlays=[...document.querySelectorAll('#controls button,#forgeMenu')]
          .filter(element=>element.getClientRects().length).map(element=>element.getBoundingClientRect());
        let visible=0,edgePixels=0,minX=w,minY=h,maxX=-1,maxY=-1;for(let i=0;i<pixels.length;i+=4)if(pixels[i]===255&&pixels[i+1]===255&&pixels[i+2]===255){
          const pixel=i/4,x=rect.left+(pixel%w+.5)*rect.width/w,y=rect.top+(h-1-Math.floor(pixel/w)+.5)*rect.height/h;
          if(overlays.some(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom))pixels[i]=pixels[i+1]=pixels[i+2]=0;
          else {visible++;const px=pixel%w,py=Math.floor(pixel/w);minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);if(px===0||px===w-1||py===0||py===h-1)edgePixels++;}
        }
        const out=document.createElement('canvas');out.width=w;out.height=h;const context=out.getContext('2d');
        const flipped=new Uint8ClampedArray(pixels.length);for(let y=0;y<h;y++)flipped.set(pixels.subarray(y*w*4,(y+1)*w*4),(h-y-1)*w*4);
        context.putImageData(new ImageData(flipped,w,h),0,0);
        const sourceView={viewport:Array.from(saved.viewport)};
        for(const key of ['eye','fw','rt','up','lens','t','filterMode','quality']){const value=gl.getUniform(sourceProgram,gl.getUniformLocation(sourceProgram,key));sourceView[key]=ArrayBuffer.isView(value)?Array.from(value):value;}
        return {width:w,height:h,visiblePixels:visible,areaFraction:visible/(w*h),sourceCells:built.cells.length,
          sameFrameAtlasDepth:true,sourceView,depthStorage,sourceDepthBits:bits,emptyOwnership,occlusionControl,edgePixels,
          visibleBounds:visible?{x:minX,y:h-1-maxY,width:maxX-minX+1,height:maxY-minY+1}:null,
          excludedOverlayRects:overlays.length,mask:out.toDataURL('image/png')};
      }finally{
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,saved.read);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,saved.draw);
        gl.bindRenderbuffer(gl.RENDERBUFFER,saved.renderbuffer);gl.useProgram(saved.program);gl.bindVertexArray(saved.vao);
        gl.viewport(...saved.viewport);gl.scissor(...saved.scissor);gl.depthFunc(saved.depthFunc);gl.depthMask(saved.depthMask);
        gl.colorMask(...saved.colorMask);gl.clearColor(...saved.clearColor);gl.clearDepth(saved.clearDepth);
        for(const [key,on] of [[gl.SCISSOR_TEST,saved.scissorEnabled],[gl.DEPTH_TEST,saved.depth],[gl.BLEND,saved.blend]])on?gl.enable(key):gl.disable(key);
        gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,saved.tex2);gl.bindTexture(gl.TEXTURE_3D,saved.tex3);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT,alignment);gl.activeTexture(saved.active);
        if(resources.framebuffer)gl.deleteFramebuffer(resources.framebuffer);if(resources.depth)gl.deleteRenderbuffer(resources.depth);
        if(resources.program)gl.deleteProgram(resources.program);for(const s of resources.shaders)gl.deleteShader(s);for(const t of resources.textures)gl.deleteTexture(t);
      }
    }
    const wrapper=function(...args){
      if(!state.result&&!state.error)try{
        const program=gl.getParameter(gl.CURRENT_PROGRAM),info=inspect(program),onscreen=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null;
        if(info.kind==='volume')primary={program,info};
        const ready=!waitForViewport||(innerWidth===waitForViewport.width&&innerHeight===waitForViewport.height&&
          canvas.clientWidth===waitForViewport.width&&canvas.clientHeight===waitForViewport.height);
        if((!nativeFrameOnly||window.__voxelFrameCapture?.state.active)&&ready&&onscreen&&(info.kind==='volume'||info.kind==='compose')&&primary)state.result=measure(primary.program,primary.info);
      }catch(error){state.error=error.message;}
      return original.apply(this,args);
    };
    gl.drawArrays=wrapper;
    window.__forgeVisibleMask={state,restore(){
      if(gl.drawArrays!==wrapper)throw Error('Mask hook ownership changed');
      if(descriptor)Object.defineProperty(gl,'drawArrays',descriptor);else delete gl.drawArrays;
      if(gl.drawArrays!==original)throw Error('Mask hook restoration failed');delete window.__forgeVisibleMask;
    }};
  },{creation,emptyOwnership,occlusionControl,depthStorageHint,waitForViewport,nativeFrameOnly});
  let state;
  try{
    if(onInstalled)await onInstalled();
    await page.waitForFunction(()=>window.__forgeVisibleMask.state.result||window.__forgeVisibleMask.state.error,null,{polling:100,timeout:30000});
    state=await page.evaluate(()=>window.__forgeVisibleMask.state);
  }finally{await page.evaluate(()=>window.__forgeVisibleMask.restore());}
  assert.equal(state.error,null);
  const {mask,...result}=state.result;
  return {...result,hooksRestored:true,png:Buffer.from(mask.split(',')[1],'base64')};
}
module.exports={captureVisibleForgeMask};
