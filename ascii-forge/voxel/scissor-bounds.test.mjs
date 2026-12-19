import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import {createHash} from 'node:crypto';
const reference=readFileSync(new URL('../../reference/atlas-lithium-3/index.html',import.meta.url));
const source=reference.toString('utf8').replace(/\r\n/g,'\n'),html=readFileSync(new URL('./index.html',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const canonicalHash=text=>createHash('sha256').update(text.replace(/\r\n/g,'\n')).digest('hex');
const pinnedHash='6d530b30699d823e5659062296b62df5cd449c117841d986ae9c9eebd963c04e';
assert.equal(canonicalHash(source),pinnedHash,'Immutable reference content changed');
test('reference pin is identical for LF and CRLF checkouts',()=>{
  assert.equal(canonicalHash(source.replace(/\n/g,'\r\n')),pinnedHash);
  assert.notEqual(canonicalHash(source+'changed'),pinnedHash);
});
const a=source.indexOf('let corners=[];',source.indexOf(' function draw(E,F,R,U,lens,scale)')),b=source.indexOf('\n let filtered=',a);
const c=html.indexOf(' const scissorPixels='),d=html.indexOf('\n function draw(E,F,R,U,lens,scale)',c);
assert.ok(a>=0&&b>a&&c>=0&&d>c,'Projection source anchors missing');
const args=['base','W','H','D','S','canvas'];
const oracle=compileFunction(source.slice(a,b)+';return sc;',[...args,'E','F','R','U','lens','sub']);
const factory=compileFunction(html.slice(c,d)+';return projectVoxelScissor;',[...args,'Int32Array']);
const params=canvas=>[[-14,0,-12],96,64,80,.16,canvas];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
function compare(project,p,E,F,R,U,lens){
  const expected=oracle(...p,E,F,R,U,lens,sub),actual=project(E,F,R,U,lens);
  if(expected===undefined)assert.equal(actual,false);else if(expected===null)assert.equal(actual,null);
  else assert.deepEqual(Array.from(actual),Array.from(expected));
  return expected===undefined?'outside':expected===null?'near':'bounded';
}
test('scalar scissor exactly matches immutable source across2048camera/viewport cases',()=>{
  const canvas={width:390,height:844},p=params(canvas),project=factory(...p,Int32Array),seen=new Set();let seed=1719;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const [width,height] of [[390,844],[844,390],[234,506],[506,234]]){
    Object.assign(canvas,{width,height});
    for(let i=0;i<512;i++){
      const yaw=random()*Math.PI*2,pitch=(random()-.5)*Math.PI,cp=Math.cos(pitch),sp=Math.sin(pitch),sy=Math.sin(yaw),cy=Math.cos(yaw);
      seen.add(compare(project,p,[(random()-.5)*300,(random()-.2)*120,(random()-.5)*300],
        [sy*cp,sp,-cy*cp],[cy,0,sy],[-sy*sp,cp,cy*sp],width<height?1.05:1.55));
    }
  }
  assert.deepEqual([...seen].sort(),['bounded','near','outside']);
});
test('near-plane threshold remains conservative and output storage is reused',()=>{
  const canvas={width:390,height:844},p=params(canvas);let allocations=0,oldSubArrays=0;
  function Count(input){allocations++;return new Int32Array(input);}
  const project=factory(...p,Count),F=Object.freeze([0,0,-1]),R=Object.freeze([1,0,0]),U=Object.freeze([0,1,0]);let first;
  for(let i=0;i<240;i++){
    const E=Object.freeze([0,5,35+i*.01]),actual=project(E,F,R,U,1.05);
    const expected=oracle(...p,E,F,R,U,1.05,(a,b)=>{oldSubArrays++;return sub(a,b);});
    first??=actual;assert.equal(actual,first);assert.deepEqual(Array.from(actual),Array.from(expected));
  }
  assert.equal(allocations,1);assert.equal(first.byteLength,16);assert.equal(oldSubArrays,1920);
  const nearParams=[[0,0,0],96,64,80,.16,canvas],near=factory(...nearParams,Int32Array);
  assert.equal(compare(near,nearParams,[0,0,-.1],[0,0,1],R,U,1.05),'near');
});
