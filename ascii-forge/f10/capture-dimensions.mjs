// Original full-frame render target may lag canvas resolution during adaptation.
export function captureDimensions(viewport,nativeWidth,nativeHeight,css){
  if(!Array.isArray(viewport)||viewport.length!==4||viewport[0]!==0||viewport[1]!==0||
    ![viewport[2],viewport[3],nativeWidth,nativeHeight,css?.width,css?.height].every(n=>Number.isSafeInteger(n)&&n>0))throw Error('Invalid full-frame capture dimensions');
  const aspect=css.width/css.height;
  for(const [w,h] of [[viewport[2],viewport[3]],[nativeWidth,nativeHeight]])
    if(Math.abs(w-h*aspect)>1)throw Error('Capture aspect differs from original viewport');
  return {source:[viewport[2],viewport[3]],native:[nativeWidth,nativeHeight],mapping:'full-frame normalized UV; diagnostic source overlap only'};
}
