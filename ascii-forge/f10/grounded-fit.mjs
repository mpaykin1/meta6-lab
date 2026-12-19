import {groundPlacement} from './ground-placement.mjs';
// Creation-time candidate search. Projected BOX area is a ranking proxy only;
// final native silhouette/occlusion must be tested by the original renderer.
export function findGroundedFit(THREE,camera,cells,{terrainSize,heightAt,voxelSize=.16,margin=.08,
  distances=[8,10,12,14,16,20,24,28,32],offsets=[0,-4,4,-8,8,-12,12],occupiedCorners=false}={}){
  if(!camera?.isPerspectiveCamera||!Array.isArray(cells)||!cells.length||!Number.isFinite(margin)||margin<=0||margin>=.5||
    !Array.isArray(distances)||!distances.length||!distances.every(n=>Number.isFinite(n)&&n>0)||
    !Array.isArray(offsets)||!offsets.length||!offsets.every(Number.isFinite))throw Error('Invalid grounded fit');
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
  for(const c of cells)for(let i=0;i<3;i++){low[i]=Math.min(low[i],c[i]);high[i]=Math.max(high[i],c[i]+1);}
  const eye=camera.getWorldPosition(new THREE.Vector3()),forward=camera.getWorldDirection(new THREE.Vector3());
  const right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0).normalize(),point=new THREE.Vector3(),center=new THREE.Vector3();
  const limit=1-margin*2;let best=null;
  for(const distance of distances)for(const offset of offsets){
    center.copy(eye).addScaledVector(forward,distance).addScaledVector(right,offset);
    const anchorXZ=[center.x-(low[0]+high[0])*voxelSize/2,center.z-(low[2]+high[2])*voxelSize/2];
    // Skip outside-world candidates explicitly; never use the source fallback.
    if(anchorXZ[0]+low[0]*voxelSize<0||anchorXZ[1]+low[2]*voxelSize<0||
      anchorXZ[0]+high[0]*voxelSize>terrainSize[0]||anchorXZ[1]+high[2]*voxelSize>terrainSize[1])continue;
    const support=groundPlacement(cells,{sourceOrigin:[0,0,0],anchorXZ,terrainSize,heightAt,voxelSize});
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,visible=true;
    for(let i=0;i<(occupiedCorners?cells.length*8:8);i++){
      const c=occupiedCorners?cells[Math.floor(i/8)]:null;
      point.set(support.anchor[0]+(c?c[0]+(i&1?1:0):(i&1?high[0]:low[0]))*voxelSize,
        support.anchor[1]+(c?c[1]+(i&2?1:0):(i&2?high[1]:low[1]))*voxelSize,
        support.anchor[2]+(c?c[2]+(i&4?1:0):(i&4?high[2]:low[2]))*voxelSize).project(camera);
      if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||!Number.isFinite(point.z)||point.z< -1||point.z>1||Math.abs(point.x)>limit||Math.abs(point.y)>limit){visible=false;break;}
      minX=Math.min(minX,point.x);maxX=Math.max(maxX,point.x);minY=Math.min(minY,point.y);maxY=Math.max(maxY,point.y);
    }
    if(!visible)continue;
    const projectedBoxFraction=(maxX-minX)*(maxY-minY)/4;
    if(!best||projectedBoxFraction>best.projectedBoxFraction)best={...support,distance,offset,projectedBoxFraction,margin};
  }
  return best;
}
