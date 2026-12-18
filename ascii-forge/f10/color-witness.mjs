// QA readback inspection only; never generates/renders world pixels.
export function nearestChangedPixel(before,after,width,height,wordsPerPixel,target){
  if(![width,height,wordsPerPixel].every(n=>Number.isSafeInteger(n)&&n>0)||before.length!==after.length||
    before.length!==width*height*wordsPerPixel||!Array.isArray(target)||target.length!==2||!target.every(Number.isFinite))throw Error('Invalid color witness readback');
  let pixel=null,best=Infinity;
  for(let i=0;i<width*height;i++){
    let changed=false;for(let c=0;c<wordsPerPixel;c++)if(before[i*wordsPerPixel+c]!==after[i*wordsPerPixel+c]){changed=true;break;}
    if(!changed)continue;
    const x=i%width,y=Math.floor(i/width),distance=(x-target[0])**2+(y-target[1])**2;
    if(distance<best){best=distance;pixel=[x,y];}
  }
  return pixel;
}
