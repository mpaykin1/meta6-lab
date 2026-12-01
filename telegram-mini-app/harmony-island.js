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
    const p = native.player.pos, result = [];
    const heading = native.camera.getWorldDirection(new native.THREE.Vector3());
    const angle = Math.atan2(heading.z, heading.x);
    for (const radius of [3.2, 4.5, 6, 7.5]) {
      for (const offset of [-.65,.65,-1.2,1.2,0,2,-2,Math.PI]) {
        const x = p.x + Math.cos(angle + offset) * radius;
        const z = p.z + Math.sin(angle + offset) * radius;
        if (x < 3 || x > 60 || z < 3 || z > 60) continue;
        const h = native.terrainTop(x,z);
        if (!Number.isFinite(h) || h < native.SEA + .4 || Math.abs(h-p.y)>2.5) continue;
        const ground = native.buildGround(x,z,1.45);
        if (ground.min < native.SEA + .2 || ground.max-ground.min>1.1) continue;
        const tower = native.world?.tower;
        if (tower && Math.hypot(x-tower.x,z-tower.z)<5) continue;
        if (native.world?.trees?.some(t=>Math.hypot(x-t.x-.5,z-t.z-.5)<2.4)) continue;
        if (result.some(s=>Math.hypot(s.x-x,s.z-z)<3)) continue;
        result.push({x,z});
        if (result.length === roles.length) return result;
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
