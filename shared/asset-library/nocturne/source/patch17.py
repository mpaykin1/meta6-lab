from pathlib import Path
import json,re,collections
P=Path(__file__).resolve().parent;s=(P/'cycle16/scene16.html').read_text();N=json.loads((P/'cycle17_new.json').read_text());old=json.loads((P/'old.json').read_text());
# The previous Canvas runtime never reads OLD.M. Preserve it in original source archive, not the running demo.
assert not re.search(r'\bOLD\s*(?:\.M|\[)',s)
old.pop('M')
def rep(a,b):
 global s
 assert a in s,a[:120];s=s.replace(a,b,1)
rep("drawId=damaged||(o.z>=5&&(o.id==='CITY-05'||o.id==='CITY-06')?o.id+'-engraved':o.id)","drawId=damaged||(['CITY-01','CITY-02','CITY-20'].includes(o.id)||(o.z>=5&&(o.id==='CITY-05'||o.id==='CITY-06'))?o.id+'-engraved':o.id)")
rep("if(damaged)seen.add(damaged);if(o.id==='CITY-14')","if(drawId!==o.id)seen.add(drawId);if(o.id==='CITY-14')")
rep("mode='rotate';phase=t-actor.captureAt-.5","mode='rotate17';phase=t-actor.captureAt-.5")
rep("mode='fall12';phase=Math.min(.599,t-actor.fallAt)","mode='fall17';phase=Math.min(.599,t-actor.fallAt)")
# Torch is an existing solid sculpture; light is an attached world-space response, not a second object.
rep("o.y+4.28*o.s","o.y+4.31*o.s")
# Keep torch color restrained and add narrow local halo in reference style.
rep("let rr=3+1.5*Math.sin(t*3.7);","let rr=Math.max(2,project(o.x,o.y,o.z)[2]*o.s*.105)*(1+.10*Math.sin(t*3.7)+.07*Math.sin(t*6.8));")
# Deduplicate image payloads that are byte-identical, keeping the JSON objects and frames unchanged.
raw=[json.dumps(x,separators=(',',':')) for x in (old,N,json.loads((P/'emissive12.json').read_text()),json.loads((P/'cycle16/clouds.json').read_text()))]
images=collections.Counter(re.findall(r'"(data:image/[^"\n]+)"',''.join(raw)));dupes=[x for x,n in images.items() if n>1 and len(x)>128];lookup={x:i for i,x in enumerate(dupes)}
def compact(x):return re.sub(r'"(data:image/[^"\n]+)"',lambda m:f'PICS17[{lookup[m[1]]}]' if m[1] in lookup else m[0],x)
s=s.replace('const OLD=',f'const PICS17={json.dumps(dupes,separators=(",",":"))};\nconst OLD=',1)
for token,data in zip(['__OLD__','__NEW__','__EMISSIVE__','__CLOUD__'],raw):s=s.replace(token,compact(data),1)
s=s.replace('__RUNTIME__',(P/'runtime.js').read_text().replace('export ',''),1)
# No new controls, no external resources. Preserve previous behavior and data except unused runtime M.
(P/'scene17.html').write_text(s);out=Path('/mnt/data/nocturne_live_17.html');out.write_text(s);print('variants',len(N)+1,'bytes',out.stat().st_size,'old',Path('/mnt/data/nocturne_live_16.html').stat().st_size,'dedup',len(dupes))
