#!/usr/bin/env python3
"""Recover historical project members and presentations from private library files."""
import argparse, hashlib, json, zipfile
from pathlib import Path
def sha(b): return hashlib.sha256(b).hexdigest()
def safe(root, name):
    p = (root / name).resolve()
    if not p.is_relative_to(root.resolve()): raise ValueError("unsafe path")
    return p
def main():
    p=argparse.ArgumentParser()
    p.add_argument("library",type=Path)
    p.add_argument("output",type=Path)
    p.add_argument("--version",default="17")
    a=p.parse_args()
    i=json.loads((a.library/"recovery-index.json").read_text())
    a.output.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(a.library/i["latest"]) as latest, zipfile.ZipFile(a.library/"historical-objects.zip") as history:
        def obj(d):
            if d in i["latest_objects"]: b=latest.read(i["latest_objects"][d])
            else: b=history.read("objects/"+d)
            if sha(b)!=d: raise ValueError("digest mismatch: "+d)
            return b
        name="nocturne_"+a.version+"_assets.zip"
        if name in i["archives"]:
            for n,d in i["archives"][name].items():
                f=safe(a.output,n); f.parent.mkdir(parents=True,exist_ok=True); f.write_bytes(obj(d))
        hname="nocturne_cycle_07.html" if a.version=="07" else "nocturne_live_"+a.version+".html"
        d=i["presentations"][hname]
        b=(a.library/hname).read_bytes() if (a.library/hname).exists() else obj(d)
        if sha(b)!=d: raise ValueError("HTML digest mismatch")
        safe(a.output,hname).write_bytes(b)
if __name__=="__main__":main()
