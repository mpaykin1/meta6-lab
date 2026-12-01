/* TG05: materialize the two existing inhabitants using the native V7 NPC runtime. */
(() => {
  'use strict';
  const key = 'observer-v7-mobile-island-builder';
  const roles = ['resident', 'farmer'];
  let ticket = 0, fresh = false;
  function prepare(id) {
    ticket++;
    fresh = false;
    if (id !== 'home' || window.MetaPersonalWorld?.isVisit()) return;
    try { fresh = localStorage.getItem(key) === null; } catch {}
  }
  function sites(native) {
    const w=native.world,p=native.player.pos;
    if (!w?.landCells || !w.reach || !w.stand || !w.vox) return [];
    const home=w.spawn,beacon=w.beacon;
    const dx=beacon.x-home.x,dz=beacon.z-home.z,len=Math.hypot(dx,dz)||1;
    const candidates=[];
    for (const [ix,iz] of w.landCells) {
      if (ix<3||ix>60||iz<3||iz>60) continue;
      const x=ix+.5,z=iz+.5,d=Math.hypot(x-p.x,z-p.z);
      if (d<2.5||d>32) continue;
      const h=w.hgt[w.ci(ix,iz)];
      if (h<=native.SEA+.15) continue;
      // Keep the native resident's entire wander area level, dry and clear.
      let safe=true;
      for(let az=-1;az<=1&&safe;az++) for(let ax=-1;ax<=1;ax++) {
        const cx=ix+ax,cz=iz+az,i=w.ci(cx,cz);
        if(w.reach[i]!==1||w.stand[i]!==h||w.hgt[i]!==h||
           w.vox[w.at(cx,h,cz)]||w.vox[w.at(cx,h+1,cz)]) {safe=false;break;}
      }
      if(!safe) continue;
      const inward=((x-home.x)*dx+(z-home.z)*dz)/len;
      candidates.push({x,z,d,score:Math.abs(d-5.5)-.28*inward});
    }
    candidates.sort((a,b)=>a.score-b.score||a.x-b.x||a.z-b.z);
    for(const radius of [8,14,22,32]){
      const nearby=candidates.filter(a=>a.d<=radius);
      for(let i=0;i<nearby.length;i++) for(let j=i+1;j<nearby.length;j++) {
        const a=nearby[i],b=nearby[j];
        if(Math.hypot(a.x-b.x,a.z-b.z)>=3.2)
          return [{x:a.x,z:a.z},{x:b.x,z:b.z}];
      }
    }
    return [];
  }
  function seed(api) {
    const s=api.state, rel=api.relations;
    if (!fresh || !s || !rel || typeof rel.spawn !== 'function' ||
        s.pop!==2 || s.objects.length || s.actors.length || s.history.length ||
        s.deaths || rel.npcs.length || s.harmonyFounders) return;
    const positions=sites(api.native);
    if (positions.length !== roles.length) return;
    // Native roles, original six-frame sprite sheet, existing update loop and save format.
    for (let i=0;i<roles.length;i++) rel.spawn(roles[i],positions[i].x,positions[i].z,'neutral');
    s.actors=rel.snapshot();
    s.harmonyFounders=true;
    try { localStorage.setItem(key,JSON.stringify(s)); } catch {}
  }
  function loaded() {
    const stamp=ticket;
    if (!fresh) return;
    let attempts=0;
    const probe=()=>{
      if (stamp!==ticket || !fresh || current?.[0]!=='home' || window.MetaPersonalWorld?.isVisit()) return;
      try {
        const w=frame.contentWindow;
        if (w.location.origin===location.origin && /\/observer-world-en-v7\/(?:index\.html)?$/.test(w.location.pathname)) {
          const api=w.__OBSERVER_WORLD_V7__;
          if (api?.ready && api.native?.G?.state==='play') {
            seed(api);fresh=false;return;
          }
        }
      } catch (error) { console.warn('Harmony founders unavailable',error?.name||'Error');fresh=false;return; }
      if (++attempts<120) setTimeout(probe,100);
    };
    probe();
  }
  frame.addEventListener('load',loaded);
  window.MetaHarmonyIsland=Object.freeze({prepare});
})();
