"""Independent warm sound-only trial on accepted Bullet Car v09, preserving world and all gameplay."""
from pathlib import Path
import argparse,hashlib,re,zlib,base64
V09='fe586fb8f708cc24c240fe17a2ca06015b57c22749a652b7f4c70bcb80f190cf'
V10='03271e2c1a718158c008c4bfe05b3f24400c326739eff5fc5d7a5f76c5c11086'
PAT=rb'<script type="text/plain" id="code-ru">([A-Za-z0-9+/=\s]+)</script>'
def patch(src):
 def swap(a,b):
  nonlocal src
  if src.count(a)!=1:raise RuntimeError('Unexpected source near '+repr(a[:115]))
  src=src.replace(a,b)
 def span(a,b,new):
  nonlocal src
  i=src.index(a);j=src.index(b,i+len(a));src=src[:i]+new+'\n'+src[j:]
 swap("master=AC.createGain();master.gain.value=.9;master.connect(AC.destination);",
      "master=AC.createGain();master.gain.value=muted?0:.9;master.connect(AC.destination);")
 swap('let AC=null,master=null,muted=false,musicG,pulseG;',
      'let AC=null,master=null,muted=false,musicG,pulseG;\n'+Path(__file__).with_name('warm_mix.js').read_text())
 swap("const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;",
      "const d=nb.getChannelData(0);let slow=0,body=0;for(let i=0;i<d.length;i++){const x=warmRand()*2-1;slow=.94*slow+x*.06;body=.72*body+x*.28;d[i]=.48*x+.47*body+.24*slow;}")
 swap("lp.type='lowpass';lp.frequency.value=2200;const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=350;",
      "lp.type='lowpass';lp.frequency.value=1280;const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=185;")
 swap("o.type='sawtooth';o.frequency.value=f;o.connect(el);","o.type=f>65?'triangle':'sine';o.frequency.value=f;o.connect(el);")
 swap("g.gain.linearRampToValueAtTime(.3*danger,t+off+.02);","g.gain.linearRampToValueAtTime(.22*danger,t+off+.045);")
 span('function thud(){','function chime(){',"function thud(){warmCue('stock',1.46);}")
 span('function chime(){','function thunder(){',"function chime(kind='repair'){warmCue(kind);}")
 span('function crackle(){','// ---------- game state ----------',"function crackle(){warmCue('radio',.69);}\n")
 span("function effect(kind) {","function hornRig() {","function effect(kind) {warmEvent(kind,1);}")
 swap("f.type='lowpass';f.frequency.value=160;const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.4,t+.2);",
      "f.type='lowpass';f.frequency.value=115+warmRand()*35;const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.34,t+.43);")
 swap("  master.disconnect();master.connect(muffler);muffler.connect(limiter);limiter.connect(AC.destination);AC.earFilter=muffler;",
      "  const soft=AC.createBiquadFilter();soft.type='highshelf';soft.frequency.value=1850;soft.gain.value=-5.7;\n"
      "  const round=AC.createBiquadFilter();round.type='lowshelf';round.frequency.value=180;round.gain.value=1.7;\n"
      "  const headroom=AC.createGain();headroom.gain.value=.92;\n"
      "  master.disconnect();master.connect(muffler);muffler.connect(soft);soft.connect(round);round.connect(headroom);headroom.connect(limiter);limiter.connect(AC.destination);AC.earFilter=muffler;AC.warmBus=soft;")
 swap("ring.frequency.value=3100;","ring.frequency.value=1130;")
 swap("ring.connect(gain);gain.connect(limiter);","ring.connect(gain);gain.connect(soft);")
 swap("!muted?earRing*SOUND.ringGain:0","!muted?earRing*SOUND.ringGain*.63:0")
 swap("130+rpm*520+(fault>0?Math.sin(time*20)*70:0)","125+rpm*340+(fault>0?Math.sin(time*10)*40:0)")
 swap("function doorSound(open){vNoise(.18,open?900:600,.08,'bandpass',-.6,0,3);vOsc('square',open?140:110,open?90:70,.22,.05,'lowpass',400,-.6,.05);}",
      "function doorSound(open){warmEvent(open?'doorOpen':'doorShut',1,1,-.56);}")
 swap("  chime();vNoise(.3,500,.06,'lowpass',0);emit(c.x", "  chime('loot');vNoise(.3,410,.055,'lowpass',0);emit(c.x")
 swap("function radioBeep(){if(!AC||muted)return;crackle();vOsc('sine',880,880,.12,.05,'lowpass',3000,0);vOsc('sine',1175,1175,.14,.05,'lowpass',3000,0,.14);}",
      "function radioBeep(){warmCue('radio',.84);}")
 for name,next_name,new in [
   ('sClick','sEmpty',"  const sClick=()=>warmEvent('dry',1);"),
   ('sEmpty','sRack',"  const sEmpty=()=>warmEvent('empty',2);"),
   ('sRack','sSwap',"  const sRack=()=>warmEvent('reload',2);"),
   ('sSwap','sButt',"  const sSwap=()=>warmEvent('swap',1);")]:
  span('  const '+name+'=', '  const '+next_name+'=',new)
 span("  const sButt=","  // ---- счётчик","  const sButt=()=>warmEvent('stock',1);")
 swap("o.type='sawtooth';f.type='bandpass';f.frequency.value=1150+rnd()*300;f.Q.value=3;",
      "o.type=k?'triangle':'sine';f.type='bandpass';f.frequency.value=735+rnd()*175;f.Q.value=1.55;")
 swap("o.frequency.setValueAtTime(560+rnd()*80,s);o.frequency.exponentialRampToValueAtTime(330,s+.17);",
      "o.frequency.setValueAtTime(400+rnd()*72,s);o.frequency.exponentialRampToValueAtTime(235,s+.19);")
 swap("g.gain.linearRampToValueAtTime(.05,s+.02);g.gain.exponentialRampToValueAtTime(.001,s+.19);",
      "g.gain.linearRampToValueAtTime(.046,s+.049);g.gain.exponentialRampToValueAtTime(.001,s+.21);")
 swap("d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);",
      "d[i]=(warmRand()*2-1)*Math.sin(Math.PI*i/n)*Math.pow(1-i/n,.8);")
 swap("f.type='highpass';f.frequency.value=1800;g.gain.value=.03*level;",
      "f.type='bandpass';f.frequency.value=890+130*warmRand();f.Q.value=1.15;g.gain.value=.035*level;")
 swap("windF.frequency.value=320+U.uWind.value*180;","windF.frequency.value=235+U.uWind.value*124;")
 swap("g.gain.linearRampToValueAtTime(gain,t+.004);","g.gain.linearRampToValueAtTime(gain,t+.012);")
 swap("fusionUpdateWeaponFlash();renderer.setRenderTarget(rt);","warmStatusCue();fusionUpdateWeaponFlash();renderer.setRenderTarget(rt);")
 swap("fusionMountWeaponHud();\nsyncRelief();","warmInstallFeedback();fusionMountWeaponHud();\nsyncRelief();")
 return src
def build(data):
 if hashlib.sha256(data).hexdigest() not in (V09,V10):raise ValueError('Requires exact V09 sound-test baseline or exact V10 integration base.')
 m=re.search(PAT,data)
 if not m:raise ValueError('Missing game script.')
 s=patch(zlib.decompress(base64.b64decode(m[1]),-15).decode()).encode();c=zlib.compressobj(9,zlib.DEFLATED,-15);b=base64.b64encode(c.compress(s)+c.flush())
 if zlib.decompress(base64.b64decode(b),-15)!=s:raise RuntimeError('Packing failed.')
 return data[:m.start(1)]+b+data[m.end(1):]
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
 if a.source.resolve()==a.output.resolve():raise SystemExit('Never overwrite accepted V09')
 b=build(a.source.read_bytes());a.output.write_bytes(b);print(hashlib.sha256(b).hexdigest(),len(b))
