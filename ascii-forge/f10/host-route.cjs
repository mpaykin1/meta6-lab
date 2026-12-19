// QA traversal with trusted controls only; failed traversal is not acceptance.
const assert=require('node:assert/strict'),{writeFile}=require('node:fs/promises'),path=require('node:path');
async function probeDryRoute(page,{engine,output}){
  const setup=await page.evaluate(async()=>{
    const {findDryRoute}=await import('/ascii-forge/f10/dry-route.mjs'),s=window.__isle,h=s.forgeHost;
    const route=findDryRoute({size:h.terrainSize,stand:Array.from(s.world.stand),waterLevel:h.waterLevel},
      [Math.floor(s.player.pos.x),Math.floor(s.player.pos.z)],[26,30]);
    const events=[],listener=e=>{if(['KeyW','KeyA','KeyS','KeyD','Space'].includes(e.code))events.push({type:e.type,code:e.code,trusted:e.isTrusted});};
    window.addEventListener('keydown',listener,true);window.addEventListener('keyup',listener,true);
    window.__f10RouteEvents={close(){window.removeEventListener('keydown',listener,true);window.removeEventListener('keyup',listener,true);delete window.__f10RouteEvents;return events;}};
    return {route,hp:s.player.hp};
  });
  const samples=[],held=new Set();let cursor=0,status=setup.route?'LIMIT':'NO_ROUTE',events;
  try{
    for(let i=0;setup.route&&i<200&&cursor<setup.route.length;i++){
      const s=await page.evaluate(()=>{const s=window.__isle,p=s.player;return {position:p.pos.toArray(),time:s.G.time,state:s.G.state,yaw:s.rig.yaw,hp:p.hp,inWater:p.inWater,respawn:p.respawn};});
      samples.push({...s,cursor});
      if(s.state!=='play'||s.hp<setup.hp||s.inWater||s.respawn>0){status='SAFETY_STOP';break;}
      const target=setup.route[cursor],dx=target[0]+.5-s.position[0],dz=target[1]+.5-s.position[2],distance=Math.hypot(dx,dz);
      if(distance<.3){cursor++;if(cursor===setup.route.length)status='REACHED';continue;}
      const right=(dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw))/distance,forward=(-dx*Math.sin(s.yaw)-dz*Math.cos(s.yaw))/distance;
      const wanted=new Set();if(Math.abs(right)>.35)wanted.add(right>0?'d':'a');if(Math.abs(forward)>.35)wanted.add(forward>0?'w':'s');
      for(const key of held)if(!wanted.has(key)){await page.keyboard.up(key);held.delete(key);}
      for(const key of wanted)if(!held.has(key)){await page.keyboard.down(key);held.add(key);}
      await page.waitForTimeout(100);
    }
  }finally{
    try{for(const key of held)await page.keyboard.up(key);}finally{events=await page.evaluate(()=>window.__f10RouteEvents.close());}
  }
  const pressed=new Set();for(const event of events){assert.equal(event.trusted,true,'Route input must be trusted');if(event.type==='keydown')pressed.add(event.code);else pressed.delete(event.code);}
  assert.equal(pressed.size,0,'Route left a source key pressed');
  const report={...setup,status,reachedWaypoints:cursor,samples,events,controlsReleased:true,physicsTraversalGate:status==='REACHED'?'OBSERVED':'UNVERIFIED',physicalPhoneGate:'UNVERIFIED'};
  await writeFile(path.join(output,engine+'-dry-route.json'),JSON.stringify(report,null,2));return report;
}
module.exports={probeDryRoute};
