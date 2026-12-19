"""Create a separate V10 trial from exact accepted V09. Merge only render-side canopy and contact patches."""
from pathlib import Path
import argparse,re,base64,hashlib,zlib
import build_foliage_v3
V09_SHA='fe586fb8f708cc24c240fe17a2ca06015b57c22749a652b7f4c70bcb80f190cf'
PATTERN=rb'<script type="text/plain" id="code-ru">([A-Za-z0-9+/=\s]+)</script>'
def build(h):
 if hashlib.sha256(h).hexdigest()!=V09_SHA:raise ValueError('Only accepted V09 input.')
 m=re.search(PATTERN,h);assert m is not None
 game=zlib.decompress(base64.b64decode(m[1]),-15).decode()
 game=build_foliage_v3.patch(game)
 k="function fusionUpdateFraming(dt){\n if(!fusionOverheadActive()){fusionTrackedMode='';return;}"
 if game.count(k)!=1:raise ValueError('Camera seam mismatch.')
 game=game.replace(k,Path(__file__).with_name('support_alignment_v2.js').read_text()+'\n'+k+'\n fusionAlignCreatureSupport(dt);')
 c=zlib.compressobj(9,zlib.DEFLATED,-15);raw=game.encode();p=base64.b64encode(c.compress(raw)+c.flush())
 if zlib.decompress(base64.b64decode(p),-15)!=raw:raise ValueError('Compression round trip mismatch.')
 return h[:m.start(1)]+p+h[m.end(1):]
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=Path);p.add_argument('out',type=Path);a=p.parse_args()
 if a.source.resolve()==a.out.resolve():raise SystemExit('Never overwrite accepted V09.')
 b=build(a.source.read_bytes());a.out.write_bytes(b);print(hashlib.sha256(b).hexdigest(),len(b))
