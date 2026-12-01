# NOCTURNE — Android Consciousness v0.6 / Claude handoff

This is the standalone game baseline, including its original embedded visual assets and Android Consciousness runtime. The HTML was transferred as 14 exact parts because the connector rejected one large upload. Every remote Git blob SHA was compared with its local counterpart and matched. Reconstruct using Python 3 (standard library only):
```sh
python3 restore_baseline.py
```
The result is 10,489,470 bytes, SHA-256 `d370e91f2c61a56c46a10ce569699adb23d35c0e5ccdc189a4f3b03533090835`. Open the reconstructed HTML in a browser (or serve it on localhost). Preserve it; create a new version for changes. Do not manually edit the parts.

## Start here
- [CLAUDE.md](CLAUDE.md): task, priorities, acceptance conditions.
- [Skill snapshots](skill-snapshots/): local current instructions; full accessible Narrative Game package v1.11.2 including scripts and blocker notes.
- [SKILLS.md](SKILLS.md): pinned sources, dependency status, skill routing.
- [Blocker notes](skill-snapshots/meta-universal-narrative-game/skills/meta-universal-narrative-game/references/nocturne-rescue-blockers.md): previous work, remaining issues.
- [Original Android Consciousness development plan](https://github.com/mpaykin1/meta6-lab/blob/android-consciousness-stage3/projects/android-consciousness/DEVELOPMENT_PLAN.md): related project context; check availability.

## Current state
Canvas 2.5D, original art, boat and UFO controls, moral decisions, district simulation, evacuation and resource delivery, save/restore, Web Audio. NPC sprite clips idle/lift/fall; no approved walking rig or full navigable 3D world supplied. Do not claim native physics, complete asset pipeline, device testing, or full game readiness without verification.

Branch `nocturne-claude-handoff-v06` of `mpaykin1/meta6-lab` is the sandbox. Do not modify main or mpaykin1/meta6. The primary baseline is complete, but separate editable Blender source rigs and full binary packs of specialist plugins are not included. See SKILLS.md for sources and gaps.

## v0.7 build
`v07/NOCTURNE_Android_Consciousness_v07.html` — A-017 body with 18 genuine clips and a navigable waterfront. See [v07/README.md](v07/README.md) and [v07/BLOCKERS.md](v07/BLOCKERS.md). Baseline above unchanged.
