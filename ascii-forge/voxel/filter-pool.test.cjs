// GPU diagnostic of actual filter functions. Fixtures are not a game/world demo.
const assert=require('node:assert/strict'),vm=require('node:vm');
const {readFile}=require('node:fs/promises'),{createServer}=require('node:http');
const path=require('node:path');
const {chromium,webkit}=require(process.env.FORGE_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'../..');
function section(s,a,b){const start=s.indexOf(a),end=s.indexOf(b,start);assert.ok(start>=0&&end>start,a);return s.slice(start,end);}
function runtime(s){return section(s,'let targets=null,prev=null,',' let camera=null,');}
async function main(){
  const baseline=(await readFile(path.join(root,'reference/atlas-lithium-3/index.html'),'utf8')).replace(/\r\n/g,'\n');
  const candidate=(await readFile(path.join(__dirname,'index.html'),'utf8')).replace(/\r\n/g,'\n');
  const context={prog:(vertex,fragment)=>({vertex,fragment})};
  const shaders=vm.runInNewContext(section(candidate,'const livingSurfacesGLSL=','// Optional Three.js adapter:')+
    section(candidate,'const common=','const vs=')+section(candidate,'const sv=','const sf=')+
    section(candidate,' const filterCommon=',' let targets=null,')+'\n({temporal,atrous,compose,sv})',context);
  const atlas=section(candidate,"const ac=document.createElement('canvas');",'texture(1,ac.width,ac.height,ac,false);');
  const server=createServer((req,res)=>res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><canvas width="64" height="96"></canvas>'));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{for(const engine of (process.env.FORGE_BROWSERS||'chromium,webkit').split(',')){
    const browser=await ({chromium,webkit}[engine]).launch({headless:true,...(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
    try{
      const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(`http://127.0.0.1:${server.address().port}/`);
      const result=await page.evaluate(({baseline,candidate,shaders,atlas})=>{
        const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2',{antialias:false,alpha:false});
        if(!gl)throw Error('WebGL2 required');
        const check=(ok,message)=>{if(!ok)throw Error(message);},programs=[];
        function prog(v,f){
          const p=gl.createProgram(),handles=[];
          try{for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
            const shader=gl.createShader(type);handles.push(shader);gl.shaderSource(shader,code);gl.compileShader(shader);
            check(gl.getShaderParameter(shader,gl.COMPILE_STATUS),gl.getShaderInfoLog(shader));gl.attachShader(p,shader);
          }gl.linkProgram(p);check(gl.getProgramParameter(p,gl.LINK_STATUS),gl.getProgramInfoLog(p));programs.push(p);return {p,u:{}};
          }finally{for(const shader of handles)gl.deleteShader(shader);}
        }
        const loc=(o,key)=>Object.hasOwn(o.u,key)?o.u[key]:(o.u[key]=gl.getUniformLocation(o.p,key));
        let frame=0;
        function uniforms(o,scene,E,F,R,U,lens){gl.useProgram(o.p);
          gl.uniform1f(loc(o,'t'),frame*.07);gl.uniform1i(loc(o,'scene'),scene);gl.uniform2f(loc(o,'res'),canvas.width,canvas.height);
          gl.uniform3fv(loc(o,'eye'),E);gl.uniform3fv(loc(o,'fw'),F);gl.uniform3fv(loc(o,'rt'),R);gl.uniform3fv(loc(o,'up'),U);
          gl.uniform1f(loc(o,'lens'),lens);gl.uniform1i(loc(o,'glyphs'),1);
        }
        const glyphCanvas=new Function(atlas+'return ac;')(),glyph=gl.createTexture(),empty=gl.createVertexArray();
        gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,glyph);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,glyphCanvas);
        for(const name of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,name,gl.LINEAR);
        for(const name of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,name,gl.CLAMP_TO_EDGE);
        const fixture=prog(shaders.sv,`#version 300 es
precision highp float;precision highp int;uniform int frame;
layout(location=0)out vec4 color;layout(location=1)out vec4 geometry;
void main(){vec2 p=gl_FragCoord.xy;int m=int(floor(p.x/8.)+floor(p.y/12.))%21;
float depth=8.+floor(p.y/16.)*.5;float d=floor(depth/256.*65535.+.5);
geometry=vec4(floor(d/256.),mod(d,256.),float(int(p.x/12.)%6+1),float(m))/255.;
color=vec4(.35+.15*sin(p.x*.2+float(frame)*.7),.4+.1*cos(p.y*.3+float(frame)*.6),.2+.1*sin(p.y*.2+p.x*.1),1.);}`);
        function create(source){
          const shaderPrograms=['temporal','atrous','compose'].map(key=>prog(shaders[key].vertex,shaders[key].fragment));
          return new Function('gl','canvas','temporal','atrous','compose','empty','loc','uniforms',
            'let revision=0;'+source+`;return {
              allocate:allocTargets,targets:()=>targets,reset:()=>prev=null,
              render:(E,F,R,U,lens,r)=>{revision=r;postprocess(E,F,R,U,lens);},
              dispose:()=>{for(const f of targets.all){gl.deleteFramebuffer(f.fb);for(const t of f.tex)gl.deleteTexture(t);}}
            };`)(gl,canvas,...shaderPrograms,empty,loc,uniforms);
        }
        const E=[0,4,10],F=[0,0,-1],R=[1,0,0],U=[0,1,0];
        function run(source,expected){
          const state=create(source),native=gl.texImage2D,descriptor=Object.getOwnPropertyDescriptor(gl,'texImage2D');
          let bytes=0,allocations=0;
          gl.texImage2D=function(...args){
            check(args[1]===0&&args[2]===gl.RGBA8&&args[3]===canvas.width&&args[4]===canvas.height&&
              args[6]===gl.RGBA&&args[7]===gl.UNSIGNED_BYTE&&args[8]===null,'Unexpected filter storage format');
            allocations++;bytes+=args[3]*args[4]*4;return native.apply(this,args);
          };
          try{check(state.allocate(),'Source allocation failed');}
          finally{if(descriptor)Object.defineProperty(gl,'texImage2D',descriptor);else delete gl.texImage2D;}
          const targets=state.targets(),textures=targets.all.flatMap(f=>f.tex);
          check(allocations===textures.length,'Untracked filter texture allocation');
          const output=[],pixels=new Uint8Array(canvas.width*canvas.height*4);let mismatches=0;
          try{for(frame=0;frame<24;frame++){
            gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clearColor(.01,.02,.03,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
            gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(empty);
            gl.bindFramebuffer(gl.FRAMEBUFFER,targets.raw.fb);gl.useProgram(fixture.p);gl.uniform1i(loc(fixture,'frame'),frame);gl.drawArrays(gl.TRIANGLES,0,3);
            if(frame%7===0)state.reset();E[0]=frame<8?0:Math.sin(frame*.3)*.02;
            state.render(E,F,R,U,1.05,Math.floor(frame/5));
            check(gl.getError()===gl.NO_ERROR,'Filter GPU error at frame '+frame);
            gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
            check(gl.getError()===gl.NO_ERROR,'Filter readback error at frame '+frame);
            if(expected){for(let i=0;i<pixels.length;i++)if(pixels[i]!==expected[frame][i])mismatches++;}
            else output.push(pixels.slice());
          }}finally{state.dispose();check(textures.every(t=>!gl.isTexture(t)),'Filter texture handles leaked');}
          return {output,mismatches,textures:textures.length,framebuffers:targets.all.length,bytes};
        }
        const original=run(baseline),optimized=run(candidate,original.output);
        check(original.output.some(bytes=>new Set(bytes).size>8),'GPU fixture output blank');
        check(optimized.mismatches===0,'Filter output differs: '+optimized.mismatches+' bytes');
        let negativeControl=null;
        if(candidate.includes('gl.drawBuffers(colorAndGeo);')){
          const broken=candidate.replace('gl.drawBuffers(colorAndGeo);','/* diagnostic mutation: lost MRT restoration */');
          try{negativeControl=run(broken,original.output).mismatches>0;}catch(error){negativeControl=/Filter GPU error|Filter output/.test(error.message);}
          check(negativeControl,'Missing MRT restoration mutation survived');
        }
        for(const p of programs)gl.deleteProgram(p);gl.bindVertexArray(null);gl.deleteVertexArray(empty);gl.deleteTexture(glyph);
        return {frames:24,exactRGBA:true,baselineTextures:original.textures,candidateTextures:optimized.textures,
          baselineFramebuffers:original.framebuffers,candidateFramebuffers:optimized.framebuffers,
          baselineBytes:original.bytes,candidateBytes:optimized.bytes,negativeControl,fixture:'GPU diagnostic pattern; not a game frame',physicalPhoneGate:'UNVERIFIED'};
      },{baseline:runtime(baseline),candidate:runtime(candidate),shaders,atlas});
      assert.deepEqual(errors,[]);
      assert.equal(result.baselineTextures,8);assert.equal(result.baselineFramebuffers,5);
      assert.equal(result.candidateTextures,7);assert.equal(result.candidateFramebuffers,4);
      assert.equal(result.candidateBytes*8,result.baselineBytes*7);
      assert.equal(result.negativeControl,true,'MRT restoration negative control must execute');
      console.log(JSON.stringify({engine,...result}));
    }finally{await browser.close();}
  }}finally{await new Promise(resolve=>server.close(resolve));}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
