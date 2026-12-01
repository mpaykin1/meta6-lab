# NOCTURNE · Android Consciousness v0.7 (Claude sandbox build)

Playable file: `NOCTURNE_Android_Consciousness_v07.html` (autonomous, 12.5 MB, every asset embedded, no network).
The v0.6 baseline stays immutable (`../restore_baseline.py`, SHA-256 `d370e91f…0835`); v0.7 is rebuilt from it by
`python3 build_v07.py` (every patch anchor must match exactly once).

## What changed (only additions)
- **A-017 body.** The android that stood on the neighbouring roof (previously drawn with Lira's sprite) is now its own
  detailed Blender model on a real Rigify skeleton with 18 clips. Button 웃 (top right, after the first choice) enters
  the body; ↩ leaves it (shutdown pose, the body stays where it is; re-entry plays recovery).
- **Navigable waterfront.** All 21 front-row roofs, 20 new CITY-21 catwalks between them, 11 fire escapes
  (5 decks + 4 zigzag flights each, deck heights measured from the original CITY-10 sprite), the statue pier,
  roof-hut doors (stairwell transit). Railings, walls, canal fall (splash → recovery at last safe point).
- Controls: ◀ ▶ move (hold = automatic sprint), ▲ jump / climb a flight, ▼ step down / descend / drop, ◎ act
  (door, Lira, repair the vent destroyed by the UFO, board the boat at the pier), ↩ leave the body.
  Keyboard: arrows/WASD, Space, E, F/Esc.
- Inertial camera with zoom while walking; depth order inserts the body between the city models (behind railings,
  behind the vent, in front of huts/water towers).

Not changed: story, choices, Lira, boat, UFO, evacuations, resources, society, audio, save key (`walker` is an
optional new field; v0.6 saves load).

## Evidence (all executed in this session, headless Chromium + SwiftShader)
| Check | Result |
|---|---|
| `pipeline/check_contacts.py` on 18 clips | ALL PASS, planted slide ≤ 0.002 m/s, penetration 0, loop seams ≤ 0.002 m |
| Pipeline determinism (fresh copy) | geometry SHA `ba36afac…` identical, clips.json identical |
| `tests/walk_bot.mjs` 844×390 and 390×844 | 25/25 PASS each (catwalk, sprint, parapet → deck, 4 flights down, pier jump, canal fall + recovery, 4 flights up, deck → roof jump, door, exit, save, reload restore, re-entry) |
| `tests/story_bot.mjs` choice 0/1/2 on v0.7, choice 0 on v0.6 | all reach the ending, 0 page errors, same mission sequence |
| `tests/migration_bot.mjs` | v0.6 save restores in v0.7, body entry while boat is active, exit returns to boat |
| `tests/perf.mjs` | v0.6 start p95 16.8 ms, heap 24.8 MB · v0.7 start 16.8 ms, 28.7 MB · v0.7 walking 16.8 ms, 28.8 MB |

No physical phone or iPhone was tested.

## Assets
- `assets/a017/a017_model.blend`, `a017_anim.blend` (source rig + 18 actions), `a017_full.glb` (160 820 tris),
  `a017_game.glb` (35 380 tris LOD), both with 61 joints and 18 animations.
- `assets/a017/pack` (game side views, 24 fps), `assets/a017/pack8` (all 8 directions, 24 fps), `a017_sprites.json`.
- `assets/a017/slices` — 105 posed RGBA volume stacks (64 slices × 72², `slices_meta.json`).
- `assets/city21` — catwalk `.blend`, `.glb`, sprite, walk-surface record.
- Reports: `clips.json` (per-frame feet, stance, speed curves, events), `contact_report.json`, `glb_report.json`.

## Rebuild everything
```sh
cd pipeline && ./run_all.sh            # venv + bpy 5.3 (pip), ≈12 min on 2 CPU cores
cd .. && python3 build_v07.py
node tests/walk_bot.mjs && node tests/story_bot.mjs NOCTURNE_Android_Consciousness_v07.html 0
```
Open blockers: `BLOCKERS.md` (also embedded as an HTML comment at the top of the build).
