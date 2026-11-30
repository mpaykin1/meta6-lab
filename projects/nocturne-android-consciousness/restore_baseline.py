#!/usr/bin/env python3
"""Reassemble the exact standalone NOCTURNE v0.6 HTML."""
from pathlib import Path
import hashlib
root = Path(__file__).resolve().parent
parts = root / "baseline-parts"
expected = "d370e91f2c61a56c46a10ce569699adb23d35c0e5ccdc189a4f3b03533090835"
data = b"".join((parts / f"part-{i:03d}.txt").read_bytes() for i in range(14))
actual = hashlib.sha256(data).hexdigest()
if len(data) != 10489470 or actual != expected:
    raise SystemExit(f"Baseline integrity failure: {len(data)} bytes, SHA256 {actual}")
out = root / "NOCTURNE_Android_Consciousness_v06.html"
if out.exists() and out.read_bytes() != data:
    raise SystemExit("Refusing to overwrite modified baseline")
out.write_bytes(data)
print(f"OK {out} SHA256 {actual}")
