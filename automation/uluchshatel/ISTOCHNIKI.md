# Источники для «Улучшателя игр и сюжета» — откуда брать новые правила

Каждый запуск Z24 проверяет все источники ниже **начиная с метки «обработано до»** и переносит новое в [PRAVILA.md](PRAVILA.md).
После обработки — обновить метку в этой таблице (SHA коммита / номер строки / дата). Сам список источников тоже пополняется: нашёл новое место, где владелец или Claude записывают улучшения игр, — добавь строку.

| # | Источник | Что там искать | Обработано до |
|---|---|---|---|
| 1 | `mpaykin1/meta6` — [AGENTS.md](https://github.com/mpaykin1/meta6/blob/main/AGENTS.md) | новые разделы «правило владельца» про игры, сюжет, звук, экран | коммит `4d890f072290e3c9fc4666e4a5bb974b4083cec0` |
| 2 | `mpaykin1/meta6` — [OSHIBKI.md](https://github.com/mpaykin1/meta6/blob/main/OSHIBKI.md) | ошибки в играх (не в CI/ботах) | строка №42 |
| 3 | `mpaykin1/meta6` — [rules/01…07](https://github.com/mpaykin1/meta6/tree/main/rules) | новые и изменённые правила | коммит `4d890f0` |
| 4 | `mpaykin1/meta6` — [ACCEPTED_BEHAVIORS.md](https://github.com/mpaykin1/meta6/blob/main/rules/08-pravila-otdelnyh-igr/ACCEPTED_BEHAVIORS.md) и README игр в `games/*/` | что владелец принял словом «нравится» → что работает во всех играх | коммит `4d890f0` |
| 5 | `mpaykin1/meta6-lab` — AGENTS.md, OSHIBKI.md, rules/** | то же в песочнице (в т.ч. IMMERSIVE_LEVEL_DESIGN, BEZ_PATTERNOV) | коммит `945ab141a94a51d625b916ccfaa75830221bbd8c`, OSHIBKI до №2026112403 |
| 6 | `mpaykin1/meta6-lab` — PR и issues с комментариями владельца, `reports/**`, карточки `automation/zadachi/*` раздел «Опыт» | замечания владельца после игры («не работает…», «сделай так, чтобы…») | 01.12.2026 |
| 7 | `mpaykin1/skills` — [catalog.json](https://github.com/mpaykin1/skills/blob/main/catalog.json) и SKILL.md других скилов | правила качества, которые подходят не только к ассетам, но и к игре | 01.12.2026 |
| 8 | Решения владельца в чатах с Claude | Claude переносит их сюда сам (у ChatGPT нет доступа к этим чатам) | 01.12.2026 (вся память Claude перенесена в PRAVILA 1.0) |

## Что НЕ переносить
- ошибки инфраструктуры (CI, workflow, API-квоты, диспетчер) — это не правила игр;
- правила, которые касаются только одной игры и не имеют смысла в другой (оставить в `rules/08-pravila-otdelnyh-igr/`);
- платные решения (владелец ничего не оплачивает).
