// Additive controls for the separate Forge integration; accepted source is untouched.
// Same 9% step and 5.5..20 bounds as the pinned source wheel handler.
export function installCameraControls(document,island){
  if(!island?.rig||!island?.G||document.getElementById('forge-camera-controls'))throw Error('Invalid camera controls host');
  const root=document.createElement('div');root.id='forge-camera-controls';
  root.setAttribute('role','group');root.setAttribute('aria-label','Камера');
  root.style.cssText='position:fixed;left:50%;top:calc(132px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;gap:8px;z-index:40';
  const listeners=[];
  for(const [label,text,direction] of [['Приблизить','+',-1],['Отдалить','−',1]]){
    const button=document.createElement('button');button.type='button';button.textContent=text;button.setAttribute('aria-label',label);
    button.style.cssText='width:44px;height:44px;border:1px solid #aeb7ad;border-radius:22px;background:#172021dd;color:#e8ecd9;font:24px sans-serif;touch-action:manipulation';
    const click=event=>{if(!event.isTrusted||island.G.state!=='play')return;island.rig.distT=Math.min(20,Math.max(5.5,island.rig.distT*(1+direction*.09)));};
    button.addEventListener('click',click);listeners.push([button,click]);root.append(button);
  }
  const title=document.getElementById('scrTitle'),sync=()=>{root.style.display=island.G.state==='play'?'flex':'none';};
  const observer=new MutationObserver(sync);if(title)observer.observe(title,{attributes:true,attributeFilter:['hidden']});
  document.body.append(root);sync();let closed=false;
  return {close(){if(closed)return;closed=true;observer.disconnect();for(const [button,click] of listeners)button.removeEventListener('click',click);root.remove();}};
}
