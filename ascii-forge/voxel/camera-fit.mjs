// Camera geometry only; the world is still rendered by the original GPU ray.
// Solve all occupied voxel corners against the actual perspective frustum.
export function fitForgeCamera(cells,{aspect,voxelSize=.16,entity,margin=entity==='dragon'?.985:.94}={}){
  if(!Array.isArray(cells)||!cells.length||!Number.isFinite(aspect)||aspect<=0||
    !Number.isFinite(voxelSize)||voxelSize<=0||!Number.isFinite(margin)||margin<=0||margin>=1)throw Error('Invalid Forge camera input');
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
  for(const c of cells){
    if(!Array.isArray(c)||c.length<3||!c.slice(0,3).every(Number.isFinite))throw Error('Invalid Forge camera cell');
    for(let i=0;i<3;i++){low[i]=Math.min(low[i],c[i]);high[i]=Math.max(high[i],c[i]+1);}
  }
  const target=low.map((n,i)=>(n+high[i])*.5),span=high.map((n,i)=>n-low[i]);
  // In portrait put the longer ground dimension along the vertical screen
  // direction, instead of presenting an elongated dragon sideways.
  // In landscape the long ground axis belongs horizontally, rather than using
  // the portrait composition and leaving most of the wide frame empty.
  const viewAlongX=(span[0]>span[2])===(aspect<1);
  let directions=[viewAlongX?[.50,.82,.15]:[.15,.82,.50]],surface=null;
  if(entity==='dragon'||entity==='forest'&&aspect>=1){
    let mx=0,mz=0;for(const c of cells){mx+=c[0]+.5;mz+=c[2]+.5;}mx/=cells.length;mz/=cells.length;
    let xx=0,zz=0,xz=0;for(const c of cells){const x=c[0]+.5-mx,z=c[2]+.5-mz;xx+=x*x;zz+=z*z;xz+=x*z;}
    const angle=.5*Math.atan2(2*xz,xx-zz);directions=[];
    // Spread-out wings/crowns leave empty corners in an axis-aligned box. Select
    // the yaw with the tightest full-geometry fit, never by cropping pixels.
    for(const degrees of entity==='forest'?[18,25,40,55,70,82]:[25,40,55,70,82])for(let i=0;i<8;i++){
      let x=Math.cos(angle+i*Math.PI/8),z=Math.sin(angle+i*Math.PI/8);if(z<0){x=-x;z=-z;}
      const pitch=degrees*Math.PI/180;directions.push([x*Math.cos(pitch),Math.sin(pitch),z*Math.cos(pitch)]);
    }
    target[0]=mx;target[2]=mz;
    const occupied=new Set(cells.map(c=>c.slice(0,3).join(',')));surface=[0,0,0];
    for(const cell of cells){const p=cell.slice(0,3);for(let i=0;i<3;i++){p[i]++;if(!occupied.has(p.join(',')))surface[i]++;p[i]--;}}
  }
  const lens=aspect<1?1.05:1.55;let best=null;
  for(const direction of directions){
    const length=Math.hypot(...direction);for(let i=0;i<3;i++)direction[i]/=length;
    const forward=direction.map(n=>-n),right=[-forward[2],0,forward[0]];
    const horizontal=Math.hypot(...right);for(let i=0;i<3;i++)right[i]/=horizontal;
    const up=[right[1]*forward[2]-right[2]*forward[1],right[2]*forward[0]-right[0]*forward[2],right[0]*forward[1]-right[1]*forward[0]];
    const planes=[];
    for(const [axis,factor] of [[right,lens/(aspect*margin)],[up,lens/margin]])for(const sign of [-1,1]){
      const normal=axis.map((n,i)=>sign*n*factor-forward[i]);
      planes.push({normal,padding:voxelSize*.5*normal.reduce((sum,n)=>sum+Math.abs(n),0)});
    }
    planes.push({normal:forward.map(n=>-n),padding:.3+voxelSize*.5*forward.reduce((sum,n)=>sum+Math.abs(n),0)});
    let distance=.3;
    for(const cell of cells){
      const x=(cell[0]+.5-target[0])*voxelSize,y=(cell[1]+.5-target[1])*voxelSize,z=(cell[2]+.5-target[2])*voxelSize;
      for(const p of planes)distance=Math.max(distance,x*p.normal[0]+y*p.normal[1]+z*p.normal[2]+p.padding);
    }
    // Geometry-only projected surface heuristic. The GPU ownership/depth mask
    // independently checks the real visible area; this is never a pixel render.
    distance=Math.max(distance,2.2/direction[1]);
    const score=surface?surface.reduce((sum,n,i)=>sum+n*Math.abs(direction[i]),0)/(distance*distance):1/distance;
    if(!best||score>best.score)best={direction,distance,score};
  }
  return {target,...best,lens,margin};
}
