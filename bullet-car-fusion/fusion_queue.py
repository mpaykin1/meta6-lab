# Bullet Car Fusion: checkpointed, idempotent local queue. Never writes main.
from pathlib import Path
import re, json, base64, zlib, hashlib, requests, subprocess, shutil, time, os
from kaggle_secrets import UserSecretsClient
ROOT=Path("/kaggle/working/BulletCarFusion")
ROOT.mkdir(parents=True,exist_ok=True)
BRANCH="bullet-car-fusion"
REPO="mpaykin1/meta6-lab"
PREFIX="bullet-car-fusion"
API="https://api.github.com/repos/"+REPO+"/contents/"
session=requests.Session()
session.headers.update({"Authorization":"Bearer "+UserSecretsClient().get_secret("GITHUB_TOKEN"),"Accept":"application/vnd.github+json"})
def get_meta(p):
 r=session.get(API+p,params={"ref":BRANCH},timeout=30)
 if r.status_code==404:return None
 r.raise_for_status();return r.json()
def get_bytes(p):
 r=session.get(API+p,params={"ref":BRANCH},headers={"Accept":"application/vnd.github.raw+json"},timeout=45)
 r.raise_for_status();return r.content
def put(p, data, msg):
 p=PREFIX+"/"+p
 if isinstance(data,str):data=data.encode()
 prior=get_meta(p)
 sha=hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
 if prior and prior.get("sha")==sha:return "unchanged"
 payload={"branch":BRANCH,"message":msg,"content":base64.b64encode(data).decode()}
 if prior:payload["sha"]=prior["sha"]
 for i in range(3):
  r=session.put(API+p,json=payload,timeout=90)
  if r.status_code in (200,201):return r.json()["commit"]["sha"][:12]
  if r.status_code in (409,422) and i<2:
   time.sleep(2);prior=get_meta(p)
   if prior:payload["sha"]=prior["sha"]
   continue
  raise RuntimeError("GitHub HTTP "+str(r.status_code)+" for "+p)
def unpack(text):
 m=re.search(r'<script\b[^>]*\bid=["\']code-ru["\'][^>]*>([\s\S]*?)</script\s*>',text,re.I)
 if not m:raise ValueError("code-ru missing")
 return m,zlib.decompress(base64.b64decode(m.group(1).strip()),-15).decode()
def pack(text,game):
 m,_=unpack(text)
 c=zlib.compressobj(9,zlib.DEFLATED,-15);data=base64.b64encode(c.compress(game.encode())+c.flush()).decode()
 out=text[:m.start(1)]+data+text[m.end(1):]
 assert unpack(out)[1]==game
 return out
def replace1(s,a,b):
 if s.count(a)!=1:raise ValueError("ambiguous/missing anchor: "+a[:70])
 return s.replace(a,b,1)
def verify(game):
 p=ROOT/".queue-check.js";p.write_text(game,encoding="utf-8")
 try:
  if not shutil.which("node"):raise RuntimeError("Node unavailable")
  r=subprocess.run(["node","--check",str(p)],capture_output=True,text=True,timeout=25)
  if r.returncode:raise RuntimeError("JavaScript syntax failure: "+r.stderr[-300:])
 finally:p.unlink(missing_ok=True)
def donor(part):
 return next(p for p in Path("/kaggle/input").rglob("*.html") if part(p.name)).read_text()
# A separate render camera must still drive the original engine's animation callbacks and touch UI.
def restore_animation_hooks(game):
 n=game.count("c===camera")
 assert n>=1
 game=game.replace("c===camera","(c===camera||(fusionView&&c===fusionView.view))")
 game=replace1(game,"if(mode!=='drive'||!started)return;","if(fusionOverheadActive()||mode!=='drive'||!started)return;")
 game=game.replace("if(!fusionOverheadActive())drawCabin();","drawCabin();")
 return game
def mayhem_controls(game):
 m=donor(lambda x:"mayhem" in x.lower())
 found=re.search(r'function mv\(e\)\s*\{\s*let dx = e.clientX - C.ox[\s\S]*?stick\.style\.transform = `translate\(\$\{C.ox - b\[0\]\}px,\$\{C.oy - b\[1\]\}px\)`;\s*\}',m)
 if not found:raise RuntimeError("Mayhem floating-stick source not found")
 mv=found.group(0)
 adapter=r"""
// Mayhem City donor: original floating radial stick movement, adapted to Bullet Car steering.
const fusionTouch=(()=>{
 const C={id:null,ox:0,oy:0,x:0,y:0,m:0}, R=46;
 const zone=document.createElement('div'), stick=document.createElement('div'),nub=document.createElement('div');
 zone.id='fusion-left-zone';zone.className='btn';zone.setAttribute('aria-label','Плавающий джойстик');
 Object.assign(zone.style,{position:'absolute',left:'0',bottom:'0',width:'47%',height:'42%',zIndex:'18',display:'none',touchAction:'none',pointerEvents:'auto'});
 Object.assign(stick.style,{position:'absolute',left:'25px',bottom:'28px',width:'116px',height:'116px',borderRadius:'50%',border:'1px solid #c4b89a88',background:'#111b',boxShadow:'inset 0 0 20px #090909cc',pointerEvents:'none',boxSizing:'border-box'});
 Object.assign(nub.style,{position:'absolute',left:'36px',top:'36px',width:'44px',height:'44px',borderRadius:'50%',background:'#d5c6a1aa',border:'1px solid #f1e3c4',boxShadow:'0 3px 10px #0009',boxSizing:'border-box'});
 zone.appendChild(stick);stick.appendChild(nub);$('wrap').appendChild(zone);
 const base=()=>{const z=zone.getBoundingClientRect();return [z.left+stick.offsetLeft+58,z.top+stick.offsetTop+58];};
 __DONOR_MV__
 function release(){if(C.id!==null){C.id=null;steering=0;}C.x=C.y=C.m=0;nub.style.transform='';stick.style.transform='';}
 function move(e){mv(e);steering=C.x;}
 zone.addEventListener('pointerdown',e=>{if(C.id!==null||!fusionOverheadActive()||paused||over)return;e.preventDefault();e.stopPropagation();C.id=e.pointerId;C.ox=Math.max(62,e.clientX);C.oy=Math.min(innerHeight-62,e.clientY);try{zone.setPointerCapture(e.pointerId);}catch(_){}move(e);});
 zone.addEventListener('pointermove',e=>{if(e.pointerId!==C.id)return;e.preventDefault();e.stopPropagation();move(e);});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(ev,e=>{if(e.pointerId!==C.id)return;e.stopPropagation();release();});
 addEventListener('blur',release);
 return {update(){const live=coarse&&started&&!paused&&!over&&!sortie&&fusionOverheadActive();zone.style.display=live?'block':'none';if(live){TC.left.classList.remove('on');TC.right.classList.remove('on');steerL=steerR=false;}else release();}};
})();
""".replace("__DONOR_MV__",mv)
 game=replace1(game,"function updateTouchUi(){",adapter+"\nfunction updateTouchUi(){")
 game=replace1(game,"if(!live){steerL=steerR=false;}","if(!live){steerL=steerR=false;} fusionTouch.update();")
 return game
# Port the phase-lag/breathing flock path from Living Fields, reusing existing instanced crow models.
def living_flock(game):
 d=donor(lambda x:x=="2.html")
 if "vec3 flockAt(" not in d or "float breathe=.75+.35*sin(q*.6+g*3.);" not in d:raise RuntimeError("Living Fields donor not matched")
 anchor="CW.m.geometry.instanceCount=cn;CW.aA.needsUpdate=CW.aB.needsUpdate=true;CW.m.visible=cn>0;"
 patch=r"""
 // Living Fields & Flocks: shared trajectory with delayed phases and breathing formation,
 // mapped to the original crowBase/CW instancing pool (no new mesh assets or draw calls).
 if(started&&fusionOverheadActive()){
   const N=Math.min(COARSE?5:10,CW.n-cn);
   for(let j=0;j<N;j++){
     const g=.65,s=(j+1)*.61803398875,ox=((j%5)-2)*.66,oz=(Math.floor(j/5)-.5)*1.1;
     const q=t-(ox*.9+oz*.6)*3*.09;
     const breath=.75+.35*Math.sin(q*.6+g*3),a=q*.35*(1.3-Math.hypot(ox,oz)*.5)+g;
     const x=carX+8*Math.sin(q*.17+g*2.1)+(ox*Math.cos(a)-oz*Math.sin(a))*breath*1.5+.16*Math.sin(t*1.3+s*40);
     const z=-12+8*Math.cos(q*.13+g*1.7)+(ox*Math.sin(a)+oz*Math.cos(a))*breath*1.5+.16*Math.cos(t*1.1+s*57);
     const y=roadHeight(z)+4.5+1.4*Math.sin(q*.31+g)+.16*Math.sin(t*1.7+s*71);
     const vx=8*.17*Math.cos(q*.17+g*2.1),vz=-8*.13*Math.sin(q*.13+g*1.7);
     CW.A.set([x,y,z,.62],cn*4);CW.B.set([Math.atan2(vx,vz),1,s*6.28,0],cn*4);cn++;
   }
 }
"""
 return replace1(game,anchor,patch+"\n"+anchor)
def topdown_combat(game):
 game=replace1(game,"fusionOverhead&&started&&mode==='drive'&&!sortie&&!lootStop","fusionOverhead&&started&&(mode==='drive'||mode==='gunner')&&!sortie&&!lootStop")
 game=replace1(game,"vis(gunPivot,false);","vis(gunPivot,mode==='gunner');")
 game=replace1(game,"const live=coarse&&started&&!paused&&!over&&!sortie&&fusionOverheadActive();","const live=coarse&&started&&!paused&&!over&&!sortie&&mode==='drive'&&fusionOverheadActive();")
 # Use the actual scene camera, road height and muzzle; do not change hits, damage or collisions.
 aim=r"""
function fusionAimAtScreen(e){
 if(!fusionOverheadActive()||!fusionView||mode!=='gunner'||paused||over)return false;
 const r=canvas.getBoundingClientRect(),view=fusionView.view;
 const n=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
 const ray=new THREE.Raycaster();ray.setFromCamera(n,view);
 const target=new THREE.Vector3();
 const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-1.4);
 if(!ray.ray.intersectPlane(plane,target))return false;
 target.y=roadHeight(target.z)+1.35;
 const muzzle=new THREE.Vector3();muzzleTip.getWorldPosition(muzzle);
 const dx=target.x-muzzle.x,dz=target.z-muzzle.z,h=Math.hypot(dx,dz);
 if(h<.4)return true;
 const raw=Math.atan2(-dx,-dz);yawT=gunYaw+Math.atan2(Math.sin(raw-gunYaw),Math.cos(raw-gunYaw));
 pitchT=clamp(Math.atan2(target.y-muzzle.y,h),-.42,.32);return true;
}
addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'&&e.target===canvas&&fusionAimAtScreen(e))e.stopPropagation();},true);
"""
 game=replace1(game,"function fusionRenderScene(){",aim+"\nfunction fusionRenderScene(){")
 game=replace1(game,"aimMouse=function(e){if(e.target?.closest?.('button'))return;","aimMouse=function(e){if(e.target?.closest?.('button'))return;if(fusionAimAtScreen(e))return;")
 return game

STAGES=[
 ("02_animation_hooks",restore_animation_hooks,"Restore original animated world with overhead camera"),
 ("03_mayhem_controls",mayhem_controls,"Adapt original Mayhem City floating joystick"),
 ("04_living_flock",living_flock,"Port Living Fields flock motion using existing crow assets"),
 ("05_topdown_combat",topdown_combat,"Extend overhead camera to gunner with world-space aiming"),
]
NEXT=["Reference camera alignment and visual validation","Reuse compatible Mayhem City and Monster Atlas assets","Transfer remaining applicable Living Fields animations","Precision Guard collision/math/story","Living light and Atlas Lithium"]
STATE=ROOT/"queue_state.json"
def run():
 remote=get_meta(PREFIX+"/queue_state.json")
 if remote:
  st=json.loads(get_bytes(PREFIX+"/queue_state.json"))
  html=get_bytes(PREFIX+"/versions/"+st["version"]).decode()
  assert hashlib.sha256(html.encode()).hexdigest()==st["sha256"]
 else:
  base=ROOT/"BulletCarFusion_v01_Overhead.html"
  if not base.exists():raise RuntimeError("Restore v01 from saved Kaggle version 2 first")
  html=base.read_text(encoding="utf-8")
  _,game=unpack(html);verify(game)
  st={"project":"Bullet Car Fusion","completed":[],"version":base.name,"sha256":hashlib.sha256(html.encode()).hexdigest(),"validation":"JavaScript syntax; visual runtime not verified","next":NEXT}
  print("CHECKPOINT v01",put("versions/"+base.name,html,"Bullet Car Fusion: preserve overhead candidate"),flush=True)
  put("queue_state.json",json.dumps(st,ensure_ascii=False,indent=2),"Bullet Car Fusion queue: initial checkpoint")
  STATE.write_text(json.dumps(st,ensure_ascii=False,indent=2))
 for name,step,msg in STAGES:
  if name in st["completed"]:continue
  print("RUNNING", name,flush=True)
  _,game=unpack(html)
  candidate=step(game)
  verify(candidate)
  new=pack(html,candidate)
  filename="BulletCarFusion_v"+name+".html";f=ROOT/filename
  f.write_text(new,encoding="utf-8")
  print("SAVED",filename,put("versions/"+filename,new,"Bullet Car Fusion: "+msg+" (candidate)"),flush=True)
  st["completed"].append(name);st["next"]=NEXT;st["version"]=filename;st["sha256"]=hashlib.sha256(new.encode()).hexdigest()
  st["validation"]="JavaScript syntax and packed payload; visual runtime not verified"
  put("queue_state.json",json.dumps(st,ensure_ascii=False,indent=2),"Bullet Car Fusion queue: "+name)
  STATE.write_text(json.dumps(st,ensure_ascii=False,indent=2))
  html=new
 print("QUEUE STAGES COMPLETE; next:",st["next"][0],flush=True)
 return st
if __name__=="__main__":
 put("fusion_queue.py",Path("/kaggle/working/BulletCarFusion/fusion_queue.py").read_bytes(),"Bullet Car Fusion: resumable stage queue")
 run()
