# F-voxel: runtime cathedral variant

12.12.2026: город/замок сохраняют прежний parts.build; слово «собор» выбирает 3 существующих cathedral.mjs штампа через их socket recipe. Лёгкий вертикальный адаптер не загружает Three.js. Normal/giant/small полностью в зоне, портал и неф полые, витраж и розетка сохранены, огненная крыша остаётся горючей. Автоматический повтор не использует подряд один и тот же seed % 3; явный seed остаётся воспроизводимым. Последняя сборка видна в Forge.state() для текущей F8-проверки; UI на игровом экране не добавлялся.

Локально PASS: node --test ascii-forge/voxel/cathedral.test.mjs (6 тестов, включая новую интеграцию); node ascii-forge/voxel/parts.test.mjs (196 прежних сборок); node scripts/ascii-forge/mutate-voxel-upload.mjs (эталон 5 мутаций, Кузница 6). Старые city/dragon/forest контрольные SHA256 по seed 17 совпали. Реальный Chromium 390×844 прошёл собор/огненного дракона/лес/повторный собор через меню, errors=[], сохранены page/native PNG. Кадр собора просмотрен. Физический телефон и WebKit локально не проверены, GPU-длительности не измерены.

Дополнительно: таблица reduceCell покрывает 0–20 вместо 0–15. RED: 3 клетки 1 + 5 клеток 20 возвращали 1. GREEN после расширения — 20; постоянная мутация возвращает прежний дефект и отклоняется. OSHIBKI #49.

Telefon bot локально PASS: 52 draws, 116192 triangles, 1 scene pass, 0 median buffer/texture KB, 0 CPU pixel ops. Это проверка бюджетов desktop browser backend, не физическая приёмка телефона. Команда: node scripts/telefon-bez-tormozov.mjs ascii-forge/voxel/index.html --root . --json captures-final/telefon.json.

Размер опубликованных runtime-файлов (HTML+parts+parser+lexicon+новые cathedral/adapter): было 153697, стало 160424 байт, +6727 байт; HTML 121973 байт. forge-ui.js — build-time glue, отдельно не считается. Автономная упаковка ещё не заявлена. Эталон/старая Кузница не менялись; reference Git blob 3be6dac68170a64ef5fa86cb6ada6b0a7648f872.

Следующий шаг: открыть PR и получить Chromium/WebKit CI и все gates на head, проверить воспроизводимость python3 ascii-forge/voxel/build.py. Если зеленые — убрать этот NEXT.md, слить, отметить доску и done-ветку. F8 #497 активен, его browser.test.cjs, helper и workflow не меняются. Затем закрыть оставшиеся маску объекта/глифы×3/реальный FPS F8 и F10 по доске. Не выдавать текущие бюджеты за физический телефон или полную сдачу F8.
