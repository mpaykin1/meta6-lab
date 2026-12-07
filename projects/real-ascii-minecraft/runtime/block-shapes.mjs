// Port of original BlockShapes and MeshModels transforms; boxes use local min/max coordinates.
import {idOf,metaOf} from './voxel-core.mjs';
const b=(...v)=>v.map(x=>x/16),FULL=()=>[[0,0,0,1,1,1]],XF=[6,7,4,5,8,9],ATT=[7,6,5,4,9,8];
function p(f,[x,y,z]){switch(f){case 1:return [1-z,y,x];case 2:return [1-x,y,1-z];case 3:return [z,y,1-x];case 5:return [x,1-y,1-z];case 6:return [y,1-x,z];case 7:return [1-y,x,z];case 8:return [x,1-z,y];case 9:return [x,z,1-y];default:return [x,y,z];}}
function rot(box,f){const a=p(f,box.slice(0,3)),z=p(f,box.slice(3));return [...a.map((v,i)=>Math.min(v,z[i])),...a.map((v,i)=>Math.max(v,z[i]))];}
export function createShapes(r,K){
 function collision(v,w,x,y,z){
  const d=r.defs[idOf(v)];if(!d?.solid)return [];const m=d.model;let s=metaOf(v);const f=s&3;
  switch(m){
   case K.M_CUBE:case K.M_LEAVES:case K.M_PISTON:
    if(d.props.honey)return [b(1,0,1,15,15,15)];if(d.name==='soul_sand')return [b(0,0,0,16,14,16)];if(m===K.M_PISTON&&(s&8))return [rot(b(0,0,0,16,12,16),XF[Math.min(s&7,5)])];return FULL();
   case K.M_SLAB:return (s&3)===0?[b(0,0,0,16,8,16)]:(s&3)===1?[b(0,8,0,16,16,16)]:FULL();
   case K.M_STAIRS:return s&4?[b(0,8,0,16,16,16),rot(b(0,0,8,16,8,16),f)]:[b(0,0,0,16,8,16),rot(b(0,8,8,16,16,16),f)];
   case K.M_FENCE:case K.M_WALL:case K.M_PANE:{
    const pane=m===K.M_PANE,fence=m===K.M_FENCE,lo=pane?7:fence?6:5,hi=16-lo,h=pane?16:24;
    const a=[pane?b(7,0,7,9,16,9):fence?b(6,0,6,10,24,10):b(4,0,4,12,24,12)];
    const connect=(dx,dz)=>{const n=r.defs[idOf(w.getBlock(x+dx,y,z+dz))];return n&&(n.full|| (pane?n.model===K.M_PANE||n.tags.includes('glass'):n.model===m||n.model===K.M_FENCE_GATE));};
    if(w){if(connect(1,0))a.push(b(hi,0,lo,16,h,hi));if(connect(-1,0))a.push(b(0,0,lo,lo,h,hi));if(connect(0,1))a.push(b(lo,0,hi,hi,h,16));if(connect(0,-1))a.push(b(lo,0,0,hi,h,lo));}return a;
   }
   case K.M_FENCE_GATE:return s&4?[]:[rot(b(0,0,6,16,24,10),f)];
   case K.M_DOOR:{let dir=f;if(s&8&&w){const lower=metaOf(w.getBlock(x,y-1,z));dir=lower&3;s=(lower&7)|8;}return [rot(s&4?b(0,0,0,3,16,16):b(0,0,0,16,16,3),dir)];}
   case K.M_TRAPDOOR:return s&4?[rot(b(0,0,0,16,16,3),f)]:[s&8?b(0,13,0,16,16,16):b(0,0,0,16,3,16)];
   case K.M_SNOW:return s&7?[b(0,0,0,16,(s&7)*2,16)]:[];
   case K.M_CARPET:return [b(0,0,0,16,1,16)];
   case K.M_PATH:return [b(0,0,0,16,15,16)];
   case K.M_CACTUS:return [b(1,0,1,15,15,15)];
   case K.M_BED:return [b(0,0,0,16,9,16)];
   case K.M_CHEST:return [b(1,0,1,15,14,15)];
   case K.M_LANTERN:return [b(5,s&1?1:0,5,11,s&1?9:8,11)];
   case K.M_CHAIN:case K.M_ROD:return [b(6,0,6,10,16,10)];
   case K.M_CAMPFIRE:case K.M_DAYLIGHT:return [b(0,0,0,16,m===K.M_CAMPFIRE?7:6,16)];
   case K.M_ANVIL:return [rot(b(0,0,2,16,16,14),(s+1)&3)];
   case K.M_BREWING:return [b(7,0,7,9,14,9),b(1,0,1,15,2,15)];
   case K.M_ENCHANT:return [b(0,0,0,16,12,16)];
   case K.M_END_FRAME:return [b(0,0,0,16,13,16)];
   case K.M_POT:return [d.props.decorated?b(1,0,1,15,16,15):b(5,0,5,11,6,11)];
   case K.M_CAKE:return [b(1+(s&7)*2,0,1,15,8,15)];
   case K.M_EGG:return [b(1,0,1,15,16,15)];
   case K.M_HEAD:return [s&4?rot(b(4,4,0,12,12,8),f):b(4,0,4,12,8,12)];
   case K.M_CANDLE:case K.M_PICKLE:return [b(5,0,5,11,6,11)];
   case K.M_BAMBOO:return [b(6.5,0,6.5,9.5,16,9.5)];
   case K.M_SCAFFOLD:return [b(0,15,0,16,16,16)];
   case K.M_LECTERN:case K.M_GRINDSTONE:case K.M_BELL:return [b(0,0,0,16,14,16)];
   case K.M_STONECUTTER:return [b(0,0,0,16,9,16)];
   case K.M_LILY:return [b(1,0,1,15,1.5,15)];
   case K.M_LADDER:return [rot(b(0,0,0,16,16,3),f)];
   case K.M_CHORUS:case K.M_AMETHYST:case K.M_DRIPSTONE:case K.M_SPIKE:return [b(3,0,3,13,16,13)];
   case K.M_SHORT:return [[0,0,0,1,d.props.height??.5,1]];
   case K.M_HEAVY:return [b(4,0,4,12,8,12)];
   case K.M_REPEATER:case K.M_COMPARATOR:return [b(0,0,0,16,2,16)];
   case K.M_PISTON_HEAD:return [rot(b(0,12,0,16,16,16),XF[Math.min(s&7,5)]),rot(b(6,-4,6,10,12,10),XF[Math.min(s&7,5)])];
   default:return FULL();
  }
 }
 function selection(v,w,x,y,z){
  const d=r.defs[idOf(v)];if(!d||!d.id||d.fluid)return [];const m=d.model,s=metaOf(v),col=collision(v,w,x,y,z);
  if(col.length&&m!==K.M_FENCE&&m!==K.M_WALL)return col;
  switch(m){
   case K.M_FENCE:case K.M_WALL:return [m===K.M_FENCE?b(6,0,6,10,16,10):b(4,0,4,12,16,12),...col.slice(1).map(a=>[a[0],a[1],a[2],a[3],a[1]+(m===K.M_FENCE?1:.875),a[5]])];
   case K.M_CROSS:case K.M_HANGING:return [b(2,0,2,14,13,14)];
   case K.M_TALL_CROSS:return [b(2,0,2,14,16,14)];
   case K.M_CROP:return [b(0,0,0,16,2+(s&7)*2,16)];
   case K.M_TORCH:return [(s&7)>=1&&(s&7)<=4?rot(b(5.5,3,0,10.5,13,5),(s&7)-1):b(6,0,6,10,10,10)];
   case K.M_WIRE:case K.M_RAIL:case K.M_PLATE:return [b(0,0,0,16,m===K.M_RAIL?2:1,16)];
   case K.M_BUTTON:return [rot(b(5,0,6,11,2,10),ATT[s&7]??4)];
   case K.M_LEVER:return [rot(b(4,0,4,12,6,12),ATT[s&7]??4)];
   case K.M_PORTAL:return [s&1?b(6,0,0,10,16,16):b(0,0,6,16,16,10)];
   case K.M_FIRE:case K.M_END_PORTAL:return [];
   case K.M_SNOW:return [b(0,0,0,16,((s&7)+1)*2,16)];
   default:return FULL();
  }
 }
 return {collision,selection};
}
