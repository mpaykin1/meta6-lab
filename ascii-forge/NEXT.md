# ASCII-Кузница — план и прогресс (F1)

Промпт: [work-notes/ai/prompts/ascii-forge-bot.md](../work-notes/ai/prompts/ascii-forge-bot.md).

## Сделано
- F1.1: [коммит переноса](https://github.com/mpaykin1/meta6-lab/commit/4daa056eca94f1c43b1e30d21435865ffd1528cd), неизменённые Real ASCII модули из [skills 4b88750](https://github.com/mpaykin1/skills/commit/4b887508bfd2f7b146838241e0f1f00bb00daa6b); three-ascii.mjs blob 151a77dcd44229c730cc82e8df18bc288c0b253a, surface.mjs e7d1550a9876132596cac48f7867060ee08c7cfd, three-bridge-source.mjs 171f9101c6005a205175ef9fd02dff5c84aaff75.
- F1.2: [рабочий коммит с index.html и локальным Three.js](https://github.com/mpaykin1/meta6-lab/commits/work/ascii-forge/F1/). Three.js r160 MIT скопирован как тот же Git blob 0bcc7a286da2c115853ceec9deea19923e10ddc1 из games/twilight-isles/lib/three.module.js. Один renderer и цикл кадра, неизменённый ASCII converter, 3D остров, вода, туман, плавный облет, перо/меню. Поле ввода пока не создаёт ассеты: F2/F3–F6 не интегрированы. Визуальная проверка ещё не выполнена; main не изменён.

## Следующий шаг
F1.3: открыть index.html через локальный HTTP-сервер, проверить реальные кадры Chromium и WebKit 390×844 / 844×390, shader errors, отсутствие внешних запросов, фиксированный canvas 20+ секунд, ×3 глифы и сравнить с 0.7.7. Исправить при необходимости. Добавить локальный Bridge и его обязательные шаги (Playgama checklist прочитан), затем автономную сборку без module imports для file://. Если браузер недоступен в ChatGPT — для Codex. Не считать F1 закрытым и не публиковать как готовую игру до визуальной проверки. F2/F3–F6 подключаются после своих этапов. Полное выполнение cross-skill orchestrator и синхронизация META ASSETS не подтверждены.
