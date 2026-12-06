import json,struct,sys,collections
from pathlib import Path
root=Path(sys.argv[1])
groups={}
for d in root.iterdir():
    if not d.is_dir() or not d.name.endswith('Minecraft'): continue
    fs=[p for p in d.rglob('*') if p.is_file()]
    groups[d.name]={'files':len(fs),'extensions':dict(collections.Counter(p.suffix.lower() or '<none>' for p in fs))}
    models=[]
    for p in sorted(d.rglob('*.glb')):
        with p.open('rb') as f:
            magic,version,total=struct.unpack('<4sII',f.read(12))
            size,kind=struct.unpack('<I4s',f.read(8))
            if magic!=b'glTF' or version!=2 or kind!=b'JSON' or total!=p.stat().st_size:
                raise ValueError(str(p))
            j=json.loads(f.read(size))
        models.append({'path':p.relative_to(d).as_posix(),'bytes':total,'nodes':len(j.get('nodes',[])),'meshes':len(j.get('meshes',[])),'skins':len(j.get('skins',[])),'animations':[a.get('name','unnamed') for a in j.get('animations',[])],'materials':len(j.get('materials',[])),'images':len(j.get('images',[]))})
    groups[d.name]['glb']=models
print(json.dumps(groups,ensure_ascii=False,indent=2))
