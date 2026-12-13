# ОБЩИЕ СКИЛЫ — прогресс ChatGPT

Промпт: [automation/prompts/OBSHCHIE_SKILY_GPT.md](../../automation/prompts/OBSHCHIE_SKILY_GPT.md). Одна строка на шаг:
`- <UTC> | <имя> | ГОТОВО / В РАБОТЕ / CODEX: | что сделано | доказательство (PR, SHA, прогон) | следующий шаг`

- 2026-12-13T07:31:16Z | ChatGPT | В РАБОТЕ | ma-06-gpt: сверены все 646 доступных записей каталога скилов, добавлены 4 отсутствовавшие; 84 группы, 86 записей плагинов, версии и полнота установок без скилов не подтверждены | https://github.com/mpaykin1/skills/pull/235 ; https://github.com/mpaykin1/skills/commit/34dacbc6cab3fa396d91057e006cd108f64a8b7e | Следующий запуск: version_sync.py --write и --check, проверить Actions; не повторять выгрузку уже сверенных записей; уточнить метаданные установок без скилов при наличии источника.
