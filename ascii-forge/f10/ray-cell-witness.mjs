// QA: one analytic voxel witness ray, never a CPU world renderer/area mask.
export function rayCellWitness({base,size,voxelSize,cells},origin,direction){
  if(![base,size,origin,direction].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))||
    !size.every(n=>Number.isSafeInteger(n)&&n>0)||!Number.isFinite(voxelSize)||voxelSize<=0||
    cells.length!==size[0]*size[1]*size[2]||!direction.some(n=>n!==0))throw Error('Invalid voxel witness ray');
  let enter=0,exit=Infinity;
  for(let a=0;a<3;a++){
    const low=base[a],high=low+size[a]*voxelSize,d=direction[a];
    if(d===0){if(origin[a]<low||origin[a]>=high)return null;continue;}
    const first=(low-origin[a])/d,last=(high-origin[a])/d;
    enter=Math.max(enter,Math.min(first,last));exit=Math.min(exit,Math.max(first,last));
  }
  if(exit<=enter)return null;
  const cell=origin.map((n,a)=>Math.floor((n+direction[a]*(enter+1e-8)-base[a])/voxelSize));
  const step=direction.map(Math.sign),delta=direction.map(d=>d===0?Infinity:Math.abs(voxelSize/d));
  const next=direction.map((d,a)=>d===0?Infinity:(base[a]+(cell[a]+(d>0?1:0))*voxelSize-origin[a])/d);
  let t=enter;
  for(let count=0;count<size[0]+size[1]+size[2]+3;count++){
    if(cell.some((n,a)=>n<0||n>=size[a])||t>=exit)return null;
    const material=cells[cell[0]+size[0]*(cell[1]+size[1]*cell[2])];
    if(material)return {cell:cell.slice(),material,t,point:origin.map((n,a)=>n+direction[a]*t)};
    t=Math.min(...next);
    for(let a=0;a<3;a++)if(next[a]<=t){cell[a]+=step[a];next[a]+=delta[a];}
  }
  throw Error('Voxel witness traversal did not terminate');
}
