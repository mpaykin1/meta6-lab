# P-dragon-cover · gpt-6e93bf

Сделано: шаг 1/3 — `ascii-forge/parts/dragons/cover.js`, пять вариантов покрова, геометрия по поверхности реального торса, синхронизация абсолютных morph targets. Коммит 99d4c92ca2b05a2935bcdc7faf4bd4c410c6b304. Визуально не проверено.

Следующий шаг 2/3: создать `ascii-forge/parts/dragons/cover-preview.html`, используя актуальные GPU Real ASCII vendor-модули и исходный body.js из work/ascii-forge/P-dragon-body без изменения чужой ветки. Передать mesh торса в createDragonCover, вызывать update после body.update. Переключать 5 вариантов, вращать камеру, проверять дыхание, зазоры, сокеты и глубину; Chromium и WebKit iPhone 390×844, скриншот ×3. Если тело ещё не в main, временная демо-копия с точным исходным SHA только в preview; сверить F3. Шаг 3/3: после визуальной проверки PR в main, самостоятельно не сливать.
