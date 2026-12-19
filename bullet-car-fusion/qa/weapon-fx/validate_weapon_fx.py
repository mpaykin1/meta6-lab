"""CPU preflight: match the VFX design 1:1 with weapons embedded in Bullet Car. Not native QA."""
import base64
import hashlib
import json
import re
import sys
import zlib
from pathlib import Path

def main():
    html = Path(sys.argv[1]).read_bytes()
    expected = sys.argv[2]
    sha = hashlib.sha256(html).hexdigest()
    if sha != expected:
        raise SystemExit("Wrong build SHA")
    scripts = re.findall(rb'<script\b[^>]*\bid=["\']code-ru["\'][^>]*>([^<]*)</script\s*>', html, re.I)
    if len(scripts) != 1:
        raise SystemExit("Expected exactly one packed authoritative script")
    packed = base64.b64decode(re.sub(rb'\s+', b'', scripts[0]), validate=True)
    dec = zlib.decompressobj(-15)
    view = dec.decompress(packed, 4_000_001)
    if len(view) > 4_000_000 or not dec.eof or dec.unconsumed_tail or dec.unused_data:
        raise SystemExit("Invalid or oversized script")
    source = view.decode("utf-8")
    rows = json.JSONDecoder().raw_decode(source.split("const DESIGN=", 1)[1].lstrip())[0]["weapons"]
    contract = json.loads(Path(sys.argv[3]).read_text())
    marks = [(r["id"], r["name"]) for r in rows]
    planned = [(r["id"], r["name"]) for r in contract["profiles"]]
    if len({k for k, _ in planned}) != len(planned) or sorted(marks) != sorted(planned):
        raise SystemExit("Missing, duplicate, unknown or misnamed weapon profile")
    for row in contract["profiles"]:
        if not all(isinstance(row.get(k), str) and row[k].strip() for k in ("audio","shot","impact","source_effect")):
            raise SystemExit("Incomplete VFX profile " + row["id"])
    required = contract["hud"]["source"]
    if not all(m in source for m in ("activeWeapon()", "ammo", "BC3.reserve", "weaponIndex", "reload", "weaponChanging", "weaponBroken")):
        raise SystemExit("Authoritative HUD state changed; re-audit")
    print(json.dumps(dict(status="PASS", scope="profile coverage only, no runtime or audio claim",
                          sha256=sha, weapon_ids=[k for k,_ in marks],
                          hud_authority=required), ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
