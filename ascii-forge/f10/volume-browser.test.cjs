const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {createServer}=require('node:http');
const path=require('node:path');
const {chromium,webkit}=require(process.env.F10_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'../..');

async function main(){
  const server=createServer(async(req,res)=>{
    if(req.url==='/test')return res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><link rel=icon href=data:,><canvas id=c></canvas>');
    const filename=path.resolve(root,'.'+req.url);
    if(!filename.startsWith(root+path.sep))return res.writeHead(403).end();
    try{res.writeHead(200,{'Content-Type':'text/javascript'}).end(await readFile(filename));}
    catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    for(const engine of (process.env.F10_BROWSERS||'chromium,webkit').split(',')){
      const browser=await ({chromium,webkit}[engine]).launch({headless:true,
        ...(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
      try{
        const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
        const errors=[];page.on('pageerror',e=>errors.push(e.message));
        page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
        await page.addInitScript(()=>{for(const name of ['t','P','g','W','H'])window[name]='occupied-'+name;});
        await page.goto(`http://127.0.0.1:${server.address().port}/test`);
        const result=await page.evaluate(async()=>{
          const THREE=await import('/games/twilight-isles/lib/three.module.js');
          const {build}=await import('/ascii-forge/voxel/parts.js');
          const {createForgeVolume}=await import('/ascii-forge/f10/volume.mjs');
          const {createForgeUploader}=await import('/ascii-forge/f10/upload.mjs');
          const check=(condition,message)=>{if(!condition)throw Error(message);};
          const canvas=document.querySelector('#c'),gl=canvas.getContext('webgl2',{antialias:false});
          check(gl,'WebGL2 unavailable');
          const renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:false});
          const zone={cx:48,cz:39,y0:20,w:26,d:28,h:43},source=build('city',[],'build',12,zone);
          const volume=createForgeVolume(THREE,source.cells,{sourceOrigin:[48,20,39],anchor:[12,4,-7]});
          const uploader=createForgeUploader(THREE,renderer,volume);
          const handles={};
          for(const [key,texture] of Object.entries(volume.textures)){
            renderer.initTexture(texture);handles[key]=renderer.properties.get(texture).__webglTexture;
            check(gl.isTexture(handles[key]),'Missing GPU texture '+key);
          }
          const framebuffer=gl.createFramebuffer();
          const read=(handle,x,y,z)=>{
            gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
            gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,handle,0,z);
            check(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE,'Integer layer is not readable');
            const value=new Uint8Array(1);gl.readPixels(x,y,1,1,gl.RED_INTEGER,gl.UNSIGNED_BYTE,value);return value[0];
          };
          try{
            for(let i=0;i<source.cells.length;i+=Math.max(1,Math.floor(source.cells.length/20))){
              const c=source.cells[i],local=c.slice(0,3).map((n,a)=>n-volume.sourceMinimum[a]);
              check(read(handles.cells,...local)===c[3],'Source material GPU mismatch');
            }
            const sourceCell=source.cells[0],local=sourceCell.slice(0,3).map((n,a)=>n-volume.sourceMinimum[a]);
            const replacement=sourceCell[3]%20+1;volume.put(...local,replacement);
            // A real host can leave unpack state/PBO behind. The production
            // uploader must normalize it temporarily and restore it even on error.
            const names=[gl.UNPACK_ALIGNMENT,gl.UNPACK_FLIP_Y_WEBGL,gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,
              gl.UNPACK_ROW_LENGTH,gl.UNPACK_IMAGE_HEIGHT,gl.UNPACK_SKIP_PIXELS,gl.UNPACK_SKIP_ROWS,gl.UNPACK_SKIP_IMAGES];
            const prior=names.map(n=>gl.getParameter(n)),sentinel=[8,true,true,17,19,1,2,1];
            const pbo=gl.createBuffer();gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,pbo);gl.bufferData(gl.PIXEL_UNPACK_BUFFER,16,gl.STATIC_DRAW);
            names.forEach((n,i)=>gl.pixelStorei(n,sentinel[i]));
            const copies=[],methods=['texSubImage3D','texImage3D','texStorage3D'],originals={},descriptors={};
            for(const name of methods){
              originals[name]=gl[name];descriptors[name]=Object.getOwnPropertyDescriptor(gl,name);
              gl[name]=function(...args){copies.push({name,extent:args.slice(5,8),bytes:args[10]?.byteLength});return originals[name].apply(this,args);};
            }
            const assertState=()=>{
              check(names.every((n,i)=>gl.getParameter(n)===sentinel[i]),'Host unpack state changed');
              check(gl.getParameter(gl.PIXEL_UNPACK_BUFFER_BINDING)===pbo,'Host unpack buffer changed');
              check(gl.getParameter(gl.FRAMEBUFFER_BINDING)===framebuffer,'Host framebuffer changed');
            };
            let packets,multi;
            try{
              packets=uploader.flush();assertState();
              check(packets===1&&copies.length===3,'Dirty upload must be exactly three sparse writes');
              check(copies.every(c=>c.name==='texSubImage3D'),'Full texture upload after edit');
              check(copies.map(c=>c.bytes).join(',')==='512,1,64','Dirty upload byte budget mismatch');
              check(copies.map(c=>c.extent.join('x')).join(',')==='8x8x8,1x1x1,4x4x4','Dirty upload extent mismatch');
              check(uploader.flush()===0&&copies.length===3,'Clean frame uploaded textures');assertState();
              // A real failed host copy keeps edits pending, restores state,
              // and permits a successful subsequent public API upload.
              volume.put(...local,sourceCell[3]);
              const original=renderer.copyTextureToTexture3D;
              let calls=0;
              renderer.copyTextureToTexture3D=function(...args){if(++calls===2)throw Error('host copy interrupted');return original.apply(this,args);};
              let rejected=false;
              try{uploader.flush();}catch(error){rejected=error.message==='host copy interrupted';}
              finally{renderer.copyTextureToTexture3D=original;}
              check(rejected&&volume.dirtyBricks===1,'Failed copy lost pending edits');assertState();
              check(uploader.flush()===1,'Failed copy could not retry');assertState();
              volume.put(...local,replacement);check(uploader.flush()===1,'Second edit not uploaded');assertState();
              const key=p=>p.map(n=>Math.floor(n/8)).join(',');
              const other=source.cells.find(c=>key(c.slice(0,3).map((n,a)=>n-volume.sourceMinimum[a]))!==key(local));
              check(other,'Catalog fixture needs distinct dirty bricks');
              multi=[sourceCell,other].map(c=>({at:c.slice(0,3).map((n,a)=>n-volume.sourceMinimum[a]),material:c[3]%20+2}));
              for(const edit of multi)volume.put(...edit.at,edit.material);
              check(uploader.flush()===2,'Two dirty bricks did not upload independently');assertState();
              check(copies.slice(-6).every(c=>c.name==='texSubImage3D')&&copies.slice(-6).reduce((n,c)=>n+c.bytes,0)===1154,'Two-brick upload budget mismatch');
            }finally{
              for(const name of methods){if(descriptors[name])Object.defineProperty(gl,name,descriptors[name]);else delete gl[name];check(gl[name]===originals[name],'GL hook restoration failed');}
              names.forEach((n,i)=>gl.pixelStorei(n,prior[i]));gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);gl.deleteBuffer(pbo);
            }
            check(packets===1,'Single edit uploaded more than one fine brick');
            for(const edit of multi)check(read(handles.cells,...edit.at)===edit.material,'Dirty edit did not reach its GPU location');
            check(read(handles.bricks,...local.map(n=>Math.floor(n/8)))===1,'Dirty brick mask missing');
            const coarseLocal=local.map(n=>Math.floor(n/2)),coarseSize=volume.size.map(n=>n/2);
            const coarseIndex=coarseLocal[0]+coarseSize[0]*(coarseLocal[1]+coarseSize[1]*coarseLocal[2]);
            check(read(handles.coarse,...coarseLocal)===volume.textures.coarse.image.data[coarseIndex],'Dirty coarse material mismatch');
            check(gl.getError()===gl.NO_ERROR,'WebGL error after integer uploads');
            check(renderer.info.memory.textures===3,'CPU source descriptors allocated GPU textures');
            uploader.dispose();uploader.dispose();
            let disposedRejected=false;try{uploader.flush();}catch(e){disposedRejected=/disposed/.test(e.message);}
            check(disposedRejected,'Disposed uploader accepted a flush');
            check(Object.values(handles).every(handle=>gl.isTexture(handle)),'Uploader destroyed caller-owned textures');
            volume.dispose();
            check(Object.values(handles).every(handle=>!gl.isTexture(handle)),'GPU textures leaked on dispose');
            check(['t','P','g','W','H'].every(name=>window[name]==='occupied-'+name),'Occupied global collision');
            return {sourceCells:source.cells.length,integerTextures:3,dirtyPackets:packets,bytesPerDirtyBrick:577,
              publicHostUploader:true,hostUnpackStateRestored:true,partialCopyRetried:true,multipleBricksReadback:true,readback:true,texturesDisposed:true};
          }finally{
            gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(framebuffer);
            uploader.dispose();volume.dispose();renderer.resetState();renderer.dispose();
          }
        });
        assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,...result,errors}));
      }finally{await browser.close();}
    }
  }finally{await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
