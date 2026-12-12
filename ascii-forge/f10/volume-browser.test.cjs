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
          const check=(condition,message)=>{if(!condition)throw Error(message);};
          const canvas=document.querySelector('#c'),gl=canvas.getContext('webgl2',{antialias:false});
          check(gl,'WebGL2 unavailable');
          const renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:false});
          const zone={cx:48,cz:39,y0:20,w:26,d:28,h:43},source=build('city',[],'build',12,zone);
          const volume=createForgeVolume(THREE,source.cells,{sourceOrigin:[48,20,39],anchor:[12,4,-7]});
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
            const packets=volume.uploadDirty(packet=>{
              gl.activeTexture(gl.TEXTURE0);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
              for(const [key,origin,extent,bytes] of [
                ['cells',packet.cellOrigin,8,packet.cells],['bricks',packet.brickOrigin,1,packet.brick],['coarse',packet.coarseOrigin,4,packet.coarse]]){
                gl.bindTexture(gl.TEXTURE_3D,handles[key]);
                gl.texSubImage3D(gl.TEXTURE_3D,0,...origin,extent,extent,extent,gl.RED_INTEGER,gl.UNSIGNED_BYTE,bytes);
              }
              gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
            });
            check(packets===1,'Single edit uploaded more than one fine brick');
            check(read(handles.cells,...local)===replacement,'Dirty edit did not reach GPU');
            check(read(handles.bricks,...local.map(n=>Math.floor(n/8)))===1,'Dirty brick mask missing');
            const coarseLocal=local.map(n=>Math.floor(n/2)),coarseSize=volume.size.map(n=>n/2);
            const coarseIndex=coarseLocal[0]+coarseSize[0]*(coarseLocal[1]+coarseSize[1]*coarseLocal[2]);
            check(read(handles.coarse,...coarseLocal)===volume.textures.coarse.image.data[coarseIndex],'Dirty coarse material mismatch');
            check(gl.getError()===gl.NO_ERROR,'WebGL error after integer uploads');
            volume.dispose();
            check(Object.values(handles).every(handle=>!gl.isTexture(handle)),'GPU textures leaked on dispose');
            check(['t','P','g','W','H'].every(name=>window[name]==='occupied-'+name),'Occupied global collision');
            return {sourceCells:source.cells.length,integerTextures:3,dirtyPackets:packets,readback:true,texturesDisposed:true};
          }finally{
            gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(framebuffer);
            volume.dispose();renderer.resetState();renderer.dispose();
          }
        });
        assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,...result,errors}));
      }finally{await browser.close();}
    }
  }finally{await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
