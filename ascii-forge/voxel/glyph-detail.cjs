const assert=require('node:assert/strict');
// QA image readback only. Magnify the existing native GPU PNG; never rasterize
// geometry or synthesize/sharpen glyphs. The game renderer remains unchanged.
async function glyphDetail(page,nativePng,mask){
  assert.ok(mask.visibleBounds&&mask.visiblePixels>0,'A real object mask is required');
  const result=await page.evaluate(async({png,mask})=>{
    const image=new Image();image.src='data:image/png;base64,'+png;await image.decode();
    const sx=image.naturalWidth/mask.width,sy=image.naturalHeight/mask.height,b=mask.visibleBounds;
    // Mask and native capture can straddle an adaptive resolution change.
    // Map pixel bounds through normalized canvas coordinates, with two-pixel padding.
    const x=Math.max(0,Math.floor(b.x*sx)-2),y=Math.max(0,Math.floor(b.y*sy)-2);
    const right=Math.min(image.naturalWidth,Math.ceil((b.x+b.width)*sx)+2);
    const bottom=Math.min(image.naturalHeight,Math.ceil((b.y+b.height)*sy)+2);
    const width=right-x,height=bottom-y;
    if(width<=0||height<=0)throw Error('Empty native glyph crop');
    const canvas=document.createElement('canvas');canvas.width=width*3;canvas.height=height*3;
    const context=canvas.getContext('2d');context.imageSmoothingEnabled=false;
    context.drawImage(image,x,y,width,height,0,0,canvas.width,canvas.height);
    return {png:canvas.toDataURL('image/png'),magnification:3,
      nativeSize:{width:image.naturalWidth,height:image.naturalHeight},nativeCrop:{x,y,width,height},
      outputSize:{width:canvas.width,height:canvas.height},
      source:'completed native game frame',resampling:'nearest-neighbour',requiresVisualReview:true};
  },{png:nativePng.toString('base64'),mask:{width:mask.width,height:mask.height,visibleBounds:mask.visibleBounds}});
  const {png,...metadata}=result,bytes=Buffer.from(png.split(',')[1],'base64');
  assert.equal(bytes.readUInt32BE(16),metadata.nativeCrop.width*3);
  assert.equal(bytes.readUInt32BE(20),metadata.nativeCrop.height*3);
  return {png:bytes,metadata};
}
module.exports={glyphDetail};
