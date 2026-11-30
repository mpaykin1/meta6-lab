import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {pathToFileURL} from 'node:url';

const worldKey='observer-v7-mobile-island-builder';
const scoped=id=>'meta_world_v1_'+id;
const world=label=>JSON.stringify({version:7,objects:[{kind:'settlement',label}]});
const save=raw=>JSON.stringify({rev:1,world:raw,earned:[],used:[]});
class Element{
 append(){}
 replaceChildren(){}
}
function run(source,storage,id){
 const handlers={},elements=new Map();
 const el=k=>{if(!elements.has(k))elements.set(k,new Element());return elements.get(k)};
 const window={addEventListener:(name,fn)=>{handlers[name]=fn}};
 const inTG=id!==null;
 const tg=inTG?{initDataUnsafe:{user:{id}}}:undefined;
 runInNewContext(source,{tg,inTG,supported:()=>false,
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  current:null,frame:{contentWindow:{}},document:{createElement:()=>new Element(),addEventListener(){}},
  window,el,full(){},openGame(){},setInterval(){},setTimeout,clearTimeout,
  location:{search:''},URLSearchParams,btoa,atob,console});
 assert.ok(window.MetaPersonalWorld.canEnter(),'client not ready');
 return {api:window.MetaPersonalWorld,handlers};
}
export function verify(source){
 const original=world('standalone'),owned=world('A'),other=world('B');
 const storage=new Map([[worldKey,original]]);
 const a=run(source,storage,710001);a.api.enter();
 assert.equal(storage.get(worldKey),undefined,'new Telegram account inherited global world');
 storage.set(worldKey,owned);a.api.leave();
 assert.equal(JSON.parse(storage.get(scoped(710001))).world,owned,'A did not save');
 assert.equal(storage.get(worldKey),original,'standalone world not restored on close');
 storage.set(scoped(710002),save(other));const b=run(source,storage,710002);b.api.enter();
 assert.equal(storage.get(worldKey),other,'B did not open its own world');
 const next=world('B edited');storage.set(worldKey,next);b.handlers.pagehide({persisted:false});
 assert.equal(storage.get(worldKey),original,'standalone world not restored on reload');
 assert.equal(JSON.parse(storage.get(scoped(710002))).world,next);
 assert.equal(JSON.parse(storage.get(scoped(710001))).world,owned,'B overwrote A');
 const fresh=new Map([[worldKey,original]]);run(source,fresh,null);
 assert.equal(JSON.parse(fresh.get(scoped('browser'))).world,original,'legacy browser migration lost');
 const existing=new Map([[worldKey,original],[scoped('browser'),save(null)]]);
 const browser=run(source,existing,null);browser.api.enter();
 assert.equal(existing.get(worldKey),undefined,'existing empty save replaced with unscoped world');
 return true;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 verify(readFileSync(new URL('../../telegram-mini-app/personal-world.js',import.meta.url),'utf8'));
 console.log('PASS: personal world account isolation and legacy preservation');
}
