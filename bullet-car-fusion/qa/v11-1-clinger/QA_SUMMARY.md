# V11.1 scoped acceptance: complete silence for the clinging creature

Exact accepted HTML: `056b5ad6368cb72384096c283474f5fbfe454e0d1acf93ea58bd5a7c57be9bb2`, 3,206,302 bytes; Git blob `2a317ceacf7ee44181a92a55a678147debf12a87`.
Input V11 `7b6443c0fb364e6de314ef98dd0f4b2daf68ddf73c58ceba0a2319931c8db9a0` is untouched. No assets, score, geometry or gameplay changes. No replacement audio.

Reproducible offline Chromium/WebAudio A/B per exact HTML. The original live clinger encounter was used. Native simulation crossed five originally audible thresholds 6.75 / 8.10 / 9.45 / 10.80 / 12.15 and final expiry at 13.50; only test starting clocks were seeded just below the thresholds. This probes verified threshold reactions, not a continuous soak. A real initial frame is drawn, then the test suppresses further render output while preserving the game loop and native audio. All scoped targeted traces while attached: V11 26 → V11.1 0; V11's repeating scream alone started 7 sample events in this attached window.

In V11.1 the native mix remains audible while the clinger stays alive (observed output peak 0.316, 752 actual captured audio blocks). F still emits its normal tap. Exact vehicle health 13→12 on original expiry, jam applied and played its separate intended warning, chassis impact still audible, and holding R repaired it. A real subsequent shot remained audible and consumed one round (60→59). No JS errors or HTTP requests.

Every explicit clinger voice source is silenced: start, legacy 1.35-second repeat, ambient branch when it selects the clinger, its campaign spawn wrapper, attach transition, and the discrete clinger profile. Original shared simulation-RNG steps are kept; effects from other enemies, weapons, rain/score, intentional interaction, damage and the unrelated rear snag are preserved. No claim that other normal monster sounds have been removed.
