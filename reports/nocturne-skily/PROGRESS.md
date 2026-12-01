# NOCTURNE — ремонт скилов и доводка v0.8

Источник: [задание](https://github.com/mpaykin1/meta6-lab/blob/main/automation/prompts/NOCTURNE_SKILY_DOVODKA.md). Базовая v0.7 и v0.6 не изменены.

| Пункт | Статус | SHA / проверка / следующий шаг |
|---|---|---|
| А1 | готово | https://github.com/mpaykin1/skills/commit/76618f8ce0d0a9389521360c5d7e760924900c13 — 20+6 файлов из оригинальных релизов; размеры UTF-8 совпали, SHA256SUMS содержит 26 путей; рекурсивное дерево GitHub подтвердило все 26 путей. Независимая побайтовая SHA-256 проверка исходного коммита 76618f8ce0d0a9389521360c5d7e760924900c13: 26/26 совпадений, 0 ошибок (GitHub fetch_file base64 + SHA-256; контроль алгоритма по известному вектору abc). Проверен неизменяемый коммит А1, не изменённый позднее HEAD ветки. |
| А2 | частично, реальные данные проверены | [12 профильных правил и guards](https://github.com/mpaykin1/skills/commit/007747e7c12f2c60e40d6dd35b2af4aa49bbad7e), [строгая проверка контактов](https://github.com/mpaykin1/skills/commit/9b0775afda60d848e2ca660ebffa6811a0001d07), [игровые боты с fail-closed exit](https://github.com/mpaykin1/meta6-lab/commit/9a513bdd39c9e58e1e6bce0cc83917470442325a). Реальные экспортированные данные 18 клипов A-017 без ошибок порогов, 6/6 повреждённых наборов обнаружены. Нужны реальный Blender/source-rig, WebKit, запуск новых ботов и оставшиеся runtime адаптеры. |
| А3 | частично | [Forge: 12 точных CPU-скриптов и §11 Claude](https://github.com/mpaykin1/skills/commit/8130c34826f40908096f5ff320ade93c68e69f79). Полный исходный пакет сохранён; версии пока не повышены. |
| А4 | частично | Forge demo найден: Git blob 76efd6e2770c7fa7d1eddbd3e19682d8d270b8ea (4 412 001 байт); fetch_blob прочитал HTML, но попытка перенести через create_blob завершилась h2 protocol error. curl в контейнере: Could not resolve host raw.githubusercontent.com. Нужен побайтовый перенос и браузерная проверка. |
| А5 | не начато | Отдельные PR по скилам |
| Б1 | не начато | Лира: новый rig + GIF, требуется одобрение |
| Б2 | не начато | Рабочий, охрана, повреждённый андроид |
| Б3 | не начато | Интерьер и лифт |
| Б4 | не начато | Шаги и iOS audio |
| Б5 | не начато | Лестницы и run_stop |
| Б6 | не начато | Бинарники Library v0.17 |
| Б7 | не начато | Автономная v0.8 и боты |
| Б8 | не начато | Блокеры в HTML и BLOCKERS.md |
| Б9 | не начато | PR поверх v0.7 |

2026-12-01 UTC | А1 | https://github.com/mpaykin1/skills/commit/76618f8ce0d0a9389521360c5d7e760924900c13 | Далее А2: исправления на исходных полных пакетах, без перезаписи новых версий устаревшими снимками.

ПУЛЬС: 0 → 1 / 14. Не считать публикацию исходников доказательством готовности игры.

2026-12-01 UTC | А3 (часть Forge) | https://github.com/mpaykin1/skills/commit/8130c34826f40908096f5ff320ade93c68e69f79 | Следующее: А2 (12 правил + проверки) и перенос demo без подмены. Публикацию версии не заявлять до выполнения требований.

2026-12-01 UTC | А1 повторная проверка | 26/26 SHA-256 совпали по неизменяемому [коммиту исходников](https://github.com/mpaykin1/skills/commit/76618f8ce0d0a9389521360c5d7e760924900c13) | Прямой git ls-remote в контейнере недоступен (DNS), проверка успешно выполнена через GitHub connector на исходных байтах. Далее А2. ПУЛЬС: 1 → 1 / 14.

2026-12-01 UTC | А2 checkpoint | https://github.com/mpaykin1/skills/commit/df1a14e26c69b1a8a8783e8da33613f3240f82e3 | 3 основных пакета: 12 обязательных правил, локальный preflight actor census/clip IDs/anchor uniqueness, baseline hash и node --check CLI. 9/9 мутаций чистых функций; CLI и runtime не запускались. Далее остальные профильные пакеты. Исходные A1/A3 ветки сохранены.

2026-12-01 UTC | А2 checkpoint 2 | https://github.com/mpaykin1/skills/commit/007747e7c12f2c60e40d6dd35b2af4aa49bbad7e | 12 профильных SKILL.md: Forge, Planner, Narrative, Animation Quality, Blender Enhancer, Hero, Game Style, Fusion, Grunge, Music, Repair, Solid Motion. 12 одинаковых preflight (blob 2a2ac4f8685101bc012e721dcac7d14b04ffe7f1), 8 одинаковых runtime guard (blob 8ffd151b3949962fc2b80281ce140eac9caf0a52), Claude contact script сохранён без изменений в Forge и Animation Quality. CLI Node 22.16.0: 12/12 с положительными/отрицательными входами, git hash-object совпадает с GitHub; 11/11 чистых runtime функций на мутациях. Не тест реальной игры. WebKit launch: Executable doesn't exist at /home/oai/.cache/ms-playwright/webkit-2227/pw_run.sh. Repair экспорт: 62 исходных текстовых файла, у двух QA восстановлены CRLF до заявленного размера; оригинальные хеши архива неизвестны. Ветка lab/nocturne-a2-rules отдельная, main/игра/установленные релизы не изменены. Дальше А2: привязать реальные боты и проверку bpy/NLA/контактов; затем А3 (версии и снимки Claude). ПУЛЬС: 1/14 полностью закрыто.

2026-12-01 UTC | А2 checkpoint 3 | https://github.com/mpaykin1/skills/commit/9b0775afda60d848e2ca660ebffa6811a0001d07 — строгий contact-record guard в Forge и Animation Quality на фактическом assets/a017/clips.json (blob d5dce9674dcd20d6b17808cba06ee3562ceb4261, v0.7 commit 0f39c90955b469b6b7ddfca26286725f0abfa748). 18 клипов: max slide 0.00245855 m/s, max penetration 0, max exported seam 0.0016 m; 6/6 мутаций обнаружены; turn angular pivot, takeoff transient contact и измерение шва на исходном риге требуют проверки. https://github.com/mpaykin1/meta6-lab/commit/9a513bdd39c9e58e1e6bce0cc83917470442325a — три исходных бота исправлены (ложный exit 0 при FAIL), добавлен runner для baseline/candidate, 3 сюжетных индексов, двух ориентаций, Chromium/WebKit, миграции. Новые боты не запускались; это код, не runtime PASS. Ветка lab/nocturne-a2-bots основана на v0.7, исходный HTML неизменён. Блокеры реально воспроизведены: venv pip install bpy==5.3.0 -> No matching distribution found; WebKit launch -> Executable doesn't exist at /home/oai/.cache/ms-playwright/webkit-2227/pw_run.sh; git ls-remote -> Could not resolve host github.com. Далее: реальный запуск Blender, проверка NLA/GLB и source-rig контактов, WebKit и подключение оставшихся runtime guards; перенос проверенных изменений в ветку v0.8. A2 не закрыт. ПУЛЬС: 1/14.
