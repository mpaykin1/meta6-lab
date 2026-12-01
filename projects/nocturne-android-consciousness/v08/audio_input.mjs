// NOCTURNE v0.8 candidate: existing A-017 animation events -> quiet contact audio.
// No changes to actor assets, clip phases, physics, story, or save schema.
function clearWalkerInput() {
  walkKeys.clear(); walkPointers.clear();
  walkJump = walkDrop = walkAct = false;
  walker.hold = 0;
}
addEventListener('blur', clearWalkerInput);
addEventListener('pagehide', clearWalkerInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearWalkerInput(); });
// Resume in a trusted gesture, without overriding the player's mute choice.
function unlockNocturneAudio(e) {
  if (!e.isTrusted || !initAudio()) return;
  if (audio.ctx.state !== 'running') audio.ctx.resume().catch(() => {});
}
// iOS may interrupt the context when backgrounded; each later gesture can recover it.
addEventListener('pointerup', unlockNocturneAudio, {capture:true, passive:true});
addEventListener('touchend', unlockNocturneAudio, {capture:true, passive:true});
addEventListener('keydown', unlockNocturneAudio, {capture:true});
let stepBuffer = null, stepIndex = 0;
function softFootContact(name, clip) {
  if (!audioOn || !audio || audio.ctx.state !== 'running' || document.hidden) return;
  const {ctx,master} = audio;
  if (!stepBuffer) {
    stepBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate*.16), ctx.sampleRate);
    const a = stepBuffer.getChannelData(0); let seed = 911, low = 0;
    for (let i=0;i<a.length;i++) { seed=(Math.imul(seed,1664525)+1013904223)>>>0; low += .18*((seed/4294967296*2-1)-low); a[i]=low*Math.min(1,i/(ctx.sampleRate*.008))*Math.exp(-i/(ctx.sampleRate*.035)); }
  }
  const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
  const left=name.endsWith('_L'), run=clip==='run', stair=clip.startsWith('stairs_');
  source.buffer=stepBuffer; source.playbackRate.value=(left?.94:1.03)+(stepIndex++%3)*.035;
  filter.type='lowpass'; filter.frequency.value=stair?980:run?680:540;
  gain.gain.value=run?.16:stair?.12:.10;
  source.connect(filter).connect(gain).connect(master);
  source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
  source.start();
}
const stepClips=new Set(['walk','run','start','stop','stairs_up','stairs_down','turn']);
// Consume only authored foot-down events crossed by the simulation's actual clip clock.
function updateWalkerWithContacts(dt,time) {
  const clip=walker.clip, from=walker.clipT, oldX=walker.x, oldY=walker.y;
  const wasGrounded=walker.active&&walker.placed&&!walker.air&&!walker.transit&&walker.sunkAt<0;
  updateWalker(dt,time);
  if (!wasGrounded || !walker.active || walker.air || walker.transit || walker.sunkAt>=0 || !stepClips.has(clip)) return;
  if (clip!=='turn' && Math.hypot(walker.x-oldX,walker.y-oldY)<1e-5) return;
  const meta=A17.clips[clip]; if (!meta || !Array.isArray(meta.events)) return;
  const duration=meta.n/FPS17, to=clip===walker.clip?walker.clipT:Math.min(from+dt,duration);
  if (!(duration>0) || !(to>from)) return;
  for (const ev of meta.events) {
    if (!/^foot_down_[LR]$/.test(ev.name) || !Number.isFinite(ev.t)) continue;
    const crossed=meta.loop ? Math.floor((to-ev.t+1e-8)/duration)>Math.floor((from-ev.t+1e-8)/duration) : from<ev.t&&to>=ev.t;
    if (crossed) softFootContact(ev.name,clip);
  }
}
