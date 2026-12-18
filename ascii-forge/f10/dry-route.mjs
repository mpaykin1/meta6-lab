// Offline route proposal over original stand heights. Not a physics/headroom
// guarantee: the source player must still traverse it with real controls.
export function findDryRoute({size,stand,waterLevel},start,goal,{maxRise=1,maxDrop=1}={}){
  if(!Array.isArray(size)||size.length!==2||!size.every(n=>Number.isSafeInteger(n)&&n>0)||!Array.isArray(stand)||
    stand.length!==size[0]*size[1]||!stand.every(Number.isFinite)||!Number.isFinite(waterLevel)||
    !Number.isFinite(maxRise)||maxRise<0||!Number.isFinite(maxDrop)||maxDrop<0)throw Error('Invalid source route map');
  const [w,h]=size,inside=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isSafeInteger)&&p[0]>=0&&p[1]>=0&&p[0]<w&&p[1]<h;
  if(!inside(start)||!inside(goal))throw Error('Invalid route endpoints');
  const from=start[0]+start[1]*w,to=goal[0]+goal[1]*w;
  if(stand[from]<=waterLevel||stand[to]<=waterLevel)return null;
  const previous=new Int32Array(stand.length).fill(-2),queue=new Int32Array(stand.length),dx=[1,0,-1,0],dz=[0,1,0,-1];
  let read=0,write=1;queue[0]=from;previous[from]=-1;
  while(read<write&&previous[to]===-2){
    const at=queue[read++],x=at%w,z=Math.floor(at/w);
    for(let d=0;d<4;d++){
      const nx=x+dx[d],nz=z+dz[d];if(nx<0||nz<0||nx>=w||nz>=h)continue;
      const next=nx+nz*w,rise=stand[next]-stand[at];
      if(previous[next]!==-2||stand[next]<=waterLevel||rise>maxRise||rise< -maxDrop)continue;
      previous[next]=at;queue[write++]=next;
    }
  }
  if(previous[to]===-2)return null;
  const route=[];for(let at=to;at!==-1;at=previous[at])route.push([at%w,Math.floor(at/w)]);
  return route.reverse();
}
