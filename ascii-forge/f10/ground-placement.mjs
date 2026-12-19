// Creation-time placement against the ORIGINAL piecewise-constant height field.
// Does not move the camera or prove visibility, structural support or collision
// against buildings. Every terrain tile intersecting an occupied cell is sampled.
export function groundPlacement(cells,{sourceOrigin,anchorXZ,terrainSize,heightAt,voxelSize=.16,clearance=.16}={}){
  if(!Array.isArray(cells)||!cells.length||!Array.isArray(sourceOrigin)||sourceOrigin.length!==3||!sourceOrigin.every(Number.isInteger)||
    !Array.isArray(anchorXZ)||anchorXZ.length!==2||!anchorXZ.every(Number.isFinite)||!Array.isArray(terrainSize)||terrainSize.length!==2||
    !terrainSize.every(n=>Number.isSafeInteger(n)&&n>0)||typeof heightAt!=='function'||!Number.isFinite(voxelSize)||voxelSize<=0||!Number.isFinite(clearance)||clearance<0)
    throw Error('Invalid ground placement');
  const tiles=new Map();let anchorY=-Infinity;
  for(const cell of cells){
    if(!Array.isArray(cell)||cell.length!==4||!cell.every(Number.isSafeInteger)||cell[3]<1||cell[3]>255)throw Error('Invalid occupied cell');
    const x=anchorXZ[0]+(cell[0]-sourceOrigin[0])*voxelSize,z=anchorXZ[1]+(cell[2]-sourceOrigin[2])*voxelSize;
    const x1=x+voxelSize,z1=z+voxelSize;
    if(!Number.isFinite(x1)||!Number.isFinite(z1)||x<0||z<0||x1>terrainSize[0]||z1>terrainSize[1])throw Error('Occupied footprint outside original terrain');
    for(let tz=Math.floor(z);tz<Math.ceil(z1);tz++)for(let tx=Math.floor(x);tx<Math.ceil(x1);tx++){
      const key=tx+tz*terrainSize[0];
      if(!tiles.has(key)){const h=heightAt(tx,tz);if(!Number.isFinite(h))throw Error('Invalid original terrain height');tiles.set(key,h);}
      anchorY=Math.max(anchorY,tiles.get(key)-(cell[1]-sourceOrigin[1])*voxelSize+clearance);
    }
  }
  return {anchor:[anchorXZ[0],anchorY,anchorXZ[1]],sampledTiles:tiles.size,clearance};
}
