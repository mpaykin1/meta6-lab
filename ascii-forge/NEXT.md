# ASCII-Кузница — F-word-fireflies

## Сделано
- [1802057](https://github.com/mpaykin1/meta6-lab/commit/180205727e93f48aa5cb2d82f53cbf30674a8d65): модуль `mod/fireflies.mjs` (5268 байт, blob f92931244a18d27a351cca36f3c1e02680fd3dbd) и автономная презентация `previews/fireflies.html` (1308617 байт, blob 0913fb830b91604391bdf7a377075d5c974a81f9) на неизменённом F1 standalone (blob c69a37b111795845f1c296e03ec51f9b6e6f79e2). 12 уникальных словоформ без коллизий с F2; независимые световые импульсы и траектории, выборка высоты рельефа, один Points, без добавления света, render loop или ASCII-прохода. Сохранение и структура подтверждены; визуальная проверка и компиляция GLSL не подтверждены.

## Следующий шаг
Открыть `ascii-forge/previews/fireflies.html` локально в Chromium и WebKit 390×844/844×390; проверить два изменяющихся непустых кадра, глифы ×3, отсутствие ошибок GLSL и внешних запросов, FPS и окклюзию рельефом. Контейнер не разрешает DNS GitHub Pages; публичный URL не подтверждён. После F1/F2/F6 добавить `withFireflies(lexicon)`, `createFirefliesModifier(THREE,{scene,height})`, `setActive(parsed.properties.includes('fireflies'),seed)` и `update(dt)` до ascii.update(clock) в исходный runtime. Не заменять общий F1, не закрывать claim до независимой проверки. Синхронизация META ASSETS не подтверждена.
