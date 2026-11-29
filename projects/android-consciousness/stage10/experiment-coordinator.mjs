// A coordinator, not another simulation. Only trusted world adapters can report completed actions.
import campaign from './campaign.mjs';
import {createSceneOrder} from '../stage11/order-rules.mjs';
const copy=x=>JSON.parse(JSON.stringify(x));
export function createExperimentCoordinator({runtime,world,handlers={}}){
 if(!runtime||typeof world?.snapshot!=='function'||typeof world?.planExperiment!=='function'||typeof world?.since!=='function')throw Error('Missing experiment dependencies');
 let active=null,blocked=null,order=null;
 function observeOrder(){if(!order||order.view().state!=='active')return;const v=order.view(),w=world.snapshot();order.observe(world.since(v.cursor),w.clock);const state=order.view().state;if(state==='blocked'||state==='expired')blocked='order_'+state;}
 const readiness=()=>{
  const v=runtime.view();if(!v.scene)return {ready:false,reason:'campaign_complete'};
  const w=world.snapshot(),p=world.planExperiment(v.scene.id);
  const problems=[];
  if(w.state!=='play'||w.cinematic)problems.push('world_not_playing');
  if(!Number.isFinite(w.clock))problems.push('world_clock_missing');
  if(p.requiresBiomeChange)problems.push('wrong_biome');
  if(p.missingLocations.length)problems.push('missing_locations');
  if(p.requiresActorBinding.length)problems.push('unbound_actors');
  const available=v.scene.choices.filter(c=>typeof handlers[v.scene.id]?.[c.id]?.begin==='function'&&typeof handlers[v.scene.id]?.[c.id]?.poll==='function').map(c=>c.id);
  if(!available.length)problems.push('world_handlers_missing');
  return {ready:problems.length===0,problems,available,plan:p};
 };
 const view=()=>({narrative:runtime.view(),readiness:readiness(),active:active?copy({token:active.token,run:active.run,cursor:active.cursor}):null,blocked,order:order?order.view():null});
 function open(){if(blocked||active)throw Error('Unresolved experiment');const r=readiness();if(!r.ready)throw Error(r.problems.join(','));const phase=runtime.view().phase;if(phase==='idle'){const proposed=createSceneOrder({scene:runtime.view().scene,journal:world.since(0),world:world.snapshot()});runtime.issue();order=proposed;}if(runtime.view().phase==='order')runtime.open();return view();}
 function select(id){
  if(blocked||active||runtime.view().phase!=='deliberation')throw Error('Experiment not ready');
  observeOrder();if(blocked||!order)throw Error('Order unavailable');
  const r=readiness();if(!r.ready||!r.available.includes(id))throw Error('Action handler not available');
  const journal=world.since(0),h=handlers[runtime.view().scene.id][id],baseline=world.snapshot();
  const classification=runtime.view().scene.choices.find(c=>c.id===id).order;
  const v=runtime.select(id);order.select({choice:id,classification,transactionId:v.pending.id});active={token:v.pending,run:journal.run,cursor:journal.seq,baseline,handler:h};
  try{h.begin({token:copy(active.token),baseline:copy(baseline),plan:copy(r.plan)});}catch(e){blocked='handler_start_uncertain';throw e;}
  return view();
 }
 function tick(){
  if(blocked)return;observeOrder();if(!active||blocked)return;
  const a=active,j=world.since(a.cursor);
  if(j.run!==a.run||j.gap){blocked='world_reset_or_event_gap';return;}
  const w=world.snapshot();let result;
  try{result=a.handler.poll({token:copy(a.token),baseline:copy(a.baseline),world:w,events:j.events,run:j.run});}
  catch(e){blocked='world_handler_error';return;}
  a.cursor=j.seq;if(!result)return;
  observeOrder();if(blocked)return;
  // Receipt must originate from the handler's observed outcomes, not authored expectations.
  try{
   if(result.status==='completed'){runtime.confirm(result);runtime.commit();order.settle({transactionId:a.token.id,committedChoice:a.token.choice});active=null;}
   else if(result.status==='failed'){runtime.fail(result);order.clearDecision(a.token.id);active=null;}
   else if(result.status==='cancelled'){runtime.cancel(result);order.clearDecision(a.token.id);active=null;}
   else blocked='unknown_handler_status';
  }catch(e){blocked='reconciliation_required';}
 }
 function next(){if(active||blocked)throw Error('Unresolved experiment');runtime.next();order=null;return view();}
 function retry(){if(active||blocked)throw Error('Unresolved experiment');runtime.retry();return view();}
 return Object.freeze({view,open,select,tick,next,retry,save(){if(active||blocked)throw Error('Unresolved world action');return runtime.save();}});
}
// Safe, read-only scene preview used by the original engine until trusted handlers and native runtime are connected.
// Never progress a campaign or create a receipt from a preview.
export function createExperimentPreview(){
 const state=campaign.create();
 return Object.freeze({scene:()=>campaign.observe(state),catalog:()=>campaign.scenes(),version:campaign.version});
}
