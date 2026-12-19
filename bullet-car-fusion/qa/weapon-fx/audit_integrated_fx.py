"""Read-only static check of actual Fusion weapon profiles for a pinned HTML.
No browser simulation, no gameplay/audio claim, no network or writes to input.
"""
import base64, hashlib, json, re, subprocess, sys, zlib
from pathlib import Path
raw=Path(sys.argv[1]).read_bytes()
sha=hashlib.sha256(raw).hexdigest()
if sha!=sys.argv[2]: raise SystemExit("Wrong HTML SHA")
hits=re.findall(rb'<script\b[^>]*\bid=["\']code-ru["\'][^>]*>([^<]*)</script\s*>',raw,re.I)
if len(hits)!=1: raise SystemExit("Missing or ambiguous game script")
dec=zlib.decompressobj(-15)
js=dec.decompress(base64.b64decode(re.sub(rb'\s+',b'',hits[0]),validate=True),4_000_001)
if len(js)>4_000_000 or not dec.eof or dec.unconsumed_tail or dec.unused_data: raise SystemExit("Invalid payload")
s=js.decode()
rows=json.JSONDecoder().raw_decode(s.split("const DESIGN=",1)[1].lstrip())[0]["weapons"]
# Parse exact object initializer as data only, never eval game source.
m=re.search(r'const fusionWeaponFX=Object\.freeze\(\{([\s\S]*?)\}\);',s)
if not m: raise SystemExit("Installed FX profiles missing")
profiles={}
for k,body in re.findall(r'\b(\w+)\s*:\s*\{([^{}]+)\}',m.group(1)):
    if k in profiles: raise SystemExit("Duplicate profile")
    fields=re.sub(r'\b([A-Za-z_]\w*)\s*:',r'"\1":',body)
    fields=re.sub(r"'([^']*)'",lambda x:json.dumps(x.group(1),ensure_ascii=False),fields)
    fields=re.sub(r'(?<=[,:])\s*0x[0-9a-fA-F]+',lambda x:str(int(x.group().strip(),16)),fields)
    fields=re.sub(r'(?<=[,:\[])\s*\.(\d+)',r'0.\1',fields)
    profiles[k]=json.loads("{"+fields+"}")
if len(profiles)!=len(rows) or set(profiles)!={r["id"] for r in rows}: raise SystemExit("Coverage mismatch")
for r in rows:
    p=profiles[r["id"]]
    assert p["name"]==r["name"]
    assert len(p["impact"])==3 and all(0<=x<=1 for x in p["impact"])
    for k in ("fc","noise","edge","edgeTime","tone","tail","gain","points","spread","wave"):
        assert isinstance(p[k],(float,int)) and p[k]>0,(r["id"],k)
    if r["id"]=="crossbow":
        assert p["trace"] is None and all(p[k]==0 for k in ("flash","ttl","limit"))
    else:
        assert isinstance(p["trace"],int) and all(p[k]>0 for k in ("flash","ttl","limit"))
assert len({(p["fc"],p["noise"],p["tail"],p["gain"]) for p in profiles.values()})==len(rows)
hud=s.split("function fusionRefreshWeaponHud(){",1)[1].split("function fusionFxNoise(",1)[0]
markers=["activeWeapon()", "BC3.reserve[weaponIndex]", "weaponBroken?", "weaponChanging>0", "reload>0", "ammo<=0", "no-reserve","w.name","ammo+' / '+res"]
assert all(k in hud for k in markers)
fire=s.split("shoot=function(){",1)[1].split("const journeyReset=",1)[0]
assert "fusionShotOrigin(vO)" in fire and "fusionAimDirection(vO,vD,targets" in fire
assert "fusionSoundWeapon(row.id)" in fire and "fusionShowWeaponMuzzle(row.id,vO,original)" in fire
assert "fusionImpactSound(row.id,contactX)" in fire and "contactX!==null" in fire
print(json.dumps({"stage":"integrated_weapon_fx_static_audit","status":"PASS","sha256":sha,"script_sha256":hashlib.sha256(js).hexdigest(),"profile_ids":list(profiles),"distinct_audio_parameter_profiles":len(profiles),"crossbow_no_powder_profile":True,"hud_source_markers":markers,"world_space_shot_feedback_markers":True,"runtime_tested":False,"sound_listened":False,"scope":"Literal profile coverage and source wiring markers only; does not prove runtime, audible differences, or real hit/aim correctness."},ensure_ascii=False,indent=2))
