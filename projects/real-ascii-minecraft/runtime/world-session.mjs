// Port of Godot world_session.gd: fixed-step timing, active dimensions, weather and day cycle.
import {mapPosition} from './voxel-core.mjs';
export const TPS=20,DAY_TICKS=24000,MAX_STEPS=5;
export const DEFAULT_RULES=Object.freeze({doMobSpawning:true,doTileDrops:true,doFireTick:true,mobGriefing:true,keepInventory:false,doDaylightCycle:true,doWeatherCycle:true,naturalRegeneration:true,showDeathMessages:true,doMobLoot:true,randomTickSpeed:3,doImmediateRespawn:false,doInsomnia:true});
export class WorldSession {
 constructor({seed=0,createWorld,player=null,systems={},rng=Math.random,rules={}}){
  if(typeof createWorld!=='function')throw new TypeError('createWorld adapter required');
  this.seed=seed;this.createWorld=createWorld;this.player=player;this.systems=systems;this.rng=rng;this.rules={...DEFAULT_RULES,...rules};
  this.worlds=new Map();this.dim=0;this.world=this.dimensionWorld(0);this.tick=0;this.dayTime=1000;this.tickAccum=0;this.alpha=1;
  this.paused=false;this.running=true;this.weather=0;this.weatherTimer=12000;this.saveTimer=2400;this.autosave=true;
 }
 dimensionWorld(dim){if(!Number.isInteger(dim)||dim<0||dim>2)throw new RangeError('dimension');if(!this.worlds.has(dim))this.worlds.set(dim,this.createWorld(dim,this.seed));return this.worlds.get(dim);}
 setDimension(dim,position){const old=this.dim,next=this.dimensionWorld(dim),p=position??mapPosition(this.player?.body?.pos??{x:0,y:0,z:0},old,dim);this.world=next;this.dim=dim;this.tickAccum=0;this.player?.setWorld?.(next);this.player?.teleport?.(p);next.focus={...p};this.systems.dimensionChanged?.(this,old,dim,p);return p;}
 advance(delta){
  if(!this.running||this.paused||!this.player){this.alpha=1;return 0;}
  delta=Math.max(0,Math.min(.25,Number.isFinite(delta)?delta:0));this.tickAccum+=delta*TPS;let steps=0;
  while(this.tickAccum>=1&&steps<MAX_STEPS){this.tickAccum-=1;this.simulate();steps++;}
  if(steps===MAX_STEPS)this.tickAccum=Math.min(this.tickAccum,1);
  this.alpha=Math.max(0,Math.min(1,this.tickAccum));
  this.world.updateStreaming(this.player.body.pos);this.systems.render?.(this,delta,this.alpha);return steps;
 }
 simulate(){
  this.tick++;if(this.rules.doDaylightCycle)this.dayTime=(this.dayTime+1)%DAY_TICKS;this.tickWeather();
  const s=this.systems;s.lightning?.(this);this.world.focus={...this.player.body.pos};this.world.randomTickSpeed=Math.max(0,this.rules.randomTickSpeed|0);this.world.tick();
  for(const k of ['entities','blockEntities','portals','plates','geysers','sleep'])s[k]?.(this);
  this.player.tick?.(this);s.listener?.(this);
  if(this.tick%20===0)s.second?.(this);if(this.tick%10===0&&!this.player.dead)s.heldReadout?.(this);
  if(this.autosave&&--this.saveTimer<=0){this.saveTimer=2400;const p=this.player.body.pos;if(this.world.isReadyAt(Math.floor(p.x),Math.floor(p.z)))s.save?.(this);}
 }
 randInt(a,b){return a+Math.floor(this.rng()*(b-a+1));}
 tickWeather(){
  if(!this.rules.doWeatherCycle||--this.weatherTimer>0)return;
  if(this.weather===0){if(this.rng()<.28){this.weather=this.rng()<.25?2:1;this.weatherTimer=this.randInt(2400,12000);}else this.weatherTimer=this.randInt(12000,60000);}
  else if(this.rng()<.5){this.weather=this.weather===1&&this.rng()<.3?2:0;this.weatherTimer=this.randInt(12000,60000);}
  else this.weatherTimer=this.randInt(1200,6000);
 }
 sunAngleFactor(){return Math.max(0,Math.min(1,Math.cos((this.dayTime/DAY_TICKS-.25)*Math.PI*2)*2+.5));}
 skyDarken(){return Math.round((1-this.sunAngleFactor())*11);}
 isNight(){return this.dayTime>13000&&this.dayTime<23000;}
}
