// Port of Godot world.gd and chunk_manager.gd at ba1dd531528a2aa4bed14d4dd3c18da5730264d2.
// Registry, generator, lighting and block behavior implementations are injected, not mocked.
import {idOf,metaOf,getDimension,createDimensionChunk,worldToChunk,chunkKey,DIR_X,DIR_Y,DIR_Z,OPPOSITE,S_GENERATING,S_GENERATED,S_LIT} from './voxel-core.mjs';
export const F_NOTIFY=1,F_DROP_BE=2,F_URGENT=4,F_DEFAULT=7;
const posKey=(x,y,z)=>x+','+y+','+z;
const validPos=(x,y,z)=>[x,y,z].every(Number.isSafeInteger);
const fullBox=Object.freeze([Object.freeze([0,0,0,1,1,1])]);
function slab(o,d,b,c){
 let lo=-Infinity,hi=Infinity,n=[0,0,0];
 for(let a=0;a<3;a++){
  const min=b[a]+c[a],max=b[a+3]+c[a];
  if(Math.abs(d[a])<1e-9){if(o[a]<min||o[a]>max)return null;continue;}
  let t1=(min-o[a])/d[a],t2=(max-o[a])/d[a],sgn=-1;
  if(t1>t2){[t1,t2]=[t2,t1];sgn=1;}
  if(t1>lo){lo=t1;n=[0,0,0];n[a]=sgn;}
  hi=Math.min(hi,t2);if(lo>hi)return null;
 }
 return hi<0?null:{dist:Math.max(0,lo),normal:n};
}
export class World {
 constructor({dim=0,seed=0,registry,generator,light=null,behaviors=null,saveChunk=null,loadChunk=null,renderDistance=4,rng=Math.random}){
  if(!registry||!generator)throw new TypeError('Original registry and generator adapters required');
  this.dim=dim;this.def=getDimension(dim);this.seed=seed;this.registry=registry;this.generator=generator;this.light=light;this.behaviors=behaviors;this.saveChunk=saveChunk;this.loadChunk=loadChunk;
  this.renderDistance=Math.max(2,Math.min(32,renderDistance|0));this.rng=rng;
  this.minY=this.def.minY;this.maxY=this.minY+this.def.height-1;this.chunks=new Map();
  this.scheduled=new Map();this.dirty=new Map();this.pending=new Map();this.tickCount=0;
  this.randomTickSpeed=3;this.randomTickRadius=5;this.focus={x:0,y:0,z:0};this.center=null;this.needed=[];
  this.listeners=new Set();this.disposed=false;
 }
 onChange(fn){this.listeners.add(fn);return()=>this.listeners.delete(fn);}
 chunkAt(x,z){const {cx,cz}=worldToChunk(x,z);return this.chunks.get(chunkKey(cx,cz));}
 isLoaded(x,z){return (this.chunkAt(x,z)?.state??0)>=S_GENERATED;}
 isReadyAt(x,z){return (this.chunkAt(x,z)?.state??0)>=S_LIT;}
 getBlock(x,y,z){if(!validPos(x,y,z)||y<this.minY||y>this.maxY)return 0;const c=this.chunkAt(x,z);return c&&c.state>=S_GENERATED?c.getBlock(x-c.cx*16,y,z-c.cz*16):0;}
 getId(x,y,z){return idOf(this.getBlock(x,y,z));}
 getLight(x,y,z){if(y<this.minY)return [0,0];const c=this.chunkAt(x,z);if(y>this.maxY||!c?.lit)return [this.def.sky?15:0,0];const lx=x-c.cx*16,lz=z-c.cz*16;return [c.getSky(lx,y,lz),c.getBlockLight(lx,y,lz)];}
 lightLevel(x,y,z,dark=0){const [sky,block]=this.getLight(x,y,z);return Math.max(sky-dark,block);}
 topY(x,z){const c=this.chunkAt(x,z);return c&&c.state>=S_GENERATED?c.heightmap[((z-c.cz*16)<<4)|(x-c.cx*16)]:this.generator.surfaceHeight(x,z);}
 topSolidY(x,z){for(let y=this.topY(x,z);y>this.minY;y--){const v=this.getBlock(x,y,z);if(v&&this.registry.solid[idOf(v)])return y;}return this.minY;}
 setBlock(x,y,z,v,flags=F_DEFAULT){
  if(!validPos(x,y,z)||!Number.isInteger(v)||v<0||v>65535||y<this.minY||y>this.maxY)return false;
  const c=this.chunkAt(x,z);if(!c||c.state<S_GENERATED)return false;
  const lx=x-c.cx*16,lz=z-c.cz*16,i=c.index(lx,y,lz),old=c.blocks[i];if(old===v)return true;
  c.blocks[i]=v;c.modified=true;c.version++;
  const a=idOf(old),b=idOf(v),op=this.registry.lightOpacity,em=this.registry.lightEmit;
  if((flags&F_DROP_BE)&&a!==b)c.blockEntities.delete(i);
  if(op[a]!==op[b]||em[(a<<4)|metaOf(old)]!==em[(b<<4)|metaOf(v)]){
   c.updateHeightmapColumn(lx,lz,op);this.light?.blockChanged?.(this,x,y,z,old,v);
  }
  this.markBlockDirty(x,y,z,!!(flags&F_URGENT));
  if((flags&F_NOTIFY)&&this.behaviors?.enabled!==false){
   this.behaviors?.onChanged?.(this,x,y,z,old,v);
   for(let d=0;d<6;d++){const nx=x+DIR_X[d],ny=y+DIR_Y[d],nz=z+DIR_Z[d],nv=this.getBlock(nx,ny,nz);if(nv||d===2)this.behaviors?.neighborChanged?.(this,nx,ny,nz,nv,OPPOSITE[d]);}
  }
  for(const fn of this.listeners)fn({world:this,x,y,z,old,value:v});
  return true;
 }
 getBlockEntity(x,y,z,create=false){
  if(!validPos(x,y,z)||y<this.minY||y>this.maxY)return null;
  const c=this.chunkAt(x,z);if(!c||c.state<S_GENERATED)return null;
  const i=c.index(x-c.cx*16,y,z-c.cz*16);if(!c.blockEntities.has(i)&&create){c.blockEntities.set(i,{});c.modified=true;c.version++;}
  return c.blockEntities.get(i)??null;
 }
 markBlockDirty(x,y,z,urgent=false){
  const {cx,cz,lx,lz}=worldToChunk(x,z),yr=y-this.minY,sy=yr>>4,ly=yr&15;
  const dx=[0],dz=[0],dy=[0];if(lx===0)dx.push(-1);if(lx===15)dx.push(1);if(lz===0)dz.push(-1);if(lz===15)dz.push(1);if(ly===0)dy.push(-1);if(ly===15)dy.push(1);
  for(const a of dx)for(const b of dz)for(const h of dy){
   const s=sy+h,k=chunkKey(cx+a,cz+b);if(s<0||s>=this.def.height/16||!this.chunks.has(k))continue;
   const key=k+','+s;this.dirty.set(key,{cx:cx+a,cz:cz+b,section:s,urgent:urgent||this.dirty.get(key)?.urgent||false});
  }
 }
 takeDirty(limit=8){const items=[...this.dirty.entries()].sort((a,b)=>Number(b[1].urgent)-Number(a[1].urgent)).slice(0,limit);for(const [k] of items)this.dirty.delete(k);return items.map(([,v])=>v);}
 scheduleTick(x,y,z,delay){if(!validPos(x,y,z)||!Number.isFinite(delay))return;const key=posKey(x,y,z),due=this.tickCount+Math.max(1,Math.ceil(delay));if(!this.scheduled.has(key)||this.scheduled.get(key).due>due)this.scheduled.set(key,{x,y,z,due});}
 tick(){
  this.tickCount++;const b=this.behaviors;if(!b||b.enabled===false)return;
  let dueCount=0;const due=[];for(const [k,p] of this.scheduled){if(p.due<=this.tickCount){due.push([k,p]);if(++dueCount>=600)break;}}
  for(const [k,p] of due){this.scheduled.delete(k);if(this.isLoaded(p.x,p.z))b.scheduledTick?.(this,p.x,p.y,p.z,this.getBlock(p.x,p.y,p.z));}
  if(!b.randomTickable||!b.randomTick||this.randomTickSpeed<=0)return;
  const {cx,cz}=worldToChunk(Math.floor(this.focus.x),Math.floor(this.focus.z)),r=this.randomTickRadius;
  for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
   const c=this.chunks.get(chunkKey(cx+dx,cz+dz));if(!c||c.state<S_LIT)continue;
   for(let s=0;s<c.sections;s++)for(let k=0;k<this.randomTickSpeed;k++){
    const i=(s<<12)|(Math.floor(this.rng()*4096)&4095),v=c.blocks[i];
    if(v&&b.randomTickable[idOf(v)])b.randomTick(this,c.cx*16+(i&15),this.minY+(i>>8),c.cz*16+((i>>4)&15),v);
   }
  }
 }
 raycast(origin,direction,maxDist,{fluids=false,ignoreNonSolid=false}={}){
  const o=[origin.x,origin.y,origin.z],d=[direction.x,direction.y,direction.z],len=Math.hypot(...d);if(!(len>1e-9)||!Number.isFinite(maxDist)||maxDist<0)return null;
  for(let a=0;a<3;a++)d[a]/=len;
  const c=o.map(Math.floor),step=d.map(v=>v>0?1:-1),delta=d.map(v=>v?Math.abs(1/v):Infinity),tmax=d.map((v,a)=>v?(c[a]+(step[a]>0?1:0)-o[a])/v:Infinity);
  let t=0;
  for(let guard=0;guard<512&&t<=maxDist;guard++){
   const [x,y,z]=c,v=this.getBlock(x,y,z),id=idOf(v);
   if(v){
    let boxes;if(this.registry.fluid[id])boxes=fluids&&metaOf(v)===0?[[0,0,0,1,.875,1]]:[];else if(ignoreNonSolid&&!this.registry.solid[id])boxes=[];else if(this.registry.selection)boxes=this.registry.selection(v,this,x,y,z);else if(this.registry.full[id])boxes=fullBox;else boxes=[];
    let best=null;for(const box of boxes){const hit=slab(o,d,box,c);if(hit&&hit.dist<=maxDist&&(!best||hit.dist<best.dist))best=hit;}
    if(best){const n=best.normal,face=Math.max(0,DIR_X.findIndex((v,i)=>v===n[0]&&DIR_Y[i]===n[1]&&DIR_Z[i]===n[2]));return {...best,pos:{x,y,z},face,block:v,point:{x:o[0]+d[0]*best.dist,y:o[1]+d[1]*best.dist,z:o[2]+d[2]*best.dist}};}
   }
   const a=tmax[0]<tmax[1]&&tmax[0]<tmax[2]?0:tmax[1]<tmax[2]?1:2;t=tmax[a];tmax[a]+=delta[a];c[a]+=step[a];
  }
  return null;
 }
 updateStreaming(focus=this.focus,{maxJobs=2}={}){
  if(this.disposed)return;this.focus={...focus};
  const {cx,cz}=worldToChunk(Math.floor(focus.x),Math.floor(focus.z)),key=chunkKey(cx,cz)+':'+this.renderDistance;
  if(this.center!==key){this.center=key;const r=this.renderDistance+2;this.needed=[];
   for(let z=-r;z<=r;z++)for(let x=-r;x<=r;x++)if(x*x+z*z<=(r+.5)**2)this.needed.push({cx:cx+x,cz:cz+z,d:x*x+z*z});
   this.needed.sort((a,b)=>a.d-b.d);
  }
  this.evictFar(cx,cz);
  for(const p of this.needed){if(this.pending.size>=maxJobs)break;const k=chunkKey(p.cx,p.cz);if(!this.chunks.has(k))this.requestChunk(p.cx,p.cz);}
 }
 requestChunk(cx,cz){
  const k=chunkKey(cx,cz);if(this.pending.has(k))return this.pending.get(k);if(this.chunks.has(k))return Promise.resolve(this.chunks.get(k));
  const c=createDimensionChunk(this.dim,cx,cz);c.state=S_GENERATING;this.chunks.set(k,c);
  const job=Promise.resolve().then(async()=>{
   const saved=await this.loadChunk?.(this.dim,cx,cz);
   if(saved){await this.generator.restore(c,saved);c.loadedFromSave=true;}else await this.generator.generate(c,this.seed);
   if(this.disposed||this.chunks.get(k)!==c)return null;
   c.rebuildDerived(this.registry.lightOpacity,this.registry.lightEmit);c.state=S_GENERATED;
   if(this.light?.initializeChunk){await this.light.initializeChunk(this,c);if(this.disposed||this.chunks.get(k)!==c)return null;c.lit=true;c.state=S_LIT;}
   for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
    const nx=cx+dx,nz=cz+dz,nk=chunkKey(nx,nz),neighbor=this.chunks.get(nk);
    if(!neighbor||neighbor.state<S_GENERATED)continue;
    for(let s=0;s<neighbor.sections;s++)if(!this.dirty.has(nk+','+s))this.dirty.set(nk+','+s,{cx:nx,cz:nz,section:s,urgent:false});
   }
   return c;
  }).catch(error=>{if(this.chunks.get(k)===c)this.chunks.delete(k);this.lastStreamError=error;return null;}).finally(()=>this.pending.delete(k));
  this.pending.set(k,job);return job;
 }
 evictFar(cx,cz){
  const radius=(this.renderDistance+3.5)**2;
  for(const [k,c] of this.chunks){if((c.cx-cx)**2+(c.cz-cz)**2<=radius||this.pending.has(k))continue;
   if(c.modified){if(!this.saveChunk||c.saving)continue;const version=c.version;c.saving=true;Promise.resolve().then(()=>this.saveChunk(this.dim,c)).then(ok=>{if(ok!==false&&c.version===version)c.modified=false;}).catch(e=>{this.lastStreamError=e;}).finally(()=>c.saving=false);continue;}
   this.chunks.delete(k);this.light?.removeChunk?.(this,c);for(let s=0;s<c.sections;s++)this.dirty.delete(k+','+s);
  }
 }
 dispose(){this.disposed=true;this.chunks.clear();this.dirty.clear();this.scheduled.clear();this.listeners.clear();}
}
