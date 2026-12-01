#!/usr/bin/env python3
from pathlib import Path
import hashlib, sys
base=Path(sys.argv[1]); out=Path(sys.argv[2]); raw=base.read_bytes()
expected='9aba1c4bdb338613f1d1f2901a21e67fb28d565c'
if hashlib.sha1(f'blob {len(raw)}\0'.encode()+raw).hexdigest()!=expected: raise SystemExit('Wrong v0.7 baseline; refusing to patch')
s=raw.decode('utf-8'); overlay=Path(__file__).with_name('audio_input.mjs').read_text()
def patch(old,new):
 global s
 if s.count(old)!=1: raise SystemExit('Anchor mismatch: '+old[:80])
 s=s.replace(old,new,1)
patch('NOCTURNE · Android Consciousness 0.7</title>','NOCTURNE · Android Consciousness 0.8 candidate</title>')
patch('const __dir=dir;updateWalker(dt,time);','const __dir=dir;updateWalkerWithContacts(dt,time);')
patch('const clock=new WorldClock(',overlay+'\nconst clock=new WorldClock(')
patch('clearInput(); closeCity(); walkKeys.clear(); walkPointers.clear();','clearInput(); closeCity(); clearWalkerInput();')
patch('walker.active = false; walkKeys.clear(); walkPointers.clear();','walker.active = false; clearWalkerInput();')
out.write_bytes(s.encode('utf-8'))
print('BUILT',out,len(s.encode('utf-8')),hashlib.sha256(s.encode('utf-8')).hexdigest())
