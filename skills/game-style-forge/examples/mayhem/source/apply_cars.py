import sys,json
from pathlib import Path
p=Path(__file__).resolve().parent
h=json.loads((p/'cars-overlay.json').read_text(encoding='utf-8'))
src,dst=map(Path,sys.argv[1:3]);assert src.resolve()!=dst.resolve()
s=src.read_bytes().decode('utf-8')
for a,b in h['replacements']:
 assert s.count(a)==1,(s.count(a),a[:130])
 s=s.replace(a,b.replace('/*INSERT_VEHICLE31*/',h['module']))
for a,b,count in json.loads((p/'cars-supplement.json').read_text(encoding='utf-8')):
 assert s.count(a)==count,(s.count(a),count,a)
 s=s.replace(a,b)
dst.write_bytes(s.encode('utf-8'))
