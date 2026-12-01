// Compare real baseline and candidate via the same inputs, failing on timeout or missing evidence.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const [baseArg, candidateArg, outArg='a2_bot_out'] = process.argv.slice(2);
if (!baseArg || !candidateArg) throw Error('Usage: node run_a2_bots.mjs BASE.html CANDIDATE.html [out]');
const base=resolve(baseArg), candidate=resolve(candidateArg), out=resolve(outArg), dir=fileURLToPath(new URL('.',import.meta.url));
mkdirSync(out,{recursive:true});
function run(script,args,env={}){
 const r=spawnSync(process.execPath,[resolve(dir,script),...args],{stdio:'inherit',timeout:330000,env:{...process.env,...env}});
 if(r.error||r.status!==0)throw Error(script+' failed: '+(r.error?.message??r.status??r.signal));
}
for(const browser of ['chromium','webkit']){
 for(const [vw,vh] of [[844,390],[390,844]]){
  const env={BROWSER:browser,VW:String(vw),VH:String(vh)};
  run('walk_bot.mjs',[candidate,resolve(out,browser+'-'+vw+'-walk')],env);
  for(let pick=0;pick<3;pick++){
   const traces=[];
   for(const [name,file] of [['base',base],['candidate',candidate]]){
    const p=resolve(out,browser+'-'+vw+'-'+name+'-'+pick);
    run('story_bot.mjs',[file,String(pick),p],env);
    const t=JSON.parse(readFileSync(resolve(p,'story.json'),'utf8'));
    if(!t.completed||!t.covered||t.errors.length)throw Error('Incomplete story evidence '+p);
    traces.push(t);
   }
   const normalize=t=>JSON.stringify(t.choices.map(c=>[c.mission,c.text]));
   if(normalize(traces[0])!==normalize(traces[1]))throw Error('Story choices changed '+browser+' '+vw+' branch '+pick);
   if(JSON.stringify(traces[0].log)!==JSON.stringify(traces[1].log))throw Error('Mission sequence changed '+browser+' '+vw+' branch '+pick);
  }
 }
 run('migration_bot.mjs',[base,candidate],{BROWSER:browser});
}
console.log('All executed browser regressions passed');
