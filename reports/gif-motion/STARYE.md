# Старые GIF, которые дёргаются (проверка 02.12.2026)

Измеритель: [scripts/gif-motion/run.py](../../scripts/gif-motion/run.py) (скил Grange, правила P4 шов, P8 ровность, P9 движение). Новые и изменённые GIF проверяет сторож gif-motion.yml. Эти файлы старые — при следующей переделке их нужно сделать плавными.

| GIF | кадров | мин. шаг | макс. шаг | шов | плавность | к сведению |
|---|---:|---:|---:|---:|---|---|
| asset-packs/incoming/bullet-car-gif/12_night_lights.gif | 16 | 0.58 | 0.69 | 0.61 | ДЁРГАЕТСЯ P9 | — |
| asset-packs/incoming/bullet-car-gif/13_damage_1.gif | 16 | 0.82 | 0.87 | 0.86 | ДЁРГАЕТСЯ P9 | — |
| asset-packs/incoming/bullet-car-gif/drive_north_0deg.gif | 16 | 1.29 | 1.89 | 1.29 | ДЁРГАЕТСЯ P9 | — |
| symphonia/assets/claude-etalon/kandelyabr/preview.gif | 36 | 1.70 | 3.02 | 3.09 | ДЁРГАЕТСЯ P4 | — |
| symphonia/assets/concept-packs/dance-of-death/rapier/preview.gif | 36 | 0.36 | 0.63 | 0.53 | ДЁРГАЕТСЯ P9 | — |
| symphonia/assets/concept-packs/rhapsody/harp/preview.gif | 36 | 3.86 | 11.76 | 4.17 | ДЁРГАЕТСЯ P8 | — |
| symphonia/covers/cathedral-of-shadows.gif | 8 | 4.31 | 7.69 | 8.82 | ДЁРГАЕТСЯ P4 | P0, P3a |
| symphonia/covers/coda.gif | 8 | 4.01 | 6.89 | 8.12 | ДЁРГАЕТСЯ P4 | P0, P3a |
| symphonia/covers/elegy.gif | 8 | 2.10 | 3.41 | 4.88 | ДЁРГАЕТСЯ P4 | P0, P3a |
| symphonia/covers/fantasia.gif | 8 | 2.77 | 4.54 | 5.77 | ДЁРГАЕТСЯ P4 | P0, P3a |
| symphonia/covers/fugue.gif | 8 | 2.98 | 4.94 | 5.92 | ДЁРГАЕТСЯ P4 | P0, P3a |
| symphonia/covers/requiem.gif | 8 | 2.59 | 4.39 | 5.40 | ДЁРГАЕТСЯ P4 | P0, P3a |
| symphonia/covers/rhapsody.gif | 8 | 3.53 | 5.88 | 6.81 | ДЁРГАЕТСЯ P4 | P0, P3a |
| symphonia/covers/sonata.gif | 8 | 4.08 | 7.10 | 8.24 | ДЁРГАЕТСЯ P4 | P0, P3a |
| symphonia/covers/symphony.gif | 8 | 4.42 | 8.12 | 9.04 | ДЁРГАЕТСЯ P4 | P0, P3a |
| symphonia/covers/waltz.gif | 8 | 4.75 | 7.69 | 8.82 | ДЁРГАЕТСЯ P4 | P0, P3a |

Подсказка: P4 — последний кадр сильнее отличается от первого, чем соседние кадры между собой (виден скачок на повторе). P9 — движение почти незаметно (меньше 2,0 по шкале 0–255).
