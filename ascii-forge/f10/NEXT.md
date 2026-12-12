# F10 · отдельный слой Кузницы в Острове · ascii-codex-1

Начало от main e030c2e9fdfd6eaf0a7641c04384c56fcb51dc2f.
Свежая доска 7bcdbadd: F-voxel main PR494, F10 зависит от F-voxel.
Полная приёмка F8 остаётся открытой и нужна до сдачи интегрированной игры.
F-voxel-cathedral занят отдельной claim/work от 04c5cd1, F8 browser — PR497;
их renderer/parts/browser-файлы не менять одновременно. M-engine не менялся.

## Сохранённый шаг

- Patch toolbox проверен: voxel-destruction — другой движок, не импортировался.
  Переиспользованы реальные build() из voxel/parts.js и Three.js владельца.
- volume.mjs переводит готовые клетки в Data3DTexture R8UI, 8³ brick mask и
  2x coarse. sourceOrigin/anchor сохраняют размещение клетки в мировых координатах.
  Размер кратен8, ограничен maxSize. Никакой второй игровой сцены/рендера нет.
- put отмечает изменённый блок. uploadDirty передаёт синхронному GPU sink один
  переиспользуемый packet:512байт fine +1mask +64coarse, с координатами.
  Полные Texture.version после edit не меняются; это не needsUpdate всего объёма.
  Ошибка sink сохраняет pending для повторения. dispose идемпотентен.
- node --test ascii-forge/f10/volume.test.mjs:3/3 PASS. Настоящие city/dragon/forest,
  каждая исходная клетка/материал и anchor, границы, duplicate/invalid/oversize,
  dirty block/clear/mask/coarse, reuse packet, failed sink retry и dispose.
- node ascii-forge/f10/volume-browser.test.cjs:Chromium и WebKit 390×844 PASS,
  occupied t/P/g/W/H, errors[]. Настоящий THREE.WebGLRenderer.initTexture создал
  3 integer3Dtextures; sourcecity4769клеток, GPU readPixels слоёв, dirtyPackets1,
  cells/mask/coarse readback совпал; dispose удалил GPU handles.
  Локально F10_PLAYWRIGHT использовал имеющийся playwright-core, CHROMIUM_PATH
  chromium-1248; CI использует штатный playwright. Обе команды добавлены в workflow.
- Новый runtime module5935байт (5,935КБ); QA scripts9084байт; игровые HTML+0.
  Принятый Остров0.7.7, прежние страницы и эталон не менялись. Это GPU data test,
  не изображение интегрированной игры, не её FPS/коллизии и не телефонный PASS.
- Строка регистрации предлагается через PR в рабочей ветке: прямой main registry
  update ранее отклонялся auto-review, повторять его обходным способом нельзя.

## Точный следующий шаг

1. Закрепить SHA/HTML принятой ASCII версии Острова0.7.7, прочитать её реальный
   renderer/compositor/camera. Новую интеграцию делать отдельным файлом; подтвердить
   эталон байт в байт до/после, не подключать iframe/отдельный мир вместо слоя.
2. Переиспользовать исходный voxel-ray shader из voxel/index.html с его NOTICE,
   camera matrices и gl_FragDepth в host render/compositor. GPU uploader в browser
   test — диагностический sink с доступом к Three properties, а НЕ готовый host API:
   реализовать правильный production upload между кадрами, восстановление состояния
   host renderer и отсутствие full-volume uploads после первого создания.
3. Подключить реальный ввод фразы и построение/отмену/удаление объектов; решить
   опору/коллизии/разрушение и сохранения без изменения прежней игры/управления.
4. Chromium/WebKit, реальные действия, объект≥15%, glyph×3, draw/tri/buffer/texture
   budgets и новый CI. Выпустить на Patch, когда игра готова, рекомендовать публикацию.

## 12.12.2026 · ascii-codex-2 · публичный host uploader

- Правила/доска прочитаны заново: ASCII_CODEX01bab59, DOSKA7bcdbad,
  VOKSELNYY_LUCHa8f2e25; F10 разрешён после F-voxel. Patch toolbox проверен,
  совместимого готового uploader не найдено, ничего чужого не импортировано.
- PR498 head перед работой b3bfcd48fa57e5a724e9fbd147cca2bb7d97a170.
  Checkout work/meta6-lab-forge оставлен без изменений: у cathedral есть локальный
  index.html, git switch отказал, stash/reset не делались. Для F10 использован
  чистый work/meta6-lab-f8, после fetch переключён на work/ascii-forge/F10.
  F8 ветка8dbae91 уже сохранена и отправлена; её файлы в этом шаге не меняются.
- Новый upload.mjs использует публичные initTexture/copyTextureToTexture3D
  закреплённого Three.js r160; исходник API прочитан в games/twilight-isles/lib.
  renderer.properties не используется в runtime; это остаётся только в QA для
  получения handles при независимом GPU readback. На других версиях host API
  адаптер явно отклоняется, не угадывает сигнатуру.
- Вызывать между host render/composer submissions, без своего RAF/draw/renderer.
  Первично создаёт три GPU textures, затем только fine8³/mask1³/coarse4³.
  Ничего не делает с Texture.needsUpdate после редактирования. Reused descriptors,
  Box3/Vector3 и packet, без новых массивов на каждый flush; source descriptors
  не имеют GPU allocations. Caller сохраняет ownership volume/textures.
- Сохраняет и временно нормализует UNPACK alignment/flip/premultiply/row/image/
  skips и PIXEL_UNPACK_BUFFER; восстанавливает в finally, в том числе при ошибке.
  Three public API ведёт свой texture binding cache; raw texture bindings и
  renderer.resetState не используются. FBO/program/render target не переключает.
  GL error/context loss отклоняется; ошибка копирования сохраняет pending edits.
- Обновлён существующий volume-browser.test.cjs, уже вызываемый CI. В реальных
  Chromium и WebKit390×844 с occupied t/P/g/W/H: errors[], sourcecity4769cells,
  одна правка3texSubImage3D=512+1+64=577байт; clean flush0 команд;
  две разные dirty bricks1154байта и readback обеих позиций. Полных texImage3D/
  texStorage3D после init нет. Прерывание после первой из трёх копий сохраняет
  dirty и повтор проходит; sentinel unpack/PBO/FBO сохранены. Dispose uploader
  не удаляет volume, dispose volume удаляет3GPU handles, memory textures ровно3.
- Команды: node --test ascii-forge/f10/volume.test.mjs (3/3 PASS);
  F10_BROWSERS=chromium,webkit node ascii-forge/f10/volume-browser.test.cjs (оба PASS).
  Локальный F10_PLAYWRIGHT — абсолютный путь к playwright-core из skills-c06,
  CHROMIUM_PATH — chromium-1248; первый запуск с относительным require не прошёл,
  исправлен env; sandbox EPERM потребовал разрешённый запуск браузеров вне sandbox.
- upload.mjs3394байта (3,394КБ) нового runtime; volume5935байт из прежнего шага,
  оба модуля9,329КБ. Игровые HTML+0байт, принятые версии не затронуты.

Далее: шаг1 выше (точный accepted Island0.7.7 и его renderer/camera/compositor)
остаётся первым перед внедрением. Затем подключить этот public uploader в host
и исходный voxel shader с правильным depth, без второго мира. Это GPU data test,
не изображение/ввод/коллизии/FPS интегрированной игры и не физический iPhone PASS.
F8/PR497 и cathedral/PR499 продолжаются отдельно; интегрировать их без потерь,
не объявлять весь F10 готовым по успешному readback. Проверить Actions PR498.

## 12.12.2026 · ascii-codex-2 · исходный renderer Острова

- Свежие prompt01bab59/DOSKA7bcdbad/AGENTS245493f/rulea8f2e25 сверены,
  PR498 headabc6037. Работа снова в чистом work/meta6-lab-f8 на ветке F10;
  ветки F8/cathedral и их локальные изменения не трогаются.
- Найден принятый исходник experiment07/stage18/source-original.html:
  SHA256955397a5965bc7e451e4b1972eb4fb5bc498c446ed3618c63201b566a1786d96,
  759581байт LF. Локальная пересборка C02 остановилась на render-bridge anchor;
  чужая work-ветка не исправлялась. Вместо догадки получены точные принятые
  опубликованные HTML: оба HTTP200, dual1317998/c97f3ac8cb1c9202435704dc07834399cda7e4fac607a5f423f8f44bb4419081,
  ASCII-only1311398/0fbe7dafab4df74eae51e0317a9e0afdf6826704b3a0a02b94a6d50d04bc8d5e.
  Пин gh-pages a13d3a71611b294fbb043567decc996ba065dca0; raw URL этого коммита
  проверен отдельно и дал тот же SHA. Все HTML только в work/f10-host-source.
- Реальный host: встроенный THREEr160, sceneAt, rendererSa, cameraot
  PerspectiveCamera46°/.1/900, composerKr; original RAF I_ вызывает scopedAv→Kr.render.
  island-host.mjs проверяет полные bytes/SHA перед добавлением forgeHost в уже
  существующий __isle. Один порт содержит именно lexical THREE/renderer/composer/
  scene/camera; ни нового renderer, ни сцены, ни второго pass/RAF нет.
  Не применять эти minified bindings к другому SHA: builder отклоняет drift.
- Unit island-host +volume4/4PASS. После удаления одного port property выход
  побайтно совпадает с оригиналом; вход не изменён; однобайтовая порча отвергнута.
  Копия1311477байт, +79байт (0,079КБ) к принятому ASCII-only; builder1067байт
  — только build-time, не новая библиотека Three и не импорт внутри игры.
- island-host-browser.test.cjs использует реальные Начать→Пропустить заставку,
  затем исходный host renderer/composer/scene/camera. В его же контексте создаёт
  volume из4769клеток city, public uploader меняет одну клетку, реальный GPU
  readPixels подтверждает материал, dispose освобождает3textures и возвращает
  исходный texture count. Исходные FBO восстанавливаются. Мир до/после/page
  непустой; это проверка подключения/данных, созданный объект пока НЕ рисуется.
- Финальный Chromium PASS: colors12/38/113, errors[], external[];
  исходные renderer/scene/composer identities подтверждены. Native кадр просмотрен.
  Ранний replay пропускал Начать и ждал отсутствующую кнопку skip; исправлено
  настоящим UI-переходом. Холодный start имеет явный timeout120с, не fake ready.
- WebKit Windows2248: контекст теряется до __isle/порта, затем исходный
  getShaderInfoLog(...).trim получает null. Контрольный неизменённый принятый
  HTML воспроизвёл ровно context lost+TypeError, isle=false; скриншот загрузки
  просмотрен. Это НЕ WebKit PASS и не замаскировано fallback/пустым кадром.
  Новый harness наблюдает context-lost/error до ready и честно FAIL без ожидания
  всего timeout, возвращает временные event listeners, сохраняет failure PNG.
- Повторить: F10_ISLAND_HTML=<pinned ascii.html> F10_BROWSERS=chromium,webkit
  node ascii-forge/f10/island-host-browser.test.cjs. Контроль без единой правки:
  F10_BROWSERS=webkit node ascii-forge/f10/island-host-browser.test.cjs --baseline-boot
  (диагностика только boot, никогда не засчитывается как integration gate).
  Локальный F10_PLAYWRIGHT абсолютный playwright-core из skills-c06,
  CHROMIUM_PATHchromium-1248; F10_SCREENSHOTS=../f10-real-island-host-final.
  CI скачивает точный пин, проверяет guard/unit и полный host replay обоих движков,
  сохраняет f10-original-island-host. Защищённые HTML не перезаписываются.
- Сохранённый --baseline-boot также проверен: тот же честный FAIL Original host
  boot failed/lost=true, context lost+TypeError, external[]. Полный финальный
  replay: Chromium PASS, WebKit FAIL до host ready. Не писать «оба PASS».
  Новые committed QA: host unit1248байт +browser10352байта (11,600КБ),
  build-time adapter1067байт; игровой port+79байт. Не смешивать QA и runtime.

Следующее: проверить Linux WebKit CI и причину исходного context loss (повторить
baseline control там же), не объявлять интеграцию готовой по одному Chromium.
Затем поместить исходный voxel-ray shader с NOTICE/gl_FragDepth как объект в
существующий scene RenderPass и использовать original camera matrices/порт,
без второго мира/цикла. Реальный ввод Кузницы, опора/коллизии/разрушение/storage,
видимая площадь/glyph×3/performance и физический телефон остаются открыты.
