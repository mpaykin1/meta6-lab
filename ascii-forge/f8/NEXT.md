# ASCII-Кузница · F8

- Браузерный прогон собирает 30 уникальных комбинаций из пяти доступных эффектов, записывает фразы и PNG, проверяет ответы меню, отсутствие видимого текста на игровом экране, ошибки и положение canvas в течение 20 секунд касаний. Команда: `FORGE_SCREENSHOTS=/tmp/forge node ascii-forge/browser.test.cjs`. Actions сохраняет снимки отдельно от автономной сборки.
- Автономная игра: 1 334 932 байта, добавка 0 байт. Chromium локально прошёл матрицу и автономный HTML. [Первый прогон Chromium и WebKit](https://github.com/mpaykin1/meta6-lab/actions/runs/47347442371) прошёл.
- Когда реальные детали будут подключены через F3, добавить обязательные фразы для моста/виадука, статуи, растений, пера, огня и гиганта. Проверять площадь объекта по его видимой маске (≥15% кадра), границы гиганта, изменение пикселей самого объекта между кадрами и разные сборки одной фразы. Сравнить контраст глифов с эталоном 0.7.7, подключить замеры FPS и отрисовок для тяжёлых сцен. Комбинации эффектов сами по себе не подтверждают эти критерии.

- Каждый запуск выбирает одну случайно пропущенную комбинацию для обоих браузеров. Теперь `chromium/phrases.json` и `webkit/phrases.json` должны совпадать побайтно; следующий прогон PR #485 проверяет оба браузера. Вес автономного HTML прежний: 1 334 932 байта.

- Матрица из 30 фраз теперь запускается и без `FORGE_SCREENSHOTS`. Чтобы повторить выборку обоих браузеров, передай `FORGE_OMIT_MASK` из журнала прогона (1–30; фраза со всеми эффектами всегда проверяется). Парсер прошёл 50 фраз, автономная сборка весит 1 334 932 байта. Следующий шаг: после F3 добавить обязательные сцены с реальными объектами и замеры видимой площади, контраста и скорости.

- Восстановлены все исходные строки браузерного теста из `main` в исходном порядке. Матрица из 30 фраз сохранена, закрытие меню вынесено в её сценарий. Локально проверены синтаксис и сохранение исходных строк. Следующий шаг: проверить чистый прогон ASCII Forge и STOROZHA на новом SHA PR #485.

- Chromium и WebKit прошли на SHA 7fc77a2 вместе со STOROZHA. В CI добавлена проверка совпадения списков фраз, полноты и наличия непустых кадров обоих браузеров. Автономная сборка не затронута. После F3 добавить обязательные сценарии с объектами и проверить видимую площадь, контраст и скорость.

- 06.12.2026: проверка артефактов сопоставляет номер кадра, русскую фразу и ожидаемые эффекты; проверяет PNG-сигнатуру, IHDR, CRC каждого блока, распаковку IDAT, длину и фильтры строк и IEND. Непустой повреждённый файл больше не считается снимком. `node ascii-forge/check-phrase-artifacts.test.mjs` локально PASS: правильные 60 PNG приняты, разные списки/неверные фразы и ответы/не-PNG/обрезанный кадр/битая CRC/неполные строки/отсутствующий кадр отклонены. Проверка добавлена в CI. Игра и автономный HTML не изменены, прибавка к игре 0 байт. Следующий шаг: дождаться ASCII Forge на новом SHA PR #485 и подтвердить реальные PNG обоих браузеров; полная приёмка объектов остаётся заблокирована F3, см. PR #488.

- [F8 Chromium/WebKit и проверка реальных PNG](https://github.com/mpaykin1/meta6-lab/actions/runs/47659954806) PASS на ccd979c. Сторож ODIN PR требует один PR на общий workflow: в #485 объединён F3 с сохранением всех тестов, журналом OSHIBKI #44 и отдельным планом ascii-forge/f3/NEXT.md. Следующее: проверить объединённый CI; для полного F8 по-прежнему нужны реальные объекты F3, их площадь/контраст/FPS. Прибавка к опубликованной игре 0 байт.

- 06.12.2026: `scripts/ascii-forge/mutate-artifacts.mjs` локально PASS: исходная проверка проходит; отдельно отключённые проверка PNG и соответствие фразы отклонены реальным регрессионным сценарием. Постоянная ловушка добавлена в workflow и OSHIBKI #45. Следующий шаг: подтвердить CI общего PR #485 на последнем функциональном SHA. Тесты не меняют игровой HTML.

- 07.12.2026 UTC: [check-wings-preview.cjs](https://github.com/mpaykin1/meta6-lab/commit/bf32e7f9f445f6510a90ea12b6e3789a8f006e7b) загружает исходные HTML и wings.js с заданного checkout. Playwright отдаёт фиксированные URL модулей из файлов Кузницы, блокируя остальные запросы. Three.js из репозитория побайтно совпал с Three.js 0.160.1 с jsDelivr. Команда: `node ascii-forge/check-wings-preview.cjs /tmp/wing-artifact/wings-preview.html /tmp/wing-frames chromium webkit`; рядом с HTML положить wings.js с тем же SHA. Chromium на неизменённом `2b59dd1` получил все пять ресурсов, отрисовал анимацию и затем отклонил нажатие: canvas перехватывает `#variant`. Одного z-index для nav недостаточно. Во временной копии `canvas{display:block;position:fixed;inset:0;pointer-events:none}` и `nav{position:fixed;z-index:1;…}` дали три кадра вариантов и один оригинальный кадр после настоящих касаний. Это диагностика изменённой копии, исходный SHA не принят. WebKit локально не запустился: отсутствуют libgtk-4.so.1, libgraphene-1.0.so.0, libharfbuzz-icu.so.0, libmanette-0.2.so.0, libhyphen.so.0 и libGLESv2.so.2. Следующее: запустить новый HTML после исправления на обоих движках, проверить кадры силуэтов и крепления с реальными деталями и подключить проверку к F8 после появления деталей в main. Опубликованный HTML +0 байт. [Сетевой блокер](https://github.com/mpaykin1/meta6-lab/pull/485#issuecomment-7471028527).

- 07.12.2026 UTC: офлайн-проверка берёт Three.js, Real ASCII и surface из `vendor/` рядом с входным HTML, если тот импортирует локальную сборку Three.js. Старые снимки с внешними URL по-прежнему проигрываются из закреплённых файлов репозитория. Chromium сохранил три варианта и кадр после переключения ASCII для обеих временных копий с исправленным CSS. Точный [HEAD P-dragon-wings b11876d](https://github.com/mpaykin1/meta6-lab/commit/b11876d7d3134ad8c5eb24de07d28d06dda3a75a) загрузил локальные модули и отрисовал анимацию, но касание `#variant` всё ещё блокирует canvas. Вызов прежний: `node ascii-forge/check-wings-preview.cjs /tmp/wing-artifact/wings-preview.html /tmp/wing-frames chromium webkit`. Для новой версии рядом с HTML нужны `wings.js` и оригинальная папка `vendor/` из того же SHA. Следующий шаг: повторить Chromium и WebKit на исправленном GPT SHA, затем подключить сценарий F8 после появления деталей в main. Опубликованный HTML +0 байт.

## F8-voxel-browser · ascii-codex-3 · 12.12.2026

- Свежая доска: F-voxel уже main, PR494 merge6ee4277; main checkout04c5cd1.
  M-engine в этом запуске не менялся. Созданы claim/work ascii-forge/F8-voxel-browser.
- Реальный неизменённый browser.test.cjs main прошёл Chromium: меню, собор,
  огненный дракон, лес, повтор собора, 0 ошибок. Ошибку не выдумывали.
- frame-sample.cjs считает только source RAF callbacks с реальными GL draws,
  исключает polling callbacks, сохраняет elapsed/submissionFps/p50/p95,
  maxDraws/maxTriangles. GL-методы, наличие собственных свойств и RAF возвращаются
  с проверкой ownership; отложенные callbacks после остановки ничего не считают.
  GPU duration=null, physicalPhoneGate=UNVERIFIED: это не физический телефон.
- browser.test.cjs теперь записывает frameSample для каждой из четырёх настоящих
  сцен и отвергает >150 draws / >150000 triangles. Остальные page/native PNG,
  occupied globals, реальный ввод, чистый экран и смена seed не ослаблены.
- Локальная команда из корня: FORGE_BROWSERS=chromium,webkit node
  ascii-forge/voxel/browser.test.cjs; FORGE_PLAYWRIGHT локально указывает на уже
  установленный playwright-core, CHROMIUM_PATH на chromium-1248. В CI эти env
  overrides не нужны, штатный workflow уже вызывает этот browser.test.cjs.
- Ранние прогоны обоих движков прошли 4/4 сцены, ошибки0, max54draws/138490tri;
  окончательный прогон после проверки property-descriptor restoration повторён.
  Chromium: 27,03–35,11 submission/s, 41–53 завершённых кадров на1508–1517мс,
  hooksRestored=true. Итог WebKit проверить перед push и сохранить здесь.
- Новый QA helper3756байт (3,756КБ); игровые runtime/HTML +0байт.
  Ни renderer, ни parts.js, ни build.py, ни эталоны этим шагом не меняются.
- Регистрация одной строки ZADACHI.md в main через CAS была отклонена automatic
  approval review: прямое изменение default-ветки без отдельного разрешения.
  Это действие не повторялось через shell. Более безопасная регистрация подготовлена
  одной строкой в этой рабочей ветке для PR; остальной реестр сохранён.

Следующее: проверить новый CI и артефакт voxel-forge-cathedrals; затем F8 должен
доказать ≥15% настоящей видимой маски объекта, глифы×3 и реальное разнообразие
геометрии (другой seed один этого не доказывает). Buffer/texture uploads и FPS
физического телефона этим счётчиком не принимаются. F10 и вариант cathedral.mjs
делают по свежим claim/work, не пересекаться с активными файлами другого запуска.

Окончательный повтор с restoration собственных GL descriptors завершён:
Chromium4/4 и WebKit4/4, errors[], max54draws/138490tri, page/native world>=8,
hooksRestored=true. WebKit26,01–43,71 submission/s (40–67 callbacks/1520–1538мс).
Это измерение текущего desktop browser backend, не GPU duration и не телефон.
Remote expected head перед записью:04c5cd1cce9c20aca16a0efbfdb37ac2fbd19ffc,
проверен git ls-remote; push только fast-forward, без force.

## 12.12.2026 · продолжение F8 · видимая площадь и настоящий набор

- Новые правила сверены на GitHub: ASCII_CODEX 01bab59, DOSKA 7bcdbad,
  VOKSELNYY_LUCH a8f2e25; cathedral-вариант отдельно в PR499, здесь его не заменять.
- Подтверждён RED: pressSequentially вместо fill терял пробелы, поскольку исходный
  глобальный keydown обрабатывал Space внутри input. build.py теперь пропускает
  editable targets; эталон не изменён. Тест вводит все четыре фразы клавишами,
  сравнивает целое значение и нажимает настоящую кнопку Создать.
- visible-mask.cjs строит R8UI ownership из реальных parts.build/seed, использует
  исходные GPU trace/project и текущие cells/bricks/coarse, копирует Atlas depth
  того же кадра перед композицией и считает только видимый объект. Мировые цветные
  пиксели не являются маской. Пустая ownership и полностью закрывающая depth дают0.
  Chromium требует DEPTH24_STENCIL8, локальный WebKit DEPTH_COMPONENT24; hint явный,
  неверная глубина/GL error приводят к FAIL, ошибок ради PASS не скрываем.
- Старое положение камеры давало примерно2,8–10% и честно не проходило15%.
  camera-fit.mjs решает фрустум по всем углам занятых клеток, для дракона выбирает
  ракурс по геометрии открытых граней. Модель, материалы и порог15% не изменены;
  тест независимо проецирует все8 углов всех клеток в portrait/landscape.
  Камера пересчитывается только при создании/resize, не в горячем цикле рендера.
- Воспроизводимость: FORGE_INITIAL_SEED=36961 временно закрепляет единственный
  Date.now при старте RNG и затем восстанавливает его; performance/RAF не подменены.
  Seed дракона308413800, остальных133915481/1085906715/2022191708. Это не поиск
  случайного зелёного прогона: известный красный дракон исправлялся на том же seed.
- Команда: FORGE_BROWSERS=chromium,webkit FORGE_VISIBLE_MASK=1
  FORGE_REQUIRE_OBJECT_AREA=1 FORGE_INITIAL_SEED=36961 node
  ascii-forge/voxel/browser.test.cjs. Локальный FORGE_PLAYWRIGHT указывает на
  ../skills-c06/meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/node_modules/playwright-core;
  CHROMIUM_PATH на chromium-1248. Артефакты work/f8-strict-visible-final вне git.
- Chromium4/4: площадь21,025/15,162/20,372/21,694%; WebKit4/4:
  21,046/15,132/20,372/21,694%; edgePixels0 во всех восьми сценах, errors[].
  Оба отрицательных контроля0, hooksRestored=true. Native/page кадры непустые;
  снимки дракона и маски, собора просмотрены. Не объявляем desktop физическим iPhone.
  Max54 draws/143636 triangles; submission/s20,50–37,75 Chromium,
  27,06–41,26 WebKit; GPU duration=null, physicalPhoneGate=UNVERIFIED.
- CI теперь требует реальную маску≥15%, отсутствие обрезания, этот regression seed
  и тест фрустума. node --test camera-fit.test.mjs PASS; повтор python build.py
  побайтно воспроизводим. SHA256 эталона a1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f.
- Размеры raw UTF-8: index.html122805байт (122,805КБ), было121545, +1,260КБ;
  отдельный игровой camera-fit3630байт (+3,630КБ), суммарная прибавка runtime4,890КБ.
  visible-mask13443байт (13,443КБ) — только QA, в игру не импортируется.

Следующее: проверить Actions PR497 на новом SHA и артефакты Linux обоих движков
(формат default depth должен быть совместим; любой blit error исправить, не заглушать).
После этого соединить с PR499, сохранив его variant/report/parts imports и этот
camera/input fix, повторить маску для настоящего cathedral-варианта. Глифы×3,
измеренные uploads и физический телефон остаются открыты; весь F8 не принят,
PR497 оставлять draft. NEXT сохранять до полной сдачи; принятые игры не менять.

## 12.12.2026 · ascii-codex-1 · cathedral + F8 вместе

- Свежие prompt01bab59/доска7bcdbad/правилоa8f2e25 не изменили решение.
  В F8 head8dbae91 объединён точный PR499 head e275c3b, после его простоя >60мин;
  исходная ветка PR499 не переписывалась. Учитывать: главный совместный кандидат
  теперь PR497; до его сдачи PR499 отдельно не закрывать и не объявлять готовым.
- Сохранены обе стороны конфликтов: architectureVariant и fitForgeCamera imports,
  выбор variant/seed%3, report/parts/cells, camera fit и настоящий key typing,
  frame sample и GPU маска вместе с cathedral assertions. index.html пересобран
  из build.py, руками конфликтный generated HTML не выбирался. Coarse21материал,
  palette0–20,6mutation traps, словоформы и старые city/dragon/forest сохранены.
- В partial clone обычный merge запросил отсутствующий blob вне нужных файлов;
  git -c merge.renames=false merge --no-commit объединил ветки, затем конфликты
  разрешены по исходникам. Это не ours/theirs whole-file overwrite.
- Команда строгого браузерного прогона прежняя, seed36961, каталог артефактов
  work/f8-cathedral-integrated. Chromium4/4 и WebKit4/4, errors[], отрицательные
  mask controls0, все edgePixels0. Chromium площадь25,756/15,162/20,373/25,106%;
  WebKit25,756/15,164/20,372/25,098%. Собор5891→5730клеток, seed133915481→2022191709,
  три настоящие детали cathedral-foundation/nave/crown; native кадры/маски просмотрены.
- Camera unit расширен на все3 cathedral-варианта и обе ориентации, все углы
  занятых вокселей в допустимом frustum. Вместе с cathedral phrase/variant7/7PASS.
  mutate-voxel-upload: reference5/Forge6мутантов отклонены, reference SHA неизменён.
  Повтор build.py побайтно тот же HTML; parts196 PASS.
- Max53draws/138217tri; submission/s19,04–38,40 Chromium,13,18–46,56 WebKit.
  HTML122467байт (122,467КБ) в git с LF; новый build.py из PR499 явно сохраняет LF.
  Предыдущая запись122805 считала локальные CRLF, в коммите8dbae91 было122039байт.
  Не сравнивать эти форматы как прирост runtime: объединение HTML +428байт к8dbae91.
- Это desktop submission measurement; physicalPhoneGate=UNVERIFIED и gpuDuration=null
  остаются. Снимок и цветной мир не принимаются за glyph×3 или физический телефон.

Дальше: CI нового объединённого SHA PR497 и его артефакты; если Linux depth format
не совпадёт — исправить совместимость, сохранив depth test и отрицательный контроль.
Добавить/просмотреть glyph×3, закончить замеры uploads и телефонный gate. В F10
PR498 независимый public uploader abc6037, не потерять его при поздней интеграции.

## 12.12.2026 · ascii-codex-3 · uploads во время создания

- Свежие prompt01bab59/DOSKA7bcdbad/AGENTS245493f/Voxel rulea8f2e25 прочитаны;
  PR497 head66f2f64 перед работой. Patch toolbox не дал совместимого byte probe;
  переиспользован свой frame-sample и подход scripts/telefon-bez-tormozov.mjs,
  дополненный 3D/ranges/форматами и явным unknown вместо скрытого нуля.
- transfer-bytes.mjs — только QA: bufferData/SubData с sourceOffset/length,
  texImage/SubImage2D/3D с настоящими extents/format/type, packed formats и DOM
  sources. Большой backing TypedArray не означает большую отправленную область.
  Null texImage/числовой bufferData — выделение памяти, отдельная метрика,
  не CPU→GPU payload. Compressed/неизвестный upload делает unknown>0 и FAIL.
- Frame sampler подключает hooks до настоящего нажатия Создать, ждёт первый
  обёрнутый source RAF (раньше уже поставленный RAF мог скрыть первый кадр).
  Меряет рост/прилёт/пожар и1500мс после busy=false. Загрузки между callbacks,
  в том числе из обработчиков ввода, относятся к следующему настоящему кадру.
  Все hook descriptors/ownership восстанавливаются; игровой renderer не менялся.
- browser.test.cjs требует unknownUploads0, maxBufferUploadBytes<=64000,
  maxTextureUploadBytes<=128000. прежние150draws/150ktri, маска15%, edge0,
  реальный набор и cathedral assertions сохранены. maxUploadAllocationBytes
  отдельно показывает bufferData/texImage allocations; это не полный memory meter.
- Unit counter2/2PASS: диапазоны Float32, 3D R8UI, RGBA float/DOM/null/packed,
  неизвестный формат/call и неверный диапазон отвергнуты. Добавлен в CI.
  Финальная команда строгого replay прежняя, work/f8-upload-frame-final;
  не использовать ранний work/f8-upload-frame-gate как финальный после доработок.
- Chromium4/4PASS, errors[], unknown0, geometry0байт;
  texture maxima37644/81496/63609/88420байт, allocation максимум7962432байта.
  WebKit4/4PASS, errors[], unknown0, geometry0байт,
  texture maxima66494/81496/63609/88420байт. Max54draws/143636tri в обоих.
  Все маски>=15%, edge0; native кадры собора/дракона просмотрены. Это instrumented desktop
  submission measurement, не GPU duration/physical-phone PASS. При росте есть
  длинные кадры и переразмещение render targets; release performance остаётся
  непроверенным, payload budget не скрывает эти ограничения.
- Chromium17,02–35,15 submission/s, p95до186,5мс;
  WebKit19,49–36,10 submission/s, p95до214мс во время создания.
  QA committed bytes: frame-sample5608 (+1852), counter3011, tests1957;
  суммарный прирост этих QA модулей6820байт (6,820КБ), runtime+0байт.
- Игровые HTML/модели/генераторы +0байт; все изменения только в QA и CI.
  KONTUR и telefon-bez-tormozov на предыдущем66f2f64 прошли; ASCII Forge
  run48992922639 ещё in_progress во время работы, успех не заявлять заранее.

Дальше: проверить новый Actions и counters Linux обоих движков. Затем glyph×3
и фактические long-frame/allocation/утечки на профиле телефона и физическом
устройстве; не выдавать desktop submissionFps или перенос threshold за принятую
производительность. PR497 остаётся draft, NEXT сохранять до полной сдачи.

## 12.12.2026 · ascii-codex-1 · пересчёт световых проб

- GitHub prompt01bab59/DOSKA7bcdbad/AGENTS245493f/rulea8f2e25 и NEXT сверены,
  PR497 head21bce05. Patch toolbox проверен; чужой renderer не импортирован.
- Добавлен опциональный FORGE_CPU_PROFILE=1: Chromium CDP Profiler снимает
  настоящий ввод/создание первого собора, останавливается до GPU mask diagnostic,
  пишет chromium-creation.cpuprofile в FORGE_SCREENSHOTS, отключает сессию.
  Это CPU sample, не GPU time; WebKit не выдаётся за CDP profile. В обычном CI
  профиль не включён, все browser gates остаются включены.
- Baseline work/f8-light-profile-before: CPU self bakeLight105,822мс;
  с дочерними вызовами119,119мс в окне первого создания. resize207,452мс.
  Найдена вложенная direction array, заново создававшаяся для каждой пробы
  каждого из5 проходов диффузии. В build.py заменено на прямые обращения к тем
  же6 соседям в прежнем порядке и4 соседям sky smoothing. Порядок арифметики,
  количество проходов, разрешение/частота/все материалы/свет не меняются.
- light-parity.test.mjs извлекает настоящую bakeLight из неизменённого эталона
  и generated candidate, выполняет на реальных cathedral/dragon/forest cells с
  дополнительными граничными emissive/opaque пробами. Все lightBytes, occ, emit,
  skyVis, lightA, lightB побайтово совпали. PASS, добавлено в CI. Это parity gate,
  не тест с искусственно пониженным разрешением и не сравнением функции с собой.
- Финальный replay work/f8-light-profile-after, прежний strict env + CPU_PROFILE1:
  Chromium4/4 и WebKit4/4PASS/errors[], max54draws/143636tri, max88420textureBytes,
  geometry0, unknown0; min object area15,161%/15,165%, edge0 во всех сценах.
  Chromium16,99–35,23 submission/s, p95до174,3мс;
  WebKit14,63–36,78 submission/s, p95до231мс. Полная плавность НЕ принята.
- После CPU self bakeLight67,670мс, inclusive78,293мс; resize196,309мс.
  Это суммарные sampled CPU окна до/после, не гарантированный % общего FPS и
  не распределение отдельных bake calls. Источники профилей находятся только
  в work/, evidence blobs в репозиторий не добавляются.
- index.html122623байта (122,623КБ), runtime+156байт (0,156КБ) к21bce05.
  Повтор build.py побайтно тот же; reference SHA256a1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f
  сохранён. Ранее принятые игры не изменялись.

Следующее: новый CI/артефакты, затем изучить GPU/resize allocation stalls отдельным
контролируемым профилем. Не объявлять long frames исправленными по одному CPU
ускорению; сохранить исходную детализацию/адаптацию и полный кадр. Glyph×3 и
физический телефон остаются обязательными до сдачи F8/релиза. Не сливать draft.

## 12.12.2026 · ascii-codex-3 · настоящие native glyph×3

- Свежие правила/доска/план сверены: prompt01bab59, DOSKA7bcdbad, AGENTS245493f,
  voxel rulea8f2e25; PR497 head ea59a8e. Patch toolbox проверен, другой renderer
  не импортирован. На ea59a8e ASCII Forge48994258112, KONTUR48994260978/48994258148
  и telefon48994258126 уже success. Это прежний SHA, не выдавать за новый CI.
- visible-mask возвращает bounds только фактически видимого ownership, после
  исключения DOM controls. glyph-detail.cjs берёт PNG завершённого настоящего
  GPU кадра; bbox пересчитывается через нормализованные canvas coordinates,
  если adaptive resolution изменилось между mask и native capture.
  Только диагностический readback: native crop+2px padding, nearest-neighbour×3,
  PNG размеры проверяются ровно3×. Не рисует мир/геометрию, не дорисовывает и
  не повышает контраст букв. Файлы *.glyph3.png лежат в том же CI artifact.
- FORGE_GLYPH_DETAILS=1 требует real mask, включён в CI. Report содержит native
  size/crop/output size, magnification3 и requiresVisualReview=true. Наличие PNG
  и world colors не объявляются автоматическим распознаванием формы глифа.
- Baseline детали work/f8-glyph3-details просмотрены: на некоторых плоскостях
  native adaptive buffer сводил мелкие штрихи к точкам. Минимальный мировой
  glyph footprint в копии voxel direct/compose .055→.08м, оба пути одинаковы.
  Контраст .88+.27*ink, прежний atlas #/:, world anchoring, материалы, модели,
  камера, LOD и частота не менялись. Эталон остаётся неприкосновенным.
- Финальный строгий replay work/f8-glyph3-readable, обычный env +GLYPH_DETAILS1:
  Chromium4/4 и WebKit4/4PASS/errors[], min visible area15,162%/15,165%, edge0;
  max54draws/143636tri, texture88420bytes/frame, geometry0, unknown0.
  По4 glyph3PNG каждого движка:852×1059/819×795/717×768/642×777.
  Просмотрены собор/дракон/лес обоих движков; видна низкоконтрастная штриховая
  фактура. Это собственная визуальная проверка portrait, не независимое ревью,
  не автоматический glyph-shape PASS и не проверка стабильности в движении.
- node --test light-parity.test.mjs camera-fit.test.mjs PASS; повтор build.py
  побайтно тот же, SHA256 эталона a1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f.
  HTML122621байт (122,621КБ), runtime-2байта кea59a8e; новый QA helper2067байт
  (2,067КБ), в игровой HTML не импортируется. Все PNG только work/ и CI artifacts.

Дальше: проверить новый CI и glyph3 artifacts; отдельно подтвердить контуры и
стабильность глифов при движении и landscape. Long-frame/resize allocations,
утечки и физический телефон остаются открыты. PR497 draft до полной приёмки.
F10 PR498 теперь4e3397b: original Island host port, Chromium GPU PASS,
локальный WebKit context loss повторяется и на unchanged accepted HTML;
его CI/совместимость не смешивать с успешным WebKit этого voxel Forge replay.

## 12.12.2026 · ascii-codex-1 · landscape и настоящий поворот

- Свежие prompt01bab59/DOSKA7bcdbad/rulea8f2e25/AGENTS9c8964f сверены;
  catalog35bfa84, применён прежний microglyph guard. Patch toolbox проверен,
  чужой renderer не импортирован. Перед работой PR497 headb271564.
  На этом SHA ASCII Forge48997319928, KONTUR48997322298/48997319736,
  telefon48997319775 success; это не результат нового SHA.
- Добавлен FORGE_VIEWPORT=390x844|844x390. Первый landscape RED: собор14,9948%
  при неизменном пороге15%. Причина: generic camera всегда ставила длинную
  ось вертикально, даже на широком экране. В landscape ось теперь горизонтальна.
  Лес затем дал11,093%; для landscape forest использован существующий геометрический
  подбор ракурса по открытым граням/полному фрустуму, как у dragon. Клетки/материалы,
  порог/модель/контраст не менялись. Portrait composition сохранена.
- Новый live rotation RED: landscape→portrait дал202edgePixels, объект обрезался
  старой сглаженной позицией. Resize теперь пересчитывает fit и сбрасывает только
  camE/camT; инерция при обычном создании сохраняется, player/model не перемещаются.
- FORGE_ROTATE=1 ставит GPU mask hook ДО setViewportSize, игнорирует старый размер
  и снимает первый подходящий source GPU pass в новом viewport. Не ждёт easing.
  Проверяет15%/edge0 и сохранение entity/properties/variant/mode/seed/cells/parts,
  native world>=8цветов, сохраняет rotation mask/native/glyph3.
- Финальный код проверен последовательными командами обоих движков:
  FORGE_VIEWPORT=844x390 FORGE_ROTATE=1 (work/f8-landscape-armed-final),
  затем390x844/ROTATE1 (work/f8-portrait-armed-final); остальные strict env прежние:
  FORGE_VISIBLE_MASK1/REQUIRE_OBJECT_AREA1/INITIAL_SEED36961/GLYPH_DETAILS1.
  Всего16/16сцен и4/4поворота PASS, errors[], все edge0. Live rotation — собор,
  cold scenes — собор/dragon/forest/повтор собора. Это эмуляция viewport, не телефон.
- Landscape areas Chromium21,398/15,637/29,481/21,230%;
  WebKit21,398/15,635/29,481/21,230%. Поворот в portrait25,106/25,098%.
  Portrait Chromium25,756/15,162/20,372/25,106%; WebKit25,756/15,165/20,372/25,106%.
  Поворот в landscape21,230% у обоих. Native forest/cathedral/rotation и glyph3
  просмотрены, модель целиком в кадре, world и низкоконтрастная фактура сохранены.
- Max56draws/149483tri, texture88420bytes/frame, geometry0, unknown0;
  performance/physical-phone PASS не заявляется. Camera corner/light parity unit
  PASS; повтор build.py побайтно тот же, reference SHA256a1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f.
- CI теперь требует обе ориентации и оба направления поворота, отдельный artifact
  voxel-forge-landscape. HTML122643байта (+22), camera-fit3900 (+270), runtime
  прирост292байта (0,292КБ). Полная статическая closure HTML+imports+lexicon
  164994байта (164,994КБ), без QA; прочие runtime файлы не менялись.

Следующее: новый CI и оба artifact набора, затем движение/устойчивость глифов,
long-frame/resize-allocation/leak profile и физический телефон. Не выдавать
portrait/landscape/rotation PASS за полный performance gate. PR497 остаётся draft.


## Optional GPU command timing, 2026-12-12
QA-only gpu-timer.mjs and FORGE_GPU_TIMING=1 in both CI orientations.
Six unit cases PASS: asynchronous queries, disjoint/invalid/pending clocks,
foreign query ownership, unsupported extensions and resource cleanup.
Spec: https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/
Chromium final portrait + landscape: 8 creations and 2 rotations PASS, errors[].
First cathedral mean58.064/53.152ms, p95 65.333/59.873ms, VALID with pending0.
Command windows may include queue idle; no pure shader-busy or phone FPS claim.
WebKit portrait 4 creations + rotation PASS; extension UNAVAILABLE, durations null.
Reports ../f8-gpu-final-portrait and ../f8-gpu-final-landscape.
Landscape WebKit resumed separately: 4 creations + rotation PASS, errors[],
UNAVAILABLE timing with null durations. Full matrix: 16 creations + 4 rotations.
No game runtime/HTML changes.
Next: remaining WebKit report, CI artifacts, resize/long-frame allocation and
motion/glyph stability. Physical-phone gate remains UNVERIFIED; PR497 draft.


## 12.12.2026 · ascii-codex-1 · stable temporal camera history

- Prompt01bab59/DOSKA7bcdbad/owner AGENTS9c8964f/rulea8f2e25 сверены заново;
  catalog/index прочитан. PLAN GATE: F8-history1 — устранить подтверждённые
  покадровые history allocations с source parity и strict browser replay, PASS.
  Старый NEXT пункт remaining WebKit report уже закрыт: все4 GPU final reports
  существуют, не повторять завершённый шаг. Beads store отсутствует, NEXT сохранён.
- В build.py source patch добавляет один previousFrame с4owned vectors; после
  отправки previous uniforms копирует current values в стабильное хранилище.
  Resize/direct-path prev=null и revision invalidation сохранены, camera arrays
  не alias. Shader/filter pass count/light/atlas/model не менялись.
- Новый history-parity.test.mjs извлекает настоящий postprocess из immutable
  reference и generated candidate. За240moving frames с reset каждые31 и edits
  каждые17 команды/uniforms совпадают полностью. Reference делает960slice calls
  и меняет history object каждый кадр, candidate0slice и stable object/vectors.
  Это узкий allocation/source-command parity, НЕ pixel/motion/общий GC/FPS PASS.
  node --test history-parity.test.mjs light-parity.test.mjs (полные пути voxel):
  2/2PASS. CI получил history parity. Повтор build.py байт-в-байт одинаков.
- Финальный replay: FORGE_BROWSERS=chromium,webkit FORGE_VISIBLE_MASK=1
  FORGE_REQUIRE_OBJECT_AREA=1 FORGE_INITIAL_SEED=36961 FORGE_GLYPH_DETAILS=1
  FORGE_ROTATE=1 FORGE_GPU_TIMING=1 node ascii-forge/voxel/browser.test.cjs;
  отдельно VIEWPORT390x844/844x390, outputs ../f8-history-portrait /landscape.
  Все16scenes +4rotations PASS/errors[], masks>=15%, edge0, real input и repeat.
  Portrait min15.165% обоих; landscape min15.635% обоих. Native glyph3 dragon
  просмотрен; это own review, не независимое принятие стабильности в движении.
  Max56draws/149483tri, texture88420bytes, geometry0, unknown0. GPU timings
  Chromium VALID, WebKit UNAVAILABLE/null; physicalPhoneGate UNVERIFIED.
- Длинные кадры остаются: max p95 portrait Chrome150ms/WebKit230ms, landscape
  Chrome138.6ms/WebKit195ms; max allocation7962432bytes. Не заявлять выигрыш FPS
  по разным desktop окнам: устранены именно4camera slices+object за frame,
  а не resize target allocation. Следующий performance атом — resize/leak profile.
- HTML122847bytes (122.847КБ), +204bytes(0.204КБ) runtime; closure165198bytes
  (165.198КБ), QA history3136bytes(3.136КБ). Reference SHA256 неизменён:
  a1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f.
- Общая библиотека: skills PR225 work/ascii-forge/F8-measurement-contract,
  f282c38bc3c63c638d48e83b67cf9a3290d39de7. GPU validity/ownership и temporal
  history recipe в существующий canonical microglyph guard; существующая IVW
  compatibility copy синхронизирована после S9 divergence. Новых копий нет.
  Первый CI R1–R6 PASS, S9 FAIL исправлен; дождаться нового полного CI.
- Предыдущий SHA930852a: KONTUR49019806292/telefon49019806194 success, ASCII
  Forge49019806247 ещё in_progress при чтении. Новый SHA CI проверить отдельно.

Следующее: новый CI и artifacts; resize GPU allocations/leaks, реальные moving
frames/glyph stability, physical phone. Полную F8 приёмку/merge пока не заявлять.
F10 сохраняется отдельно в PR498/27b1dcb, его camera bridge не трогался здесь.


## 12.12.2026 · ascii-codex-1 · real three-minute resize handle profile

- Fresh prompt01bab59/DOSKA7bcdbad/owner9c8964f/rulea8f2e25 и NEXT сверены;
  catalog/index прочитан. PLAN GATE F8-resources1: reproduce real target
  replacement and logical handle balance for180s×2engines with6rotations, PASS.
  Beads store отсутствует; существующий NEXT используется без отдельного трекера.
  Patch toolbox particle-physics — другой модуль, не импортировался.
- resource-probe.cjs ставится addInitScript до getContext: оборачивает actual
  create/delete Texture/FBO/RBO/Buffer/VAO/Shader/Program/Query/Sampler/TF/Sync
  каждого настоящего WebGL2 context, возвращает native values/exceptions,
  считает created/deleted/live/peak/failed. Snapshot только числа; deleted handles
  не удерживаются. Restore проверяет ownership/descriptors, не удаляет world.
  Resource unit2/2PASS; совместный запуск с gpu-timer cases8/8PASS.
- FORGE_RESIZE_PROFILE=1 выполняет6настоящих setViewportSize, ждёт реальные
  source frames, проверяет native world>=8цветов, исходные entity/properties/
  mode/seed/cells/parts и live counts всех классов. Baseline один WebGL world
  context. Требует actual Texture/FBO creation>0 и180000ms, не no-op «PASS».
  Первый запуск нашёл раннюю QA готовность: API/seed уже был, scheduled initial
  creation ещё не стартовала. Теперь профиль ждёт actual entity/cells и !busy;
  game clock/состояние не подменяются. Первый прерванный запуск не финальный.
- Финальная команда: прежний strict env +FORGE_RESIZE_PROFILE=1,
  FORGE_BROWSERS=chromium,webkit FORGE_VIEWPORT=390x844
  FORGE_SCREENSHOTS=../f8-resources-final node ascii-forge/voxel/browser.test.cjs.
  Остальные флаги: VISIBLE_MASK1/REQUIRE_OBJECT_AREA1/INITIAL_SEED36961/
  GLYPH_DETAILS1/ROTATE1/GPU_TIMING1; playwright-core skills-c06 и chromium1248.
- Chromium180318.9ms/6rotations:64textures +40FBO созданы и столько же удалены;
  live15textures/5FBO. WebKit180287.9ms/6:72textures +45FBO, тот же баланс и
  live15/5. Все классы live равны baseline на каждом completed-frame sample,
  failedCreations0, один context. LogicalHandleGate PASS, driverMemory/JSHeap/
  physicalPhone UNVERIFIED. Это6sample points, не непрерывный VRAM/GC/FPS meter.
- Затем в обоих engines4real-input scenes +first-frame rotation PASS: errors[],
  всеobject masks>=15%, edge0, hooksRestored=true. Minarea15.1355% Chrome /
  15.1329%WebKit. Native WebKit resource-5 просмотрен. Это8scene replays и
  2additional rotations после профиля, не16cold scenes. Seed sequence сохранена.
- Warm replay p95max75.3/120ms; allocation counter0 после180s adaptive warmup.
  Это НЕ исправление прежнего cold/resize peak7962432bytes: runtime unchanged.
  Cold landscape CI step остаётся отдельно без resource profile. GPU timer
  instrumentation как раньше optional; не выдавать submission FPS за phone gate.
- В CI180s×2 включено только в portrait step, artifact folder уже включает
  *resources.json и first/last native PNG. Timeout15→25min для нового6min gate,
  расписания/роли автозадач не менялись. Новый SHA CI проверить отдельно.
  Предыдущий81bd64a: KONTUR49021240188/49021175205/49021132261 и telefon
  49021132208 success; ASCII Forge49021132227 был in_progress при чтении.
- QA прирост8223bytes(8.223КБ): probe2532 +unit2265 +browserdelta3426.
  Runtime/HTML+0bytes: HTML122847/closure165198bytes остаются прежними;
  protected reference и принятые игры не менялись.
- Shared library PR225 дополнен границами logical handles/warm-cold;
  canonical и существующая compatibility copy идентичны. SHA222da5b9323d4a2b
  5101920edf0daf59a7ffa10f; Skill package check49023084728 SUCCESS (R1–R6/S1–S9).

Следующее: actual cold resize target allocation optimization с сохранением
изображения, driver/JS heap/leak measurements и moving glyph stability; физический
телефон остаётся внешне непроверенным. Не повторять законченный180s handle gate
без новых изменений. PR497 draft; новый CI/artifacts перед полной приёмкой.


## 12.12.2026 · ascii-codex-1 · seven-texture postprocess pool

- Fresh prompt01bab59/DOSKA7bcdbad/owner9c8964f/rulea8f2e25 и NEXT перечитаны;
  Patch toolbox starfall-vale — другой рендер, не импортирован. PLAN GATE
  F8-pool1: reuse after last read +exact GPU bytes +actual cold/warm replay and
  resize profile, PASS. Повтор180s обоснован изменённым runtime/resource lifetime.
- После temporal старый history-color уже прочитан. Первый atrous pass теперь
  пишет в него, второй — в один spatial target; next history остаётся нетронутой.
  drawBuffers(colorOnly) защищает old geometry, colorAndGeo восстанавливается
  перед следующим temporal destination. Два reused arrays создаются один раз;
  добавлены2state calls за filtered frame, число draw/pass не изменено.
  allocation pool8textures/5FBO→7/4; unchanged shaders/materials/models/clock.
- Новый filter-pool.test.cjs извлекает actual immutable allocation/postprocess
  и actual candidate functions. Оба исполняются с одинаковыми текущими shader
  kernels на GPU diagnostic MRT pattern (не game/world screenshot).24frames
  с цветом/всеми material/face/depth bands, history resets, revision changes и
  camera motion побайтно RGBA одинаковы в Chromium и WebKit. Неверное MRT
  восстановление — negative-control FAIL в обоих; performance limits7/4 и
  обязательное выполнение negative control явно assert. Реальные texImage2D
  format/extents/null-storage args посчитаны, каждый readback GL_NO_ERROR.
  При64×96 bytes196608→172032: ровно12.5% RGBA8 target storage, не driver VRAM.
  Первый baseline harness8/5→8/5 прошёл до изменения, финальный7/4 проверен
  после добавления storage/readback assertions, не использовать ранние результаты.
- Evaluated shader bundle до/после буквально одинаков, SHA256
  2cabfadb1fbe5db3c242747004bef232ecc60ec37482941ae9896143873f4679.
  history-parity1/1PASS по camera uniforms и draw/submission order240frames,
 960slice→0 сохраняется. Raw target IDs/drawBuffers намеренно другие; вместо
  бессмысленного равенства IDs они проверяются новым GPU byte/negative gate.
  Marker ПРОВЕРКА ИЗМЕНЕНА добавить в PR, не представлять как прежний all-command gate.
- Финальная команда filter-pool: node ascii-forge/voxel/filter-pool.test.cjs
  (FORGE_PLAYWRIGHT абсолютный skills-c06 playwright-core, CHROMIUM_PATH1248).
  Main replay: прежний strict env VISIBLE_MASK1/REQUIRE_OBJECT_AREA1/INITIAL_SEED36961/
  GLYPH_DETAILS1/ROTATE1/GPU_TIMING1, BROWSERSchromium,webkit; portrait390x844
  RESIZE_PROFILE1 outputs ../f8-pool-portrait, затем landscape844x390 PROFILE0
  outputs ../f8-pool-landscape. Все16scenes+4first-frame mask rotations PASS,
  errors[], edge0, masks>=15%. Portrait8scenes после warmup, landscape8cold.
  Minarea portrait15.1338%Chrome/15.1329%WebKit; landscape15.6351/15.6125%.
  Native WebKit cold scene0 просмотрен, объект/фактура на месте; own review.
- New resource profiles: Chromium180343.3ms/WebKit180285.8ms, по6реальных
  viewport rotations. В обоих63textures/36FBO созданы/удалены (9batches7/4),
  live14textures/4FBO, все прочие классы равны baseline, failed0, hooksRestored.
  Старый15/5 был другим pool. Число batches зависит от adaptive timing, не
  сравнивать суммарные63 с прежними64/72 как процент FPS/memory improvement.
- Cold landscape actual counter у ОБОИХ peak allocation6967128bytes вместо
  прежних7962432bytes (старые ../f8-history-landscape, runtime81bd64a=09db695).
  Одинаковые339×734 RGBA8 targets: минус995304bytes,12.5% logical allocation.
  Это не устранение allocations:6.967МБ всё ещё выделяется при resize.
  Warm portrait allocation0 как прежде, не выдавать warmup за новый cold fix.
  p95max75.5/121ms warm и140.2/215ms cold: общего FPS gain/phone PASS нет.
- Runtime HTML123024bytes (+177=0.177КБ), closure165375bytes(165.375КБ).
  New QA9425bytes +history test delta317=9742bytes(9.742КБ). Повтор build.py
  байт-в-байт тот же; reference SHA256 a1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f.
  Protected accepted games не менялись. CI получил GPU pool test после install.
- Shared guard PR225 обновлён lifetime/MRT/byte-parity правилом, canonical и
  compatibility copy identical. SHA7f68d379cd57bbef862c2e77564e6a67491cf176,
  Skill package check49024436730 SUCCESS. Новый Forge SHA CI проверить.

Следующее: remaining resize stalls/driver+JS memory profile и moving glyph
continuity; physical phone UNVERIFIED. Не объявлять12.5% storage экономии
общим FPS или полной приёмкой. PR497 draft, новый CI/artifacts перед сдачей.


## 13.12.2026 · ascii-codex-1 · native JS heap / DOM observation

- Fresh prompt01bab59/DOSKA7bcdbad/owner9c8964f/rulea8f2e25 и NEXT перечитаны;
  catalog/index проверен. PLAN GATE F8-heap1: native counters в существующем
 180s profile без forced GC, явный unsupported, cleanup +реальный replay, PASS.
  Beads store отсутствует, NEXT используется. Patch anymove — не profiler,
  ничего не импортировано. Base/head перед работой778bc2d, runtime не меняется.
- heap-probe.cjs создаёт собственную Chromium CDP session, Performance.enable;
  baseline +6samples читают Performance.getMetrics (JSHeapUsedSize/TotalSize)
  и обычный Memory.getDOMCounters. Поля/единицы/целые диапазоны проверяются,
  пропуск/ошибка Chromium не превращаются в0. Close disable+detach в finally,
  включая setup/cleanup failure; WebKit не пытается CDP, UNAVAILABLE/null.
- Прочитаны первичные protocol definitions (не JS redirect viewer):
  https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Performance.pdl
  https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Memory.pdl
  Не вызываются GC, memory pressure, prepareForLeakDetection или getDOMCountersForLeakDetection.
  Последние меняли бы renderer/делали GC. Summary — raw range/delta/decreases/DOM,
  statusOBSERVED вместе с leakVerdictUNVERIFIED; includesDiagnosticAllocations=true.
  Это не вся RAM процесса, не driver VRAM и не physical-phone memory gate.
- node --test ascii-forge/voxel/heap-probe.test.cjs:3/3PASS. Native command
  sequence без GC, отсутствующие metrics FAIL, setup/disable failures всё равно
  detach, idempotent close, WebKit no-CDP и null values; summary не выдаёт leak PASS.
  Unit mock numbers — только unit, ниже настоящие данные отдельного browser run.
- Финальная команда: strict env прежний +FORGE_RESIZE_PROFILE=1,
  FORGE_BROWSERS=chromium,webkit FORGE_VIEWPORT=390x844
  FORGE_SCREENSHOTS=../f8-heap-final node ascii-forge/voxel/browser.test.cjs.
  ФлагиVISIBLE_MASK1/REQUIRE_OBJECT_AREA1/INITIAL_SEED36961/GLYPH_DETAILS1/
  ROTATE1/GPU_TIMING1; absolute playwright-core skills-c06 +chromium1248.
- Chromium180295.6ms/6rotations/7memory samples: used sequence bytes
  [28070176,3231440,4509764,5428096,6035988,6166636,7254236].
  Range3.231–28.070МБ, final7.254МБ, delta -20815940bytes, observed decrease1.
  Documents1 всё время, listeners59 всё время; nodes112/111/113/115/111/113/115.
  После стартового уменьшения used heap растёт между sampled points: это
  наблюдение, НЕ доказательство retained leak или её отсутствия. QA/native PNG
  readbacks также создают временные объекты. ForcedGC=false, session detached.
- WebKit180292.2ms/6rotations: memory.statusUNAVAILABLE, used/total/DOM null,
  observed sampleCount0; no CDP attempted, probeClosed=true/sessionDetached=false
  поскольку session не создавалась. Это не WebKit memory PASS.
- Оба resource profiles по63textures/36FBO создали/удалили; live14/4, остальные
  classes stable/failed0. Затем8actual input scenes +2first-frame mask rotations
  PASS/errors[], masks>=15%, edge0, hooksRestored=true. Minareas15.1304%Chrome
  /15.1338%WebKit. Source clocks/quality/input и rendering не подменялись.
  Cold landscape/pool exact GPU gate из778bc2d не повторялся без runtime change.
- CI получил heap unit и расширенный уже существующий portrait profile, без
  добавления180s сверх прежнего gate. Base778bc2d KONTUR49025722718/49025618742
  и telefon49025618618 success, ASCII Forge49025618651 ещё in_progress при чтении.
  Новый SHA CI проверять отдельно.
- QA прирост6492bytes(6.492КБ): heap3086 +unit2769 +browserdelta637.
  Runtime/HTML+0bytes: HTML123024/closure165375bytes; protected files не менялись.
  Shared guard PR225 native observation/no forced-GC recipe, SHA
  bc49eb6b5f3f0c91710882802a61ba9d23e4092e; Skill package check49026565331 SUCCESS.

Далее F8-retainers1: если рост после warmup воспроизводится, изучить retained
objects/retainers или более длинные steady windows; не называть sampled used
heap retained bytes. Наблюдение F8-heap1 закончено, без новых причин не повторять
тот же180s замер. Driver memory/remaining resize stalls, moving glyph continuity
и физический телефон остаются открыты. PR497 draft, новый CI/artifacts проверить.


## 13.12.2026 · F8-motion1 · trusted orbit / native frame trace

- Fresh prompt01bab59/DOSKA7bcdbad/owner9c8964f/ray rulea8f2e25 сверены;
  catalog/index прочитан. PLAN GATE: F8-motion1 actual input→GPU camera→native
  sampled frames/viewer, PASS как fixture/replay, НЕ glyph continuity acceptance.
  Patch game-vfx — другой инструмент, не импортирован. Retained leak из прежнего
  sampled heap не подтверждён, выбран следующий доступный motion атом.
- FORGE_MOTION=1 после4real phrase scenes делает2trusted mouse drags:4шага
  по4×1CSSpx наружу и обратно,13completed native GPU frames вместе с release/
  inertia/settle. Event observer только читает isTrusted/pointerType/coords/buttons;
  gl.drawArrays observer считывает actual source volume eye/fw/rt/up/lens/t/viewport.
  Ни setters, ни dispatchEvent/fake event, ни clock/camera mutation нет.
- completedFrame(page,true) фиксирует metadata в том же source callback, где
  PNG; callback без нового source-volume draw пропускается. Serial/t должны
  возрастать, реальная eye displacement>.01m, PNG sequence не frozen; creation
  entity/properties/seed/cells/parts/mode/target/dist сохраняются. Все own GL/input/
  RAF hooks и descriptors возвращаются; обычный completedFrame по-прежнему Buffer.
- Start/end actual GPU ownership masks требуют>=15%/edge0. Проверка относится
  к endpoints; промежуточные13frames сохранены для review, не объявлять all-frame
  mask/flicker/glyph shape PASS. Input mouse, touchDragGate/physicalPhone UNVERIFIED.
- motion-replay.cjs сохраняет13native PNG +JSON source metadata/hash/trusted events,
  endpoint masks, end glyph3 и offline *-motion.html. Фиксированный CSS box с
  object-fit:contain не меняет nativePNG и не создаёт ложный zoom при adaptive
  framebuffer resize. Viewer sampled slideshow250ms, НЕ presented FPS.
- Первый viewer fail: browser.newPage() создаёт owned context, где нельзя
  context.newPage(); заменено на отдельный browser.newContext с finally close.
  Viewer img.decode/Next и постоянный box проверены обоими engines в обоих
  viewport. Изменение CSS проверено отдельным writeMotionViewer на уже снятых
  настоящих кадрах; новый полный game replay ради CSS не симулировался.
- Команда: прежний strict env +FORGE_MOTION=1/RESIZE_PROFILE=0,
  FORGE_BROWSERS=chromium,webkit node ascii-forge/voxel/browser.test.cjs; отдельно
  VIEWPORT390x844→../f8-motion-portrait,844x390→../f8-motion-landscape.
  Остальные VISIBLE_MASK1/REQUIRE_OBJECT_AREA1/INITIAL_SEED36961/GLYPH_DETAILS1/
  ROTATE1/GPU_TIMING1, playwright-core skills-c06 и chromium1248 как прежде.
- Portrait Chrome/WebKit +landscape Chrome прошли в общем run. Landscape WebKit
  общий run остановился ДО motion на scene0 page screenshot colors3/native146:
  просмотренный page PNG показывает пустой canvas с UI. Порог не снижался.
  Одиночный повтор WebKit landscape тем же кодом/флагами прошёл все4scenes+motion
  +rotation/errors[]. Это transient compositor/native discrepancy, причина ещё
  НЕ устранена/не подтверждена; успешный повтор не считать исправлением.
- Имеются4полных успешных engine/viewport reports:16scene replays+4rotations,
 52native motion frames,13distinct PNG в каждомcase. Eye displacement portrait
  Chrome.35889m/WebKit.34626m; landscape.29269/.28168m. Endpoint areas portrait
 25.098→24.970% /25.106→24.968%; landscape21.230→21.154% /21.230→21.093%,edge0.
  По13trusted pointer events (2downs/2ups/8drag moves+initial move). Все52PNG
  IHDR dimensions совпали с native viewport, записанным в source callback.
  WebKit landscape frames00/04 просмотрены: ракурс меняется, model сохранена.
- Exact final viewer verified4/4 отдельными контекстами, source frames/hashes
  не перекодировались. CI включает motion в portrait/landscape steps, существующие
  artifacts собирают все файлы. Runtime/HTML+0bytes:123024/closure165375bytes;
  QA +9664bytes(9.664КБ): module8712 +browserdelta952. Protected files не менялись.
- Shared guard PR225 получил recipe про real input/native clock/viewport/fixed
  viewer и честную классификацию compositor discrepancy. SHA75817ba9b1d20998330562b9f1adbdf5fdeed0e1; новый Skill CI проверить.

Далее: воспроизвести WebKit compositor blank без понижения nonblank gate;
source filterMode/quality ещё не записаны в motion metadata — перед заявлением
filtered/direct glyph continuity добавить это и review обоих paths. Независимое
review, retained/driver memory, stalls и физический телефон остаются открыты.
F8-motion1 — готовый reproducible fixture, не полная приёмка. PR497 draft.


## 13.12.2026 · F8-motion2 · actual GPU quality/path and preserved old gate

- Fresh prompt01bab59/DOSKA7bcdbad/owner9c8964f/raya8f2e25/NEXT checked.
  PLAN GATE: read actual shader filterMode/quality per captured draw, keep old
  browser test byte-identical and run both old+extended; no runtime changes.
  Patch toolbox refraction/laser assets unrelated, not imported.
- Motion observer now reads filterMode/quality through actual getUniform in the
  same source draw as eye/time; requires integer0/1, reports sample counts and
  bothRenderPathsObserved, explicit glyphContinuityGate UNVERIFIED. Offline
  viewer labels path/quality per native frame. No forced scale/filter setters.
- Strict portrait replay: prior env VISIBLE_MASK1/REQUIRE_OBJECT_AREA1/SEED36961/
  GLYPH_DETAILS1/ROTATE1/GPU_TIMING1/MOTION1/RESIZE_PROFILE0, both engines,
  VIEWPORT390x844, SCREENSHOTS../f8-motion-paths. Playwright absolute path:
  ../skills-c06/meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/
  node_modules/playwright-core; Chromium1248 chrome-win64/chrome.exe.
  Eight real phrase scenes +2 rotations/errors[]; 13 motion frames per engine.
  Chromium filtered13/direct0, WebKit filtered0/direct13; quality0 all26.
  Hooks restored. Both paths observed across engines, neither single run covers
  both paths. Native frame04 viewed both: visible actual cathedral/materials.
  This is own observation, not independent continuity or physical-phone PASS.
- Previous head047c6cb KONTUR49046513891/49046457959 and telefon49046458002
  success; Forge49046458061 in_progress when read. STOROZHA49046457957 actual
  job150864927290 rejects removed lines from existing browser.test.cjs.
  Restored that original file BYTE-FOR-BYTE to origin/main; preserved all expanded
  tests in browser-extended.test.cjs, CI executes original gate AND extended
  portrait/landscape. No protection/check thresholds changed or bypassed.
- QA motion delta652bytes(.652KB); added extended harness20036bytes(20.036KB).
  Duplication intentionally preserves the immutable original test. Runtime +0,
  HTML123024/closure165375bytes unchanged. STOROZHA self-tests PASS; original
  test diff vs main empty. Protected reference and accepted games unchanged.

Next: confirm new SHA CI old+extended gates; investigate prior WebKit compositor
blank with a reproducible diagnostic, without lowering colors>=8. Path transitions,
quality1 motion, glyph continuity, independent review, retained/driver memory and
physical phone remain open. Use browser-extended.test.cjs for strict F8 commands;
original browser.test.cjs stays immutable and runs separately in CI. PR497 draft.

- Preserved original command: FORGE_PLAYWRIGHT/CHROMIUM_PATH as above,
  FORGE_SCREENSHOTS=../f8-original-preserved node ascii-forge/voxel/browser.test.cjs:
  Chromium+WebKit8scenes PASS/errors[], exit0. Local referenceGate over full staged
  PR diff returns[], STOROZHA verify PASS. SHA256 reference unchanged a1ee05d7e6af9493
  bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f. Net QA delta8230bytes(8.230KB)
  after restored original+separate extended+motion metadata; runtime0.


## 13.12.2026 · F8-presentation1 · compositor/GPU mismatch reproduction

- Fresh prompt01bab59/DOSKA7bcdbad/owner9c8964f/raya8f2e25/NEXT0ca2f9
  checked. PLAN GATE: bounded paired diagnostics preserving failures, plus real
  reproduction and stricter acceptance for every observed sample. Patch search
  new-browser-game unrelated, not imported. Runtime and renderer unchanged.
- presentation-trace.cjs stores original primary native/page SHA256+color counts
  BEFORE follow-ups; two bounded page→completed native→page sequences, each with
  PNG/hash/color counts and before/after readonly canvas CSS/rect, viewport/DPR,
  visualViewport, visibility/focus/center hit stack, GL context attributes/lost/
  default framebuffer/dimensions and creation state. Sequential observations,
  NOT atomic pixel parity or causal proof. No extra renderer/pass/clock/input.
  Diagnostic failure still persists initial failure JSON and rethrows.
- trace enabled by FORGE_PRESENTATION_TRACE=1, automatically on primary blank
  even without flag. Original colors>=8 asserts untouched. Additional assertion
  rejects ANY follow-up before/native/after<8; a successful retry cannot clear
  primary fail. browser-extended.test.cjs +7lines/0removed; original test remains
  byte-identical main. CI portrait/landscape collects traces/artifacts even FAIL.
- presentation unit2/2PASS: exact color-count boundaries/invalid values;
  primary failure stays rejected after successful follow-ups, diagnostic error
  keeps original failure on disk. Unit bytes deliberately fake, not game evidence.
  Combined heap/resource/presentation7/7PASS. No old tests/checkers weakened.
- Strict scene command: previous VISIBLE_MASK1/REQUIRE_OBJECT_AREA1/SEED36961/
  GLYPH_DETAILS1/ROTATE1/GPU_TIMING1/MOTION1/RESIZE_PROFILE0 plus PRESENTATION_TRACE1,
  BROWSERSchromium,webkit node ascii-forge/voxel/browser-extended.test.cjs.
  Absolute playwright-core path: ../skills-c06/meta-assets/projects/real-ascii-converter/
  skills/real-ascii-converter/node_modules/playwright-core; Chromium1248 chrome-win64.
  VIEWPORT844x390 SCREENSHOTS../f8-presentation-landscape then390x844
  ../f8-presentation-portrait. These runs preceded the extra follow-up assertion;
  original primary assertions remained active throughout.
- Landscape Chromium4real scenes+motion+rotation PASS. WebKit scene0 reproduced
  primary page3colors/native146: original assertion FAIL/exit1 after trace saved.
  First follow-up page3/native112/after121; next121/112/122. Blank primary and
  first before hashes identical bf2cee54e7583c37fe19fa2d514579fbe1a2580574da839d18c21035940d58c8.
  Not solved by successful later frames and not called a combined PASS.
- WebKit metadata at failure: visible/focused, canvas opacity1/displayblock/
  visibilityvisible/no transform, full844x390 CSS rect, framebuffer556x257,
  DPR1/visual scale1, viewport556x257, contextLostfalse/defaultFBOtrue, canvas
  topmost center element, capture hook absent; model/camera target/dist stable.
  preserveDrawingBufferfalse from original context. This rules out those observed
  CSS/context-loss states at sample points; does NOT establish compositor cause.
  Blank before and visible after PNG inspected; actual cathedral returns.
- Portrait first run8primary scenes+2rotations+motion exit0, but follow-up trace
  exposed another WebKit scene1 blank before1/native180/after262. Therefore it
  is NOT an all-observed-frame PASS. Added strict follow-up assertion afterward.
  Evaluated exact new assertion against actual stored JSON: WebKit scene1 REJECT,
  Chromium scene1 PASS. OSHIBKI51 records repaired QA acceptance gap, not root fix.
- Final actual replay of stronger harness: same flags BROWSERSwebkit,
  VIEWPORT390x844 SCREENSHOTS../f8-presentation-strict-webkit =>4scenes+motion+
  rotation PASS/errors[], all observed frames nonblank. This isolated success
  does NOT fix/erase earlier failures. Chromium actual traces from both viewports
  all nonblank; no claim of re-running the final harness on Chromium afterward.
- New QA6577bytes(6.577KB): module3764+unit2147+harnessdelta666. Runtime+0bytes,
  HTML123024/closure165375bytes unchanged; reference SHA256
  a1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f unchanged.
  No180s repetition or physical-phone/FPS claim. Protected accepted games untouched.
- Shared canonical+existing compatibility guard PR225 updated with primary-failure
  preservation and strict follow-up rules, identical blobs55df1e41e094f28b2c23dc8f4781077d1d2af197;
  head59555483c863fe8eb7b0dee609b5976848f6e4d8. New Skill49048658689 in_progress;
  prior75817ba Skill49046240288 success. No new skill/copy/manual catalog.
- Previous F8 a776aa3 reference49047406428/49047390544 and KONTUR49047406371/
  49047390701 success; Forge49047390550 still in_progress at read, then original
  voxel gate in_progress. Fresh new SHA needs its own checks; PR497 stays draft.

Next: isolate WebKit snapshot/actual presentation timing with source-frame evidence
and no preserveDrawingBuffer workaround or lowered nonblank threshold. Reproduced
blank still blocks full F8 acceptance. Continue path/quality1 motion/glyph review,
retained/driver memory, independent review and physical phone when available.
Use browser-extended.test.cjs for strict flags; original browser.test.cjs unchanged.


## 13.12.2026 · F8-presentation2 · source draw/clock at blank snapshot

- Fresh prompt01bab59/DOSKA7bcdbad/owner9c8964f/raya8f2e25/NEXT5ea6e6
  checked. PLAN GATE: correlate actual source submissions/time/viewport with
  screenshot boundaries, including same-callback native metadata, PASS as
  diagnostic fixture; compositor defect explicitly still open. Patch ep2craft
  unrelated, not imported. No runtime/accepted/reference changes.
- source-draw-probe.cjs wraps actual gl.drawArrays only during diagnostic scope,
  forwards native result, identifies source cells/brickMask/t/filterMode/quality
  program and reads actual uniforms/viewport. Records monotonic volumeDrawSerial,
  hostShaderTime and observed performance.now. These are submitted draws and
  game time, NOT presented FPS or GPU elapsed duration. No render/RAF created.
- Probe installed after existing performance sample/mask/clean-screen checks,
  before native capture when PRESENTATION_TRACE1. completedFrame records lastNative
  metadata in the SAME original callback as PNG; later source draws cannot
  overwrite that sample. presentationState exposes both latest source and native
  samples, adds a boundary immediately after the first page screenshot. Source
  advancement therefore no longer inferred from a late unrelated snapshot.
- trace owns cleanup in finally, including initial JSON write/follow-up errors;
  restores original gl.drawArrays function+own descriptor, clears program handles
  and own window property. sourceDrawProbeRestored only set after success.
  Auto diagnostic on primary blank installs scope even without flag; primary
  source sample can then be null because initial capture preceded installation.
- Source unit2/2PASS: actual installer executed in VM with explicit unit GL stubs;
  native call args/result forwarded, real-uniform-read route, capture retains
  earlier serial/time after later source draw, non-source draws ignored, inherited
  descriptor restored, foreign ownership rejected. Unit stubs are not GPU proof.
  Combined heap/resource/presentation/source9/9PASS; original tests untouched.
- Strict replay flags unchanged: VISIBLE_MASK1/REQUIRE_OBJECT_AREA1/SEED36961/
  GLYPH_DETAILS1/ROTATE1/GPU_TIMING1/MOTION1/RESIZE_PROFILE0/PRESENTATION_TRACE1,
  BROWSERSchromium,webkit node ascii-forge/voxel/browser-extended.test.cjs.
  Absolute playwright-core ../skills-c06/meta-assets/projects/real-ascii-converter/
  skills/real-ascii-converter/node_modules/playwright-core; Chromium1248 chrome-win64.
  VIEWPORT844x390 SCREENSHOTS../f8-source-presentation-landscape then390x844
  ../f8-source-presentation-portrait. Landscape ran before the additional metadata
  read immediately after first screenshot; final portrait includes that boundary.
- Landscape8scenes+2rotations+motion both engines PASS/errors[],8JSON source
  probes restored, all48follow-up PNG nonblank. Source snapshots32checked:
  lastDraw serial>=lastNative serial>0 and finite actual shader time. This clean
  instrumented replay does not erase the previous blank.
- Final portrait Chromium4scenes+rotation+motion PASS. WebKit scene0 passes;
  scene1 dragon has nonblank primary247native/281page, but first follow-up page1/
  native181/after252. Strict existing follow-up assertion FAIL/exit1, all data
  persisted and probe restored. This is NOT combined portrait PASS. Six JSON,
  36source snapshots validated, one blank follow-up; no retries accepted.
- Crucial failed interval (WebKit scene1 record0): before page screenshot source
  serial14, shaderTime17.1049995, framebuffer295x639, quality1/filter1, observed
 27466ms. Immediately after blank screenshot: serial16/time17.2150002,
  framebuffer257x556, quality0/filter1, observed27591ms. CPU state boundaries
 27472→27600ms. Source draws/time advanced while buffer resized during capture.
  Later native serial19/time17.251, native181colors; after page252colors.
  Context lostfalse/defaultFBOtrue, visible/focused, CSSopacity1/full rect390x843.984,
  no transform. Blank SHA256af1731de3aeff8720b707a273aa5cfe1096f8e6ac21cd7fd42ddf3290759bd85.
  Exact blank and later normal PNG inspected. Resize correlation is OBSERVED,
  not yet causal proof or a fix. Instrumentation itself changes timing.
- Existing >=8 primary AND follow-up assertions unchanged. No forced clock,
  frozen scale, preserveDrawingBuffer workaround, fallback or extra success retry.
  New source unit in CI, trace artifacts already collected on FAIL.
- QA net4523bytes(4.523KB), runtime+0bytes: HTML123024/closure165375 unchanged.
  Do not interpret observed source serial as physical-phone performance. No180s
  repetition without runtime change. Original browser.test.cjs remains main bytes;
  expanded harness3lines added/0removed; reference/accepted distributions untouched.
- Shared existing guard PR225 updated with source/native timing boundaries and
  timing perturbation caveat; canonical+compat identical blob3b3d0110177d70d89538109c0fab939d14aa6937,
  headed30b630086e5e83223ff35135771aff1a5f637c, new CI pending. No new skill/copy.
  Previous F8e75f627 KONTUR49048876640/49048850855 and reference49048876581/
  49048850858 success; Forge49048850844 in_progress when read. Fresh SHA CI needed.

Next: controlled adaptive-resize presentation experiment with an unchanged-buffer
control; inspect resize() path and output publication timing. Root cause not yet
proven: do NOT stop adaptation or accept successful retries to hide blank. Preserve
source-counter/capture data, original thresholds and code hashes. Full F8 acceptance
still blocked by reproduced WebKit blank, plus independent/physical phone and
remaining motion/memory gates. PR497 draft, continue exact strict commands above.


## 13.12.2026 · F8-presentation3 · upstream Windows WebKit fix verified

CURRENT: the local blank-canvas blocker is resolved by the browser bundle update,
not a game renderer change. Earlier «unknown resize cause» next steps above are
superseded. Keep full F8 acceptance open for motion/glyph/independent/phone gates.

- Fresh prompt01bab59/DOSKA7bcdbad/raya8f2e25 checked at start AND before commit;
  owner9c8964f unchanged. Own remotea86a6dc verified. PLAN GATE: controlled resize
  baseline/treatment +matching fixed browser bundle +strict game regression, PASS.
  Patch resize-corner-handle unrelated, not imported. No game asset/deploy/Blender.
- New resize-presentation.cjs waits for actual initial object and source render
  callbacks (callback.name render), then6control+6real viewport-rotation screenshots.
  No finish/readPixels/toDataURL before screenshots. Checks readonly model fields,
  every screenshot>=8colors, all hooks/descriptors restored and finishCalls=0;
  records client/browser/platform and original callback timing. Explicit CLI
  --resize-presentation-only is a bounded diagnostic/regression, not full game
  acceptance and not a retry that clears any prior failure. Normal gates remain.
- Old local SDK was ACTUALLY playwright-core1.58.2/WebKit2248 (package verified),
  not the CI pin. CI1.62.1 ships WebKit2336 per official browsers.json. Do not mix
  those versions in reports. Prior local Chrome override1248 was also independent.
- Same-source baseline repeated in ../f8-resize-baseline, -baseline-source,
  -baseline-timing and -final: first control nonblank, all6resize+5latercontrol
  screenshots blank, each run FAIL11of12. Source callbacks continue. Final old
  combined: Chromium12/12 PASS, WebKit11blank FAIL; source finishCalls0.
- Tested candidate queued browser resize into original frame, avoided redundant
  canvas dimension writes and called finish once after new-size render. Candidate
  HTML123273bytes, finish7calls/0ms measured, STILL11of12blank. Rejected entirely:
  build.py/index.html restored EXACT HEAD bytes; no production finish/queue change.
  Intermediate treatment only in ../f8-resize-rejected-fence; do not repeat it as
  a solution. Baseline callback p95~60ms/candidate87ms not physical presented FPS.
- Found matching confirmed upstream defect:
  https://github.com/microsoft/playwright/issues/42885
  https://github.com/WebKit/WebKit/pull/75957 (merged06Oct2026)
  https://github.com/microsoft/playwright/pull/43085 (merged20Oct2026)
  Windows non-composited WebGL display readiness after buffer reshape was fixed
  in WebKit build2371. That explains why waiting for GPU commands did not fix it.
  Use vendor fix, not context loss/restore, stopped adaptation or preserve buffer.
- Isolated install (shared C06 deps untouched): ../f8-browser-upgrade/node_modules/
  playwright1.66.0; browsers ../f8-browser-upgrade/browsers: Chromium1259
 160.0.8195.19, WebKit2405/27.2. npm latest and official release verified1.66.0.
  Initial new headless-shell trial slow, stopped and not PASS; own leftover shell
  process check found none. Full Chrome1259 used, matching prior full-browser
  launch method. CI exports both CHROMIUM_PATH and legacy FORGE_CHROMIUM from
  installed chromium.executablePath() so its launch method matches validation.
- Final resize command: FORGE_PLAYWRIGHT=<absolute ../f8-browser-upgrade/node_modules/playwright>,
  PLAYWRIGHT_BROWSERS_PATH=<absolute ../f8-browser-upgrade/browsers>,
  CHROMIUM_PATH=<absolute browsers/chromium-1259/chrome-win64/chrome.exe>,
  FORGE_INITIAL_SEED36961/BROWSERSchromium,webkit/VIEWPORT390x844,
  SCREENSHOTS../f8-resize-166-final-strict node ascii-forge/voxel/browser-extended.test.cjs
  --resize-presentation-only =>both engines12/12 nonblank, finish0, hooks restored,
  exit0. Earlier same fixed-bundle run ../f8-resize-playwright166-full also24/24 PASS.
  Exact new WebKit page screenshot after first rotation viewed: actual world visible.
- CI pin1.62.1→1.66.0; new regression/artifacts on Linux and dedicated short
  windows-webkit-resize job (WebKit only) in SAME existing workflow, no schedule
  or automation role changed. check-playwright.mjs resolves actual client/core
  dependency, requires equal package versions and WebKit>=2371. Unit2/2PASS;
  actual old C06 package rejected, actual1.66/core1.66/rev2405 accepted. This keeps
  rollback to broken Windows build from hiding behind a green Linux-only run.
  OSHIBKI53 records permanent trap/upstream links; no guard/threshold weakened.
- Final combined heap/resource/presentation/source/version units11/11PASS.
  filter-pool GPU test on new stack:24frames/engine exact RGBA, mandatory broken
  MRT negative control,8/5→7/4 and196608→172032bytes PASS BOTH. Diagnostic pattern,
  not a game frame. Game shader kernels/runtime unchanged.
- Full strict replay flags: VISIBLE_MASK1/REQUIRE_OBJECT_AREA1/SEED36961/
  GLYPH_DETAILS1/ROTATE1/GPU_TIMING1/MOTION1/PRESENTATION_TRACE1; new SDK paths above.
  Portrait VIEWPORT390x844 RESIZE_PROFILE1 outputs../f8-playwright166-portrait;
  then landscape844x390 PROFILE0 outputs../f8-playwright166-landscape. Both
  Chromium+WebKit PASS:16real scenes+4rotations+52native motion frames, all native/
  primary/follow-up page nonblank, errors[], area>=15%/edge0. Total96follow-up PNG.
  Min areas portrait.1513209/.1513378, landscape.1561319/.1561249 (Chrome/WebKit).
  Max56draws/149483triangles, existing transfer budgets enforced. Warm p95max74.1/
 49ms, cold112.8/71ms; not overall physical-phone/FPS acceptance.
- New180s profiles: Chromium180291.4ms six rotations,63textures+36FBO created/
  deleted, live14/4; WebKit180233.2ms,28+16 created/deleted, live14/4. All other
  live resource classes stable, hooks restored. Batch counts depend on adaptive
  filter history, not a memory saving percentage. Chromium heap native OBSERVED,
  WebKit UNAVAILABLE; retained leaks/driver VRAM/physical phone not claimed.
- Unchanged original voxel/browser.test.cjs: new SDK both engines8scenes PASS.
  Original core browser.test.cjs initially stopped on missing standalone.html404:
  fixed local precondition with node ascii-forge/build-offline.mjs, then full
  rerun normal+standalone BOTH engines PASS,30effect cases+20s touch per engine,
  OMIT_MASK1. NODE_PATH=<absolute ../f8-browser-upgrade/node_modules> and
  FORGE_CHROMIUM=CHROMIUM_PATH needed by this older harness; output
  ../f8-166-original-forge-built. check-phrase-artifacts command PASS same30cases.
  Generated legacy standalone1388699bytes ignored/uncommitted, not a new game.
- QA code net7862bytes(7.862KB), runtime+0. HTML123024/closure165375 unchanged.
  Exact HTML SHA2567dc58861cd7b2b6e3316fbe56fe8d7340f25b8a313230583f298440e498965f5,
  build.py10901bytes/be97a2d634c76a128d46430eb244d589a9078791f7594616244bdf429f9f1449.
  Original core/voxel tests identical to main; reference SHAa1ee05d7e6af9493bf19853
  f92201eb10c9511c2aa2ea4cc2b477a8887efa24f unchanged; accepted games untouched.
- Shared guard PR225 canonical+existing compat identical blobe66a8738b68402e979b674bc7f6b4c30cdcbfa08,
  heade014cba1e41ca5b9796cb4b37b29fa6f57c02ee2; Skill package check49052561292
  SUCCESS. Fresh F8 Linux+Windows CI for new SHA still needed; PR497 draft.

NEXT: inspect new Linux/Windows CI and preserve strict resize gate. Do not rerun
old failed GPU-finish treatment or claim Windows blank remains unexplained.
Continue actual moving-glyph/quality1+filtered/direct coverage, retained/driver
memory/performance stalls, independent review and physical phone. Existing fixed
SDK may be reused by F10's own next run, but its original host context-loss issue
must be tested separately, not assumed fixed. No full F8 merge/publication yet.


## 13.12.2026 · F8-presentation3b · KONTUR CLI policy correction

- c4be2a44f8aa7c4c0c087e8d446f72962f9a8da7 pushed. Windows actual regression
  job150893193401 in Forge49055124347 SUCCESS. Linux full job still in_progress
  at inspection. [Windows job](https://github.com/mpaykin1/meta6-lab/actions/runs/49055124347/job/150893193401).
- KONTUR49055226096/49055124238 rejected check-playwright.mjs line13 (K4.1):
  process.argv filename self-entry condition. Root policy/core checker untouched.
  Split shared pure version policy into playwright-version.mjs; CLI now executes
  unconditionally. Unit imports the same pure function, with all assertions intact.
  No hidden detection/obfuscation/CI exemption. Units2/2PASS; actual fixed bundle
  CLI accepted, actual old bundle rejected; renderer/browser test code unchanged.
- Added permanent scripts/ascii-forge/mutate-playwright-version.mjs: baseline
  check-playwright.test.mjs PASS, old-build-accepted/mixed-client-accepted/
  invalid-manifest-accepted all3 killed by semantic AssertionErrors, not syntax/
  import failures. Isolated temp modules only, cleanup absolute parent/prefix
  verified. OSHIBKI53 now names this concrete trap; KONTUR discovers it normally.
- Exact current PR title/body +full staged diff checked through unchanged
  scripts/kontur/guard.mjs checkDiff =>[]. Reference guard before commit remains
  required. No expensive GPU/resource replays repeated for this CLI-only correction:
  all c4be2a4 browser evidence above is unchanged; fresh new SHA CI still needed.
- Total QA code delta since a86a6dc now9983bytes(9.983KB), runtime0bytes;
  HTML123024/closure165375 and accepted/reference hashes remain unchanged.

Next: inspect new SHA KONTUR +Windows regression +Linux full job; do not relax
checks. Then remaining glyph quality/path motion, retained/driver memory,
independent/physical phone gates. Old Windows screenshot blocker is fixed by
matched1.66/2405 bundle, not a game change. PR497 remains draft.

## 13.12.2026 · F8-motion3 · paired sampled-frame visibility

- Continued own head5447ffbd1e32d0e1b6dc4a0d4ce85dd5ba32ddfc; remote head checked
  before commit. Fresh prompt/DOSKA/owner/ray/NEXT read; priorities unchanged.
  Patch toolbox search for WebGL mask regression returned unrelated UI props;
  no import/deploy/Blender. Existing shared skill and PLAN GATE continued.
- Each of13 actual trusted mouse-motion samples now captures GPU ownership mask
  and native PNG inside the SAME executing original callback. Active callback
  flag prevents a pending unrelated callback from supplying the mask. Compare
  exact dimensions, viewport, eye/fw/rt/up/lens/t/filterMode/quality; enforce area
  >=.15 and edge0 per selected frame, not just start/end. Same Atlas depth and
  source trace remain. Raw native/mask/pair JSON persist BEFORE assertions; each
  passing pair also saves native glyph crop x3. Hooks/resources restored.
- Camera observer uses shared motionUniforms and explicitly excludes qaObjectIDs
  diagnostic programs even when common uniforms remain linked. Clears cache on
  cleanup. No game clock, adaptation, production renderer or input mutation.
- Units: node --test ascii-forge/voxel/motion-uniforms.test.mjs
  ascii-forge/voxel/motion-replay.test.cjs =>2/2 PASS. Stale each camera/time/
  quality/path/viewport field, native width mismatch, area.149 and clipped mask
  rejected; ID program rejected even with retained common uniforms. Unit PNG
  is only a fake protocol header, explicitly not image/game evidence. CI includes
  both tests. Syntax/diff checks PASS; original browser test files unchanged.
- Replay exact prior strict flags on isolated Playwright1.66.0/Chromium1259/
  WebKit2405, full Chrome executable: FORGE_MOTION1/RESIZE_PROFILE0/VISIBLE_MASK1/
  REQUIRE_OBJECT_AREA1/INITIAL_SEED36961/GLYPH_DETAILS1/ROTATE1/GPU_TIMING1/
  PRESENTATION_TRACE1/BROWSERSchromium,webkit. Command node
  ascii-forge/voxel/browser-extended.test.cjs. VIEWPORT844x390 outputs
  ../f8-motion-paired-landscape; VIEWPORT390x844 outputs
  ../f8-motion-paired-portrait-final (final process exit0). All4 final reports
  errors[],16phrase scenes+4rotations,52paired motion samples PASS; each has
  native/mask/pair JSON/glyph3. Final portrait launch first hit sandbox EPERM
  before browser creation, then authorized browser run succeeded; no gate retry.
- Minimum sampled areas landscape Chrome.1996385257/WebKit.1994696125;
  portrait.2407182190/.2406928820. Edge0 all52, exact source fields match.
  Portrait Chrome filtered6/direct7, WebKit direct13; landscape direct13 each.
  Quality0 all52; quality1 NOT covered. Landscape WebKit sample06 glyph crop
  inspected: real creation present. This does NOT certify continuous moving
  glyph quality or every intervening frame. Diagnostic GPU draws/readbacks change
  timing and happen outside performance window, so no new FPS/180s claim.
- QA delta4510bytes(4.510KB), game runtime delta0. HTML123024bytes(123.024KB),
  closure165375bytes(165.375KB); HTMLsha7dc58861cd7b2b6e3316fbe56fe8d7340f25b8a313230583f298440e498965f5.
  Protected reference SHAa1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f
  unchanged; accepted games untouched. Full staged KONTUR+reference checks[]
  before commit, existing policy untouched.
- Shared existing guard PR225 canonical+compat updated identically, blob
  33053b6be695b71067e1dbc4a935989211f31b63, head
  30fef776c93d510537d3caf59541a45e4dd30077. No new skill/catalog copy; CI pending.
- Previous head544 KONTUR49055881863/49055959310/49056146276 SUCCESS;
  Forge49055881809 CANCELLED, not a full CI pass. Fresh new SHA CI required.

NEXT: inspect fresh own SHA Linux+Windows CI and fix confirmed failures without
relaxing gates. Continue observed quality1/filtered-path paired motion plus visual
glyph continuity review; do not force clock/scale or claim current direct-only
WebKit covers it. Retained/driver memory, frame stalls, independent review and
physical phone remain open. F10 own original-host context-loss gate must be tested
with fixed SDK separately. No full F8 merge/publication yet; PR497 stays draft.

## 13.12.2026 · F8-touch1 · trusted Chromium touch replay

- Continued owna6d0f933dad93f5a44d5c853425eda7473923fb3; remote head checked.
  Fresh prompt/DOSKA/owner/ray/NEXT read. Patch touch-testing search returned
  unrelated diorama system, no import/deploy/Blender. Existing shared guard and
  PLAN GATE continued. Production/accepted/reference code unchanged.
- chromiumTouchInput uses browser CDP Input.dispatchTouchEvent, not DOM
  dispatchEvent. Two actual touch contacts with move/end; owned session cancels
  any active contact then detaches in finally. Same recordForgeMotion owns
  original handler/camera/native+mask pairing tests for mouse and touch. Require
  every event isTrusted AND correct pointerType,2down+2up,>=8pressed moves,
  actual GPU camera/time advancement, unchanged model and all13mask samples.
- FORGE_TOUCH_MOTION1 adds Chromium touch AFTER existing mouse replay, unique
  chromium-touch artifacts. WebKit explicitly saves UNVERIFIED/unsupported CDP
  transport, never substituted by mouse/synthetic touch. Physical phone and
  continuous glyph quality remain UNVERIFIED. Final main report includes touch
  result+transportReleased after successful detach. Viewer labels actual input.
  Same CI portrait/landscape jobs enable touch; no schedule/role changed.
- Motion units3/3PASS: previous stale mask/camera gates retained; new negative
  cases reject synthetic events, mouse substitution and tap-only input. Unit
  event arrays explicitly not browser/physical-device evidence. CJS syntax and
  full staged KONTUR checked; policy/thresholds untouched.
- Strict replay uses matching1.66.0/Chromium1259/WebKit2405/full Chrome paths
  already recorded above. Flags MOTION1/TOUCH_MOTION1/RESIZE_PROFILE0/VISIBLE_MASK1/
  REQUIRE_OBJECT_AREA1/INITIAL_SEED36961/GLYPH_DETAILS1/ROTATE1/GPU_TIMING1/
  PRESENTATION_TRACE1/BROWSERSchromium,webkit. Command node
  ascii-forge/voxel/browser-extended.test.cjs. VIEWPORT390x844 output
  ../f8-touch-portrait =>exit0,both engines errors[]. Chromium touch13samples,
  minarea.2405830884,edge0,camera displacement.4004734m,12trusted touch events,
  actual source fields match; direct13/quality0. Portrait ran before final viewer
  label/main-report addition and validator extraction; same input/gates passed.
- Final code landscape VIEWPORT844x390 output../f8-touch-landscape: Chromium
  touch13samples,minarea.1993091450,edge0,displacement.31880184m,12trusted touch
  events,direct13/quality0,all native/camera/mask/glyph pairs PASS. Main report
  confirms transportReleasedtrue/errors[]. Actual portrait glyph04 viewed.
  Final combined process exit0,WebKit errors[] and touch explicitly UNVERIFIED;
  all16scenes+4rotations+52mouse/26touch paired samples across two runs PASS.
  Quality1/filtered touch remains
  uncovered; no claim this diagnostic sequence measures FPS/all intervening frames.
- Git checkout changed local index.html to CRLF after switching F10/F8:
  actual served123793bytes/SHA256ec8bb1d4bd98f812121bdda539a4523ed122dd9674b70369b9c5effe6a796424.
  Verified actual.replace(CRLF,LF) equals exact HEAD blob123024bytes/SHA256
 7dc58861cd7b2b6e3316fbe56fe8d7340f25b8a313230583f298440e498965f5. No Git
  runtime diff; do NOT describe these local captures as served LF123024bytes.
  Local HTML normalized to exact HEAD bytes after both runs; hash verified, no
  production commit diff. Protected reference SHAa1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f unchanged.
- Staged Git-blob QA delta2950bytes(2.950KB), runtime delta0. Raw working-tree
  delta3543 included checkout line endings and is not added game/code size.
  Shared existing guard PR225 canonical+compat identical blob
 c1ab2d118ca79facbe631c619697e4ba83d39314, head
 b2ec3000d12698993213694afacf52687ce4890a; new check pending, no new skill/catalog.
- Previousa6 KONTUR49072390410/49072387617 SUCCESS; Forge49072387533 Windows
  resize job150948709087 SUCCESS, Linux150948709321 still running when read.
  Fresh own SHA CI required. PR497 remains draft.

NEXT: check fresh Linux/Windows CI; retain explicit WebKit touch UNVERIFIED.
Continue observed quality1/filtered paired motion and visual glyph continuity,
then retained/driver memory, stalls, independent review and physical phone.
No full F8 acceptance/merge/publication. F10 separate baseline context-loss was
reproduced with fixed WebKit2405 on accepted source; do not assume resize fix
resolves it. Continue F10 ownership/depth through its own NEXT when appropriate.

## 13.12.2026 · F8-touch2 · trusted cancellation and recovery

- Continued own602929ffb9644ea347fd451320a3fc2f0271bf21; remote head checked.
  Fresh prompt/DOSKA/owner/ray/NEXT read. Patch cancellation search returned
  unrelated grass system, no import/deploy/Blender. Shared guard/PLAN GATE continued.
- Touch driver exposes actual CDP touchCancel. Existing normal mouse/touch
  replay retained; additional Chromium touch-cancel13sample replay uses
  down→cancel→down→up with same source camera/native+mask/glyph pairing. Every
  event must be trusted touch. Require separately measured recovery-drag camera
  displacement>.01m, not only total displacement before cancel. Main report
  records cancelRecovery and successful transport release. No production code
  or accepted/reference change, no game clock/scale forced.
- validateMotionEvents now checks contact state/terminal order in addition to
  counts, rejects terminal before down, overlap, pressed move after terminal
  and contact left active. Default normal path still requires2up/0cancel;
  cancellation requires1cancel then1up. New unit negatives reject missing/
  unexpected cancellation and impossible ordering with correct event counts.
  Motion units3/3PASS; all3changed CJS syntax checked. Original tests unchanged.
- Same isolated1.66.0/Chrome1259/WebKit2405 paths as above. Strict flags
  MOTION1/TOUCH_MOTION1/RESIZE_PROFILE0/VISIBLE_MASK1/REQUIRE_OBJECT_AREA1/
  INITIAL_SEED36961/GLYPH_DETAILS1/ROTATE1/GPU_TIMING1/PRESENTATION_TRACE1/
  BROWSERSchromium,webkit node ascii-forge/voxel/browser-extended.test.cjs.
  VIEWPORT390x844 output../f8-cancel-portrait =>exit0,both engines errors[].
  Actual terminal types down/cancel/down/up all trusted touch; cancellation
  minarea.2406844363/recovery.29512520m,13paired samples/edge0. Portrait module
  loaded before final contact-state/order validator addition; unit negatives
  cover it and final landscape uses final code. No old success retry clears fail.
- Final code VIEWPORT844x390 output../f8-cancel-landscape: Chromium cancellation
  minarea.1996723084/recovery.23210315m,13paired native/mask/glyph samples PASS,
  actual trusted cancellation and recovery transportReleasedtrue. Final combined
  process exit0,WebKit errors[]/touch UNVERIFIED; across both runs16scenes+
 4rotations+52mouse/26touch/26cancel paired samples PASS. Both cancellation sequences
  direct13/quality0 only; filtered/quality1 not covered. This does not establish
  all hover/multitouch interrupt behavior or physical phone/glyph continuity.
- Local HTML normalized to exact HEAD blob BEFORE runs:123024bytes/SHA256
 7dc58861cd7b2b6e3316fbe56fe8d7340f25b8a313230583f298440e498965f5; no production
  diff. Referencea1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f
  untouched. Staged Git-blob QA delta2155bytes(2.155KB), runtime0bytes; canonical
  HTML123.024KB/closure165.375KB unchanged. No new performance/180s claim.
- Previous602 KONTUR49073590898/49073588613 SUCCESS; Forge49073588583 running
  when read, fresh own SHA needed. PR497 description consolidated around final
  implementation/current limitations. Shared existing canonical+compat guard
  PR225 identical blobba4a663e682d1f8ce14d065530fd6b9a5574a660, head
 f4852df3d5ef6ab37727f2584e8679bb40e41f0c; new check pending, no new skill/catalog.

NEXT: inspect fresh Linux/Windows CI. Continue actual quality1/filtered moving
glyph and visual continuity gates, WebKit trusted touch when transport exists,
retained/driver memory/stalls, independent review and physical phone. Cancellation
recovery is a bounded Chromium protocol test, not all interrupted-input behavior.
No full F8 acceptance/merge/publication. F10 independent original-host context
loss remains unchanged-baseline blocker; continue its own NEXT separately.

## 13.12.2026 · F8-ci1 · parallel browser gates with required aggregate

- Continued ownf34404cbce7992a7e98cbdc82632f6b11d5c7d9b; remote head checked.
  Fresh prompt/DOSKA/owner/ray/NEXT read. Patch screenshot-regression search
  returned unrelated forest system, no import/deploy/Blender. Existing shared
  guard/PLAN GATE continued. This is workflow-only, no game/browser-test change.
- Old Forge49074798572 Linux job150956789480 began06:06:46; strict portrait
  began06:14:15, still running at first read; later advanced to landscape. Its
  single25min job serializes old-game checks,180s profiles for both engines,
  strict scenes/mouse/touch/cancel and both orientations. Windows job150956789243
  SUCCESS. No timeout/failure or speedup claimed from those observations alone.
- Split existing core commands into forge-core and expanded strict cases into
  voxel matrix: portrait390x844/profile1,landscape844x390/profile0. Both use same
 1.66.0 package/version checks, full installed Chromium path, both engines and
  exact strict flags/seed. fail-fast:false collects both orientations. Resource
  duration180000ms/6rotations unchanged; no quality/scale or budgets weakened.
- Required job id forge preserved as final aggregate needs forge-core+voxel+
  windows-webkit-resize,if:always,explicit bash and success for EVERY result.
  Failure/skipped/cancelled cannot yield green forge. Core25min/voxel25min/
  Windows8min bounded as before; aggregate2min. Core+both orientations+Windows
  can run independently on free public Actions. No new schedule or role.
- Six original artifact names preserved, always-upload on both strict cases;
  command/source thresholds unchanged. Triggers,concurrency,permissions exactly
  equal old YAML. Original legacy/core,original voxel and GPU filter negative
  controls retained. No browser/GPU replays repeated for workflow-only edit.
- One-off PyYAML6.0.4 BaseLoader migration verification expanded old/new matrix
  cases from git show f34404c:.github/workflows/ascii-forge.yml vs working YAML:
  every original run command retained (setup duplicates allowed), all7browser
  run+env cases IDENTICAL after normalizing existing defaults/output paths,
  all6artifact names/counts IDENTICAL; exact required-needs/all-success checks,
  fail-fastfalse,no continue-on-error,trigger/concurrency/permission equality PASS.
  YAML parse command: python -c "import yaml,pathlib; d=yaml.load(pathlib.Path('.github/workflows/ascii-forge.yml').read_text(),Loader=yaml.BaseLoader); assert set(d['jobs']['forge']['needs'])=={'forge-core','voxel','windows-webkit-resize'}".
  Review exact move with git diff f34404c -- .github/workflows/ascii-forge.yml.
- Game runtime/code delta0bytes, canonical HTML123024bytes/closure165375bytes
  unchanged. Workflow6466→7710bytes,+1244bytes(1.244KB); no measured wall-time
  gain claimed until actual new CI. Original test files and accepted/reference
  untouched. Full staged policy/reference checks before commit; PR497 draft.
- Shared existing canonical+compat guard PR225 identical blob
 c26fa5c19fa92f446f424e51ddc8e1cbefb18bbe, head
 3ba9453aaf5a872bc4d9e9943f33edd5528d9644; new CI pending,no new skill/catalog.
  Previousf344 KONTUR49074801347/49074798511 SUCCESS. Fresh split workflow must
  actually create both matrix jobs and strict final aggregate, then pass.
- Waited for old sequential run before push; it advanced through landscape to
  final resize and still reported in_progress at last read. Do not describe it
  as passed or timed_out; subsequent push can cancel it under unchanged policy.

NEXT: inspect new jobs and final forge aggregate; confirm all original gates,
both orientations and Windows complete. Do not count forge-core alone as full
PASS. Continue quality1/filtered moving glyph/visual continuity,WebKit trusted
touch,retained/driver memory/stalls,independent review/physical phone. No full
F8 acceptance/merge/publication. Keep F10 independent continuation separate.

## 13.12.2026 · F8-review1 · synchronized real-capture review

- Continued own061f21323e46b44531b257e58da293e11016d94e; remote head checked.
  Fresh prompt/DOSKA/owner/ray/NEXT read. Patch frame-review search returned
  unrelated world system, no import/deploy/Blender. Shared guard/PLAN GATE continued.
- Full previous061f ASCII Forge49077669784 SUCCESS: forge-core150965311829,
  Windows150965312054,landscape150965312061,portrait150965312141 and required
  forge150969261592 ALL SUCCESS. Both matrix gates and aggregate actually ran.
  Recorded job durations core10m01s/landscape9m41s/portrait14m41s/Windows1m31s,
  aggregate5s. No speedup percentage vs cancelled old run. KONTUR49077671847/
 49077669727 SUCCESS. This is not full glyph/phone/independent acceptance.
- Viewer displays native/mask/glyph PNG for SAME selected sample together.
  Native CSS box stays fixed across adaptive framebuffer changes; glyphx3 PNG
  displayed at its intrinsic size with scroll, no fit-to-box/resampling. Preload
  all3files per sample before enabling controls. Caption names actual capture
  source separately from review engine; cross-viewing Chrome touch in WebKit
  does NOT count as WebKit touch input. Full JSON remains alongside images.
- Replace fixed250ms looping slideshow with recorded capturedMs gaps, rejecting
  non-increasing/unknown times; stops at last frame instead of synthetic loop
  jump. These are instrumented SAMPLE intervals, not presented game FPS or a
  continuous movie. Plain text labels carry actual filter/quality. HTML embeds
  only UI-needed fields and escapes '<' in embedded JSON; existing full metadata
  unchanged. New reports also store logical viewport for partial-artifact review.
- New scripts/ascii-forge/verify-motion-viewer.cjs rebuilds only viewer HTML
  from actual capture artifact folders: native SHA256 must match recording,
  paired camera/mask/area checks and trusted input ordering retained, PNG headers
  checked. No replacement game images generated. Old report viewport read from
  parent report when absent; source inputs unchanged.
- Exact command with isolated1.66.0/Chrome1259/WebKit2405/full Chrome paths from
  above: node scripts/ascii-forge/verify-motion-viewer.cjs ../f8-cancel-portrait
  ../f8-cancel-landscape > ../f8-viewer-paired-review-final.log. Exit0,16actual
  viewer contexts in Chromium160.0.8195.19 and WebKit27.2:8recordings(mouse,
  touch,cancel;both orientations) viewed by both engines.104UNIQUE native PNG
  SHA256 verified. Both browsers check correct paired file links, unscaled glyph
  intrinsic dimensions, actual last sample delay, auto-stop at13 and fixed CSS
  size. No claim new game input was executed by this artifact-only command.
- Actual1280x900 Chromium viewer screenshot examined: three actual panels and
  source caption present. Scratch ../f8-viewer-paired-review.png, not a new game.
  Real portrait Chromium cancel viewer HTML22888→5907bytes(-16981): less duplicated
  metadata, PNGs unchanged. This is QA artifact saving, not game/runtime saving.
- Motion units4/4PASS (stale pair,timing,trust/order,source-program checks),
  unknown/reversed/zero time gaps rejected; CJS syntax/diff checks PASS. Old
 13frame requirement, all gameplay/budget/visibility assertions retained. No
  costly game/GPU/180s repetition for artifact-viewer-only code; old full CI above
  covers unchanged game, fresh own SHA CI still needed for new viewer integration.
- Staged Git-blob QA code+6775bytes(6.775KB), runtime0; canonical HTML123024bytes/
  closure165375bytes unchanged, original test/reference/accepted files untouched.
  Shared existing canonical+compat guard PR225 identical blob
 120ca7dc4080dbd4aa248f7f6174b1631103345f, head
 ab27bbe37459647c0af30592469a02552910ddfc; new check pending, no new skill/catalog.

NEXT: inspect new SHA CI without counting artifact viewer replay as gameplay
acceptance; use paired native/mask/glyph view for actual visual moving-glyph
review and observed quality1/filtered coverage. WebKit trusted touch, retained/
driver memory/stalls,independent review and physical phone remain open. New
viewer replay stops at last sample and does not certify intervening frames.
No full F8 acceptance/merge/publication; PR497 draft.

## 13.12.2026 · F8-scissor1 · scalar projection / reusable bounds

- Continued owne8d0f60fad97f4c295c56250f7c198a939ec0ec0; remote head checked.
  Fresh prompt/DOSKA/owner/ray/NEXT read. Patch allocation search returned
  unrelated cutaway system, no import/deploy/Blender. Shared guard/PLAN GATE continued.
- Replaced ONLY per-draw volume-corner projection: scalar min/max, one private
  Int32Array(4), span scalars computed once. Old per-corner p/d/projected arrays,
  map/reduce closures and new rectangle removed from this helper. Explicit4GL
  scissor args instead of array spread. Camera,simulation,input,shader,quality/
  filter/clock behavior unchanged; this is NOT zero allocation of the whole game.
- Preserve EXACT source projection arithmetic order, .1near threshold, floor/
  ceil/clamp and original draw location after update/upload/light bake. Helper
  returnsfalse for outside(cull),null for near-plane(full-viewport fallback),
  same cached rectangle otherwise. Caller distinguishesfalse/null. Private buffer
  consumed synchronously by gl.scissor; not stored as history. Existing full
  Lithium NOTICE preserved in generated HTML; protected reference read only.
- New scissor-bounds.test.mjs executes CPU projection sliced from immutable
  reference SHAa1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f
  as independent oracle vs actual emitted helper.2048camera/viewport cases match
  EXACT integer bounds and all3outcomes;240successive front-camera calls reuse
  one16byte output. Source sub() would create1920vector arrays there, new helper
  makes no such vector calls. This is logical source-allocation evidence, NOT
  measured native retained heap or FPS improvement. Other render allocations remain.
- New scripts/ascii-forge/mutate-scissor-bounds.mjs: baselinePASS; near-threshold
  <instead<= and new output every call BOTH semantically killed by assertions.
  Temp copied reference untouched/full NOTICE retained; cleanup verifies absolute
  workspace parent/prefix. New CI tests+mutants and python3build.py followed by
  git diff --exit-code -- ascii-forge/voxel/index.html prevent stale generated page.
- Commands: python ascii-forge/voxel/build.py; node --test
  ascii-forge/voxel/scissor-bounds.test.mjs; node scripts/ascii-forge/mutate-scissor-bounds.mjs
  =>2/2units,2/2mutants. Adjacent camera-fit/light-parity/history-parity3/3PASS;
  combined projection+motion/source units6/6PASS. Double build exact bytes match.
  Old/new actual primary ray+temporal/atrous/compose+sv shader strings identical,
  JSON bundle SHA2563b2e1d29cb0c50a7bea29617a7990f7821856cdd39bc00daec34b0119978a85c.
- Full strict actual replay: isolated1.66.0/Chrome1259/WebKit2405/full Chrome
  paths above; MOTION1/TOUCH_MOTION1/VISIBLE_MASK1/REQUIRE_OBJECT_AREA1/
  INITIAL_SEED36961/GLYPH_DETAILS1/ROTATE1/GPU_TIMING1/PRESENTATION_TRACE1/
  BROWSERSchromium,webkit node ascii-forge/voxel/browser-extended.test.cjs.
  VIEWPORT390x844/RESIZE_PROFILE1/SCREENSHOTS../f8-scalar-scissor-portrait then
  VIEWPORT844x390/PROFILE0/SCREENSHOTS../f8-scalar-scissor-landscape =>BOTH exit0,
 4reports errors[],16real scenes+4rotations,52mouse/26touch/26cancel paired samples
  and native glyph3/viewers pass. WebKit touch explicitlyUNVERIFIED. Original
  >=15%/edge0,nonblank primary/follow-ups,occupied globals,budgets all retained.
- Portrait actual180315.6754ms Chrome/180232.9975ms WebKit,6rotations each,
  logicalHandleGatePASS,created+deleted56textures/32FBO vs28/16,live14/4 stable.
  Different batch counts are adaptive-history cycles, NOT memory reduction.
  JS retained/driver memory/physical phone remainUNVERIFIED; no forced GC.
- Minimum scene masks portrait.151354684/.151329347 (Chrome/WebKit), landscape
 .156261613/.156124906,edge0. Observed sampled max55draws/149479triangles,
 0geometry-upload/88420texture-upload bytes, budgets pass. Callback p95 maxima
  warm76.5/50ms,cold115.2/71ms: emulator observations, NOT presented phone FPS
  or a causal speed improvement. All motion series currentlydirect/quality0;
  quality1/filtered moving-glyph coverage still open.
- Unchanged original voxel browser.test.cjs command sameSDK/BROWSERSchromium,
  webkit/SCREENSHOTS../f8-scalar-scissor-original =>8scenesPASS,errors[]. Then
  node ascii-forge/voxel/filter-pool.test.cjs =>24frames/engine exactRGBA,
  mandatory broken-MRT negativecontrolPASS,7textures/4FBO retained. Diagnostic
  pattern is not game-frame acceptance. Root legacy runtime unchanged; full CI
  will rerun those existing checks. No old tests/checkers weakened.
- Runtime HTML123024→123353bytes(+329bytes,.329KB), closure165375→165704bytes
 (165.704KB). Exact new HTML SHA2569a82e2ab14157f785fe54b34b69f5ca5a869811dee0e38bc9dc82f0c8aab8531.
  Builder10901→12363bytes(+1462), CPU output payload16bytes once; no GPU resource
  or geometry/texture payload added. Tooling/QA+6861bytes(6.861KB), including
  generator+1462bytes; excludes this NEXT. CPU array evidence is not FPS proof.
  Original test files/reference/accepted distributions unchanged.
- Previouse8 ASCII Forge49079489120 SUCCESS,KONTUR49079492790/49079488954 SUCCESS;
  fresh own runtime SHA CI needed. Shared existing canonical+compat guard PR225
  identical blob034d5d8f10432726ef5f0ea7b45e0080a6aaab8d, head
 2544152c8d940e09962750ac64b57d408c5424b1; CI pending,no new skill/catalog.

NEXT: inspect fresh runtime SHA CI and confirm repro-build/projection mutations
plus all original/core/matrix/Windows gates. Continue moving-glyph visual/
quality1+filtered coverage,WebKit trusted touch,retained/driver memory/stalls,
independent review/physical phone. New helper removes projection temporaries;
it does not prove whole-renderer no-allocation,leak-free memory or phone FPS.
No full F8 acceptance/merge/publication; PR497 draft.
## 13.12.2026 · F8-scissor2 · portable reference pin

- Continued c7590fe561e8b3fc86629e7448c7eab2009b735a; fresh PR head matched.
  Fresh prompt/DOSKA/owner/ray/work NEXT unchanged. Confirmed red KONTUR
  run49083162725: mutation baseline pinned Windows CRLF bytes, Linux uses LF.
- Protected working reference SHA256 a1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f
  is CRLF; canonical Git LF content SHA256
  6d530b30699d823e5659062296b62df5cd449c117841d986ae9c9eebd963c04e.
  Pin canonical newline content in test, never modify protected reference.
  Mutator tests both actual LF/CRLF temporary copies before semantic mutations
  and includes child stdout/stderr if baseline fails. OSHIBKI row56 adds trap.
- node --test ascii-forge/voxel/scissor-bounds.test.mjs =>3/3 PASS;
  node scripts/ascii-forge/mutate-scissor-bounds.mjs =>2/2 mutants killed,
  including successful LF and CRLF fixture baselines. Runtime delta0 KB;
  previous browser evidence still applies, no expensive GPU replay for test-only fix.

NEXT: inspect fresh Linux CI for this portability fix, then continue previous
moving-glyph/quality1/filtered coverage and remaining physical/independent gates.
PR497 stays draft, no merge/publication or full acceptance claimed.

## 13.12.2026 · executor3 · GPU filter regression at portable-test head

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; PR497 head verified
  8f54e1ec53a3975ada088adec5d50b9374cb4b66. KONTUR49099405092 SUCCESS,
  reference49099405042 SUCCESS. Full Forge49099405031 still in_progress,
  not counted as a complete PASS. No concurrent modification of runtime.
- Reproduced actual GPU filter test with isolated Playwright1.66.0:
  FORGE_PLAYWRIGHT absolute ../f8-browser-upgrade/node_modules/playwright;
  PLAYWRIGHT_BROWSERS_PATH absolute ../f8-browser-upgrade/browsers;
  CHROMIUM_PATH absolute ../f8-browser-upgrade/browsers/chromium-1259/chrome-win64/chrome.exe;
  FORGE_BROWSERS=chromium,webkit node ascii-forge/voxel/filter-pool.test.cjs.
  Exit0,24frames per engine exactRGBA, mandatory broken-MRT negative control
  true in both. Baseline8textures/5FBO196608bytes vs candidate7/4 172032bytes
  in this diagnostic fixture only. No driver VRAM/FPS/physical-phone claim.
- This is own reproducible GPU regression, not independent review or gameplay
  acceptance. Runtime/test code delta0 KB, immutable reference unchanged.

NEXT: wait full fresh Forge aggregate; quality1/filtered moving-glyph and native
visual continuity, WebKit trusted touch, retained/driver memory, independent
review and physical phone remain open. PR497 stays draft, no publication.

## 13.12.2026 · F8 contract integration · portable oracle / failed submission

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; continued own18eff2d head.
  Integrated lessons already proven by F8/F10 executable regressions into
  EXISTING canonical+compat ascii-microglyph-guard on skills PR225, no new skill.
  Both expected blob SHAs checked before sequential writes; final identical
  blobe96b0fad45eee909608f50560cf19c5bbb6863ae, branch head
  491522e2ad04622022e90dfe71dc4093246f2337.
- Contract now distinguishes text-content oracle vs immutable raw artifact,
  requires actual LF+CRLF fixture baselines and child diagnostic preservation;
  also requires failed native render to yield no completed frame/PNG/finish,
  exact hook restoration and pre-render counter mutant detection.
- Re-executed node scripts/ascii-forge/mutate-scissor-bounds.mjs =>exit0,
  both fixture encodings baselinePASS and2/2semantic mutants killed. F10's
  separate6d01d81 tested2units/3mutants; no independent/GPU evidence inferred.
  Runtime delta0 KB. Shared skill CI still pending; no acceptance/merge.

NEXT: continue actual quality1/filtered moving-glyph coverage and visual
continuity; fresh full browser aggregate, touch/retained memory/independent/
physical phone gates remain. Existing drafts PR497/225 retained.

## 13.12.2026 · F8 paired source schema

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged, remote4261228 verified.
- Fixed reproducible paired-metadata gap: deep equality alone accepted the
  SAME missing/nonfinite fields on native and mask source records. Validate
  both source schemas before equality: finite3-vectors, finite time/positive
  lens, actual0/1 modes, positive integer viewport. Existing matching/area/
  native PNG dimensions/edge assertions retained. OSHIBKI57 permanent trap.
- node --test ascii-forge/voxel/motion-replay.test.cjs =>3/3PASS, including
  deleting each required field from BOTH sides and NaN/Infinity/invalid mode/
  viewport negatives. Stale mismatch tests now use valid-but-different values,
  preserving separate equality coverage rather than merely schema rejection.
- Real capture artifact replay command isolated1.66.0/Chrome1259/WebKit2405
  env as above: node scripts/ascii-forge/verify-motion-viewer.cjs
  ../f8-cancel-portrait ../f8-cancel-landscape > ../f8-schema-review.log =>exit0.
  Existing104unique native PNG hashes and16viewer contexts pass stricter schema,
  both orientations/engines; no new gameplay input or independent review claim.
  Runtime delta0 KB, protected reference and prior accepted games unchanged.

NEXT: actual quality1/filtered motion coverage and visual continuity, fresh
aggregate CI, trusted WebKit touch/retained driver memory/independent physical
phone remain open. PR497 draft; schema checks do not establish these gates.

## 13.12.2026 · final paired schema actual gameplay replay

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own4b35dbd verified.
  New actual portrait run, not artifact-only: isolated Playwright1.66/Chrome1259/
  WebKit2405, FORGE_VIEWPORT390x844, FORGE_BROWSERSchromium,webkit,
  FORGE_MOTION1/VISIBLE_MASK1/REQUIRE_OBJECT_AREA1/INITIAL_SEED36961/
  GLYPH_DETAILS1/ROTATE1/RESIZE_PROFILE0,
  FORGE_SCREENSHOTS../f8-schema-live-portrait
  node ascii-forge/voxel/browser-extended.test.cjs
  > ../f8-schema-live-portrait.log =>exit0, both engines complete.
- Stricter finite source schemas now exercised with NEW trusted mouse input,
  same-callback native/mask/glyph samples, original scene/visibility/occupied
  globals/budget/rotation checks. No touch/profile flags in this bounded run;
  do not claim fresh touch or180s resource measurement. Runtime delta0 KB.
- Prior KONTUR49101250757 SUCCESS, full Forge49101250855 in_progress when read;
  no complete CI declaration. This is own replay, not independent review.

NEXT: actual quality1/filtered moving glyph and visual continuity, fresh full
aggregate, WebKit trusted touch/retained driver memory/physical independent
phone gates remain. PR497 draft; no full acceptance or publication.

## 13.12.2026 · executor3 · observed filtered motion artifact review

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged. Review NEW actual captures from
  ../f8-schema-live-portrait; not a repeat of old cancel artifacts. Chromium
 13samples: filtered3 (indices0before,1drag-out,2drag-out),direct10,quality0all13.
  WebKit13direct/0filtered,quality0all13. No forced quality/scale or clock.
- Isolated1.66/Chrome1259/WebKit2405 env as prior; command
  node scripts/ascii-forge/verify-motion-viewer.cjs ../f8-schema-live-portrait
  > ../f8-filtered-real-review.log =>exit0,4viewer contexts in both engines,
 26unique actual native SHA verified. Paired native/mask/glyph3, exact source
  schema and recorded sample gaps pass. Artifact review executes no new input.
- Examined actual intrinsic glyph3 crops indices1/2(filtered) and3(direct):
  real roof/stone details and low-contrast surface texture present. Native crop
  sizes differ across adaptive resolution; visual difference cannot be called
  shimmer or a sharpness improvement without world-coordinate/time analysis.
  Sparse3filtered samples do not certify continuous glyph stability, quality1,
  WebKit filtered motion, or physical-phone readability. Those gates stay open.
- Runtime/test code delta0 KB, original images unchanged; own review, not
  independent acceptance. Existing reference/accepted sources untouched.

NEXT: collect actual quality1 and WebKit filtered moving sequences without
forcing game settings, then visual/world-coordinate continuity across adaptive
resolution; preserve actual source path labels and native crops. PR497 draft.

## 13.12.2026 · F8 paired schema semantic mutation guard

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; continued owna430ef2.
  Added scripts/ascii-forge/mutate-motion-pair.mjs to existing forge-core CI.
  Executes unchanged real protocol unit baseline, then isolated copies with
  schema loop removed and source-field equality removed. Both must fail actual
  assertions, not syntax/import errors. Temp cleanup checks resolved parent and
  owned prefix before recursive removal. Runtime/reference files unchanged.
- node scripts/ascii-forge/mutate-motion-pair.mjs =>exit0, baselinePASS,
  missing-schema and missing-pair-equality semantic mutants BOTH killed.
  This permanently traps OSHIBKI57 and also preserves separate valid-but-stale
  equality coverage. No schedule/concurrency/browser budget or threshold changed.
  Runtime delta0 KB; mutation fixtures are protocol units, not GPU/game evidence.

NEXT: actual quality1/WebKit filtered motion and visual/world-coordinate
continuity, full aggregate CI, retained/driver memory and independent physical
phone. Existing26frame artifact review and new live replay remain as above.
PR497 draft, no full acceptance/merge/publication.

## 13.12.2026 · F8 shared paired-schema contract integration

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; remote ownd5959be verified.
  Re-executed node scripts/ascii-forge/mutate-motion-pair.mjs =>exit0, both
  missing-schema/missing-pair-equality mutants killed. No game rerun inferred.
- Integrated confirmed OSHIBKI57 lesson into EXISTING canonical+compat
  ascii-microglyph-guard on skills PR225 with expected blob SHA per write:
  validate BOTH schemas before equality, reject same-missing/nonfinite pairs,
  preserve valid-but-stale comparisons and both semantic mutants. Also actual
  filtered/quality coverage counts and adaptive crop interpretation boundaries.
  No new skill/catalog or runtime change; runtime delta0 KB.
- KONTUR49103089565 SUCCESS; full Forge49103089572 still in_progress when
  read, not complete. Shared contract remains draft, not accepted release.

NEXT: quality1/WebKit filtered actual motion and visual continuity; preserve
current live-capture/source-path counts, finish aggregate browser CI and remaining
retained/driver memory/independent physical phone gates. PR497/225 stay draft.


## 17.12.2026 · executor1 · completed aggregate validation

- Fresh prompt/DOSKA/owner/ray/NEXT read; F-voxel remains merged, mandatory Atlas × Lithium reference unchanged. Own PR497 head verified 9b4569b55affc0a66b433159d59c1cc2a6aa464e.
- Full ASCII Forge https://github.com/mpaykin1/meta6-lab/actions/runs/49103973999 completed SUCCESS on that head; KONTUR49103974023, protected originals49103974017, telefon49103974022 and B1 full-game opening49103974005 also SUCCESS. Earlier startup_failure49103971458 is superseded by successful protected-originals run on same head.
- Reproducible local verification: node --test ascii-forge/voxel/scissor-bounds.test.mjs =>3/3 PASS, immutable LF/CRLF pin, 2048 exact projection cases and reused storage. node scripts/ascii-forge/mutate-motion-pair.mjs =>exit0, missing-schema and missing-pair-equality killed. Initial read-only sandbox EPERM at own temporary-directory creation; rerun with authorized workspace write passed. No game/source/reference change; runtime delta0 KB, HTML123.353 KB, closure165.704 KB.

NEXT: aggregate CI is now confirmed, do not repeat it as an unresolved blocker. Continue actual quality1/WebKit filtered motion without forcing game settings, world-coordinate visual continuity, retained/driver memory and independent physical-phone gates. PR497 remains draft; successful CI does not complete those acceptance gates.

## 17.12.2026 · executor3 · actual WebKit landscape motion

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged. Reproduced actual candidate runtime9b4569b in WebKit27.2/Playwright1.66 revision2405, landscape844x390, no gameplay code edits. Isolated SDK/browser paths from prior commands; FORGE_BROWSERS=webkit FORGE_VIEWPORT=844x390 FORGE_MOTION=1 FORGE_VISIBLE_MASK=1 FORGE_REQUIRE_OBJECT_AREA=1 FORGE_GLYPH_DETAILS=1 FORGE_INITIAL_SEED=36961 FORGE_RESIZE_PROFILE=0 FORGE_SCREENSHOTS=../f8-webkit-landscape-dec17 node ascii-forge/voxel/browser-extended.test.cjs > ../f8-webkit-landscape-dec17.log =>exit0. Real menu scenarios and trusted mouse drag executed, not CI reading or artifact-only replay.
- 13 actual paired native/mask frames; trusted events true/hooks restored true; minimum motion area .19935137326441674, all13edgePixels0. Source path direct13/filtered0; quality0=13/quality1=0. Examined actual webkit-motion-04.glyph3.png: roof texture present; isolated crop does not prove motion continuity or physical readability. No confirmed functional error in this scenario to fix.
- Crucially this run DOES NOT close requested WebKit filtered/quality1 coverage. Original adaptive settings/clock untouched, no forced quality or threshold changes. Runtime delta0 KB, HTML123.353 KB/closure165.704 KB unchanged; protected/reference unchanged. Own regression, not independent review or physical touch.

NEXT: obtain genuine early quality1/WebKit filtered motion coverage without forcing quality, ideally add an earlier capture stage preserving existing full matrix. Current late motion stage follows all scene checks and lands at adaptive direct/quality0 again; avoid repeating the same late full scenario for this missing coverage. Retained/driver memory and independent physical phone remain open, PR497 draft.

## 17.12.2026 · executor1 · natural early filtered/high-quality motion

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own ffcc400 continued after clean fast-forward. Added QA-only FORGE_EARLY_MOTION stage before expensive scene matrix/resource profiling; original late motion, all scene checks and thresholds retained. Waits actual completed nonempty initial entity, never forces time/scale/quality. WebKit early label retains depth24 selection. Existing both-orientation CI enables stage.
- Actual command isolated Playwright1.66/WebKit27.2 revision2405; FORGE_BROWSERS=webkit FORGE_VIEWPORT=390x844 FORGE_EARLY_MOTION=1 FORGE_MOTION=1 FORGE_VISIBLE_MASK=1 FORGE_REQUIRE_OBJECT_AREA=1 FORGE_GLYPH_DETAILS=1 FORGE_INITIAL_SEED=36961 FORGE_RESIZE_PROFILE=0 FORGE_SCREENSHOTS=../f8-early-webkit-dec17 node ascii-forge/voxel/browser-extended.test.cjs > ../f8-early-webkit-dec17.log =>exit0. Full existing matrix and late motion still executed.
- Early13paired actual frames: filtered13/direct0, quality1=13/quality0=0, minimum area .24076664014210733, all edges0, trusted events true, hooks restored true, actual camera displacement .4072223391122446. Finally real WebKit filtered and quality1 coverage WITHOUT forcing game settings. Native glyph3 frame04 examined; does not certify all intervening frames or world-coordinate continuity.
- node --test motion-uniforms.test.mjs motion-replay.test.cjs =>4PASS; mutate-motion-pair.mjs =>both semantic mutants killed; node --check and git diff --check PASS. Runtime delta0 KB, HTML123.353 KB/closure165.704 KB unchanged. Test/workflow additions only, protected/reference untouched. Own regression, not independent review or physical phone.

NEXT: new CI must exercise early stage both engines/orientations; inspect combined early/late path coverage, actual visual/world-coordinate continuity, retained/driver memory and independent physical phone. Keep full matrix and all acceptance thresholds. PR497 draft.

## 17.12.2026 · executor3 · early Chromium landscape real regression

- Fresh prompt/DOSKA/owner/ray/NEXT read; own b39bb03 clean runtime tested. Executed same isolated1.66/Chrome1259/Chromium160 command as preceding entry with FORGE_BROWSERS=chromium FORGE_VIEWPORT=844x390 FORGE_EARLY_MOTION=1 FORGE_MOTION=1 FORGE_VISIBLE_MASK=1 FORGE_REQUIRE_OBJECT_AREA=1 FORGE_GLYPH_DETAILS=1 FORGE_INITIAL_SEED=36961 FORGE_RESIZE_PROFILE=0 FORGE_SCREENSHOTS=../f8-early-chromium-landscape-dec17 node ascii-forge/voxel/browser-extended.test.cjs > ../f8-early-chromium-landscape-dec17.log =>exit0,errors[]. Real menu matrix and trusted drags executed; no confirmed error requiring code repair.
- Early13pairs filtered13/quality1=13, min area .1990668177762774/edge0; ordinary late13pairs direct13/quality0=13. Both trusted/restored true. Natural adaptive transition observed across separate sequences, not a continuously sampled transition or physical phone. Existing full matrix and late checks retained.
- node scripts/ascii-forge/verify-motion-viewer.cjs ../f8-early-webkit-dec17 ../f8-early-chromium-landscape-dec17 > ../f8-early-viewer-dec17.log with matching SDK/browsers =>exit0: both engines review actual early+late recordings with native hash/schema/event/mask and viewer timing checks. Artifact replay supplies no new gameplay/independent acceptance. Runtime delta0 KB; HTML123.353 KB, closure165.704 KB unchanged, protected/reference unchanged.

NEXT: let new aggregate CI finish; missing opposite-orientation early coverage can come from that matrix. Continue visual/world-coordinate continuity and retained/driver memory, independent physical phone gates. Do not repeat successful early Chrome-landscape/WebKit-portrait scenarios without a new change or failure. PR497 draft.

## 17.12.2026 · executor1 · missing early landscape WebKit scenario

- Fresh prompt/DOSKA/owner/ray/NEXT read unchanged; runtime b39bb03, no code edits. Same isolated Playwright1.66/WebKit27.2 revision2405 command with FORGE_BROWSERS=webkit FORGE_VIEWPORT=844x390 FORGE_EARLY_MOTION=1 FORGE_MOTION=1 FORGE_VISIBLE_MASK=1 FORGE_REQUIRE_OBJECT_AREA=1 FORGE_GLYPH_DETAILS=1 FORGE_INITIAL_SEED=36961 FORGE_RESIZE_PROFILE=0 FORGE_SCREENSHOTS=../f8-early-webkit-landscape-dec17 node ascii-forge/voxel/browser-extended.test.cjs > ../f8-early-webkit-landscape-dec17.log =>exit0. Actual full menu matrix and trusted drags, not status polling. No confirmed bug found.
- Early13native/mask pairs filtered13/quality1=13, minimum area .19905476115839985 and all edges0. Along with preceding portrait run, genuine early WebKit high-quality/filtered motion now exercised in BOTH orientations. This says nothing about continuous transition, world-coordinate glyph stability, retained/driver memory or physical iPhone. Runtime delta0 KB; HTML123.353 KB/closure165.704 KB; references and accepted sources untouched.

NEXT: do not repeat early WebKit portrait/landscape or Chrome landscape without change/failure. Early Chrome portrait can be supplied by CI matrix; remaining development should address visual world-coordinate continuity or retained-memory measurement, with physical/independent gates still open. PR497 draft.

## 17.12.2026 · executor1 · final early orientation / post-instrument profile

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged, own e7aedc0 clean. Actual isolated1.66/Chrome1259 Chromium160 portrait390x844 with FORGE_EARLY_MOTION=1/MOTION1/VISIBLE_MASK1/REQUIRE_OBJECT_AREA1/GLYPH_DETAILS1/INITIAL_SEED36961/RESIZE_PROFILE1/SCREENSHOTS../f8-early-chromium-profile-dec17 node ascii-forge/voxel/browser-extended.test.cjs > ../f8-early-chromium-profile-dec17.log =>exit0,errors[]. New early instrumentation ran BEFORE original180s resource profile and full scene matrix, testing compatibility/restoration rather than rerunning unchanged late matrix alone.
- Early13pairs filtered13/quality1=13, min area .2408188854862434/edge0/hooks restored. Late13pairs filtered5/direct8, quality0=13, min area .24078578426404512/edge0/hooks restored. Together saved live runs now cover early filtered/quality1 in BOTH engines and BOTH orientations. No continuous-transition/world-coordinate acceptance inferred.
- Actual180364.2681ms/six resource rotations: logical handles stable14textures/4FBO;42textures+24FBO created AND deleted. All other tracked live handles unchanged. CDP probe closed/session detached. Seven unforced-GC heap observations: min27419.432 KB/max50073.932 KB, final-baseline -19406.012 KB, DOM deltas documents0/nodes-11/listeners-8. Diagnostic allocations included; decrease is NOT retained-leak clearance, causal memory saving or driver-memory measurement. Those gates remain UNVERIFIED.
- Runtime delta0 KB; HTML123.353 KB/closure165.704 KB unchanged; no protected/reference/source changes. Own regression, not independent review or physical phone.

NEXT: early engine/orientation live matrix is now complete; stop repeating it without code changes/failures. Actual development should address world-coordinate glyph continuity or retained/driver memory measurement, or next allowed F10 world-placement step. Aggregate fresh CI still needs confirmation; independent physical phone remains open. PR497 draft.

## 18.12.2026 · executor2 · explicit post-GC heap observation

- Fresh prompt01bab59/DOSKA7bcdbad/owner9c8964/raya8f2e25 unchanged; read current F8 NEXT and fast-forwarded local e7aedc0 to remote5ed1e84 before edits. F10 unchanged. No game/assets/Blender work; QA delta only, published runtime0KB, HTML123.353KB/closure165.704KB.
- Added optional FORGE_RETAINED_HEAP=1: each Chromium snapshot awaits native HeapProfiler.collectGarbage before Performance/DOM counters. Default no-GC path unchanged. Every sample reports forcedGC; summary rejects mixed modes and labels intrusive post-GC measurement. WebKit still UNAVAILABLE without CDP; no fabricated fallback. Session cleanup remains finally-owned.
- Actual final-code Playwright1.66/Chromium160 mobile-emulation390x844: FORGE_RETAINED_HEAP=1 FORGE_RESIZE_PROFILE=1 FORGE_VISIBLE_MASK=1 FORGE_REQUIRE_OBJECT_AREA=1 FORGE_GLYPH_DETAILS=1 FORGE_INITIAL_SEED=36961 FORGE_SCREENSHOTS=../f8-collected-heap-dec18 node ascii-forge/voxel/browser-extended.test.cjs > ../f8-collected-heap-dec18.log =>exit0/errors[]. Existing real16scene+rotations matrix retained; no motion claim from this non-motion run.
- Actual180364.8267ms/sixrotations,7collected samples: used min3259.444KB/max3408.288KB/final-baseline+140.220KB; three decreases; DOMdocuments/nodes/listeners delta0. Diagnostic allocations included; NOT retained-leak acceptance, driver memory or a causal performance comparison against previous unforced samples. Logical live14textures/4FBO stable;56textures/32FBO created/deleted. ProbeClosed/sessionDetached true.
- node --test ascii-forge/voxel/heap-probe.test.cjs 4/4 PASS (default makes noGC; collected order/mode consistency; unavailable/cleanup), resource-probe.test.cjs2/2 PASS; browser script syntax/git diff --check PASS. CI already runs heap units; collection is explicit opt-in to avoid silently changing natural timing measurements.
- PR497 was bot-closed16Dec as abandoned (comment7773148518), not owner rejection. Reopen active draft after this push so fresh head has aggregate CI; title/body refreshed, no merge/publication.

NEXT: review new aggregate CI; no need to repeat successful collected profile without a change/failure. Post-GC +140.220KB is an observation, not a leak verdict: retained object attribution requires separate heap snapshots/root analysis under equivalent phases; driver memory remains unavailable. Continue world-coordinate glyph continuity or F10 placement while independent physical-phone gates stay open.
