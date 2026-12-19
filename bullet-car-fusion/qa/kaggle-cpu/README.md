# Bullet Car Fusion — read-only Kaggle CPU check

The existing queue remains authoritative. This helper confirms that the exact checkpoint HTML matches its declared checksum, the embedded script unpacks once and passes `node --check`. It is a deterministic check, not a browser test, GPU job, or generator.

In the already authorized Kaggle notebook, only run a dedicated cell with the audited Python file, `queue_state.json` and its matching HTML supplied from the **same pinned Git commit** or matching verified local files. Do not run unrelated cells or the entire notebook. No credentials are required to audit files already present. If Node is unavailable or the files disagree, stop rather than guessing. Wait for an earlier checkpoint audit/runtime to finish before launching another.

```bash
python audit_checkpoint.py queue_state.json BulletCarFusion_v06_touch_joystick.html --receipt /kaggle/working/BulletCarFusion/cpu-audit.json
```

A new execution reports `RUNNING cpu_checkpoint_audit` and, on success, `SAVED cpu-audit.json` with the exact version and SHA256. Do not count old output as a fresh execution. Performance, visual appearance, camera/input, collision and full campaign acceptance are tested separately in a real browser. Resume feature work from the previous verified checkpoint; this audit does not modify it or publish any files.
