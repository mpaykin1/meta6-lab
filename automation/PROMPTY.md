# Реестр промптов META GAMES LAB

**Действующий вход (17.11.2026): [GPT.md](../GPT.md)** — чат и 5 автозадач читают только его; карточки задач — [automation/zadachi/](zadachi/). Автозадачи: [prompts/MG_PYAT_AVTOZADACH.md](prompts/MG_PYAT_AVTOZADACH.md); чат: [prompts/CHAT_VHOD.md](prompts/CHAT_VHOD.md). Промпты ниже — справочные: GPT.md и карточки ссылаются на нужные (PROHODCHIK, ASSET_PACK_BOT, rules-bot-B6-B7).

Источник: `automation/prompts/*.md` и `automation/prompts/archive/*.md` на `main` МГЛ; копии МГ — только чтение. Учёт задач: [ZADACHI.md](../ZADACHI.md), снимок 2026-11-11. Критерий «многоразовый = да»: явная ссылка на [MNOGORAZOVYE_PROMPTY.md](../rules/06-rabota-ii-s-kodom/MNOGORAZOVYE_PROMPTY.md) либо все четыре пункта внутри файла. Дублирование записей по одному PR не является отдельным подтверждённым результатом.

| Промпт (ссылка) | Для кого | Статус | Чем заменён / причина сомнения | Многоразовый | Последнее изменение (SHA, UTC) | Задач в ZADACHI.md | Из них ✅ / 🛑 / ✖ | Отличается копия в МГ |
|---|---|---|---|---|---|---:|---|---|
| [AFTERLIGHT_HORROR_ETALON.md](prompts/AFTERLIGHT_HORROR_ETALON.md) | любой ИИ | ДЕЙСТВУЕТ | — | да | 2026-12-29 | 0* | 0 / 0 / 0 | нет копии |
| [CHAT_RABOTA.md](prompts/CHAT_RABOTA.md) | чат | ДЕЙСТВУЕТ | — | нет | [`59a835e5ec454ef67ff7e00e0212401d1777aa57`](https://github.com/mpaykin1/meta6-lab/commit/59a835e5ec454ef67ff7e00e0212401d1777aa57) · 2026-11-10 | 1 | 0 / 1 / 0 | нет копии |
| [MG_PYAT_AVTOZADACH.md](prompts/MG_PYAT_AVTOZADACH.md) | 5 автозадач | ДЕЙСТВУЕТ | — | да | [`f220937580360611205ffd958cecf803faf1473f`](https://github.com/mpaykin1/meta6-lab/commit/f220937580360611205ffd958cecf803faf1473f) · 2026-11-11 | 43 | 0 / 14 / 12 | да |
| [PROVERYAYUSHCHIJ.md](prompts/PROVERYAYUSHCHIJ.md) | чат / Claude | ДЕЙСТВУЕТ | — | да | [`e66908da86a27943223431c196c8bd3f076f075e`](https://github.com/mpaykin1/meta6-lab/commit/e66908da86a27943223431c196c8bd3f076f075e) · 2026-11-11 | 0* | 0 / 0 / 0 | нет копии |
| [SKETCH_TO_GAME_STANDARD_RU.md](prompts/SKETCH_TO_GAME_STANDARD_RU.md) | чат | ДЕЙСТВУЕТ | — | да | [`05f0410d334a0c29ca16f6d135d4f2a357609e89`](https://github.com/mpaykin1/meta6-lab/commit/05f0410d334a0c29ca16f6d135d4f2a357609e89) · 2026-11-11 | 0* | 0 / 0 / 0 | нет копии |
| [SKIN_UNIVERSAL.md](prompts/SKIN_UNIVERSAL.md) | чат | ДЕЙСТВУЕТ | — | нет | [`4a1f60140e3b5b57fc29a5a18eaf4f361b8b73d2`](https://github.com/mpaykin1/meta6-lab/commit/4a1f60140e3b5b57fc29a5a18eaf4f361b8b73d2) · 2026-11-10 | 0* | 0 / 0 / 0 | нет |
| [chatgpt-auditor.md](prompts/chatgpt-auditor.md) | чат | ПРОВЕРИТЬ CLAUDE | старый handoff/МГ; назначение не подтверждено | нет | [`0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1`](https://github.com/mpaykin1/meta6-lab/commit/0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1) · 2026-11-06 | 0* | 0 / 0 / 0 | нет |
| [chatgpt-autotask.md](prompts/chatgpt-autotask.md) | автозадачи | ДЕЙСТВУЕТ | — | нет | [`bf42c416dae53857088f299e571e211ceab4371f`](https://github.com/mpaykin1/meta6-lab/commit/bf42c416dae53857088f299e571e211ceab4371f) · 2026-11-09 | 0* | 0 / 0 / 0 | нет |
| [chatgpt-developer.md](prompts/chatgpt-developer.md) | чат | ПРОВЕРИТЬ CLAUDE | предписывает править МГ, требует решения Claude | нет | [`0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1`](https://github.com/mpaykin1/meta6-lab/commit/0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1) · 2026-11-06 | 0* | 0 / 0 / 0 | нет |
| [claude-computer-watchdog.md](prompts/claude-computer-watchdog.md) | Claude | ПРОВЕРИТЬ CLAUDE | факт работы старого расписания не подтверждён | нет | [`0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1`](https://github.com/mpaykin1/meta6-lab/commit/0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1) · 2026-11-06 | 0* | 0 / 0 / 0 | нет |
| [claude-controller.md](prompts/claude-controller.md) | Claude | ПРОВЕРИТЬ CLAUDE | факт работы старого расписания не подтверждён | нет | [`0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1`](https://github.com/mpaykin1/meta6-lab/commit/0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1) · 2026-11-06 | 0* | 0 / 0 / 0 | нет |
| [meta-games-bot-rollout.md](prompts/meta-games-bot-rollout.md) | чат | ПРОВЕРИТЬ CLAUDE | старый план с путями МГ; замену не доказали | нет | [`0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1`](https://github.com/mpaykin1/meta6-lab/commit/0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1) · 2026-11-06 | 0* | 0 / 0 / 0 | нет |
| [meta6-lab-sandbox.md](prompts/meta6-lab-sandbox.md) | чат | ДЕЙСТВУЕТ | — | нет | [`0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1`](https://github.com/mpaykin1/meta6-lab/commit/0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1) · 2026-11-06 | 0* | 0 / 0 / 0 | нет |
| [rules-bot-B6-B7.md](prompts/rules-bot-B6-B7.md) | чат | ДЕЙСТВУЕТ | — | нет | [`4a1f60140e3b5b57fc29a5a18eaf4f361b8b73d2`](https://github.com/mpaykin1/meta6-lab/commit/4a1f60140e3b5b57fc29a5a18eaf4f361b8b73d2) · 2026-11-10 | 0* | 0 / 0 / 0 | нет |
| [skin-stages.md](prompts/skin-stages.md) | чат / Claude | ДЕЙСТВУЕТ | — | нет | [`4a1f60140e3b5b57fc29a5a18eaf4f361b8b73d2`](https://github.com/mpaykin1/meta6-lab/commit/4a1f60140e3b5b57fc29a5a18eaf4f361b8b73d2) · 2026-11-10 | 0* | 0 / 0 / 0 | нет |
| [archive/chatgpt-autotask-old.md](prompts/archive/chatgpt-autotask-old.md) | автозадачи | АРХИВ | [chatgpt-autotask.md](prompts/chatgpt-autotask.md): файл начинается «НЕ ДЕЙСТВУЕТ» | нет | [`0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1`](https://github.com/mpaykin1/meta6-lab/commit/0ad4f3719cf5efd30a3135efa1d26fe2be8e0ae1) · 2026-11-06 | 0* | 0 / 0 / 0 | нет |

*\* `0*` = нет установленной связи «строка задачи → конкретный файл промпта», а не доказательство отсутствия задач. Для `MG_PYAT_AVTOZADACH` использованы исполнители `MG-ремонтник` и `MG-строитель-1…4`, перечисленные внутри самого промпта; для `CHAT_RABOTA` — строка с явным именем рабочего чата. Зависания взяты из текущих статусов таблицы, не из CI; строки одного PR могут повторяться. `нет` в колонке МГ = совпадающее содержимое, `да` = отличается; `нет копии` = файла в МГ нет. Архив не считается действующим.*

## ГЛАВНЫЕ СЕЙЧАС

- **Пять автозадач:** [MG_PYAT_AVTOZADACH.md](prompts/MG_PYAT_AVTOZADACH.md) — действующий общий текст, раздел «НЕДЕЛЯ БЕЗ CLAUDE» обязателен.
- **Новый чат:** [CHAT_RABOTA.md](prompts/CHAT_RABOTA.md) — рабочий цикл МГЛ; не изменять МГ.
- **Собрать игру по своду (проверка правил делом, 09.12.2026):** GPT — [SOBRAT_IGRU_PO_SVODU_GPT.md](prompts/SOBRAT_IGRU_PO_SVODU_GPT.md) (один шаг за запуск), Codex — [SOBRAT_IGRU_PO_SVODU_CODEX.md](prompts/SOBRAT_IGRU_PO_SVODU_CODEX.md) (вся сборка). Игра на новую тему только по своду META GAMES, без кода игры-источника; главный результат — журнал пробелов `games/svod-test/<тема>/PROBELY.md`.

## Развитие

| Дата UTC | Промптов всего (вкл. архив) | Многоразовых | Улучшено промптов | Доля 🛑 по главному промпту | Новых ловушек |
|---|---:|---:|---:|---|---:|
| 2026-11-11 | 15 (14 + 1) | 2 | 0 | 14/43 (32.6%) | 0 |
| 2026-11-11 14:55 | 15 (14 + 1) | 3 | 2 | 14/43 (32.6%) | 0 |

## Доказанные проблемы для следующего улучшения

Среди промптов минимум с тремя сопоставленными строками максимальная наблюдаемая доля 🛑 — `MG_PYAT_AVTOZADACH` (14/43). В [PR #203](https://github.com/mpaykin1/meta6-lab/pull/203) минимум две зависшие строки формулируют одну и ту же цель «устранить конфликт», в [PR #234](https://github.com/mpaykin1/meta6-lab/pull/234) имеются повторные задачи ремонта CI, в [PR #132](https://github.com/mpaykin1/meta6-lab/pull/132) два зависших запроса на одну ветку. Это подтверждает дублирование *учётных строк*, а не факт нарушения CI самим промптом. Улучшение: выбирать уникальный PR/ветку до создания новой строки и сверять её с текущим GitHub HEAD.


## Улучшения этого запуска

- [Дедупликация выбора задач пяти автозадач](https://github.com/mpaykin1/meta6-lab/commit/f220937580360611205ffd958cecf803faf1473f): прежние строки одного PR не считаются отдельными PR; текущие state и SHA проверяются перед выбором; ограничения защищённых файлов сохранены.
- [Многоразовость SKETCH TO GAME](https://github.com/mpaykin1/meta6-lab/commit/05f0410d334a0c29ca16f6d135d4f2a357609e89): ссылка на обязательные пункты 1–4 и `reports/sketch-to-game/PROGRESS.md`.
- Источник последней таблицы: [ZADACHI.md](https://github.com/mpaykin1/meta6-lab/blob/main/ZADACHI.md) (blob `f7f868acfb19bdc1a91d8b9baebafccda76d7703`, 2026-11-11T14:55:43.823Z).
