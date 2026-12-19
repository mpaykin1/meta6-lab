"""Mute only the original clinging creature's sound, preserving legacy shared RNG and gameplay."""
from pathlib import Path
import argparse,base64,hashlib,re,zlib
BASE='7b6443c0fb364e6de314ef98dd0f4b2daf68ddf73c58ceba0a2319931c8db9a0'
PAT=rb'<script type="text/plain" id="code-ru">([A-Za-z0-9+/=\s]+)</script>'
def patch(src):
 def swap(a,b):
  nonlocal src
  if src.count(a)!=1:raise ValueError('Clinger source changed: '+a[:100])
  src=src.replace(a,b)
 swap("function creatureVoice(kind='near',pan=0){",
 """// No clinger voice or replacement sound. Preserve the old audio draws on the existing simulation RNG.
function quietClingerRng(draws=1){if(AC&&!muted)for(let i=0;i<draws;i++)R(0,.8);}
function creatureVoice(kind='near',pan=0){""")
 swap("rig.add(clinger.rig.root); effect('scream');","rig.add(clinger.rig.root);quietClingerRng();")
 swap("if(Math.floor(clinger.t/1.35)!==previousBeat)effect('scream');","if(Math.floor(clinger.t/1.35)!==previousBeat)quietClingerRng();")
 swap("creatureVoice(clinger?'scream':'near',clinger?clinger.side*.6:Math.sin(time)*.6);lastMonsterSound=R(SOUND.monsterInterval*.6,SOUND.monsterInterval*1.4);",
      "if(clinger)quietClingerRng();else creatureVoice('near',Math.sin(time)*.6);lastMonsterSound=R(SOUND.monsterInterval*.6,SOUND.monsterInterval*1.4);")
 swap("if(id==='clinger')creatureVoice('scream');","if(id==='clinger')quietClingerRng();")
 swap("if(attached&&!lastClingerAttach){creatureVoice('scream',clinger.side);campaignStats.attacks++;}",
      "if(attached&&!lastClingerAttach){quietClingerRng();campaignStats.attacks++;}")
 swap("clinger:p=>{vNoise(.5,1400,.04,'bandpass',p,0,1.5);vOsc('sawtooth',560,380,.55,.018,'bandpass',900,p);for(let k=0;k<5;k++)vNoise(.05,4200,.02,'highpass',p,.1+k*.07);},",
      "clinger:()=>quietClingerRng(6),")
 swap("(ATTACK_VOICES[kind]||ATTACK_VOICES.crawler)(pan);v8Stats.attackSounds++;",
      "(ATTACK_VOICES[kind]||ATTACK_VOICES.crawler)(pan);if(kind!=='clinger')v8Stats.attackSounds++;")
 return src
def build(html,authorized_sha=BASE):
 if hashlib.sha256(html).hexdigest()!=authorized_sha:raise ValueError('Use exact authorized input hash.')
 m=re.search(PAT,html);src=patch(zlib.decompress(base64.b64decode(m[1]),-15).decode()).encode()
 c=zlib.compressobj(9,zlib.DEFLATED,-15);b=base64.b64encode(c.compress(src)+c.flush());assert zlib.decompress(base64.b64decode(b),-15)==src
 return html[:m.start(1)]+b+html[m.end(1):],src
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('input',type=Path);p.add_argument('out',type=Path);p.add_argument('--js',type=Path);p.add_argument('--base',default=BASE);a=p.parse_args()
 if a.input.resolve()==a.out.resolve():raise SystemExit('Never overwrite baseline.')
 b,s=build(a.input.read_bytes(),a.base);a.out.write_bytes(b)
 if a.js:a.js.write_bytes(s)
 print(hashlib.sha256(b).hexdigest(),len(b))
