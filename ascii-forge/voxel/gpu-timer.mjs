// QA-only GPU command timing. Khronos specification:
// https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/
// One exclusive TIME_ELAPSED scope per source render callback; no finish/stall.
export function createGPUTimer(gl,{enabled=true}={}){
  const ext=enabled?gl.getExtension('EXT_disjoint_timer_query_webgl2'):null;
  const pending=[],durations=[];let active=null,disjoint=false,invalid=0,foreign=0,disposed=false;
  const release=q=>{gl.deleteQuery(q);if(!gl.isContextLost()&&gl.isQuery(q))throw Error('GPU query release failed');};
  function poll(){
    if(!ext||(!pending.length&&!durations.length))return;
    if(gl.isContextLost()){disjoint=true;return;}
    if(gl.getParameter(ext.GPU_DISJOINT_EXT))disjoint=true;
    for(let i=pending.length-1;i>=0;i--){
      const q=pending[i];if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))continue;
      const ns=gl.getQueryParameter(q,gl.QUERY_RESULT);
      if(Number.isFinite(ns)&&ns>0)durations.push(ns/1e6);else invalid++;
      release(q);pending.splice(i,1);
    }
  }
  function report(){
    const lost=gl.isContextLost();
    const status=!enabled?'DISABLED':!ext?'UNAVAILABLE':lost?'CONTEXT_LOST':disjoint?'DISJOINT':
      invalid?'INVALID_RESULT':pending.length?'PENDING':foreign?'FOREIGN_QUERY':durations.length<3?'INSUFFICIENT_SAMPLES':'VALID';
    const valid=status==='VALID',sorted=durations.slice().sort((a,b)=>a-b);
    return {method:'EXT_disjoint_timer_query_webgl2',scope:'source render callback GPU commands',
      supported:Boolean(ext),status,valid,samples:durations.length,pending:pending.length,
      includesPotentialQueueIdle:true,
      skippedForeignQueries:foreign,invalidResults:invalid,disjoint,
      meanMs:valid?durations.reduce((a,b)=>a+b,0)/durations.length:null,
      medianMs:valid?sorted[Math.floor(sorted.length/2)]:null,
      p95Ms:valid?sorted[Math.min(sorted.length-1,Math.floor(sorted.length*.95))]:null,
      maxMs:valid?sorted[sorted.length-1]:null};
  }
  return {
    begin(){
      if(disposed)throw Error('GPU timer disposed');
      if(!ext||gl.isContextLost())return null;
      if(active)throw Error('Nested GPU timer');
      if(gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){foreign++;return null;}
      poll();const q=gl.createQuery();if(!q)return null;
      gl.beginQuery(ext.TIME_ELAPSED_EXT,q);active=q;return q;
    },
    end(q,keep=true){
      if(!q)return;
      if(active!==q)throw Error('GPU query ownership changed');
      if(gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)!==q){
        active=null;release(q);throw Error('GPU query ownership changed');
      }
      gl.endQuery(ext.TIME_ELAPSED_EXT);active=null;
      if(keep)pending.push(q);else release(q);
    },
    async collect(timeoutMs=1500){
      const deadline=performance.now()+timeoutMs;
      if(active)throw Error('Cannot collect an active GPU query');
      poll();
      while(pending.length&&!disjoint&&!gl.isContextLost()&&performance.now()<deadline){
        await new Promise(resolve=>setTimeout(resolve,25));poll();
      }
      return report();
    },
    dispose(){
      if(disposed)return;disposed=true;
      if(active){
        if(gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)===active)gl.endQuery(ext.TIME_ELAPSED_EXT);
        release(active);active=null;
      }
      for(const q of pending)release(q);pending.length=0;
    }
  };
}
