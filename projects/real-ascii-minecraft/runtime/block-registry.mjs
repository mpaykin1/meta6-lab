// Upstream Godot BlockDB and BlockDef, commit ba1dd531528a2aa4bed14d4dd3c18da5730264d2.
import {idOf,metaOf,facingToDir,OPPOSITE} from './voxel-core.mjs';
import {createShapes} from './block-shapes.mjs';
export const K=Object.freeze({"M_AIR":0,"M_CUBE":1,"M_CROSS":2,"M_FLUID":3,"M_SLAB":4,"M_STAIRS":5,"M_FENCE":6,"M_FENCE_GATE":7,"M_WALL":8,"M_PANE":9,"M_DOOR":10,"M_TRAPDOOR":11,"M_TORCH":12,"M_LADDER":13,"M_CARPET":14,"M_SNOW":15,"M_CROP":16,"M_RAIL":17,"M_WIRE":18,"M_BUTTON":19,"M_PLATE":20,"M_LEVER":21,"M_REPEATER":22,"M_COMPARATOR":23,"M_PISTON":24,"M_PISTON_HEAD":25,"M_CACTUS":26,"M_SHORT":27,"M_BED":28,"M_CHEST":29,"M_LANTERN":30,"M_CHAIN":31,"M_CAMPFIRE":32,"M_ANVIL":33,"M_HOPPER":34,"M_CAULDRON":35,"M_BREWING":36,"M_ENCHANT":37,"M_END_FRAME":38,"M_PORTAL":39,"M_END_PORTAL":40,"M_SIGN":41,"M_POT":42,"M_CAKE":43,"M_EGG":44,"M_SKULL":45,"M_CANDLE":46,"M_PICKLE":47,"M_DRIPSTONE":48,"M_VINE":49,"M_LILY":50,"M_BAMBOO":51,"M_SCAFFOLD":52,"M_LECTERN":53,"M_GRINDSTONE":54,"M_STONECUTTER":55,"M_BELL":56,"M_ROD":57,"M_CHORUS":58,"M_FIRE":59,"M_TALL_CROSS":60,"M_LEAVES":61,"M_OBSERVER":62,"M_DAYLIGHT":63,"M_BARREL":64,"M_SHELF":65,"M_CHAIN_H":66,"M_BEACON":67,"M_HEAVY":68,"M_AMETHYST":69,"M_CARVED":70,"M_HANGING":71,"M_TRIPWIRE":72,"M_COBWEB":73,"M_PATH":74,"M_HEAD":75,"M_SPIKE":76,"R_OPAQUE":0,"R_CUTOUT":1,"R_TRANSLUCENT":2,"R_NONE":3,"T_NONE":0,"T_GRASS":1,"T_FOLIAGE":2,"T_WATER":3,"T_SPRUCE":4,"T_BIRCH":5,"T_REDSTONE":6,"T_STEM":7,"T_LILY":8,"T_MANGROVE":9,"T_GRASS_MARK":10,"T_DRY_GRASS":11});
export async function loadBlockRegistry(url=new URL('./data/godot-blocks.json',import.meta.url)){
 const response=await fetch(url);if(!response.ok)throw Error('Block registry HTTP '+response.status);return createBlockRegistry(await response.json());
}
export function createBlockRegistry(data){
 if(data.count!==941||data.entries?.length!==941)throw Error('Incomplete original registry');
 const defs=data.entries.map(r=>({...structuredClone(data.defaults),...structuredClone(r)})),n=defs.length;
 const byName=new Map();
 const r={defs,count:n,byName,id:name=>byName.get(name)??0,has:name=>byName.has(name),nameOf:v=>defs[idOf(v)]?.name,def:v=>defs[idOf(v)]};
 for(const k of ['model','render','full','solid','lightOpacity','replaceable','fluid','cullSame','waterlogged','aoCaster'])r[k]=new Uint8Array(n);
 r.lightEmit=new Uint8Array(n*16);r.hardness=new Float32Array(n);r.textureNames=[];
 const textures=new Set();
 for(let i=0;i<n;i++){
  const d=defs[i];if(d.id!==i||byName.has(d.name))throw Error('Invalid original block ID '+i);
  byName.set(d.name,i);
  for(const k of ['model','render','full','solid','replaceable','fluid','waterlogged'])r[k][i]=Number(d[k]);
  r.lightOpacity[i]=d.opacity;r.cullSame[i]=Number(d.cull_same);r.hardness[i]=d.hardness;
  r.aoCaster[i]=Number(d.full||([K.M_CUBE,K.M_LEAVES].includes(d.model)&&d.solid&&d.render!==K.R_TRANSLUCENT));
  const lm=d.props.light_meta,bit=d.props.lit_bit??0;
  for(let m=0;m<16;m++)r.lightEmit[i*16+m]=lm!=null?lm[Math.min(m,lm.length-1)]:bit?(m&bit?d.light:0):d.light;
  for(const t of Object.values(d.tex))if(t)textures.add(t);
  for(const [k,v] of Object.entries(d.props)){if(k==='extra_tex'||k==='stages'){for(const t of v)textures.add(t);}else if(k.endsWith('_tex')||k==='snowy_side')textures.add(v);}
 }
 if(defs[0].name!=='air')throw Error('Air ID mismatch');
 r.textureNames=[...textures];r.emission=v=>r.lightEmit[idOf(v)*16+metaOf(v)]??0;
 Object.assign(r,createShapes(r,K));return r;
}
export function faceTextureName(d,m,f){
 const t=d.tex;if(!Object.keys(t).length)return '';if('all' in t&&Object.keys(t).length===1)return t.all;
 const up=t.top??t.end??t.all??'',down=t.bottom??up,side=t.side??t.all??'';
 if(d.place==='axis'){const a=m&3;return (a===0?[2,3]:a===1?[0,1]:[4,5]).includes(f)?up:side;}
 if(['facing','facing_lit'].includes(d.place)){
  const fd=facingToDir(m&3),lit=d.place==='facing_lit'&&!!(m&4);
  if(f===2)return lit?t.top_on??up:up;if(f===3)return down;
  if(f===fd)return lit?t.front_on??t.front??side:t.front??side;
  if(t.back&&f===OPPOSITE[fd])return t.back;return lit?t.side_on??side:side;
 }
 if(['facing_all','facing_all_player','facing_all_observer','facing_all_shulker'].includes(d.place)){
  const fd=(m&7)>5?0:m&7,on=!!(m&8);
  if(f===fd){if([2,3].includes(fd)&&t.front_vertical)return t.front_vertical;if(t.front)return on?t.front_on??t.front:t.front;return up;}
  if(f===OPPOSITE[fd])return t.back?(on?t.back_on??t.back:t.back):down;
  if(d.place==='facing_all_observer'&&([2,3].includes(fd)||[2,3].includes(f)))return t.top??side;
  return on?t.side_on??side:side;
 }
 if(d.place==='glazed')return t.all??side;
 if(d.place==='lit')return m&1?t.on??t.all??side:t.all??side;
 return f===2?up:f===3?down:f===4&&t.front?t.front:side;
}
export function faceTint(d,f){if(d.tint===0)return 0;if('tint_top_only' in d.props)return f===2?d.tint:f===3?0:d.props.tint_side_mark?K.T_GRASS_MARK:0;return d.tint;}
export function faceRotation(d,m,f){
 if(d.place==='glazed')return (m+(f===3?2:0))&3;
 if(d.place.startsWith('facing_all')&&d.model===K.M_CUBE){
  const fd=m&7;if(fd===3&&![2,3].includes(f))return 2;
  if([0,1].includes(fd)&&[2,3,4,5].includes(f))return (fd===0)===(f!==5)?1:3;
  if([4,5].includes(fd)&&[0,1].includes(f))return (fd===4)===(f===0)?1:3;
  if([4,5].includes(fd)&&[2,3].includes(f))return fd===5?0:2;
 }
 if(d.place==='axis'){const a=m&3;if(a===1&&[2,3,4,5].includes(f))return 1;if(a===2&&[0,1].includes(f))return 1;}
 return 0;
}
export function buildFaceTable(registry,layers){
 const out=new Uint32Array(registry.count*16*6);let missing=0;
 for(const d of registry.defs)for(let m=0;m<16;m++)for(let f=0;f<6;f++){
  const t=faceTextureName(d,m,f);if(t&&!Object.hasOwn(layers,t))missing++;
  out[(d.id*16+m)*6+f]=(layers[t]??layers.missing??0)|(faceRotation(d,m,f)<<16)|(faceTint(d,f)<<18);
 }return {out,missing};
}
