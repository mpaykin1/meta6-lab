// QA only. Install before game boot; counts undeleted WebGL handles, not VRAM.
function installResourceProbe(){
  const prototype=HTMLCanvasElement.prototype,descriptor=Object.getOwnPropertyDescriptor(prototype,'getContext');
  const original=prototype.getContext,contexts=new Map();
  const types=['Texture','Framebuffer','Renderbuffer','Buffer','VertexArray','Shader','Program','Query','Sampler','TransformFeedback'];
  function observe(gl){
    if(contexts.has(gl))return;
    const state={kinds:{},hooks:[],failedCreations:0};contexts.set(gl,state);
    for(const type of [...types,'Sync']){
      const create=type==='Sync'?'fenceSync':'create'+type,remove='delete'+type;
      if(typeof gl[create]!=='function'||typeof gl[remove]!=='function')continue;
      const live=new Set(),counts={created:0,deleted:0,peak:0};state.kinds[type]={live,counts};
      for(const [name,isCreate] of [[create,true],[remove,false]]){
        const native=gl[name],own=Object.getOwnPropertyDescriptor(gl,name);
        const wrapper=function(...args){
          const result=native.apply(this,args);
          if(isCreate){if(result){live.add(result);counts.created++;counts.peak=Math.max(counts.peak,live.size);}else state.failedCreations++;}
          else if(live.delete(args[0]))counts.deleted++;
          return result;
        };
        gl[name]=wrapper;state.hooks.push({name,native,own,wrapper});
      }
    }
  }
  const wrapper=function(...args){const value=original.apply(this,args);
    if(value&&args[0]==='webgl2')observe(value);return value;};
  prototype.getContext=wrapper;
  window.__forgeResources={snapshot(){return [...contexts.values()].map(state=>({
    failedCreations:state.failedCreations,kinds:Object.fromEntries(Object.entries(state.kinds)
      .map(([name,{live,counts}])=>[name,{...counts,live:live.size}]))
  }));},restore(){
    if(prototype.getContext!==wrapper)throw Error('Resource getContext ownership changed');
    for(const [gl,state] of contexts)for(const hook of state.hooks){
      if(gl[hook.name]!==hook.wrapper)throw Error('Resource hook ownership changed: '+hook.name);
      if(hook.own)Object.defineProperty(gl,hook.name,hook.own);else delete gl[hook.name];
      if(gl[hook.name]!==hook.native||Object.hasOwn(gl,hook.name)!==Boolean(hook.own))throw Error('Resource hook restoration failed');
    }
    if(descriptor)Object.defineProperty(prototype,'getContext',descriptor);else delete prototype.getContext;
    delete window.__forgeResources;
  }};
}
module.exports={installResourceProbe};
