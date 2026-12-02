# Z24 Улучшатель — прогресс
Версия скила: 0.3.1 · PRAVILA: 1.0
Карточка: https://github.com/mpaykin1/meta6-lab/blob/main/automation/zadachi/Z24_ULUCHSHATEL.md
## Этапы
- [ ] 1 пакет: https://github.com/mpaykin1/skills/pull/111 (draft). PRAVILA точная копия blob 36ba152798d97934180b6a547a5f1318500dc742 в GitHub. Примеры OP/TL/CR/WK требуют подтверждения конкретных игр.
- [ ] 2 аудитор v0.3.0: 16/16 прежних браузерных мутаций Chromium обнаружены, базовый fixture без FAIL; отдельный браузерный тест сравнения двух HTML выявил замену hidden на fake при 2→2, семь сценариев guards прошли (синтетический таймер и проверки идентичности, не реальный 60с прогон). NT6: монотонный таймер до сброса, отсутствие семантики/ввода не PASS. WK3: отдельный baseline с SHA256, initial/final стабильными ID; ручная сверка скрытого состава сохраняется. Offline reload, настоящий WebKit drag, реальный 60с прогон и экзамен остаются.
- [ ] 3 ChatGPT v0.3.0 https://chatgpt.com/plugins/plugins_6b0eb35d2d1c8191939f6ff0d8b01059 release pluginrel_6b0fb07be49481918628fbfcc7371472. Исходники и catalog в ветке lab/uluchshatel; отдельный CI https://github.com/mpaykin1/skills/commit/ea3337ed330d04f350da1fe6b867247194509ae5 — Chromium/WebKit matrix, проверка точного PRAVILA, полный ZIP после успеха. Первый запуск https://github.com/mpaykin1/skills/actions/runs/46819607224: Chromium success, WebKit failure. Второй https://github.com/mpaykin1/skills/actions/runs/46862136528: Chromium success (16/16 + baseline), WebKit 15/15 mutation success, baseline failure (HTML intercepts pointer events). Исправлены viewport и hit target baseline без force tap: https://github.com/mpaykin1/skills/commit/dacb3784468bf50e6e048e7d0aa100f06495b84d; повторная проверка нужна. Слияние не выполнено. Локальный sync-rules.mjs готов, но DNS блокирует raw; полный PRAVILA отсутствует в текущем архиве ChatGPT, присутствует в GitHub. ZIP сохранён /META ASSETS/game-story-improver/game-story-improver-0.3.0.zip.
- [ ] 4 экзамен реальной игры: не выполнен.
## Обновление v0.3.1 — 02.12.2026
- CI https://github.com/mpaykin1/skills/actions/runs/46862471020: Chromium 16/16, WebKit 15/15, независимый baseline в обоих движках. Артефакт 15592684253 получен; SHA256 ZIP проверен, PRAVILA blob 36ba152798d97934180b6a547a5f1318500dc742 проверен локально.
- ChatGPT v0.3.1 опубликован, release pluginrel_6b0ff4a7d1f481919a10f22b05ba7509; полный PRAVILA включён. GitHub версия и каталог синхронизированы: https://github.com/mpaykin1/skills/commit/d43f0600cf686c23d3095cee53df508e440ff3c5. PR #111 остаётся draft. Физический iPhone, WebKit drag, offline reload и реальная игра не подтверждены.
## Следующий шаг
Проверить CI метаданных v0.3.1; реализовать и проверить offline reload, настоящий WebKit touch drag и 60с браузерный тайминг. Выбрать свободную реальную игру из ETALONY, применить читающий адаптер и исправления только слоем. Довести примеры OP/TL/CR/WK. Продолжать PR #111; не менять meta6 и не сливать без независимого подтверждения.
## Развитие
| дата | новых правил | новых авто-проверок | мутантов поймано/всего | повторов ошибок | игр проэкзаменовано |
|---|---|---|---|---|---|
| 01.12.2026 | 0 | 0 доказанных | 0/0 | — | 0 |
| 02.12.2026 | 0 | 14 ID с частичной автоматизацией | 16/16 Chromium fixtures | — | 0 |
| 02.12.2026 | 0 | усилены NT6, WK3 | 16/16 прежних + отдельный baseline; 7 сценариев guards | — | 0 |
| 02.12.2026 | 0 | исправлены мобильные fixtures без force | Chromium 16/16 + baseline, WebKit 15/15; baseline FAIL, исправление отправлено | — | 0 |
| 02.12.2026 | 0 | полный PRAVILA включён | Chromium 16/16 + WebKit 15/15 + оба baseline | — | 0 |
