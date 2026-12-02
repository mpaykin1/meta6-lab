# Z24 Улучшатель — прогресс
Версия скила: 0.2.0 · PRAVILA: 1.0
Карточка: https://github.com/mpaykin1/meta6-lab/blob/main/automation/zadachi/Z24_ULUCHSHATEL.md
## Этапы
- [ ] 1 пакет: https://github.com/mpaykin1/skills/pull/111 (draft). PRAVILA точная копия blob 36ba152798d97934180b6a547a5f1318500dc742 в GitHub. demo.html и инструкция адаптера AUDIT.md обновлены. Примеры OP/TL/CR/WK требуют подтверждения конкретных игр.
- [ ] 2 аудитор: новый audit.mjs + mutations.mjs, SHA ветки 140c543f672c000ce4773bb4b05500e26b11d7c7. 16/16 синтетических отрицательных мутаций обнаружены в реальном Chromium: desktop/square, отдельно drag 10 с desktop и touch Chromium. Базовый fixture без FAIL. Использован fixture setContent без сетевой навигации; не подтверждает реальную игру. WebKit отсутствует, навигация file/http заблокирована ERR_BLOCKED_BY_ADMINISTRATOR; полный NT6 60с, offline reload, независимый baseline и визуальная проверка остаются.
- [ ] 3 ChatGPT v0.2.0 обновлён: https://chatgpt.com/plugins/plugins_6b0eb35d2d1c8191939f6ff0d8b01059 ; release pluginrel_6b0f9e54e9b081919b208214ab431e6a. GitHub catalog обновлён в той же ветке; PR не слит. Полная копия PRAVILA ещё не встроена в архив плагина: raw DNS/доступ заблокирован; читать через GitHub connector по pin.
- [ ] 4 экзамен реальной игры: не выполнен.
## Следующий шаг
Получить канонический файл PRAVILA в локальный пакет и сверить SHA; запуск Playwright с WebKit в разрешённой среде/CI, добавить проверку истинного 60с stuck, offline reload, независимого СОСТАВА; подобрать свободную игру из ETALONY, адаптер только чтения + реальные вводы, 1–3 исправления слоем. Дополнить реальные примеры. Продолжать PR #111, не создавать новый. Не менять meta6.
## Развитие
| дата | новых правил | новых авто-проверок | мутантов поймано/всего | повторов ошибок | игр проэкзаменовано |
|---|---|---|---|---|---|
| 01.12.2026 | 0 | 0 доказанных | 0/0 | — | 0 |
| 02.12.2026 | 0 | 14 ID с частичной автоматизацией | 16/16 Chromium fixtures | — | 0 |
