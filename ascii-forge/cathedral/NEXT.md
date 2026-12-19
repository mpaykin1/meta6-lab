# F-voxel: runtime cathedral variant

12.12.2026: город/замок сохраняют прежний parts.build; слово «собор» выбирает 3 существующих cathedral.mjs штампа через их socket recipe. Лёгкий вертикальный адаптер не загружает Three.js. Normal/giant/small полностью в зоне, портал и неф полые, витраж и розетка сохранены, огненная крыша остаётся горючей. Автоматический повтор не использует подряд один и тот же seed % 3; явный seed остаётся воспроизводимым. Последняя сборка видна в Forge.state() для текущей F8-проверки; UI на игровом экране не добавлялся.

Локально PASS: node --test ascii-forge/voxel/cathedral.test.mjs (6 тестов, включая новую интеграцию); node ascii-forge/voxel/parts.test.mjs (196 прежних сборок); node scripts/ascii-forge/mutate-voxel-upload.mjs (эталон 5 мутаций, Кузница 6). Старые city/dragon/forest контрольные SHA256 по seed 17 совпали. Реальный Chromium 390×844 прошёл собор/огненного дракона/лес/повторный собор через меню, errors=[], сохранены page/native PNG. Кадр собора просмотрен. Физический телефон и WebKit локально не проверены, GPU-длительности не измерены.

Дополнительно: таблица reduceCell покрывает 0–20 вместо 0–15. RED: 3 клетки 1 + 5 клеток 20 возвращали 1. GREEN после расширения — 20; постоянная мутация возвращает прежний дефект и отклоняется. OSHIBKI #49.

Telefon bot локально PASS: 52 draws, 116192 triangles, 1 scene pass, 0 median buffer/texture KB, 0 CPU pixel ops. Это проверка бюджетов desktop browser backend, не физическая приёмка телефона. Команда: node scripts/telefon-bez-tormozov.mjs ascii-forge/voxel/index.html --root . --json captures-final/telefon.json.

Размер опубликованных runtime-файлов (HTML+parts+parser+lexicon+новые cathedral/adapter): было 153697, стало 160424 байт, +6727 байт; HTML 121973 байт. forge-ui.js — build-time glue, отдельно не считается. Автономная упаковка ещё не заявлена. Эталон/старая Кузница не менялись; reference Git blob 3be6dac68170a64ef5fa86cb6ada6b0a7648f872.

Следующий шаг: открыть PR и получить Chromium/WebKit CI и все gates на head, проверить воспроизводимость python3 ascii-forge/voxel/build.py. Если зеленые — убрать этот NEXT.md, слить, отметить доску и done-ветку. F8 #497 активен, его browser.test.cjs, helper и workflow не меняются. Затем закрыть оставшиеся маску объекта/глифы×3/реальный FPS F8 и F10 по доске. Не выдавать текущие бюджеты за физический телефон или полную сдачу F8.

## Продолжение ascii-codex-2 · 12.12.2026

- Ветка подхвачена после >60мин: remote dcba7aa от11:12UTC, свежая проверка
  PR499 подтвердила тот же head. Готовое подключение не переписывалось.
  Свежий origin/main влит обычным merge ed55680, сохранена новая строка реестра.
- До правки реальный Chromium replay кандидата прошёл4сцены, errors[].
  Подтверждённого нового дефекта не найдено; ложное «исправлено» не заявляется.
- Добавлен cathedral-phrase.test.mjs: исполняется фактический lexical setup
  forge-ui.js, все русские формы и CATHEDRAL согласованы с architectureVariant,
  базовый F2 lexicon остаётся прежним. Дополнительно сравниваются координаты
  клеток БЕЗ материалов: seeds11/12/13 дают3геометрии для normal/small/giant.
- Node команда: node --test ascii-forge/voxel/cathedral-phrase.test.mjs
  ascii-forge/voxel/cathedral.test.mjs =8/8 PASS; прежний parts.test=196сборокPASS.
- Browser replay теперь требует state.variant=cathedral, точные3stamp IDs,
  >500клеток и разные seed%3 у повторного собора. На окончательном коде
  FORGE_BROWSERS=chromium,webkit node ascii-forge/voxel/browser.test.cjs =4/4
  в каждом движке, errors[], page/native>=8цветов, занятые t/P/g/W/H сохранены.
  Chromiumсобор5926→5891клетка, WebKit5730→5891; обе pagePNG просмотрены.
  Это тесты своей доработки, не независимая приёмка и не физический телефон.
- python ascii-forge/voxel/build.py воспроизводит121973байта без diff страницы;
  эталон SHA256=a1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f.
  Новые QA2415байт (2,415КБ) плюс10строк replay/workflow; runtimeHTML+0байт.
- F8 PR497 не обновлялся больше часа. Его frameSample/helper не копировались;
  совместимые assertion строки browser.test.cjs требуется сохранить вместе с
  frameSample при будущем слиянии. Прежнее «не менять browser/workflow» выше
  относилось к тогда активному запуску; сейчас проверен его неизменённый head.

Дальше: новый CI обоих движков на новом head, сверить артефакты и все gates;
затем завершить именно вариант собора по правилам PR499. Полный F8 всё ещё
требует настоящую видимую маску>=15%, glyph×3 и измерения; не подменять их
world-colors или сменой seed. F10 продолжать по отдельному PR498/NEXT.
# Совместный кандидат F8

12.12.2026: e275c3b объединён в work/ascii-forge/F8-voxel-browser / PR497,
с сохранением variant/report/parts, проверки геометрии, camera и input fix.
Все новые общие результаты и точный следующий шаг — ascii-forge/f8/NEXT.md.
Строгий GPU mask replay Chromium/WebKit прошёл оба собора >25%, без обрезания;
это собственная проверка, не независимое ревью и не завершение всего F8.
Исходная ветка PR499 не изменялась. Не закрывать её до подтверждённого слияния
совместного кандидата; не терять новые тесты и все исходные штампы.
