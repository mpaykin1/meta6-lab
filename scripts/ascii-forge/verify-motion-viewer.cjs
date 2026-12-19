// Rebuild/review actual capture artifacts; never generate replacement game images.
const assert=require('node:assert/strict'),path=require('node:path');
const {readFile,readdir}=require('node:fs/promises'),{createHash}=require('node:crypto');
const {writeMotionViewer,validateMotionPair,validateMotionEvents}=require('../../ascii-forge/voxel/motion-replay.cjs');
async function main(){
  const folders=process.argv.slice(2);assert.ok(folders.length,'Pass actual voxel capture artifact directories');
  const cases=[];
  for(const folder of folders){
    const output=path.resolve(folder),names=(await readdir(output)).filter(n=>n.endsWith('-motion.json')).sort();
    assert.ok(names.length,'No recorded motion reports in '+output);
    for(const source of names){
      const report=JSON.parse(await readFile(path.join(output,source),'utf8'));
      assert.equal(report.sameCallbackPairing,true);assert.equal(report.sampledFrameVisibilityGate,'PASS');
      const viewport=report.viewport||(JSON.parse(await readFile(path.join(output,source.split('-')[0]+'-report.json'),'utf8'))).viewport;
      const pointerType=report.events[0].pointerType;validateMotionEvents(report.events,pointerType,Boolean(report.cancelFirst));
      for(const frame of report.frames){
        for(const key of ['file','maskFile','glyphFile'])assert.equal(path.basename(frame[key]),frame[key],'Capture path must stay in artifact directory');
        const png=await readFile(path.join(output,frame.file));
        assert.equal(createHash('sha256').update(png).digest('hex'),frame.sha256,'Actual native frame changed');
        validateMotionPair(frame.visibleObjectMask,png,frame.camera);
        for(const key of ['maskFile','glyphFile'])assert.equal((await readFile(path.join(output,frame[key]))).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
      }
      cases.push({output,source,viewport,pointerType,frames:report.frames});
    }
  }
  const playwright=require(process.env.FORGE_PLAYWRIGHT||'playwright');
  for(const engine of ['chromium','webkit']){
    const browser=await playwright[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
    try{
      const page=await browser.newPage();
      for(const item of cases){
        const result=await writeMotionViewer(page,{...item,name:engine+'-review-'+item.source.replace(/-motion\.json$/,'')});
        console.log(JSON.stringify({viewerEngine:engine,browserVersion:browser.version(),source:item.source,viewport:item.viewport,verifiedNativeFrames:item.frames.length,...result}));
      }
    }finally{await browser.close();}
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
