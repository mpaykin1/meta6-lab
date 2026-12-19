# Bullet Car Fusion warm playback checkpoint

## Exact inputs and build

* Sound-only A/B input: V09, SHA-256 `fe586fb8f708cc24c240fe17a2ca06015b57c22749a652b7f4c70bcb80f190cf`.
* Integration input: independent foliage + contact V10, SHA-256 `03271e2c1a718158c008c4bfe05b3f24400c326739eff5fc5d7a5f76c5c11086`.
* `python build_v11_warm.py INPUT.html OUTPUT.html` accepts these exact bytes; deterministic game-script-only repack, preserves outer HTML and authored asset bytes.
* The output uses the same weapons, reserve, pickup, fire/reload timing, input keys, route, scene rendering, AI and embedded original score. Warm cues modify the event's sound, not whether or when it happens. No downloads or third-party sound assets; all changes are offline.

## Sound design

| Family | Change |
|---|---|
| Motor and weather | Sine-led three-layer motor rather than three sawtooths; RPM modulation remains; woollen loop/noise, lower rain/wind band and round thunder. |
| Repeated interactions | Distinct low wood/cloth-like attacks and envelopes for opening vs shutting the door, radio, pickup vs repair, menu return, empty vs jam, stock contact and light foley. Small dedicated pitch/duration/colour variations coexist with readable rhythmic signatures. |
| Five weapons and actual hits | Keep differing envelopes, crossbow wood/no powder effect, and physically panned actual hit; ease harsh high transients, preserve the differences across all five. |
| Monsters and collisions | Keep original attacks and their individual audio patterns, direction and warning timing; soften edgy carrier waves and narrow treble, retain damaged/jammed distinctions without high pitch repetition. |
| Main mix and audio controls | Gentle high shelf above 1.85 kHz and lowshelf, existing limiter with lower upstream headroom; after-shot ring tends toward softer 1.13 kHz. Existing mute / pause / resume and authored score remain. |

The only direct new simulation-side observer is edge-triggered audio on genuine `weaponBroken`. Timbral jitter only uses its own xorshift generator; old random draws for replaced interaction cues stay at their mapped positions (`vNoise`, original event), not extra simulation draws. Sounds are scoped, not muted wholesale. Empirical results are recorded separately; these design details are not subjective evidence of real iPhone playback.
