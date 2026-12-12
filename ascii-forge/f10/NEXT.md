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
