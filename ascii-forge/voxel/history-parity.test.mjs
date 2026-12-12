import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const baseline=await readFile(new URL('../../reference/atlas-lithium-3/index.html',import.meta.url),'utf8');
const candidate=await readFile(new URL('./index.html',import.meta.url),'utf8');
function history(source){
  const declaration=source.indexOf('let targets=null,prev=null,'),allocation=source.indexOf(' function allocTargets()',declaration);
  const start=source.indexOf(' function bindInput(',allocation),end=source.indexOf(' let camera=null,',start);
  assert.ok(declaration>0&&allocation>declaration&&start>allocation&&end>start,'Real source history functions required');
  const commands=[],gl={};
  for(const name of ['activeTexture','bindTexture','uniform1i','uniform1f','bindFramebuffer','bindVertexArray','drawArrays','drawBuffers','enable'])
    gl[name]=(...args)=>commands.push([name,...args]);
  gl.uniform3fv=(name,value)=>commands.push(['uniform3fv',name,...value]);
  function target(name,n){return {fb:name,tex:Array.from({length:n},(_,i)=>name+'-'+i)};}
  const context={gl,empty:'vao',temporal:'temporal',atrous:'atrous',compose:'compose',revision:0,
    fixture:{raw:target('raw',2),hist:[target('h0',2),target('h1',2)],spatial:[target('s0',1),target('s1',1)]},
    loc:(program,key)=>program+':'+key,
    uniforms:(program,scene,E,F,R,U,lens)=>commands.push(['uniforms',program,scene,...E,...F,...R,...U,lens])};
  vm.createContext(context);
  vm.runInContext(source.slice(declaration,allocation)+source.slice(start,end)+`
    targets={raw:fixture.raw,hist:fixture.hist,spatial:fixture.spatial};
    globalThis.run=postprocess;globalThis.reset=()=>prev=null;
    globalThis.previous=()=>prev;
  `,context);
  return {context,commands};
}

test('stable camera history and submission order match source across moves, edits and invalidation',()=>{
  const a=history(baseline),b=history(candidate);let baselineCopies=0,candidateCopies=0,stable,stableArrays;
  function inputs(count){return Array.from({length:4},()=>{
    const v=[0,0,0];v.slice=function(){count();return Array.prototype.slice.call(this);};return v;
  });}
  const av=inputs(()=>baselineCopies++),bv=inputs(()=>candidateCopies++);
  for(let frame=0;frame<240;frame++){
    if(frame%31===0){a.context.reset();b.context.reset();}
    a.context.revision=b.context.revision=Math.floor(frame/17);
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)av[i][j]=bv[i][j]=Math.sin(frame*.13+i+j)*(i+1);
    a.commands.length=b.commands.length=0;
    a.context.run(...av,1.05+frame*.001);b.context.run(...bv,1.05+frame*.001);
    // Target routing is intentionally reused and gets its own exact GPU byte
    // parity/negative-control test. Keep every camera uniform and draw in order.
    const submissions=commands=>commands.filter(c=>!['bindFramebuffer','bindTexture','drawBuffers'].includes(c[0]));
    assert.deepEqual(submissions(b.commands),submissions(a.commands),'Camera/submission commands changed at frame '+frame);
    const previous=b.context.previous();
    if(stable){assert.equal(previous,stable);['E','F','R','U'].forEach((key,i)=>assert.equal(previous[key],stableArrays[i]));}
    else {stable=previous;stableArrays=['E','F','R','U'].map(key=>previous[key]);}
    assert.notEqual(previous.E,bv[0],'History must own a copy, not alias live camera');
  }
  assert.equal(baselineCopies,960);assert.equal(candidateCopies,0);
});
