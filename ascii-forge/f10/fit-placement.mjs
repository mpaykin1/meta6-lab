// QA placement: move the creation, preserve the original camera and game clock.
export function fitPlacement(THREE,camera,size,{margin=.08,maxDistance=200}={}){
  if(!camera.isPerspectiveCamera||size.length!==3||!size.every(v=>Number.isFinite(v)&&v>0)||
    !Number.isFinite(margin)||margin<=0||margin>=.5||!Number.isFinite(maxDistance)||maxDistance<=camera.near)
    throw Error('Invalid creation fit request');
  const eye=camera.getWorldPosition(new THREE.Vector3()),forward=camera.getWorldDirection(new THREE.Vector3());
  const center=new THREE.Vector3(),point=new THREE.Vector3(),limit=1-margin*2;
  function fits(distance){
    center.copy(eye).addScaledVector(forward,distance);
    for(let i=0;i<8;i++){
      point.set(center.x+(i&1?1:-1)*size[0]/2,center.y+(i&2?1:-1)*size[1]/2,center.z+(i&4?1:-1)*size[2]/2).project(camera);
      if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.z< -1||point.z>1||Math.abs(point.x)>limit||Math.abs(point.y)>limit)return false;
    }
    return true;
  }
  if(!fits(maxDistance))throw Error('Creation does not fit within placement range');
  let low=0,high=maxDistance;
  for(let i=0;i<48;i++){const mid=(low+high)/2;if(fits(mid))high=mid;else low=mid;}
  fits(high);
  return {distance:high,center:center.toArray(),margin};
}
