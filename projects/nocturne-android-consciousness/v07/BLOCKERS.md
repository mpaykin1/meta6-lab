# NOCTURNE v0.7 — open blockers (status 2026-12-01)

Closed in v0.7 (evidence in v07/README.md): B01 for A-017 body (real Rigify skeleton, 18 clips, contact gate PASS,
GLB + 8-direction full poses + RGBA volume slices), B02 partially (waterfront row navigable: 21 roofs, 20 CITY-21
catwalks, 11 fire escapes with 5 decks + 4 flights each, pier; one kinematic body inside WorldClock).

## B01b · P1 · Lira (NPC-01) still has only idle / lift / fall
- Fact: original NPC-01 has no source rig; v0.7 did NOT fake walking for her.
- Next action: author Lira in `v07/pipeline/build_android.py` style (new `--character lyra` profile matching
  NPC-01 bounds 0.63 x 1.78 m, beige tunic + V emblem, dark trousers), reuse `animate.py`, then replace her
  three clips only after owner approval of the new look (identity change = owner decision).
- Accept: same 4 PASS gates as A-017 (`check_contacts.py` ALL PASS, render, GLB, slices), roof-capture
  sequence unchanged in timing and physics.

## B02b · P1 · Interiors, lifts, street level
- Doors on CITY-09 roof huts work as a stairwell transit (fade, arrive on the bottom deck of the same building).
  There is no interior art in the source; no lift asset exists. Street level is canal water (fall = splash +
  shutdown/recovery at last safe point), by design of the original city.
- Next action: Asset Planner spec for 1 stairwell interior + 1 freight lift in the same engraved style, Forge with
  `build_catwalk.py` pattern (bevelled members, 76 px/unit sprite, walk-surface record), add lane `int:<building>`.
- Accept: enter door → walk inside → exit on another floor; colliders from the asset's walk_surface record.

## B02c · P2 · Rapier / Recast
- Not used: the game is a 2.5D canvas with one authoritative kinematic body; adding a 3D physics engine would
  create a second authority. Revisit only if a full Three.js 3D district replaces the canvas renderer.

## B03 · P2 · Combat, NPC crowd, damage
- `attack`, `hit`, `shutdown`, `recovery` clips exist and are wired (hit on hard landing, shutdown/recovery on
  canal fall and on leaving the body). No enemy rigs exist: workers/guards/damaged androids need the B01b
  character profile pipeline; no stand-ins were added.
- Accept: each NPC type passes the contact gate, strike_contact event drives damage, no clip loops on once-clips.

## B04 · P2 · MUSIC upstream / iOS audio
- Existing Web Audio kept unchanged. No footstep audio yet: foot_down_* events are exported in
  `a017_sprites.json` and can drive it. Real iPhone not tested.

## B05 · Verification gaps
- Tested in headless Chromium (SwiftShader) only; no physical phone. Run: `node v07/tests/walk_bot.mjs`.
- run→stop uses the walk stop curve scaled (≤0.2 s of mild foot slip at run speed); walk→run switch is instant.
- Stairs slope in the CITY-10 art (≈0.58 rise / 0.72 run) differs from the clip's 0.63 → ≤8 % stance slip on
  flights. Fix: re-author stairs clips with step_h/step_d measured from the deck spacing.

## B06 · Skill publication
- Updated skill instructions/scripts live in this branch under `skill-snapshots/` (Asset Forge §11 + `scripts/nocturne_cpu/`
  + `demo.html`, Animation Quality contact gate, Hero Animator 0.20.0, Blender Enhancer bpy 5.3 pitfalls, Solid Motion
  Guard district record, Narrative Game blocker note). They are NOT published to `mpaykin1/skills` or as ChatGPT
  plugins: that repository was not attached to this session. Next action: copy these files into
  `packages/<skill>/` of `mpaykin1/skills` in a PR and bump versions.
