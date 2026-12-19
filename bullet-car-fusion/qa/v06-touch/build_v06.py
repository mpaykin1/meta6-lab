"""Build the joystick visibility repair from the exact v05 top-down artifact. No external dependencies."""
from __future__ import annotations
import argparse, base64, hashlib, pathlib, re, zlib
V5_SHA='4f63c8413f01fff67b4e41a6604d7467dfe885226ad890186fa4fac2e0475ef9'
OLD=b"const zone=document.createElement('div'), stick=document.createElement('div'),nub=document.createElement('div');\n zone.id='fusion-left-zone';zone.className='btn';"
NEW=b"const zone=document.createElement('button'), stick=document.createElement('div'),nub=document.createElement('div');\n zone.type='button';zone.tabIndex=-1;zone.style.cssText='appearance:none;-webkit-appearance:none;padding:0;border:0;background:transparent';zone.id='fusion-left-zone';zone.className='fusion-joystick-area';"
def build(b: bytes) -> bytes:
    if hashlib.sha256(b).hexdigest()!=V5_SHA:
        raise ValueError('Refusing: source is not the verified v05 build.')
    m=re.search(rb'<script type="text/plain" id="code-ru">([A-Za-z0-9+/=\s]+)</script>',b)
    if m is None:
        raise ValueError('Cannot locate the embedded game code.')
    js=zlib.decompress(base64.b64decode(m[1]),-15)
    if js.count(OLD)!=1 or NEW in js:
        raise ValueError('Unexpected source shape.')
    newjs=js.replace(OLD,NEW)
    enc=zlib.compressobj(level=9,wbits=-15)
    payload=base64.b64encode(enc.compress(newjs)+enc.flush())
    if zlib.decompress(base64.b64decode(payload),-15).replace(NEW,OLD)!=js:
        raise RuntimeError('Round-trip failed.')
    return b[:m.start(1)]+payload+b[m.end(1):]
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('v05',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);a=p.parse_args()
    if a.v05.resolve()==a.output.resolve():
        raise SystemExit('Refusing to overwrite v05.')
    output=build(a.v05.read_bytes());a.output.write_bytes(output);print(hashlib.sha256(output).hexdigest(),len(output),a.output.name)
