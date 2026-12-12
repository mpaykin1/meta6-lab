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
