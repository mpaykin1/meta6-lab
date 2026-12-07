// Browser port of Godot game/core/vox.gd, game/world/chunk.gd,
// and game/dimensions/dimension_db.gd at ba1dd531528a2aa4bed14d4dd3c18da5730264d2.
// Source behavior retained; 16-bit storage replaces 32-bit storage.
export const ID_MASK=0xfff, META_SHIFT=12;
export const EAST=0,WEST=1,UP=2,DOWN=3,SOUTH=4,NORTH=5;
export const DIR_X=Object.freeze([1,-1,0,0,0,0]);
export const DIR_Y=Object.freeze([0,0,1,-1,0,0]);
export const DIR_Z=Object.freeze([0,0,0,0,1,-1]);
export const OPPOSITE=Object.freeze([1,0,3,2,5,4]);
export const DIR_NAMES=Object.freeze(['east','west','up','down','south','north']);
export const H_FACING_DIR=Object.freeze([SOUTH,WEST,NORTH,EAST]);
export const make=(id,meta=0)=>(id&ID_MASK)|((meta&15)<<META_SHIFT);
export const idOf=v=>v&ID_MASK;
export const metaOf=v=>(v>>>META_SHIFT)&15;
export const floorDiv=(a,b)=>Math.floor(a/b);
export const chunkKey=(cx,cz)=>cx+','+cz;
export function facingFromYaw(yaw){
 const fx=-Math.sin(yaw),fz=-Math.cos(yaw);
 return Math.abs(fx)>Math.abs(fz)?(fx>0?3:1):(fz>0?0:2);
}
export const facingToDir=f=>H_FACING_DIR[f&3];
export function dirToFacing(d){const i=H_FACING_DIR.indexOf(d);return i<0?0:i;}
export const DIMENSIONS=Object.freeze([
 {id:0,name:'overworld',display:'Overworld',minY:-64,height:384,sky:true,ambient:0,scale:1,fog:[.75,.85,1],skyColor:[.47,.65,1],waterEvaporates:false,bedWorks:true,ceiling:false},
 {id:1,name:'the_nether',display:'The Nether',minY:0,height:128,sky:false,ambient:.1,scale:8,fog:[.2,.03,.03],skyColor:[.2,.03,.03],waterEvaporates:true,bedWorks:false,ceiling:true},
 {id:2,name:'the_end',display:'The End',minY:0,height:256,sky:false,ambient:.25,scale:1,fog:[.05,.04,.08],skyColor:[.08,.06,.12],waterEvaporates:false,bedWorks:false,ceiling:false}
].map(d=>Object.freeze({...d,fog:Object.freeze(d.fog),skyColor:Object.freeze(d.skyColor)})));
export function getDimension(id){return DIMENSIONS[Math.min(2,Math.max(0,id|0))];}
export function mapPosition(p,from,to){
 const s=from===0&&to===1?1/8:from===1&&to===0?8:1;
 return {x:p.x*s,y:p.y,z:p.z*s};
}
export const S_NEW=0,S_GENERATING=1,S_GENERATED=2,S_LIT=3;
export class Chunk {
 constructor(cx=0,cz=0,minY=0,height=256){
  if(!Number.isInteger(height)||height<=0||height%16!==0)throw new RangeError('height must be a positive multiple of 16');
  this.cx=cx;this.cz=cz;this.minY=minY;this.height=height;this.sections=height>>>4;
  this.blocks=new Uint16Array(256*height);
  this.light=new Uint8Array(256*height);
  this.heightmap=new Int32Array(256).fill(minY-1);
  this.biomes=new Uint8Array(256);
  this.colors=new Float32Array(256*3*3);
  for(let i=0;i<this.colors.length;i+=3){this.colors[i]=.47;this.colors[i+1]=.72;this.colors[i+2]=.29;}
  this.emitters=new Int32Array(0);this.blockEntities=new Map();this.pendingEntities=[];
  this.state=S_NEW;this.modified=false;this.version=0;this.lit=false;this.meshed=false;
  this.lightPending=false;this.loadedFromSave=false;this.savedEntities=false;this.scheduled=new Map();
  this.skyTop=0;this.blkYmin=1<<20;this.blkYmax=-1;
 }
 key(){return chunkKey(this.cx,this.cz);}
 static index(x,yr,z){return (yr<<8)|(z<<4)|x;}
 index(x,y,z){return Chunk.index(x,y-this.minY,z);}
 contains(x,y,z){return Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(z)&&x>=0&&x<16&&z>=0&&z<16&&y>=this.minY&&y<this.minY+this.height;}
 getBlock(x,y,z){return this.contains(x,y,z)?this.blocks[this.index(x,y,z)]:0;}
 setBlockRaw(x,y,z,v){if(this.contains(x,y,z))this.blocks[this.index(x,y,z)]=v;}
 getSky(x,y,z){return y>=this.minY+this.height?15:this.contains(x,y,z)?this.light[this.index(x,y,z)]>>>4:0;}
 getBlockLight(x,y,z){return this.contains(x,y,z)?this.light[this.index(x,y,z)]&15:0;}
 sectionIsEmpty(s){if(s<0||s>=this.sections)throw new RangeError('section');for(let i=s<<12,end=i+4096;i<end;i++)if(this.blocks[i])return false;return true;}
 rebuildDerived(opacity,emission){
  this.heightmap.fill(this.minY-1);let done=0;const emit=[];
  for(let s=this.sections-1;s>=0;s--){
   if(this.sectionIsEmpty(s))continue;
   const start=s<<12;
   for(let i=start+4095;i>=start;i--){
    const v=this.blocks[i];if(!v)continue;
    const id=idOf(v),col=i&255;
    if(done<256&&opacity[id]>0&&this.heightmap[col]===this.minY-1){this.heightmap[col]=(i>>>8)+this.minY;done++;}
    if(emission[(id<<4)|metaOf(v)]>0)emit.push(i);
   }
  }
  this.emitters=Int32Array.from(emit);
 }
 updateHeightmapColumn(x,z,opacity){
  const col=(z<<4)|x;
  for(let yr=this.height-1;yr>=0;yr--){if(opacity[idOf(this.blocks[(yr<<8)|col])]>0&&this.blocks[(yr<<8)|col]){this.heightmap[col]=yr+this.minY;return;}}
  this.heightmap[col]=this.minY-1;
 }
}
export function createDimensionChunk(id,cx,cz){const d=getDimension(id);return new Chunk(cx,cz,d.minY,d.height);}
export function worldToChunk(x,z){const cx=floorDiv(x,16),cz=floorDiv(z,16);return {cx,cz,lx:x-cx*16,lz:z-cz*16};}
