# ASCII-Кузница — план и прогресс

Промпт: [work-notes/ai/prompts/ascii-forge-bot.md](../work-notes/ai/prompts/ascii-forge-bot.md)

Бот внутри игры: игрок пишет фразу («прилетел дракон», «построили готический город»), бот строит живой 3D-ассет в ASCII-виде принятого «Острова сумерек» 0.7.7.

## Сделано
(одна строка на шаг со ссылкой на коммит)
- Проверено Claude 04.12.2026: work/ascii-forge/F1 (сцена, перо, ASCII-проход) запускается в Chromium 390×844 без ошибок; work/ascii-forge/F2 (словарь 3 сущностей); work/ascii-forge/F-word-dawn (свойство «рассветный»). Ничего не влито в main и не опубликовано.
- 04.12.2026 решение владельца: бот собирает объекты из деталей — каталог ascii-forge/PARTS.md. Учителя не делать.

- F2.1: [словарь и парсер](https://github.com/mpaykin1/meta6-lab/commit/8afb369aa2cf3d396ae124d1b78c6c0b0c3b43e5). 50 фраз и 3 мутации повторно проверены в изолированном V8 с исходным словарём и логикой теста; запуск Node/CI ещё не подтверждён.

## Следующий шаг
Каждый участок продолжает по NEXT.md своей work-ветки. Свободные участки — по порядку из промпта (F3 сборщик, F2b, P-детали из PARTS.md).

- F2.2: после PR проверить `node ascii-forge/parser.test.mjs` в CI, независимое ревью; не отмечать done до слияния. Контракт: `createParser(lexicon)(phrase)` возвращает `{entity, properties, action, unknown, fallback}`.

---

# ASCII-Кузница — F-word-fireflies

## Сделано
- [1802057](https://github.com/mpaykin1/meta6-lab/commit/180205727e93f48aa5cb2d82f53cbf30674a8d65): модуль `mod/fireflies.mjs` (5268 байт, blob f92931244a18d27a351cca36f3c1e02680fd3dbd) и автономная презентация `previews/fireflies.html` (1308617 байт, blob 0913fb830b91604391bdf7a377075d5c974a81f9) на неизменённом F1 standalone (blob c69a37b111795845f1c296e03ec51f9b6e6f79e2). 12 уникальных словоформ без коллизий с F2; независимые световые импульсы и траектории, выборка высоты рельефа, один Points, без добавления света, render loop или ASCII-прохода. Сохранение и структура подтверждены; визуальная проверка и компиляция GLSL не подтверждены.

## Следующий шаг
Открыть `ascii-forge/previews/fireflies.html` локально в Chromium и WebKit 390×844/844×390; проверить два изменяющихся непустых кадра, глифы ×3, отсутствие ошибок GLSL и внешних запросов, FPS и окклюзию рельефом. Контейнер не разрешает DNS GitHub Pages; публичный URL не подтверждён. После F1/F2/F6 добавить `withFireflies(lexicon)`, `createFirefliesModifier(THREE,{scene,height})`, `setActive(parsed.properties.includes('fireflies'),seed)` и `update(dt)` до ascii.update(clock) в исходный runtime. Не заменять общий F1, не закрывать claim до независимой проверки. Синхронизация META ASSETS не подтверждена.

## Согласование PR
PR #479 автоматически закрыт из-за пересечения NEXT.md с #478 ([комментарий охранника](https://github.com/mpaykin1/meta6-lab/pull/479#issuecomment-7402558003)). Продолжаем в #478, сохраняем F2 из [6b14be9](https://github.com/mpaykin1/meta6-lab/commit/6b14be906f3338cdc00652c727bdbe05913a2cd6) и F-word-fireflies из [ab3aad9](https://github.com/mpaykin1/meta6-lab/commit/ab3aad97e5feb8c176e06f7c9e8e74077e0e6a7b). Следующий шаг: проверить Node parser.test.mjs и браузерный preview в CI; F1/F3 остаются отдельными незавершёнными участками. Не отмечать done до независимой проверки и слияния.

## F-word-fireflies: единый источник движка
- В текущем [PR #478](https://github.com/mpaykin1/meta6-lab/pull/478) `previews/fireflies.html` использует уже существующий локальный Three.js r160 (blob `0bcc7a286da2c115853ceec9deea19923e10ddc1`), без копии 1,28 МБ в исходнике. ASCII-адаптер, частицы и сцена побайтно сохранены. `build-fireflies-offline.mjs` восстанавливает прежний автономный HTML; проверено точное обратное преобразование исходного HTML в V8. [Причина блокировки](https://github.com/mpaykin1/meta6-lab/actions/runs/47275709015/job/144848963302): встроенная сторонняя библиотека содержала три запрещённых охранником обозначения. Охранник и движок не изменены.
- Далее: `node ascii-forge/build-fireflies-offline.mjs /tmp/ascii-forge-fireflies.html`, затем Chromium/WebKit 390×844 и 844×390, визуально сравнить оба варианта, проверить GLSL, parser.test.mjs и новый CI #478. Публичный Pages ещё не подтверждён. F1/F3 не закрыты.

- PR #478: параметр выходного файла теперь извлекается отдельно перед валидацией модуля; проверка HTML и сборка не изменены. Причина: [К4.1](https://github.com/mpaykin1/meta6-lab/actions/runs/47282407880/job/144871048249). Далее: проверить новый kontur-guard и реальные кадры Chromium/WebKit, не сливать до зелёных проверок.
