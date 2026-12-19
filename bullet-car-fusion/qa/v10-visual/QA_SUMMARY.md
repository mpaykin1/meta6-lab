# Scope acceptance: foliage and rendered ground support

Exact V10 SHA256 03271e2c1a718158c008c4bfe05b3f24400c326739eff5fc5d7a5f76c5c11086 . This does not verify all game levels, physical devices, or rare encounters.

## Canopies

Cold offline WebGL2, fixed starting scene: median 127120 → 85236 visible canopy triangles (32.95% fewer), two draws retained. Leaf shapes are smaller at both LODs; far groups have multiple leaf silhouettes. This is not device FPS.

## Ground contact
Median clearance to rendered road from lowest sampled distal endpoint, metres; negative means just below surface. Original encounter fixtures, actual animated rigs.

| Site | Creature / state | Base V08 (m) | V10 (m) | Frames in V10 |
|---|---|---:|---:|---:|
| start | giant / chase | -0.203 | -0.008 | 16 |
| start | crawler / chase | -0.114 | -0.016 | 16 |
| start | runner / chase | -0.092 | -0.028 | 16 |
| start | bloater / chase | -0.143 | -0.015 | 16 |
| start | spider / lurk | +1.881 | -0.024 | 14 |
| start | wraith / chase | +0.889 | +0.982 | 16 |
| start | hound / chase | -0.089 | -0.022 | 16 |
| start | spider / leap | +1.799 | +0.441 | 2 |
| section3 | giant / chase | -0.121 | -0.002 | 15 |
| section3 | bloater / chase | -0.101 | -0.012 | 15 |
| section3 | spider / lurk | -0.018 | -0.027 | 13 |
| section3 | hound / chase | -0.136 | -0.029 | 15 |
| section3 | wraith / chase | +0.791 | +0.753 | 15 |
| section3 | spider / leap | +0.020 | +0.408 | 2 |
| section5 | giant / chase | -0.257 | -0.026 | 15 |
| section5 | runner / chase | -0.083 | -0.016 | 15 |
| section5 | bloater / chase | -0.122 | -0.015 | 15 |
| section5 | spider / lurk | +0.597 | -0.002 | 13 |
| section5 | hound / chase | -0.116 | -0.011 | 15 |
| section5 | wraith / chase | +1.014 | +1.108 | 15 |
| section5 | spider / leap | +0.698 | +0.449 | 2 |

Ground adjustments are render-only; simulated positions, collisions, damage and encounter order unchanged. Wraith hover is intentional; there is no full independent runtime test of roof/hanging, horned, grandmother or all forest biomes.

## No regression coverage

Exact V10 tested landscape 844×390 with native touch and real WebGL2; all 5 weapon controls work, emulated crossbow bolt present, no external requests or JavaScript errors in either visual probe or touch routes. Physical iPhone unverified.
