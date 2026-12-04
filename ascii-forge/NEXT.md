# ASCII-Кузница — план и прогресс (F1)

Промпт: [work-notes/ai/prompts/ascii-forge-bot.md](../work-notes/ai/prompts/ascii-forge-bot.md).

## Сделано
- F1.1: [коммит переноса](https://github.com/mpaykin1/meta6-lab/commit/4daa056eca94f1c43b1e30d21435865ffd1528cd), неизменённые Real ASCII модули из [skills 4b88750](https://github.com/mpaykin1/skills/commit/4b887508bfd2f7b146838241e0f1f00bb00daa6b); three-ascii.mjs blob 151a77dcd44229c730cc82e8df18bc288c0b253a, surface.mjs e7d1550a9876132596cac48f7867060ee08c7cfd, three-bridge-source.mjs 171f9101c6005a205175ef9fd02dff5c84aaff75.
- F1.2: [рабочий коммит с index.html и локальным Three.js](https://github.com/mpaykin1/meta6-lab/commits/work/ascii-forge/F1/). Three.js r160 MIT скопирован как тот же Git blob 0bcc7a286da2c115853ceec9deea19923e10ddc1 из games/twilight-isles/lib/three.module.js. Один renderer и цикл кадра, неизменённый ASCII converter, 3D остров, вода, туман, плавный облет, перо/меню. Поле ввода пока не создаёт ассеты: F2/F3–F6 не интегрированы. Визуальная проверка ещё не выполнена; main не изменён.

- F1.3: [сборщик](https://github.com/mpaykin1/meta6-lab/commit/fb5da79bacce2e3d70f4b78fe7fa75bc4f4cbb6d) и [автономный HTML](https://github.com/mpaykin1/meta6-lab/commit/040a341bf0e895b606b4add85e8ebba791fd7de8): Three.js и исходный ASCII-проход встроены в один inline module, без внешних script src и локальных imports. Исходные vendor-файлы не менялись. Статическая проверка структуры выполнена; запуск браузера и JS-компиляция ещё не подтверждены.

- F1.4: [адаптивный DPR в рабочей ветке](https://github.com/mpaykin1/meta6-lab/commits/work/ascii-forge/F1/): при двух окнах FPS < 30 снижает разрешение, при четырёх окнах FPS > 52 восстанавливает. Пауза/потеря контекста сбрасывает измерение. Синтаксис автономного HTML проверен в V8; визуальный кадр, WebKit и фактический FPS не подтверждены.

## Следующий шаг
F1.4: выполнить `node ascii-forge/build-offline.mjs`, сверить standalone.html с коммитом, открыть его через file:// в Chromium и WebKit (390×844 / 844×390), проверить реальные кадры и глифы ×3, 20+ секунд фиксированного экрана, ноль внешних запросов и ошибок, сопоставить с 0.7.7. Исправить при необходимости. Добавить локальный Bridge по Playgama checklist и повторить визуальную проверку. F1 не закрыт, main не изменён. F2/F3–F6 подключаются после своих этапов.
