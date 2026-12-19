"""Read-only Bullet Car Fusion CPU preflight (Python + Node). No credentials or game execution."""
import argparse
import base64
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
import zlib
from pathlib import Path

NAME = re.compile(r"BulletCarFusion_v[0-9A-Za-z_]+\.html\Z", re.ASCII)
SHA = re.compile(r"[0-9a-f]{64}\Z", re.ASCII)
GAME = re.compile(rb'<script\b[^>]*\bid=["\']code-ru["\'][^>]*>([^<]*)</script\s*>', re.I)
LIMIT = 8 * 1024 * 1024

def check(queue, html):
    if queue.get("project") != "Bullet Car Fusion":
        raise ValueError("wrong project")
    name = queue.get("version", "")
    expected = queue.get("sha256", "")
    if not isinstance(name, str) or not NAME.fullmatch(name):
        raise ValueError("invalid checkpoint filename")
    if not isinstance(expected, str) or not SHA.fullmatch(expected):
        raise ValueError("invalid checkpoint SHA256")
    if html.name != name:
        raise ValueError("checkpoint filename mismatch")
    with html.open("rb") as stream:
        raw = stream.read(LIMIT + 1)
    if len(raw) > LIMIT:
        raise ValueError("artifact exceeds audit input limit")
    actual = hashlib.sha256(raw).hexdigest()
    if actual != expected:
        raise ValueError("checkpoint SHA256 mismatch")
    hits = GAME.findall(raw)
    if len(hits) != 1:
        raise ValueError("expected exactly one packed game script")
    data = base64.b64decode(re.sub(rb'\s+', b'', hits[0]), validate=True)
    dec = zlib.decompressobj(-15)
    js = dec.decompress(data, LIMIT + 1)
    if len(js) > LIMIT or not dec.eof or dec.unconsumed_tail or dec.unused_data:
        raise ValueError("invalid or oversized packed game script")
    js.decode("utf-8", errors="strict")
    node = shutil.which("node")
    if not node:
        raise RuntimeError("Node is unavailable; no syntax PASS claimed")
    with tempfile.TemporaryDirectory(prefix="bcf-cpu-") as d:
        script = Path(d) / "embedded.js"
        script.write_bytes(js)
        result = subprocess.run([node, "--check", str(script)], capture_output=True, timeout=25)
        if result.returncode:
            raise RuntimeError("Node rejected the embedded script")
    return dict(stage="cpu_checkpoint_audit", status="PASS", version=name, sha256=actual,
                html_bytes=len(raw), script_sha256=hashlib.sha256(js).hexdigest(),
                embedded_js_bytes=len(js), node_syntax=True, runtime_tested=False,
                next_unverified=queue.get("next", []))

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("queue", type=Path)
    p.add_argument("html", type=Path)
    p.add_argument("--receipt", type=Path, required=True)
    a = p.parse_args()
    # Invalidate a prior receipt before a new attempt, including failures before parsing.
    if a.receipt.resolve() in (a.queue.resolve(), a.html.resolve()):
        raise ValueError("Refusing to overwrite an input")
    a.receipt.unlink(missing_ok=True)
    print("RUNNING cpu_checkpoint_audit", flush=True)
    report = check(json.loads(a.queue.read_text(encoding="utf-8")), a.html)
    a.receipt.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", dir=a.receipt.parent, encoding="utf-8", delete=False) as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
        f.write("\n")
        tmp = Path(f.name)
    tmp.replace(a.receipt)
    print(f"SAVED {a.receipt.name}: {report['status']} {report['version']} {report['sha256']}", flush=True)

if __name__ == "__main__":
    main()
