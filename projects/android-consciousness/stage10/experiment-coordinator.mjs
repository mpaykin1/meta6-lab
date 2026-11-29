// A coordinator, not another simulation. Only trusted world adapters can report completed actions.
import campaign from './campaign.mjs';
const copy=x=>JSON.parse(JSON.stringify(x));
export function createExperimentCoordinator({runtime,world,handlers={}}){
 if(!runtime||typeof world?.snapshot!=='function'||typeof world?.planExperiment!=='function'||typeof world?.since!=='function')throw Error('Missing experiment dependencies');
 let active=null,blocked=null;
 const readiness=()=>{
  const v=runtime.view();if(!v.scene)return {ready:false,reason:'campaign_complete'};
  const w=world.snapshot(),p=world.planExperiment(v.scene.id);
  const problems=[];
  if(w.state!=='play')problems.push('world_not_playing');
  if(p.requiresBiomeChange)problems.push('wrong_biome');
  if(p.missingLocations.length)problems.push('missing_locations');
  if(p.requiresActorBinding.length)problems.push('unbound_actors');
  const available=v.scene.choices.filter(c=>typeof handlers[v.scene.id]?.[c.id]?.begin==='function'&&typeof handlers[v.scene.id]?.[c.id]?.poll==='function').map(c=>c.id);
  if(!available.length)problems.push('world_handlers_missing');
  return {ready:problems.length===0,problems,available,plan:p};
 };
 const view=()=>({narrative:runtime.view(),readiness:readiness(),active:active?copy({token:active.token,run:active.run,cursor:active.cursor}):null,blocked});
 function open(){if(blocked||active)throw Error('Unresolved experiment');const r=readiness();if(!r.ready)throw Error(r.problems.join(','));const phase=runtime.view().phase;if(phase==='idle')runtime.issue();if(runtime.view().phase==='order')runtime.open();return view();}
 function select(id){
  if(blocked||active||runtime.view().phase!=='deliberation')throw Error('Experiment not ready');
  const r=readiness();if(!r.ready||!r.available.includes(id))throw Error('Action handler not available');
  const journal=world.since(0),h=handlers[runtime.view().scene.id][id],baseline=world.snapshot();
  const v=runtime.select(id);active={token:v.pending,run:journal.run,cursor:journal.seq,baseline,handler:h};
  try{h.begin({token:copy(active.token),baseline:copy(baseline),plan:copy(r.plan)});}catch(e){blocked='handler_start_uncertain';throw e;}
  return view();
 }
 function tick(){
  if(!active||blocked)return;
  const a=active,j=world.since(a.cursor);
  if(j.run!==a.run||j.gap){blocked='world_reset_or_event_gap';return;}
  const w=world.snapshot();let result;
  try{result=a.handler.poll({token:copy(a.token),baseline:copy(a.baseline),world:w,events:j.events,run:j.run});}
  catch(e){blocked='world_handler_error';return;}
  a.cursor=j.seq;if(!result)return;
  // Receipt must originate from the handler's observed outcomes, not authored expectations.
  try{
   if(result.status==='completed'){runtime.confirm(result);runtime.commit();active=null;}
   else if(result.status==='failed'){runtime.fail(result);active=null;}
   else if(result.status==='cancelled'){runtime.cancel(result);active=null;}
   else blocked='unknown_handler_status';
  }catch(e){blocked='reconciliation_required';}
 }
 function next(){if(active||blocked)throw Error('Unresolved experiment');runtime.next();return view();}
 function retry(){if(active||blocked)throw Error('Unresolved experiment');runtime.retry();return view();}
 return Object.freeze({view,open,select,tick,next,retry,save(){if(active||blocked)throw Error('Unresolved world action');return runtime.save();}});
}
// Safe, read-only scene preview used by the original engine until trusted handlers and native runtime are connected.
// Never progress a campaign or create a receipt from a preview.
export function createExperimentPreview(){
 const state=campaign.create();
 return Object.freeze({scene:()=>campaign.observe(state),catalog:()=>campaign.scenes(),version:campaign.version});
}
