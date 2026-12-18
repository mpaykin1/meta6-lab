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


## 12.12.2026 · ascii-codex-2 · original camera / near-plane contract

- PLAN GATE восстановлен из этого NEXT: атом F10-view1 снимает обязательный
  блокер совместимости луча/depth с original PerspectiveCamera; PASS. Beads
  store в checkout отсутствует, используется существующий NEXT без новой базы.
  Prompt01bab59, DOSKA7bcdbad, owner/meta6 AGENTS9c8964f и ray rulea8f2e25
  перечитаны. catalog/index + ascii-microglyph-guard и meta-finish-fast прочитаны.
  Patch toolbox: tiny-voxel/voxel-destruction другие движки, не импортировались.
- Предыдущий Linux CI48996225254 SUCCESS, включая все три F10 шага
  (data contracts, integer readback, original Island host replay обоих engines).
  Это не устраняет локальный Windows WebKit context loss и не phone PASS.
- view.mjs переносит настоящие projection/world/inverse matrices и eye в
  переиспользуемые uniforms; GLSL f10Ray/f10Project использует actual viewport
  offset/size, zoom/view offset и host near/far, не Atlas hardcoded project.
  Ни renderer, ни сцены, ни pass/RAF/камеры не создаёт, camera не мутирует.
  Screen scissor включает пересечения 12 рёбер AABB с near-plane, не только
  8 углов: объём не обрезается при подходе/входе камеры внутрь. Учитывает
  framebuffer viewport offset; outside/behind/far culled. Без per-update arrays.
- node --test ascii-forge/f10/view.test.mjs ascii-forge/f10/volume.test.mjs:
  6/6 PASS. Rays сравнены с настоящим THREE.Raycaster, depth с Vector3.project;
  portrait/landscape, zoom/view offset, parent transform; near-plane crossings,
  inside volume и сетка видимых world points, culling, immutable camera/uniform
  identities. Это математический контракт, не GPU shader/depth occlusion PASS.
- Browser host test теперь использует view с настоящей камерой Острова.
  F10_ISLAND_HTML=../f10-host-source/pinned-ascii.html F10_BROWSERS=chromium,webkit
  F10_SCREENSHOTS=../f10-view-host node ascii-forge/f10/island-host-browser.test.cjs
  (F10_PLAYWRIGHT абсолютный skills-c06 playwright-core, CHROMIUM_PATH1248).
  Chromium PASS: originalCameraProjection=true, GPU sparse readback/release,
  world colors10/27/103, errors[], external[]. Native after просмотрен.
  WebKit Windows2248 FAIL до host ready: context lost + исходный shaderInfoLog
  null.trim, как прежний unchanged-baseline control; не маскировался. Новый Linux
  CI нужен для нового SHA; старый зелёный run не доказательство новой версии.
- Игровая копия по-прежнему1311477байт (+79), accepted hash неизменён.
  Новый view runtime и QA размеры см. ниже; view пока не подключает отрисовку
  нового объекта. Shader compilation, actual gl_FragDepth occlusion/scissor-state
  restoration и отсутствие доп.прохода проверять следующим интеграционным срезом.

Следующее: встроить исходный ray shader/NOTICE в оригинальный scene RenderPass
с view uniforms, проверить actual mesh/voxel взаимное перекрытие и одну scene
submission. Не подменять это отдельным миром. Затем настоящий ввод/опора/коллизии/
разрушение/storage, маска≥15%, glyph×3, budgets/physical phone. PR498 draft.

Размеры LF: view runtime3587байт (3.587КБ); F10 runtime volume+upload+view12916байт (12.916КБ). Новый view QA4051байт.


## 12.12.2026 · ascii-codex-2 · source ray GPU link / KONTUR trap

- Fresh prompt01bab59/DOSKA7bcdbad/owner9c8964f/rulea8f2e25 и этот NEXT
  перечитаны; branch head27b1dcb до работы. Patch voxel-destruction не подходит
  выбранному source ray, не импортирован. PLAN GATE: F10-ray1 пересмотрен до
  конечного атома «оригинальный shader линкуется в настоящем host context».
  Полный visible-object срез требует ещё source light/atlas binding и scene node;
  импорт/compile не объявлять готовой отрисовкой. Старые camera/volume шаги не повторены.
- ray-shader.mjs — build-time extraction из настоящего voxel/index.html:
  common/living-surfaces/source frag, исходный brick/coarse traversal, материалы,
  тени/отражение/пробы/glyph ink/gl_FragDepth сохраняются. Меняются только host
  project/ray через view uniforms, dynamic dims и ненужный MRT metadata output
  в local value для single-color original RenderPass. Код игры не исполняется;
  eval только выбранных shader literals доверенного repository source. LF
  нормализуется для Windows; missing/drift anchors явно отклоняются.
  Полный Lithium/Sam Berkebile NOTICE/LICENSE перенесён комментарием в builder
  и возвращается в bundle.notice для будущей сборки. Original file не менялся.
- Unit contracts теперь9/9PASS: island-host +view +volume +ray-shader. Source
  trace сравнивается буквально, shader ink/depth/host project/ray/dims и полный
  NOTICE проверяются; плохая projection/source drift отклоняется.
- Host browser harness до прежнего sparse readback компилирует/линкует настоящие
  vertex/fragment через original host gl, проверяет20active uniforms (cells,
  brick/coarse/light/glyph/caustic +dynamic dims +camera matrices), удаляет все
  собственные shaders/program и проверяет isShader/isProgram=false/GL_NO_ERROR.
  Никаких draw/pass/renderer/RAF для теста не добавлено; current program не меняется.
  Это GPU compile/link gate, не GPU depth occlusion/изображение нового объекта.
- Команда прежняя: F10_ISLAND_HTML=../f10-host-source/pinned-ascii.html
  F10_BROWSERS=chromium,webkit F10_SCREENSHOTS=../f10-ray-link-host
  node ascii-forge/f10/island-host-browser.test.cjs (playwright-core skills-c06,
  chromium1248). Chromium PASS: sourceRayLinked=true, cleanup=true, original
  camera projection +GPU sparse readback/release, colors12/37/120, errors[],
  external[]. Native after просмотрен. WebKit Windows2248 FAIL до host ready:
  original context lost +shaderInfoLog null.trim, как прежний unchanged baseline;
  не маскируется. Новый Linux CI должен проверить оба engines, старый27b1dcb
  ASCII Forge49020426678 success не доказывает новый код.
- Подтверждён красный KONTUR49020466478: К3 — repair в PR body, нет изменённой
  строки OSHIBKI с concrete trap. Добавлена строка49 и постоянный
  scripts/ascii-forge/mutate-f10-ray.mjs: wrong-projection/wrong-ray/fixed-volume
  все3убиты настоящим ray-shader.test.mjs, baseline PASS. Checker/порог не ослаблен.
  Фикстуры только во временной каталоге work и удаляются; никаких правок source
  рабочей игры. Новый CI должен подтвердить К3+permanent mutations.
- Build-time ray module14967bytes (14.967КБ, включая полный NOTICE/LICENSE),
  новый ray QA1648bytes, host browser QA13409bytes. Runtime volume+upload+view
  по-прежнему12916bytes (12.916КБ), игровая копия1311477bytes (+79bytes port).
  Accepted SHA2560fbe7dafab4df74eae51e0317a9e0afdf6826704b3a0a02b94a6d50d04bc8d5e
  подтверждён island-host unit; protected accepted/reference files не менялись.

Следующее: source light-probe bake +glyph/caustic textures подключить к уже
линкуемому ray program через один RawShaderMaterial mesh в original scene
RenderPass; before/after ownership scissor restoration, original camera/time.
Затем реальное mesh/voxel occlusion в обе стороны, native visible object/mask,
настоящий ввод и gameplay/storage/performance. Shader compile не считать этим
результатом. Физический телефон UNVERIFIED, PR498 draft, новый CI проверить.


## 13.12.2026 · F10-surfaces1 · real source light/glyph/caustic textures

- Fresh prompt01bab59/DOSKA7bcdbad/owner9c8964f/raya8f2e25/NEXTcbfe115
  checked. PLAN GATE: source-faithful surface bytes +host GPU/lifecycle, PASS
  Chromium, local WebKit boot remains blocked. Patch tiny-voxel unrelated,
  no import. Original protected game/reference files unchanged.
- surface-source.mjs extracts actual makeCausticAtlas/createLivingSurfaceTexture,
  one-time glyph canvas and bakeLight loops from voxel/index.html. Generated
  module carries full original Lithium/Sam Berkebile NOTICE/LICENSE; builder
  also includes full notice. Source anchors/drift rejected; no game eval/runtime
  imported. Dynamic compact volume dimensions use same4cubed probe model.
- createForgeSurfaces creates3textures: linear RGBA8 light Data3DTexture,
  original288x32 CanvasTexture glyph atlas (one-time, no world Canvas renderer),
  periodic128x128 caustic with mipmaps. update accepts original host time,
  checks monotonic finite, bakes only dirty and at least0.4s since last bake.
  markDirty is explicit caller responsibility after volume.put; next scene
  adapter must own that call. No automatic scan/poll or second RAF/pass.
  dispose idempotent, releases only3owned textures; caller volume remains live.
- surface unit2/2PASS: actual city/dragon/forest source probes byte-identical to
  independent execution of untouched original bake function, including edits
  to boundary materials4/5/6/9/12/13 and deletion. Probe buffer reused, clean
  update/version unchanged, dirty throttle, invalid time and disposal checked.
  Original caustic bytes match, glyph sequence/dimensions and NOTICE checked.
- Full unit command with F10_ISLAND_HTML=../f10-host-source/pinned-ascii.html:
  node --test ascii-forge/f10/island-host.test.mjs ascii-forge/f10/volume.test.mjs
  ascii-forge/f10/view.test.mjs ascii-forge/f10/ray-shader.test.mjs
  ascii-forge/f10/surface-source.test.mjs =>11/11PASS. First unit invocation lacked
  F10_ISLAND_HTML and failed1; corrected explicit env and final11PASS above.
  scripts/ascii-forge/mutate-f10-ray.mjs still rejects3/3 real mutants.
- Browser command: F10_ISLAND_HTML same pin, F10_BROWSERSchromium,webkit,
  F10_SCREENSHOTS=../f10-surfaces-host-final node
  ascii-forge/f10/island-host-browser.test.cjs. F10_PLAYWRIGHT absolute
  ../skills-c06/meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/
  node_modules/playwright-core; CHROMIUM_PATH chromium1248/chrome-win64/chrome.exe.
- Chromium PASS: all real light layers/caustic atlas bytes match GPU readPixels,
  glyph GPU data has black and white ink, FBO restored, GL_NO_ERROR; dispose
  returns original texture count. Original camera/project and sparse integer
  upload plus source shader link/cleanup still pass. sourceSurfaceGPUReadback=true,
  colors16/53/151, errors[]/external[]. Native after viewed; new object NOT yet
  drawn. New texture prep is not visible-object/depth/input/performance acceptance.
- First attempt exposed QA await-import between baseline count and cleanup:
  source RAF could create its own textures. Moved import before baseline, owned
  allocation/readback/disposal synchronous; final count matches. OSHIBKI row50
  records concrete real GPU/lifecycle trap, no guard weakened.
- Windows WebKit2248 again FAIL before host ready: original context lost and
  shaderInfoLog null.trim, same unchanged-baseline diagnosis from prior steps.
  No surface code executes there/no fallback. Do not call combined run PASS.
  Previous b644586 Linux ASCII Forge49022048956 SUCCESS (both host engines),
  KONTUR49022097171/49022048975 and reference49022097208/49022048968 success;
  these do not validate new module. New SHA Linux CI needed, CI includes new unit.
- Build-time builder15095bytes(15.095KB inclNOTICE), generated surface runtime
 17040bytes(17.040KB inclNOTICE). Prepared volume/upload/view+surfaces29956bytes
  (29.956KB), not yet installed in accepted game. Actual host copy still+79bytes;
  accepted SHA2560fbe7dafab4df74eae51e0317a9e0afdf6826704b3a0a02b94a6d50d04bc8d5e
  unchanged. New unit4038bytes +browser delta2626bytes QA (host total16035bytes).

Next: one RawShaderMaterial mesh in original scene RenderPass with source ray,
view uniforms and these3textures, original G.time, proper scissor/depth ownership;
actual mesh/voxel occlusion both directions, native mask>=15%/glyphx3 and real
input then gameplay/storage/performance. Ensure put marks light dirty and update
runs once in original frame. No extra scene/renderer/pass/clock. Physical phone
UNVERIFIED, PR498 draft, fresh CI before acceptance.


## 13.12.2026 · F10-mesh1 · one original-scene voxel draw

- Fresh prompt01bab59/DOSKA7bcdbad/owner9c8964f/raya8f2e25/NEXT5bcda0
  checked. PLAN GATE: one actual RawShaderMaterial scene object, source camera/
  clock, actual scissor restore and original-frame sparse edit, PASS Chromium;
  visible ownership/depth/gameplay/full phone acceptance explicitly pending.
  Patch tiny-voxel unrelated, not imported. Source/reference/accepted files unchanged.
- mesh.mjs creates one fullscreen triangle3vertices/36geometry bytes once, one
  RawShaderMaterial from actual source ray bundle, existing view/surface/volume
  uniforms. Added directly to original scene; no new renderer/scene/pass/RAF.
  Host original G.time supplies shader t and dirty light updates; no independent
  clock. Caller owns surfaces/uploader/volume; mesh dispose removes own node,
  geometry and material only. put marks light dirty when cell actually changes.
- Clean volume skips uploader.flush entirely, avoiding its unpack/driver queries
  on every clean draw. Dirty upload executes before original draw. Quality0/direct
  source ink selected for this initial slice; quality1/adaptive acceptance pending.
  Mesh uses accepted converter's existing userData.asciiSkip=true contract so
  source voxel shading is not converted again by RealASCII scan; other objects
  and original converter remain unchanged. Original source supports that skip
  at runtime-readable.mjs line79 (private pinned source, not repository change).
- onBefore uses original current viewport +camera matrices, scopes actual GL
  scissor box/enable, onAfter restores it. Important limitation: getParameter
  SCISSOR_BOX creates one transient native typed array per draw; zero-allocation
  and phone performance gate not claimed. Correct compositor-target state takes
  priority over using wrong default-target CSS getScissor rectangle.
- First actual attempt failed because Three RenderTarget.viewport was fractional;
  WebGL uses GLint conversion but view contract needs integer pixels. Applied
  same integer coercion, unit390.8x844.9→390x844. Actual GPU probe now compares
  uniform viewport against gl.VIEWPORT each draw. OSHIBKI52 concrete trap.
  Original callback exception also propagates into capture.error immediately,
  instead of capture waiting90000ms while errors repeat. First failed run was
  stopped, not counted as successful.
- mesh unit1/1PASS: real Three object/camera,3vertices, scissor restoration with
  both enabled/disabled prior states, reentrancy rejection, monotonic original
  clock forwarding, camera immutability, dirty-only upload, put marks probes,
  idempotent own disposal/caller resource ownership and converter skip.
  Final full units with exact F10_ISLAND_HTML pin12/12PASS (island-host,volume,
  view,ray-shader,surface-source,mesh). CI includes mesh unit.
- host-mesh-probe.cjs inserts actual4769city cells at a camera-relative fixture
  position without changing host camera/player. Waits original G.time>=4 for
  title→play camera transition; initial early fixture images did not establish
  visible object. Final settled native image shows actual light stone creation
  over original world, own visual inspection only. No arbitrary placeholder mesh.
- Browser command: F10_ISLAND_HTML=../f10-host-source/pinned-ascii.html,
  F10_BROWSERSchromium,webkit F10_SCREENSHOTS../f10-mesh-host-final node
  ascii-forge/f10/island-host-browser.test.cjs =>Chromium PASS, Windows WebKit2248
  FAIL original context lost+shaderInfoLog null.trim BEFORE host ready, as prior
  unchanged-baseline diagnosis. No full combined PASS/no fallback.
- Final stronger probe command uses same env but BROWSERSchromium and
  SCREENSHOTS../f10-mesh-settled; F10_PLAYWRIGHT absolute ../skills-c06/meta-assets/
  projects/real-ascii-converter/skills/real-ascii-converter/node_modules/playwright-core,
  CHROMIUM_PATH chromium1248/chrome-win64/chrome.exe. Chromium PASS/errors[]/
  external[]:40original scene render calls, exactly1mesh draw each, actual viewport
  equality and scissor restored each time. Clock range reaches5.1082, source camera
  port unchanged. API cell edit reaches actual integer GPU texture via next source
  frame, dirty bricks become0; FBO restored/readPixels matches/GL_NO_ERROR.
  These are API edits, not yet player Forge UI acceptance.
- Cleanup synchronously releases6owned textures+1geometry, removes own node and
  restores exact original renderer.render method; source world keeps rendering.
  Existing sparse/probe/caustic/glyph/readback +source shader cleanup still pass.
  World colors15/205/324 before/after/page, native mesh1 viewed. Quantitative
  ownership area/glyphx3 and mutual mesh/voxel depth tests remain UNVERIFIED.
  Scissor[0,69,234,304], volume[48,32,40] at base[41.9884,1.83564,45.6939]; this
  fixture positioning is NOT final ground/support/collision placement.
- Mesh runtime3476bytes(3.476KB); prepared runtime modules33432bytes(33.432KB),
  plus ray JSON22611bytes(22.611KB inclNOTICE) =56043bytes(56.043KB). Excludes
  parts/lexicon and final bootstrap/offline packaging; not a complete game size.
  Host pin copy still1311477bytes (+79port), accepted hash0fbe7daf... unchanged.
  QA mesh2527 +probe6558 +hostdelta199=9284bytes(9.284KB). No full180s/FPS/memory
  acceptance claimed for this new scene object. Protected reference hash unchanged.
- Previous6b931de Linux Forge49047947360 SUCCESS (both original host engines),
  KONTUR49047967032/49047947317 and reference49047967057/49047947321 success;
  not evidence for new mesh SHA. Fresh new SHA CI needed. Shared guard PR225
  adds original-scene GLint/scissor/sparse-edit/lifecycle recipe to existing
  canonical+compat files, identical blobb95cecfd83eeb6533ee55718f0346cfb7aac1781,
  headf21e9f03d256620c2e64af479d02549d099e1898; fresh Skill CI pending.

Next: actual ownership/depth GPU mask and two-way mesh/voxel occlusion controls
in the original scene, portrait/landscape>=15% native area and glyphx3. Then
Forge UI/player input, valid ground/support/collisions/destruction/storage,
adaptive quality/budgets/memory/physical phone and offline candidate packaging.
Original host integration now draws a source voxel object; this is not full F10
acceptance. Windows WebKit context boot remains external local blocker; Linux
CI must validate new mesh. PR498 draft, protected accepted distributions unchanged.

## 13.12.2026 · ascii-codex-2 · F10 reproducible browser/boot controls

- Continued own6350299c738ed196d93f6d0e3cae01b8c32e20a9; remote head checked.
  Fresh prompt/DOSKA/owner/ray/NEXT read, priorities unchanged. Patch search for
  WebGL depth test returned unrelated forest system; no import/deploy/Blender.
  Shared ascii-microglyph guard and PLAN GATE continued. Independent F10 QA
  files only, no F8 workflow/concurrent files changed.
- browser-bundle.cjs records actual resolved client/core package versions,
  manifest Chromium/WebKit revisions, platform. Harness adds browser.version,
  actual requested viewport, Chromium executable-override flag, served HTML
  bytes/SHA256 and baselineBootOnly. Writes environment JSON BEFORE navigation
  and failure JSON BEFORE best-effort screenshot; PASS report includes same data.
  Existing --baseline-boot now persists its narrowly scoped report too; it still
  cannot pass full integration. No assertion/timeout/renderer fallback relaxed.
- F10_VIEWPORT strictly permits390x844(default)/844x390; invalid rejected before
  launching. Original browser integration now reproducibly covers landscape.
  Actual metadata helper checked against1.66.0/core1.66.0/1259+2405 and isolated
  old core1.58.2/1208+2248. Manifest Chromium revision is NOT executable override:
  report separately records actual launched browser.version and override flag.
- Fixed-SDK attempt: F10_PLAYWRIGHT=<absolute ../f8-browser-upgrade/node_modules/playwright>,
  PLAYWRIGHT_BROWSERS_PATH=<absolute ../f8-browser-upgrade/browsers>, CHROMIUM_PATH=
  <absolute browsers/chromium-1259/chrome-win64/chrome.exe>, F10_ISLAND_HTML=
  <absolute ../f10-host-source/pinned-ascii.html>, F10_BROWSERSchromium,webkit,
  F10_SCREENSHOTS../f10-mesh-sdk166 node ascii-forge/f10/island-host-browser.test.cjs.
  Chromium portrait PASS37scene submissions/one mesh draw each, scissor restored,
  original-frame edit GPU readback/release6textures+1geometry, colors11/203/313,
  errors[]/external[]. WebKit27.2/build2405 FAIL BEFORE host ready: context lost
  +original shaderInfoLog null.trim. Browser update does NOT fix this F10 blocker.
- Final metadata harness unchanged-accepted control: same SDK/pin,
  F10_BROWSERSwebkit/F10_VIEWPORT390x844/F10_SCREENSHOTS../f10-baseline-sdk166-final
  node ascii-forge/f10/island-host-browser.test.cjs --baseline-boot =>exit1,
  SAME context lost/null.trim before Forge code. failure/environment JSON saved
  with win32/client1.66.0/core1.66.0/WebKit2405/browser27.2, served1311398bytes,
  SHA2560fbe7dafab4df74eae51e0317a9e0afdf6826704b3a0a02b94a6d50d04bc8d5e.
  Accepted source unchanged; baseline failure is NOT masked or called PASS.
- Final metadata landscape command: same SDK/pin, F10_BROWSERSchromium/
  F10_VIEWPORT844x390/F10_SCREENSHOTS../f10-landscape-sdk166-final node
  ascii-forge/f10/island-host-browser.test.cjs =>exit0. Actual Chrome160.0.8195.19,
 38original scene submissions exactly1mesh draw each, actual viewport/scissor
  restored, sparse edit reaches GPU in original frame, dispose6textures+1geometry;
  original light/caustic/glyph/source-ray gates PASS, colors10/243/353, errors[]/
  external[]. Native mesh1 PNG viewed: creation in original Island. No ownership
  area>=15%, mutual depth, physical phone or performance acceptance claimed.
- Full existing units with exact F10_ISLAND_HTML: node --test
  ascii-forge/f10/island-host.test.mjs ascii-forge/f10/volume.test.mjs
  ascii-forge/f10/view.test.mjs ascii-forge/f10/ray-shader.test.mjs
  ascii-forge/f10/surface-source.test.mjs ascii-forge/f10/mesh.test.mjs =>12/12PASS.
  Both changed/new CJS syntax checked, invalid viewport rejected; diff checkPASS.
- QA delta2259bytes(2.259KB), runtime delta0. Prepared modules+ray remain
 56043bytes(56.043KB), actual candidate1311477bytes(+79port), served SHA256
 67334159f74e113df42721cb8cd48a82774a6e9110561e77f9b1916d87a0ac2f.
  Accepted/reference distribution files unchanged. This adds diagnostics, not
  a new game version; no180s/FPS/driver-memory claim.
- Previous6350299 Linux Forge49049952962 SUCCESS; KONTUR49049995953/
 49049952925 SUCCESS. Linux does not clear local Windows baseline failure.
  Fresh own SHA CI required. Shared existing guard PR225 canonical+compat
  identical blobfe9c231fc47b3ecca35bdebd4634478508c9fd9e, head
 21a5d6fb5e310c33959a387f62e57228481362e0, new check pending. No new skill/catalog.

NEXT: keep Windows original-host context-loss as separate blocker, not the
resolved F8 resize bug; do not reapply GPU-finish/renderer workarounds or alter
accepted source. Check new Linux CI. Continue actual same-original-scene ownership
and mutual mesh/voxel depth controls, native >=15%/glyphx3 both orientations.
Then Forge UI/player placement/support/collisions/destruction/storage, adaptive
budgets/memory/physical phone/offline packaging. PR498 stays draft.

## 13.12.2026 · F10-fragments1 · source-draw GPU witness

- Continued ownd63cf4ea65ec5c9aa8a1c8a7a1364b426bc56841; remote head checked.
  Fresh prompt/DOSKA/owner/ray/NEXT read. Patch occlusion search returned
  unrelated car system; no import/deploy/Blender. Shared guard/PLAN GATE continued.
- New host-fragment-probe.cjs wraps ONLY actual Forge mesh onBefore/onAfter in
  the original scene submission. ANY_SAMPLES_PASSED normal=>true,
  NeverDepth=>false,normal restored=>true. Source miss-discard explicitly required
  before interpreting samples. NeverDepth is a temporary QA material control,
  not an accepted-game modification. No additional render/pass/scene/RAF.
- Check foreign CURRENT_QUERY before touching the existing before-hook; arm only
  one request at a time, wait QUERY_RESULT_AVAILABLE via page polling, delete
  each owned query and check isQuery=false+GL_NO_ERROR. finally restores actual
  prior material.depthFunc and exact hooks; query cleanup even on failure. Parent
  probe still verifies1mesh draw/original submission, scissor and sparse edits.
  Boolean samples do NOT establish ownership area or mutual depth correctness;
  both gates remain UNVERIFIED in returned report. Existing native frame capture
  still uses finish; this is instrumented QA, not a nonblocking FPS measurement.
- Command same isolated SDK1.66.0/Chrome1259/WebKit2405 and pinned source paths
  recorded above: F10_BROWSERSchromium,webkit/F10_VIEWPORT390x844/
  F10_SCREENSHOTS../f10-fragments-portrait node
  ascii-forge/f10/island-host-browser.test.cjs. Chromium source query sequence
  [true,false,true], all3queries released, original scene lifecycle/errors[] PASS.
  Windows WebKit again loses original context BEFORE host ready, null.trim;
  failure/environment JSON retained. Combined exit1, never called two-engine PASS.
- Final source-discard/foreign-query checks were added after portrait module
  loaded; final code landscape command BROWSERSchromium/VIEWPORT844x390/
  SCREENSHOTS../f10-fragments-landscape =>exit0,[true,false,true],3queries released,
 73original scene renders exactly1voxel draw each/scissor restored, original-frame
  edit GPU readback and6textures+1geometry disposal PASS, colors15/214/337,
  errors[]/external[]. Source game camera/clock unchanged. This is a visible
  fragment witness, not >=15% mask or both-direction mesh/voxel occlusion.
- Existing full F10 units12/12PASS with exact F10_ISLAND_HTML; new CJS syntax and
  staged diff checks PASS. No core bot or thresholds weakened. Staged Git-blob
  QA delta2970bytes(2.970KB); runtime0bytes, prepared runtime+ray still
 56043bytes(56.043KB), accepted copy+79port unchanged1311477bytes. Accepted source
  hash0fbe7dafab4df74eae51e0317a9e0afdf6826704b3a0a02b94a6d50d04bc8d5e and protected
  referencea1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f unchanged.
- Previousd63 Linux Forge49072897687 SUCCESS,KONTUR49072899655/49072897595 SUCCESS;
  fresh own SHA CI needed. Shared existing canonical+compat guard PR225 updated
  identically, blob250f3680541a385de414e9673d6c3ecdcc7788ed, head
 8778e92609ae121d79cedfd340a3422aadb385a1; CI pending. No new skill/catalog copy.

NEXT: original-scene ownership mask >=15%/native glyphx3 and true mutual
mesh/voxel depth controls in both orientations. The positive query witness does
not replace them. Windows original-host context-loss stays a separately proven
unchanged-baseline blocker; Linux must validate new SHA. Continue Forge UI/player
placement/support/collision/destruction/storage/adaptive budgets/memory/physical
phone/offline packaging afterward. PR498 draft; no full merge/publication yet.

## 13.12.2026 · F10-contribution1 · HDR color contribution / source-callback gate

CURRENT: fresh CI must verify Linux WebKit capture. Prior537 Forge run is RED,
not accepted. Object contribution is measured below15%, not a native-area PASS.

- Continued own53703ae92b53982ca38c00dfa9e0a943d8e76613; remote head checked.
  Fresh prompt/DOSKA/owner/ray/NEXT read. Patch contribution search returned
  unrelated diorama, no import/deploy/Blender. Shared guard/PLAN GATE continued.
- Existing source-draw GPU witness now reads color immediately before/after the
  SAME mesh draw, no intervening draw. Computes changed-storage-pixel mask,
  preserves actual viewport/READ_FRAMEBUFFER/PACK/PBO state, exports3mask PNGs.
  Require query+changed pixels both positive→zero(NeverDepth)→positive. Readback
  and CPU mask are QA only, not world rendering/performance samples. Equal-color
  hits excluded; later objects/postprocessing not accounted for. This is source
  contribution, not final native ownership or mutual-occlusion acceptance.
- First prototype assumed byte/float tuples, failed on actual RGBA/HALF_FLOAT,
  then left a native before-hook scissor scope open. Failed browser run exit1
  retained in ../f10-contribution-portrait, not a PASS. Fixed read BEFORE entering
  existing before-hook; color-readback.mjs maps implementation-advertised types
  to correct typed storage, RGBA/HALF_FLOAT(6408/5131)=>Uint16Array/4words, packed
  RGB/RGBA=>1word. Invalid tuple rejected. OSHIBKI54 +new unit/CI permanent trap.
- Final format-reader prototype portrait command: isolated1.66.0/Chrome1259/
  WebKit2405 paths already recorded; F10_ISLAND_HTML same accepted pin,
  F10_BROWSERSchromium/F10_VIEWPORT390x844/F10_SCREENSHOTS
  ../f10-contribution-portrait-final node ascii-forge/f10/island-host-browser.test.cjs
  =>exit0,source contributions13421/0/13484pixels =.11334921/0/.11388129,edge0,
  querytrue/false/true,errors[]. Mask0 viewed: actual creation silhouette.
- Final extracted format helper landscape BROWSERSchromium,webkit/VIEWPORT844x390/
  SCREENSHOTS../f10-contribution-landscape-final same command: Chromium PASS,
 8295/0/8338pixels=.07005675/0/.07041992,edge0,RGBA/HALF_FLOAT,errors[]. Windows
  WebKit FAIL before host ready(context lost/null.trim), combined exit1. Both
  positive fractions below15%; do not call framing gate passed. Original camera
  and fixture distance unchanged; full native mask/fitting remains next.
- Confirmed previous537 Linux Forge49074069152/job150953961118 RED at >=8world
  colors. Downloaded own artifact16659496425 with GitHub connector, inspected
  actual WebKit after-native (428bytes, entirely black) vs page(342294bytes,
  normal original world). Before147355bytes/mesh images normal. No console errors.
  Old harness lost result.worldColors by asserting before saving it. Now persist
  observations JSON first, stage-specific >=8assert unchanged; no retry clears
  blank frame. Local artifact scratch ../f10-host-53703ae-artifact, no repo evidence.
- Existing native capture allowed ANY RAF callback. New host-frame-capture.mjs
  requires successful actual host renderer.render(scene,camera) in SAME executing
  callback; foreign scene/camera and callbacks without scene submission cannot
  supply PNG. Preserves native renderer result, restores exact renderer+RAF
  descriptors, compatible with parent scene probe wrapper. This repairs a proven
  capture eligibility gap; fresh CI still must prove red Linux symptom gone.
  Actual source-render blank remains FAIL; >=8 thresholds unmodified.
- Unit host callback/GL stubs explicitly not GPU/game evidence. New permanent
  scripts/ascii-forge/mutate-f10-capture.mjs: baselinePASS, unrelated-callback and
  foreign-scene semantic mutants BOTH killed by AssertionErrors. Workspace temp
  cleanup checks resolved parent/prefix before rm. CI includes new units+mutants;
  OSHIBKI55 records actual failed CI/artifact and concrete trap. No checker changes.
- FINAL current-code replay: same isolated SDK/pin, BROWSERSchromium,webkit/
  VIEWPORT390x844/SCREENSHOTS../f10-contribution-source-frame-final same command.
  Chromium PASS:13421/0/13477=.11334921/0/.11382217, actual source-frame capture,
  old upload/surface/ray/scissor/one-draw/lifecycle gates retained, colors16/168/323,
  errors[]/external[]. Windows WebKit same pre-host context loss, combined exit1.
  Final capture helper was added AFTER earlier landscape run; do not claim final
  capture helper re-run in landscape. New unit is viewport-independent.
- Full pinned F10 units14/14PASS (island-host,volume,view,ray,surfaces,mesh,
  color-readback,host-frame-capture); capture mutants2/2killed; changed CJS syntax
  and staged diff checked. Staged Git-blob QA delta9225bytes(9.225KB), runtime0.
  Prepared runtime+ray56043bytes(56.043KB), candidate copy1311477bytes(+79port)
  and accepted SHA0fbe7dafab4df74eae51e0317a9e0afdf6826704b3a0a02b94a6d50d04bc8d5e
  unchanged. Protected reference/accepted files untouched; no180s/FPS claim.
- Previous537 KONTUR49074072741/49074069194 SUCCESS, Forge RED as above;
  fresh own SHA CI needed. Existing shared canonical+compat guard PR225 identical
  blobc64e1133c2c7a2fc05614a41710d0eb24e11186c, head
 7a329efc8c74c26b2aafc4f4bed2db69718eb4e3; new skill CI pending, no new skill/catalog.

NEXT: FIRST inspect new Linux host CI/capture counts and fix any confirmed failure;
do not call old537 Linux green. Then actual final-native ownership mask/fitting
>=15%/glyphx3 and true mutual mesh/voxel depth controls both orientations. Current
source contribution11.3%portrait/7%landscape does not satisfy that contract.
Windows original-host context loss remains separately reproduced unchanged-
baseline blocker; no accepted-source workaround. Continue player UI/support/
collision/destruction/storage/adaptive budgets/memory/phone/offline afterward.
PR498 draft; no full F10 merge/publication.
## 13.12.2026 · F10-capture2 · failed submission negative control

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own remote PR498 head
  a1ab087b6c6e3bfd377ce8454844ee55ebc7aeb7 verified before editing.
- Linux ASCII Forge49076348211 SUCCESS at that SHA, KONTUR49076348208/
  49076352284 SUCCESS. This clears that Linux run only; Windows original-host
  context loss and >=15% final-native ownership remain open as above.
- New executable callback regression throws the original render error: require
  zero completed submissions, no PNG/finish, original exception identity and
  exact renderer/RAF property descriptors restored in finally. Unit stubs are
  not GPU/gameplay evidence. New failed-submission semantic mutant increments
  before native render and must fail; old two controls retained.
- node --test ascii-forge/f10/host-frame-capture.test.mjs =>2/2 PASS;
  node scripts/ascii-forge/mutate-f10-capture.mjs =>3/3 mutants killed.
  Runtime delta0 KB, accepted/reference files unchanged. No GPU/FPS rerun claimed.

NEXT: fresh own SHA CI, final-native ownership/fitting >=15% and both-direction
mesh/voxel depth controls in both orientations. PR498 draft, no full acceptance.

## 13.12.2026 · F10 capture2 final landscape reproduction

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; remote own6d01d81 verified.
- Filled missing final-capture landscape replay with isolated Playwright1.66:
  F10_PLAYWRIGHT absolute ../f8-browser-upgrade/node_modules/playwright;
  PLAYWRIGHT_BROWSERS_PATH absolute ../f8-browser-upgrade/browsers;
  CHROMIUM_PATH absolute ../f8-browser-upgrade/browsers/chromium-1259/chrome-win64/chrome.exe;
  F10_ISLAND_HTML absolute ../f10-host-source/pinned-ascii.html;
  F10_BROWSERS=chromium F10_VIEWPORT=844x390
  F10_SCREENSHOTS=../f10-capture2-landscape
  node ascii-forge/f10/island-host-browser.test.cjs =>exit0.
- Actual original scene83submissions,1mesh draw each/scissor restored;
  queries true/false/true, color contributions8304/0/8354pixels,
  fractions.0701327658/0/.0705550488,edge0. Six textures/one geometry released.
  Native colors before19/after220/page341,errors[]/external[]. Source frame
  capture actual final helper exercised. This7% source contribution is NOT
  >=15% final-native ownership, no mutual-depth/FPS/phone acceptance.
- Fresh6d01 CI Forge49099604997/job151034457867 RED: WebKit original host
  before=1color, exact old>=8 assertion retained; Chromium errors[]. Linux
  uses WebKit2336, local2405; no causal browser-version conclusion from that.
  Artifact16669538734 retained by CI. Prior a1 Linux success does not clear
  this fresh intermittent native visibility failure. KONTUR49099605148 SUCCESS.
  No runtime/test change this step, delta0 KB; protected/accepted untouched.

NEXT: inspect exact fresh WebKit artifact and source capture context to fix
native blank before-frame without retry/threshold weakening or accepted-source
changes. Then final-native fitting/mask>=15% and true mutual-depth controls.
PR498 draft, no merge/publication. Landscape Chrome replay is own regression.

## 13.12.2026 · executor3 · artifact attribution correction / early native gate

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged. Downloaded exact failed
  artifact16669538734 from49099604997 and inspected original PNG/JSON.
  CORRECTION to preceding note: this failure is CHROMIUM, NOT WebKit.
  chromium-before.native.png is fully black; Chromium observations before1,
  after192,page310,errors[]. Run stopped before WebKit; it supplies no fresh
  WebKit result. Do not infer failure engine from installed browser log lines.
- Improve actual scenario: persist engine-specific before-observations.json and
  assert original>=8color threshold immediately after before PNG, before GPU
  probes/change. All later >=8checks retained and now name actual engine.
  Blank original source frame remains FAIL with original PNG, no retry or
  fabricated capture, and does not waste remaining probe sequence before failing.
- node --check ascii-forge/f10/island-host-browser.test.cjs PASS;
  host-frame-capture.test.mjs2/2PASS, mutate-f10-capture.mjs3/3killed.
  Actual failed CI scenario/artifact used for diagnosis; no browser-fix claim.
  Runtime delta0 KB, protected/accepted source unchanged.

NEXT: reproduce first native black capture on Linux Chromium and distinguish
source transition/canvas presentation from callback eligibility. Do not call
WebKit at fault for this run. Keep actual native visibility threshold and no
retry. Then source mask/fitting>=15% and mutual depth; PR498 remains draft.

## 13.12.2026 · F10 natural source fade readiness

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; remote c312d5d verified.
  Accepted source initializes fade:0, increments S.fade=Math.min(1,S.fade+n*.5),
  postprocess uFade=S.fade*S.fade*(3-2*S.fade). Uc sets play before fade ends.
  Thus play alone is not source visual readiness; initial black transition is
  eligible under old capture timing. No claim all prior blanks share this cause.
- Harness now waits original state play AND G.fade===1 before FIRST native
  capture. No source rewrite/time/fade forcing, no screenshot retries, old>=8
  failure preserved. Immediate before observations persist engine and pixels.
  OSHIBKI58 ties trap to real original-host browser CI scenario.
- Actual portrait replay with isolated1.66/Chrome1259, source pinned file and
  F10_BROWSERSchromium/F10_VIEWPORT390x844/F10_SCREENSHOTS
  ../f10-natural-fade-portrait node ascii-forge/f10/island-host-browser.test.cjs
  =>exit0,errors[]/external[]. Existing source scene/ray/upload/query/disposal
  gates retained. Exact native counts in saved report, no Linux resolution claim.
  Runtime delta0 KB, accepted/reference unchanged. WebKit local baseline context
  loss remains separate; fresh Linux both engines required before declaring fix.

NEXT: new Linux CI must verify natural-ready capture, then final native object
fitting>=15%/glyphx3 and mutual depth both orientations. This readiness change
does not waive any blank-frame gate or satisfy whole F10. PR498 draft.

## 13.12.2026 · executor3 · final natural-fade landscape regression

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own remote
  e4c886039778a196015d81cfed764701ec66aebc verified. Actual final landscape
  command isolated1.66/Chrome1259, F10_ISLAND_HTML pinned source,
  F10_BROWSERSchromium/F10_VIEWPORT844x390/F10_SCREENSHOTS
  ../f10-natural-fade-landscape node ascii-forge/f10/island-host-browser.test.cjs
  > ../f10-natural-fade-landscape.log =>exit0. Natural source fade readiness,
  immediate first-frame gate, original renderer/scene/ray/upload/query/lifecycle
  checks all exercised. Native report/PNG retained, no retries or source change.
- Full F10 node --test island-host/volume/view/ray-shader/surface-source/mesh/
  color-readback/host-frame-capture.test.mjs =>15/15PASS with pinned source.
  This is own replay, not independent review. Runtime delta0 KB, source and
  accepted/reference unchanged. Quality/budget/ownership acceptance unchanged.
- Fresh e4 Linux Forge49101537277/KONTUR49101537231 still in_progress at read;
  not declared passed. Both local orientations Chromium now executed; Windows
  WebKit baseline boot context-loss remains separate and unverified here.

NEXT: allow fresh Linux original-host scenario to finish and inspect exact
engine/first native observation before declaring fade repair confirmed there.
Then actual final-native ownership>=15%, glyphx3 and mutual depth both directions.
PR498 draft, no publication or full acceptance.

## 13.12.2026 · F10 measured placement experiments, rejected clipping

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged. Continued09bbdc8, Patch first
  toolbox search returned voxel-destruction (different renderer), no import.
- Actual original-camera placement experiments changed only QA volume center
  forward distance12 to8, then10. Same isolated1.66/Chrome1259/pinned source,
  F10_BROWSERSchromium/F10_VIEWPORT844x390, outputs
  ../f10-framing-eight-landscape and ../f10-framing-ten-landscape:
  node ascii-forge/f10/island-host-browser.test.cjs =>both exit0 under existing
  integration checks. These checks intentionally do NOT accept object framing.
-8m source-draw contribution.251106/.252061 with216edge pixels, native actual
  PNG inspected: object clipped top/bottom.10m contribution.183702/.184603,
 80/69edge pixels (adaptive viewport506x234 then422x195). Both fail desired
  edge0 despite >15% contribution; NEVER call final-native ownership accepted.
  Source camera, clock, original scene unchanged during both experiments.
- Rejected both distance-only candidates, restored EXACT12m checked-in fixture;
  no runtime or test code diff remains. Saved observations avoid repeating
  failed fits. Runtime delta0 KB; reference/accepted unchanged. Need geometric
  aspect-aware placement/bounds and actual native ownership, not just move closer.
- e4 Linux Forge49101537277 cancelled by subsequent own push, KONTUR success;
  not a passed Linux confirmation. Allow next full CI to finish before further
  documentation-only pushes when possible.

NEXT: fit real object using source camera projection and occupied bounds while
preserving edge0 in both orientations, then actual final-native ownership mask
and mutual depth. Full Linux fade validation remains pending; PR498 draft.

## 13.12.2026 · F10 original-camera box fitting helper

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own149ea29 verified.
  Added QA-only fit-placement.mjs: binary search distance of world-aligned
  occupied box center along ORIGINAL camera forward; project all8corners into
  original matrices, keep8%frame margin and original near/far bounds. Returns
  center/distance; never alters camera/time or voxel content. Explicitly throws
  if requested placement range cannot fit. Not yet connected to mesh fixture.
- node --test ascii-forge/f10/fit-placement.test.mjs =>1/1PASS: actual Three160
  perspective camera at original-like rotated pose, BOTH390/844 and844/390,
  all8corners within±.84NDC, matrices unchanged, too-short range rejected.
  Existing CI unit command adds this test, all prior units remain. No browser
  framing/ownership claim: fitting box alone cannot prove silhouette area>=15%.
- Runtime delta0 KB (QA module only), accepted/reference unchanged. Current
  Forge49102679766 still running when read, not counted as success. No merge.

NEXT: connect helper to original host mesh placement and execute real both-
orientation scenes; measure final-native mask/edge0 and actual silhouette>=15%.
If whole-box margin leaves too-small silhouette, use occupied geometry bounds
and valid object orientation, never alter original camera or waive thresholds.
Then mutual depth controls; PR498 stays draft.

## 13.12.2026 · executor3 · real scene rejects box-fit-only integration

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; continued58982c8.
  Connected fitPlacement temporarily to real original-scene QA mesh anchor,
  preserving source camera/time/scene and actual original depth testing.
- Actual isolated1.66/Chrome1259/pinned source, F10_BROWSERSchromium/
  F10_VIEWPORT844x390/F10_SCREENSHOTS../f10-fitted-landscape:
  node ascii-forge/f10/island-host-browser.test.cjs
  > ../f10-fitted-landscape.log =>exit1. Native source game nonblank/errors[],
  but actual ANY_SAMPLES_PASSED false/false/false, expectedtrue/false/true.
  Original depth witness correctly rejects invisible/occluded placement.
- Rejected and reverted integration EXACTLY; original12m QA mesh anchor remains.
  The checked-in helper is still a projection-only prototype: box in frustum
  does not ensure visibility against original terrain/occluders. Do not disable
  depth or claim object fitting accepted. No runtime/test code diff this step,
  delta0 KB; protected/accepted files untouched. Actual failed scenario retained.

NEXT: inspect source terrain/camera relation and persist proposed placement
before failed probes; fit occupied bounds with valid original-world support and
occlusion, not merely camera-frustum bounds. Keep positive/negative fragment
witness, final native mask>=15%/edge0 and mutual depth. PR498 draft.

## 13.12.2026 · F10 source placement diagnostic before assertions

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged, remote3e6c41f verified.
  New engine-placement.json records actual source time/eye/projection and volume
  base/size/voxelSize BEFORE queries/visibility assertions can fail and cleanup.
  Also records proposed box-fit center/distance, explicitly NOT applied.
  Original fixed12m anchor/camera/game clock remain unchanged. Diagnostics are
  inside existing try/finally so proposal/read/write failure still disposes probe.
- Actual isolated1.66/Chrome1259/pinned source, F10_BROWSERSchromium/
  F10_VIEWPORT844x390/F10_SCREENSHOTS../f10-placement-diagnostics
  node ascii-forge/f10/island-host-browser.test.cjs
  > ../f10-placement-diagnostics.log =>exit0, old original-depth/sparse edit/
  source ray/visibility/disposal assertions pass. Proposed distance15.240533741m,
  center[43.16444,2.51873,49.24480] vs original base[41.90388,1.83871,45.46881].
  Whole-box fit moves farther than12m, explaining why fitting needs actual
  world occlusion/support checks rather than only frustum inclusion.
- Final try/finally scope placement corrected after browser module loaded;
  node --check host-mesh-probe.cjs PASS. No claim final failure cleanup got GPU
  fault-injection coverage. Runtime delta0 KB; accepted/reference unchanged.

NEXT: use saved actual proposed bounds to solve world-supported visible object
placement and native mask>=15%/edge0. No depth bypass; mutual occlusion remains
required. Full Linux natural-fade validation remains pending, PR498 draft.

## 13.12.2026 · executor3 · portrait placement replay / preserve failed queries

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; owne50dd0e verified.
  Replayed FINAL diagnostic try/finally scope with actual portrait Chromium:
  isolated1.66/Chrome1259/pinned source, F10_BROWSERSchromium/
  F10_VIEWPORT390x844/F10_SCREENSHOTS../f10-placement-portrait-final
  node ascii-forge/f10/island-host-browser.test.cjs
  > ../f10-placement-portrait-final.log =>exit0. Actual original source frame,
  depth query positive/negative/recovery and6textures/1geometry disposal pass.
  Proposed fit remains diagnostic-only; original12m placement unchanged.
- Fixed diagnostic loss exposed by prior false/false/false placement failure:
  host-fragment-probe now persists engine-fragment-observations.json with all
  actual sample tuples BEFORE the same strict query/contribution assertions.
  Existing individual mask PNGs and finally cleanup retained. No retry or
  threshold weakening; no native-ownership claim from source-draw contribution.
  node --check host-fragment-probe.cjs PASS; file-save addition made after actual
  portrait module load, so fresh CI must execute new artifact integration.
- Runtime delta0 KB, protected/accepted files unchanged; own test not independent.

NEXT: inspect new Linux CI/artifact tuples and world-supported fit using saved
placement. Final-native mask>=15%/edge0 and mutual depth still required; PR498
draft, no publication or full acceptance.


## 17.12.2026 · executor2 · Linux native capture / artifact regression

- Fresh prompt/DOSKA/owner/ray/NEXT read; own fff7a6ae572afe5ff87914578f97c6c74671aa18 verified. Full Forge SUCCESS https://github.com/mpaykin1/meta6-lab/actions/runs/49104748523 ; KONTUR49104748537 and protected originals49104748666 SUCCESS. Earlier startup_failure49104745471 superseded by successful same-head run. No merge.
- Downloaded actual artifact16671848518 (2597.653 KB ZIP), extracted to own scratch work/f10-linux-good; inspected original WebKit mesh native PNG. Linux Playwright1.62.1/Chromium151.0.7922.34/WebKit26.5, viewport390x844, served1311.477 KB SHA67334159f74e113df42721cb8cd48a82774a6e9110561e77f9b1916d87a0ac2f. Both first native captures now nonblank:212/220 colors,errors[]. Natural-fade readiness is verified on this Linux run, not all environments.
- Executed reproducible Node strict assertions against both real engine artifact sets: before engine matches and >=8 colors/errors[], fragment passed tuple true/false/true, changedPixels positive/zero/positive, edgePixels0, each actual mask PNG IHDR width/height matches sample, placement JSON exists. Exit0; Chrome9072/0/9100 pixels, WebKit13327/0/13370. This exercises persisted fragment-observations integration missing from prior local module load. Query/source-draw contribution remains ~11%, NOT final-native ownership and below desired15% anyway. Native PNG examined is original gameplay, not generated review image.
- Runtime delta0 KB; no protected/reference/source changes. Own artifact verification, not independent review or physical iPhone. Windows WebKit baseline failure stays separate.

NEXT: Linux fade/artifact persistence blockers are resolved for this exact run; do not repeat their diagnosis. Continue world-supported visible placement, final-native ownership>=15%/edge0, both orientations and mutual occlusion. Fixed12m fixture remains; rejected8m/10m clipping and farther box-only occlusion must not be repeated. PR498 draft.

## 17.12.2026 · executor2 · reject asynchronous dirty-packet acknowledgements

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own cda5b775 continued after clean fast-forward. Patch toolbox effect query voxel returned0, no imports/assets/Blender/deploy. Existing source adapter reused.
- Confirmed volume API bug: after put, dirtyBricks1; uploadDirty(()=>Promise.resolve()) returned1/cleared dirtyBricks0 although contract requires a synchronous consumer of the reused packet. Added thenable-result rejection BEFORE pending.clear; pending edits survive for synchronous retry. This does not support asynchronous sinks or wait for them.
- Existing real-volume regression now checks native Promise and custom thenable rejection, pending2 retained, then successful synchronous retry. Full15 F10 unit tests PASS. Actual node ascii-forge/f10/volume-browser.test.cjs with isolated1.66/Chromium160/WebKit27.2 =>both PASS/errors[], source4769,3integer textures,577bytes/dirty brick, public uploader/unpack restoration/partial retry/multiple brick readback/disposal all retained. This GPU fixture is not original-world placement or physical-phone acceptance.
- Canonical volume.mjs5935→6059bytes (+124bytes/.124KB); source runtime+ray56043→56167bytes (56.167KB), only data-adapter addition. Working CRLF bytes excluded from canonical comparison. Protected/reference/accepted games unchanged. OSHIBKI59 and existing CI regression cover rejection; no new schedule or lowered thresholds.

NEXT: world-supported original-scene placement and final-native mask>=15%/edge0/mutual occlusion remain the main F10 task. New CI must validate adapter change; do not repeat already-confirmed Linux fade diagnosis. PR498 draft, no merge/publication.

## 18.12.2026 · executor2 · corrected sink original-host integration

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own408dc35 clean. KONTUR checkDiff of full origin/main..HEAD with current PR498 title/body =>[] (exit0), including new OSHIBKI59; checker unchanged.
- Reproduced FINAL corrected volume adapter inside actual accepted-source integration copy: isolated Playwright1.66/Chrome1259, F10_ISLAND_HTML=../f10-host-source/pinned-ascii.html F10_BROWSERS=chromium F10_VIEWPORT=844x390 F10_SCREENSHOTS=../f10-sync-sink-host-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-sync-sink-host-dec18.log =>exit0. Original scene/renderer/camera/composer, real original-frame sparse cell upload/GPU readback, source rays and disposal retained. Native colors before255/after221/page336,errors[]. Six textures/one geometry released. Actual fragment tuple true/false/true, changed8341/0/5830,edge0. Not a final-native ownership/mutual-depth proof.
- This is new adapter integration regression, not a repetition of obsolete fade diagnosis, not independent review/physical phone. Windows WebKit original-source baseline limitation remains separate; both-engine texture fixture already passed at408dc35. Runtime addition remains .124 KB, source runtime+ray56.167 KB; protected/reference unchanged.

NEXT: STOP further unchanged uploader/fade/12m regressions; actual next code should solve world-supported original-scene placement and final-native ownership>=15%/edge0 with mutual occlusion. Fresh CI still needed for408dc35; PR498 draft.

## 18.12.2026 · executor3 · original terrain binding / actual footprint

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; continued own aec9f29 after clean fast-forward. Patch effect terrain query0, no asset import/Blender/deploy. Reused exact accepted source function In: floor x/z, original world.hgt lookup, source out-of-bounds fallback1.
- Separate host integration copy now exposes original terrainHeight function and frozen terrainSize, no replacement height model or source mutation. Immutable-source unit still removes precisely ONE host port and recovers accepted bytes exactly; drift rejection retained. Existing browser scenario samples nine actual footprint locations BEFORE GPU assertions, rejects out-of-world fallback as support, checks finite values AND exact equality to original world.hgt for every inside sample. Placement/clock/camera unchanged.
- Actual isolated1.66/Chrome1259, F10_ISLAND_HTML pinned accepted source, F10_BROWSERS=chromium F10_VIEWPORT=844x390 F10_SCREENSHOTS=../f10-original-terrain-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-original-terrain-dec18.log =>exit0. Real original-host scenario/GPU upload/fragments/disposal preserved. New terrain diagnostics persisted. Own regression, not independent review or physical phone.
- Actual fixed12m fixture base y1.83671634; nine source terrain heights [8,6,5,4,5,4,2,2,1]. Eight footprint samples lie below original ground, clearances [-6.1633,-4.1633,-3.1633,-2.1633,-3.1633,-2.1633,-.1633,-.1633,+.8367]m. This directly identifies why camera-forward-only placement is unsuitable; no claim sampled footprint proves full support or resolves occlusion. Current fixture remains explicitly unaccepted; do not publish it.
- Integration copy1311477→1311529bytes (+52bytes/.052KB), SHAad0a61c2a9258092175edb0dade929df26c52159a073356486f4fab176b013fd. Data/ray module total56.167 KB unchanged. Unit1PASS, syntax/diff checks PASS, full KONTUR checkDiff[] with existing PR metadata. Accepted input1311398bytes remains exact/read-only.

NEXT: construct ground-supported candidate using ORIGINAL height field over actual occupied footprint (nine samples insufficient), then fit original camera without clipping and measure final-native ownership>=15%/mutual occlusion. Merely raising to max sampled height may clip camera and must not be accepted blindly. No repeated unchanged12m regression; use new source support API. PR498 draft.

## 18.12.2026 · executor1 · full occupied-footprint terrain proposal

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own7014e4f clean. Patch effect terrain query0; original source reused, no new assets/Blender/deploy.
- New ground-placement.mjs computes a vertical anchor against original piecewise-constant terrain for EVERY tile overlapped by EVERY occupied cell, including cells crossing integer tile edges. Cached source height queried once/tile; rejects outside-world fallback/nonfinite heights. Preserves x/z, source cells, camera and clock. Accounts for each cell's own source y, unlike simply lifting whole padded box to highest nine samples. This clears terrain intersection only, NOT buildings/full structural support/visibility.
- Unit verifies crossed boundaries, differing source y, unique tile sampling, input immutability, outside-world and NaN rejection; added to existing F10 CI unit command without removing old tests. Real host diagnostic now stores proposedGroundPlacement from original source cells/height API, explicitly does NOT apply it to current fixture yet.
- Actual isolated1.66/Chrome1259/pinned source, F10_BROWSERS=chromium F10_VIEWPORT=844x390 F10_SCREENSHOTS=../f10-ground-proposal-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-ground-proposal-dec18.log =>exit0. New helper exercised against actual original height map:48sampled tiles, anchor[37.75883463566451,3,42.487795331721316],clearance.16. Existing original-frame GPU/source/depth/disposal checks retained. Own regression, not independent or physical phone.
- New standalone helper1852bytes (1.852KB); currently imported by diagnostic only, published game/runtime delta0 KB. Source runtime+ray56.167 KB and original-host copy1311.529 KB unchanged; protected/accepted untouched.

NEXT: connect proposed ground anchor experimentally, measure actual final-native area/edge and source fragments, then combine support with original-camera fit if clipping occurs. Do not assume terrain clearance proves buildings/mutual occlusion or >=15%. Original fixed12m fixture remains unaccepted; PR498 draft.

## 18.12.2026 · executor2 · applied ground proposal rejected by clipping

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own697782a clean. Temporarily imported groundPlacement into actual mesh creation and applied its anchorY, preserving original x/z/camera/time/scene, then ran real original-host Chromium landscape. Same isolated1.66/Chrome1259/pinned source, F10_BROWSERS=chromium F10_VIEWPORT=844x390 F10_SCREENSHOTS=../f10-grounded-applied-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-grounded-applied-dec18.log =>exit0 under existing integration checks. Those checks DO NOT accept final framing.
- Actual grounded volume base y6.2 instead of original~1.84; positive/negative/recovery query retained, source contribution .166295/.166812 but EDGE164/137 pixels. Original native mesh0 PNG examined: cathedral top clips viewport. Thus merely raising terrain-clear placement fails framing despite >15% source contribution; no native-ownership acceptance.
- Rejected candidate and reverted EXACT experimental import/anchor application; git diff --stat empty before this note. Ground helper remains proposal-only as committed; no rejected placement retained. Runtime delta0 KB; source runtime+ray56.167 KB/hostcopy1311.529 KB unchanged, accepted/reference untouched. Own replay, not independent or physical phone.

NEXT: do NOT repeat ground-only raise at fixed12m. Search candidate horizontal placements (distance AND lateral offset) jointly with original-camera projected occupied bounds and original terrain; forward-only fits already failed, so lateral low-ground candidates matter. Then actual native ownership>=15%/edge0 and mutual occlusion. Keep camera/depth/thresholds unchanged; PR498 draft.

## 18.12.2026 · executor1 · coupled terrain/camera candidate search

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own3c43178 clean. Patch terrain-effect query0, no asset import/Blender/deploy.
- Added grounded-fit.mjs:63creation-time distance/lateral candidates (9distances8..32m ×7offsets0/±4/±8/±12m), each calls full occupied-footprint original terrain clearance, then projects all8actual occupied bounding-box corners through unchanged original camera with8%margin/near/far. Ranks projected BOX fraction only, never calls it native silhouette ownership; returns null when none fits. Skips outside-world candidates instead of source fallback.
- Two actual Three160 unit scenarios PASS: both phone aspects preserve camera; impossible range returns null; high center terrain defeats forward-only search while lateral candidate succeeds. Added separate CI test step, all old tests retained.
- Integrated proposal into existing pre-assert placement JSON only. Actual isolated1.66/Chrome1259/pinned source F10_BROWSERS=chromium F10_VIEWPORT=844x390 F10_SCREENSHOTS=../f10-grounded-search-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-grounded-search-dec18.log =>exit0 with existing source/GPU/disposal checks. Actual current original title-transition camera/terrain returns proposedGroundedFit:null for this grid. No invented accepted fit, no bad candidate applied, original fixture unchanged.
- Standalone helper2651bytes (2.651KB), currently diagnostic-only alongside ground-placement1.852KB; published runtime delta0 KB. Data/ray56.167KB/hostcopy1311.529KB unchanged. Protected/accepted/reference untouched. Own regression, not independent or physical phone.

NEXT: do not repeat same63candidate grid at same original transition pose. Consider real player input to reach open/low ground before creation, or expand justified horizontal candidate coverage; preserve original camera controls and measure actual silhouette/edge0/mutual occlusion. Box fit alone is not acceptance; PR498 draft.

## 18.12.2026 · executor2 · real original-player movement before creation

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own a339ce9 clean. Added original-host scenario stage with trusted keyboard press/release, finally-based key/listener cleanup, persisted actual player before/after/events and strict HORIZONTAL displacement>.05m (vertical gravity cannot satisfy it). Does not set source position/camera/clock or use debug sim(). Original source/GPU tests remain after movement; existing CI exercises this stage.
- First actual landscape Chromium experiment KeyD/500ms moved player [46.5,4,48.5]→[45.8856839,4,46.5249610], horizontal2.068m; grounded search still null. Used actual direction to choose final KeyA toward opposite/open side; no camera manipulation.
- FINAL source code replay isolated1.66/Chrome1259/pinned source, F10_BROWSERS=chromium F10_VIEWPORT=844x390 F10_SCREENSHOTS=../f10-real-navigation-a-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-real-navigation-a-dec18.log =>exit0. Actual [46.5,4,48.5]→[47.13475984,4,50.55145464], trusted KeyA down/up, horizontal displacement>2m, errors/GPU/source/disposal checks pass. Includes final horizontal assertion (earlier D replay loaded older3D assertion; separate saved-data horizontal check passed, not counted as final source run).
- Current63candidate grounded fit remains null after this short move; do not claim placement solved. Actual player controls now exercised rather than merely calling startGame. Not physical touch, independent review or mutual-depth acceptance. Runtime delta0 KB; published modules/hostcopy unchanged, accepted/reference untouched.

NEXT: stop repeating these500ms A/D walks. Need larger justified reachable open area using real player controls or candidate bounds adapted to actual scene, then apply a valid ground/frustum candidate and measure native area/edge/mutual occlusion. PR498 draft; opposite-browser/orientation navigation coverage may come from fresh CI.

## 18.12.2026 · executor1 · reproducible original terrain/camera snapshot

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own025993d clean. Extended existing actual placement artifact with exact source camera matrixWorld/near/far and complete original64×64 height field. No accepted-source or camera change. Captured synchronously with existing placement diagnostics.
- New scripts/ascii-forge/search-grounded-snapshot.mjs reconstructs actual original Three160 camera, validates16finite matrix entries and complete finite terrain data, rebuilds SAME deterministic source city, and first asserts captured63candidate proposal reproduces EXACTLY. Then tests1147horizontal candidates (distances8..80step2, lateral0/±2..±30) offline. Clearly labels projected boxes, not rendering/native ownership.
- Actual isolated1.66/Chrome1259/pinned source F10_BROWSERS=chromium F10_VIEWPORT=844x390 F10_SCREENSHOTS=../f10-terrain-snapshot-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-terrain-snapshot-dec18.log =>exit0. Followed by node scripts/ascii-forge/search-grounded-snapshot.mjs ../f10-terrain-snapshot-dec18/chromium-placement.json =>exit0: captured null reproduced, expanded1147also null. This prevents more repeated full-game launches for the same geometry search.
- Exact source camera eye[55.7897392,11.3455181,48.3959375], near.1/far900, terrain heights1..13. View points inward/uphill; larger distance range alone cannot guarantee a visible grounded creation at this pose. No rejected candidate applied. Own original-game regression plus offline geometry analysis, not independent/physical phone or native-ownership acceptance.
- Runtime delta0 KB; data/ray56.167KB/hostcopy1311.529KB unchanged. New snapshot and analyzer are QA artifacts/tooling, no game assets. Original/accepted/reference untouched.

NEXT: do not rerun same pose/grid. Use original movement/jump controls to reach a broad level area (possibly uphill plateau, where camera follows player height), then capture new exact pose/terrain and reuse offline search before applying candidate. No debug teleports/camera edits/threshold changes. Final native>=15%/edge0/mutual occlusion still required, PR498 draft.

## 18.12.2026 · executor2 · source-height area search and real S route

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own3657886 clean. Used actual saved64×64 source height field to locate nearest9×9tile patch with height spread<=1: center[53,48]/[53,49],height1,6.52m from initial player. This geometric patch search is NOT a navigable-path or collision proof.
- Temporarily changed existing trusted-navigation scenario to KeyS toward positive x:1500ms, then3000ms, both actual original-game Chromium landscape isolated1.66/Chrome1259/pinned source. F10_SCREENSHOTS../f10-open-ground-s-dec18 and ../f10-open-ground-s3-dec18 node ascii-forge/f10/island-host-browser.test.cjs =>both exit0 with original GPU/source/disposal assertions preserved and trusted down/up recorded.
- Actual positions initial[46.5,4,48.5]→[49.7186257,2.4638784,47.7682761] (1.5s) and [49.6765432,2.5414836,47.6564381] (3s). Both fail to reach intended x53 area; proposedGroundedFit staysnull. Longer wall-clock hold is NOT evidence of proportionally more original simulation time or a diagnosed collision; current artifacts do not distinguish timing vs obstruction.
- Rejected both route changes and restored EXACT accepted KeyA500ms navigation scenario; no runtime/test code diff retained. Source runtime+ray56.167KB/hostcopy1311.529KB unchanged, accepted/reference untouched. Own real-input experiments, not independent review/physical phone.

NEXT: stop blind longer S holds. Add original G.time and position sampling during trusted input to distinguish simulation progress from blocked movement, then choose a reachable route/real jump if source collision requires it. Saved source-height area alone cannot establish accessibility. Keep original controls/camera/depth; final placement/native gates open, PR498 draft.

## 18.12.2026 · executor1 · original-clock and safety navigation trace

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own8917b37 clean. Navigation now samples actual source G.time/state and player position during trusted input, plus safe position/hp/inWater/respawn/onGround; does not simulate or mutate any source field. Saves observations before later checks. Existing input/horizontal movement checks retained, added finite/play/monotonic source-time validation and finally key/listener cleanup.
- Actual temporary KeyS3s trace ../f10-navigation-clock-dec18, original-host Chromium landscape =>exit0. Source time2.3347→5.3717 over3092ms wall: ~3.037s simulation, so this route's failure is NOT explained by a slow/frozen source clock. Positions stall near[49.6813,2.5241,47.5178] then jump back to[47.0744,4,48.3227] while play/time continue. Exact accepted source lR copies player.safe, zeros velocity and hurts player; MM handles respawn countdown. S therefore needs route/hazard investigation, not a still longer hold. Do not claim the old trace directly measured respawn fields (it predates those fields).
- FINAL code restores original KeyA~500ms route with five100ms observation intervals. Actual same isolated1.66/Chrome1259/pinned source F10_BROWSERS=chromium F10_VIEWPORT=844x390 F10_SCREENSHOTS=../f10-navigation-trace-final-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-navigation-trace-final-dec18.log =>exit0. Seven samples; wall555.5ms/source2.3726→2.954, player[46.5,4,48.5]→[47.1631113,4,50.6496360], hp6 throughout, inWaterfalse/respawn0, onGroundtrue at endpoints. Original GPU/source/disposal checks retained.
- Runtime delta0 KB; source/ray56.167KB/hostcopy1311.529KB unchanged. New data is QA-only. Accepted/reference untouched. Own real-game regression, not independent or physical phone.

NEXT: use recorded original safety/collision state to choose a dry reachable route or real jump; do not repeat S-to-shore holds or diagnose a time bottleneck. Then new terrain/camera snapshot/offline candidate search and actual native placement gates. PR498 draft.

## 18.12.2026 · executor2 · original water threshold / dry-area filtering

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own688ef6f clean. Read exact accepted MM movement: inWater uses original Ut-.05, deep water invokes original respawn path. Patch water-effect query0; no asset import/Blender/deploy.
- Separate integration host now exposes ORIGINAL waterLevel:Ut (not a copied guess). Placement snapshot includes original world.stand and actual player position; accepted-source unit removes ONE precise port and recovers exact accepted bytes, unchanged drift rejection.
- Offline snapshot analyzer now validates source water/player/stand data and filters9×9tile areas to low>ORIGINAL water level and height spread<=1. Keeps old snapshot compatibility when water field absent; never labels area as walkable path. The previous nearest height1 patch was underwater: actual Ut=3.8. This corrects the selection criterion instead of more holds toward that patch.
- Actual isolated1.66/Chrome1259/pinned source, F10_BROWSERS=chromium F10_VIEWPORT=844x390 F10_SCREENSHOTS=../f10-dry-area-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-dry-area-dec18.log =>exit0. Original64×64 stand4096 and water3.8 captured; existing input/source/GPU/disposal assertions retained. node scripts/ascii-forge/search-grounded-snapshot.mjs ../f10-dry-area-dec18/chromium-placement.json =>exit0: original null reproduced,1147expandednull; nearest dry areas [26,30],[25,31],[25,30],height6..7,~29.69m from actual post-input player.
- Hostcopy1311529→1311543bytes (+14bytes/.014KB), SHA1df3a09fb5aa7eba5ea000f1ae15662f34c4a5fae1a196498db75765917ace8e. Data/ray56.167KB unchanged. Accepted/reference untouched; own regression, not independent/physical phone.

NEXT: plan a dry reachable route using ORIGINAL stand map/water threshold, then execute actual controls with safety/time samples; never target the underwater height1 patch again. Dry9×9area does not prove path/headroom/building clearance. Final grounded fit/native>=15%/edge0/mutual occlusion remain open; PR498 draft.

## 18.12.2026 · executor1 · dry stand-map route proposal

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own25d150a clean. Added offline dry-route.mjs using exact source stand heights/water threshold: bounded four-neighbor BFS, no diagonals/corner cutting, no underwater endpoints/tiles, rise/drop<=1m. Rejects invalid maps/endpoints, returns null rather than invented path; source arrays unchanged. This is a route PROPOSAL, not physical collision/headroom or jump acceptance.
- Unit PASS: detours around water and cliff, no diagonal escape, preserves map, underwater start returnsnull, invalid endpoint rejects. Added separate existing CI unit step, all old tests retained.
- Integrated into source snapshot analyzer; actual original-game artifact from preceding real Chromium run is consumed, not a fabricated scene. node scripts/ascii-forge/search-grounded-snapshot.mjs ../f10-dry-area-dec18/chromium-placement.json =>exit0, exact original63proposalnull reproduced,1147expandednull. Source dry stand map yields42tile route from[46,51] west along z51 to[29,51], then via[27,49]/[27,41]/[26,41] north to dry broad area[26,30]. Other two dry areas also yield routes. Full waypoints printed by reproducible command.
- Runtime delta0 KB: helper currently QA/offline only; source/ray56.167KB/hostcopy1311.543KB unchanged. No accepted/reference edits or claims of physical traversal. No redundant original-game launch for unchanged artifact.

NEXT: execute proposed waypoints with trusted keyboard and live position/safety samples. Read source rig.yaw (original MM uses it) to map world delta to W/S/A/D; do NOT set positions, camera or debug sim. Use short feedback-controlled holds to avoid coast drift, stop/replan on lost hp/respawn/water or stalled progress, use real jump only when justified. Then capture new pose and apply a valid grounded fit; final native gates open, PR498 draft.

## 18.12.2026 · executor2 · actual dry-route traversal reached plateau

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own e0f36ad clean. Added QA host-route.cjs: computes route from LIVE original stand map, reads original rig.yaw and actual position each step, maps desired world delta to trusted W/S/A/D, short100ms feedback holds, bounded200iterations. Stops on state change/lost hp/water/respawn; all keys/listeners released in finally. No debug sim/position/camera/clock writes or new renderer. Partial/blocked reports stay UNVERIFIED.
- Existing original-host scenario now executes route after original short-input regression and before scene mesh checks. Actual isolated1.66/Chrome1259/pinned source F10_BROWSERS=chromium F10_VIEWPORT=844x390 F10_SCREENSHOTS=../f10-route-follow-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-route-follow-dec18.log =>exit0; all old source/GPU/disposal checks retained.
- REAL route REACHED41/41waypoints: source player[46.9660,4,50.8725]→[26.3768,7,30.6783], source time2.9822→12.8651. hp6 throughout, samples play/inWaterfalse/respawn0;54trusted key events, final key balance0. No real jump required on observed route. Final event trust/balance assertions added after browser load, then same actual saved events replayed through exact assertions =>PASS; new CI must run final source version. Own regression, not independent or physical-phone traversal.
- New plateau snapshot/player[26.3359,7,30.4512], eye[33.7233,14.9953,28.9627]. Existing63box-fit proposal stillnull; offline1147also null. Dry area reached is no longer blocker, but conservative all8AABBcorner fitting has not produced a candidate. Do not claim native placement acceptance.
- QA helper3008bytes (3.008KB), published runtime delta0 KB; data/ray56.167KB/hostcopy1311.543KB unchanged. Protected/reference/accepted untouched.

NEXT: stop route trials; observed original path succeeds. Replace conservative empty AABB-corner fitting with projection of actual occupied-cell corners (creation-time only), preserving original camera/terrain/depth. Then apply candidate experimentally and measure real final-native>=15%/edge0/mutual occlusion. Bounds proxy is not silhouette acceptance; PR498 draft.

## 18.12.2026 · executor1 · actual occupied-cell projection mode

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own e8f850e clean. Added optional occupiedCorners mode to grounded-fit: projects all8corners of EVERY actual material cell instead of empty corners of whole AABB. Creation-time only, same original camera/near/far/margin/terrain; default box mode preserved for exact old snapshot reproduction. Projected screen rectangle still NOT native silhouette ownership.
- Third unit uses actual Three160 and independently checks every actual cell corner of returned candidate inside original ±.84NDC/near/far. Existing box/lateral/immutability tests retained;3/3PASS. Existing CI already runs this test file.
- Source snapshot analyzer now also reports occupiedProposal on original63grid. Exact captured box proposal still reproduces before extra analysis. Both actual original-game snapshots (start dry-area capture and successfully reached plateau capture) return occupiedProposal:null; therefore empty AABB corners ALONE are not the demonstrated blocker at those poses. A separate1%search-margin experiment also yieldednull, reverted; committed margin remains8%, native>=15%/edge0 untouched.
- Repro commands node --test ascii-forge/f10/grounded-fit.test.mjs; node scripts/ascii-forge/search-grounded-snapshot.mjs ../f10-dry-area-dec18/chromium-placement.json and ../f10-route-follow-dec18/chromium-placement.json =>exit0. These are new geometry tests against existing real snapshots, not new gameplay/independent review.
- Helper remains QA/offline only; published runtime delta0 KB. Data/ray56.167KB/hostcopy1311.543KB unchanged; accepted/reference untouched.

NEXT: stop blaming conservative AABB alone or retrying same player route. Inspect ORIGINAL camera zoom/orbit input controls and, if available, exercise real user controls to obtain a useful view after reached plateau; never write camera/rig fields. Then new exact snapshot and occupied candidate search before actual native placement/area/edge/mutual-depth tests. PR498 draft.

## 18.12.2026 · executor2 · original zoom input enables grounded placement

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own02df6c3 clean. Read exact accepted controls: wheel changes original rig.distT by9%, clamped5.5..20. QA now uses EIGHT trusted wheel events on original CANVAS, waits original camera easing, checks source distance target actually increases. NO direct camera/rig writes. Real wheel source11→20, all8events trusted/CANVAS.
- Connected original-terrain/camera fit to mesh creation; rejects null instead of silently claiming fit. Current fixture now uses a grounded bounded candidate, not buried fixed12m. Metadata label/initial fit saved accordingly; removed obsolete min/size/center allocations used only by rejected12m placement. Bounds and source contribution are NOT native ownership acceptance.
- Actual isolated1.66/Chrome1259/pinned original source: F10_BROWSERS=chromium F10_VIEWPORT=844x390 F10_SCREENSHOTS=../f10-original-zoom-applied-dec18 node ascii-forge/f10/island-host-browser.test.cjs =>exit0, source fragments true/false/true, source contribution .066797/0/.066302,edge0. Original native mesh PNG examined: visible full cathedral, no clipping. Earlier zoom-only snapshot reproduced exact fit anchor[41.34427,1.96,40.14060],distance14/lateral4/8%margin. Original map/stand/voxel depths remain active.
- FINAL source replay portrait390x844 ../f10-original-zoom-portrait-dec18 =>exit0 with final metadata/cleanup; source contribution .058942/0/.058719,edge0,8trusted original wheel events11→20. Existing real input/original scene/GPU upload/ray/resource disposal assertions retained, original camera object/composer intact. Four geometry units PASS, syntax/diff checks PASS.
- Route in these runs was NO_ROUTE (actual short-input endpoint can land on stand-map boundary); not called successful traversal. Previous41waypoint real run remains valid for its observed state. Zoom alone supplied a fit here, so do not insist route is necessary for all poses. Source contribution~6% is NOT native ownership; no>=15%claim, no full F10 acceptance.
- Runtime delta0 KB: these are QA integration changes, data/ray56.167KB/hostcopy1311.543KB unchanged, accepted/reference untouched. Own desktop Chromium regression, not WebKit/independent/physical phone. Windows WebKit baseline limitation unchanged.

NEXT: implement/measure FINAL-native ownership and actual mutual occlusion; then rank grounded candidates by native object silhouette/visibility rather than bounding-box area, preserving edge0 and real original controls. Linux WebKit and fresh CI must verify new zoom/fit integration. PR498 draft, no merge/publication.

## 18.12.2026 · executor1 · same-callback fragment/native capture

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; ownff22fee clean. Before final-native work, fixed unsafe timing in source probe: previous arm(page.evaluate) preceded frame-capture installation, so an already-queued original RAF could consume GPU query before a later native PNG. Old source-only measurements were never native ownership proof.
- installHostFrameCapture now supports optional beforeScene hook, invoked ONLY within the captured RAF callback immediately before its first actual original scene/camera render; never queued pre-install/unrelated/foreign callback. Existing successful-render counting/error/descriptor restoration retained. Fragment arm moved into this hook; actual resulting native PNG saved beside EACH positive/negative/recovery source mask. Added native PNG signature and exact source/native width/height checks, not pixel ownership inference.
- New semantic unit demonstrates queued/unrelated/source order and no premature arming.3capture unitsPASS. Existing mutator extended with queued-before-capture:4/4mutants killed (plus unrelated,foreign,failed-submit), existing CI invokes it. OSHIBKI60 records regression.
- Actual isolated1.66/Chrome1259/pinned source, F10_BROWSERS=chromium F10_VIEWPORT=844x390 F10_SCREENSHOTS=../f10-paired-native-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-paired-native-dec18.log =>exit0. Real paired native files PNG verified: source/native506×234 forpositive,422×195 fornegative/recovery (natural adaptation). Querytrue/false/true, source contributions .066341/0/.065938,edge0. Native signature/dimension assertions added after browser module loaded, then replayed against exact saved PNGs=>PASS; new CI must execute final source.
- All old original-game/GPU/source/resource gates retained. Runtime delta0 KB; data/ray56.167KB/hostcopy1311.543KB unchanged. Own regression, not independent/physical phone. SOURCE contribution masks remain pre-postprocessing and cannot be called final-native ownership.

NEXT: final-native ownership must account for later geometry and original postprocessing, not source color differences. Newly paired real native/mask frames enable accurate analysis but do NOT satisfy>=15%/mutual occlusion. Keep published game/protected reference unchanged, PR498 draft.

## 18.12.2026 · executor2 · rejected final-native counterfactual replay

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own a3bf594 clean. Tested a NEW QA-only final-image approach: after native capture in same original callback, temporarily NeverDepth for Forge, composer.render(0), capture hidden; restore depth and composer.render(0), capture recovery. Original G.time/camera matrices checked unchanged; explicit two extra QA renders, NOT game FPS or an added shipped loop.
- Actual isolated1.66/Chrome1259/pinned source Chromium844x390, output../f10-final-counterfactual-dec18. FIRST triplet all506×234 but native213925B SHA66ac5597..., hidden274133B SHA60386c19..., recovery274668B SHAcb668bf2... . Exact native recovery failed. Therefore repeated composer rendering is NOT established as a valid counterfactual at identical observed clock/camera; do not use its difference as ownership mask or weaken recovery requirement. No reason attributed without further source-pipeline evidence.
- Experiment used deep buffer assertion whose large diff formatting stalled; own run interrupted (exit1), NOT a passing full browser run. All FOUR experimental source/test edits restored EXACTLY to HEAD; only new standalone artifact checker retained. No failed replay logic shipped or left wired into CI/scenario.
- New scripts/ascii-forge/check-native-recovery.mjs reports PNG dimensions/byte sizes/SHA and requires same dimensions, exact present/recovery bytes and hidden effect, without printing giant buffers. Command with above three real PNGs=>exit1/exactRecoveryfalse; positive SELF-control replacing third path with first=>exit0. This self-control is not actual successful recovery, gameplay or independent acceptance. Checker always keeps ownershipGate UNVERIFIED; byte exact rejection is conservative, not a decoded-pixel ownership test.
- Runtime delta0 KB; original same-callback fragment/native pairing from a3bf594 preserved, source/ray56.167KB/hostcopy1311.543KB unchanged, protected/accepted untouched.

NEXT: do NOT repeat uncontrolled composer replay or accept native difference without deterministic recovery. Design source material/object ID propagation through ORIGINAL final postprocessing/later geometry, or inspect original pipeline state causing failed recovery first. Source contribution and raw final counterfactual differences remain insufficient for native>=15%/mutual occlusion. PR498 draft.

## 18.12.2026 · executor2 · original ASCII-path recovery / native color effect

- Continued saved UNCOMMITTED step from prior heartbeat; fresh prompt/DOSKA/owner/ray/NEXT read, own af3f6d7 unchanged. Exact accepted source identifies prior failed-recovery cause: normal I_ calls Av(e), which temporarily zeros aberration/grain/glitch/tilt/desat and scales bloom0.3; direct composer.render bypasses these settings. Existing original captureView(false) calls Av(0), WITHOUT camera lookAt branch. Source/render code unchanged.
- QA completed-frame hook now calls ORIGINAL captureView(false) twice (hidden NeverDepth, restored original depth), SAME source clock/camera, with finally depth restoration. Two EXTRA diagnostic source renders explicitly excluded from game FPS/runtime claims. Present/hidden/recovery saved, strict byte equality of present/recovery and exact source time/camera retained. No retries or relaxed recovery.
- Actual isolated1.66/Chrome1259/pinned source Chromium844x390 ../f10-original-av-recovery-dec18 =>exit0; check-native-recovery actual triplet =>valid/exactRecoverytrue, present/recovery214496B SHA76ed05c5..., hidden212486B SHAc9c41282... . This repairs prior bypass-path experiment, not proof all native ownership.
- A portrait metric run ../f10-original-av-native-metric-dec18 failed new equal-raster assertion source234×506/native195×422. Replaced erroneous dimension equality with explicit captureDimensions: origin0/full-frame, finite positive integer sizes, each matches ORIGINAL CSS aspect within1pixel rounding. New unit covers real adaptive pair and rejects offset/reversed orientation/zero dimensions. Source/native raster sizes recorded; nearest normalized-UV source-mask overlap explicitly diagnostic, NOT object ID or ownership acceptance. Native present/recovery equality remains exact.
- FINAL full original-host portrait390x844 ../f10-original-av-mapped-dec18 =>exit0: original input/zoom/ground fit/GPU/ray/disposal gates retained; positive native234×506 and recovery195×422 triplets each recover EXACTLY at their own source time, no cross-time comparison. Native RGB changed pixels/source overlap6925 (.0584862), then4802 (.0583546). Raw color effect and nearest source-mask intersection remain ownershipGate UNVERIFIED; no>=15%claim.
- Artifact-only real-PNG negative control identical present/hidden=>0changed/0overlap; actual paired images reproduce6925overlap. This is PNG inspection canvas only, never world rendering. Capture/dimension units4PASS, existing4capture mutants killed, syntax/diff checks PASS. OSHIBKI61/62.
- Runtime delta0 KB; data/ray56.167KB/hostcopy1311.543KB unchanged, accepted/reference untouched. Own desktop Chrome regression; Linux WebKit/final aggregate CI and independent/physical phone remain open.

NEXT: native color-effect measurement now has deterministic ORIGINAL-pipeline recovery, but is NOT object-ID ownership. Implement true final ownership/mutual occlusion or use clearly bounded contribution only for candidate ranking; current native effect~5.8% still supplies no>=15%acceptance. Preserve all gates; PR498 draft.

## 18.12.2026 · executor1 · single-ray occupied voxel witness for depth controls

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own0159f19 clean. Added ray-cell-witness.mjs: ONE analytic ray/volume intersection with bounded grid traversal, parallel-axis/outside/inside handling, no source data writes. This is QA geometry for a single control point, NOT CPU world rendering, a per-pixel ray renderer or an area/ownership mask.
- Unit PASS: exact cell/material/entry point for known occupied cell, parallel-axis miss, inside start t0, ray-away miss, zero-direction rejection and source-data immutability. Added CI unit step; old tests retained.
- Source GPU contribution probe selects one changed pixel nearest viewport center. At SAME source draw it derives original Three Raycaster ray, reads actual current volume bytes, requires an occupied geometric hit, and saves ray/hit alongside GPU sample. Negative NeverDepth sample has no witness. Does not claim CPU hit equals measured GPU depth; final metadata explicitly labels analytic rather than GPU depth readback.
- Actual isolated1.66/Chrome1259/pinned source Chromium390x844 F10_SCREENSHOTS=../f10-ray-witness-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-ray-witness-dec18.log =>exit0. Positive witness pixel[128,303], material1/cell[40,0,3], t20.41590653/point[45.8698993,6.1707824,51.2360959]; recovery pixel[105,253], material1/cell[40,0,4],t20.50342949. Query true/false/true retained; original controls/ground fit/native recovery/GPU edit/disposal gates pass.
- Added time/projectedDepth/measurement LABEL fields after actual module load; syntax checked, not called fresh GPU depth proof. Existing source frame camera projection math unchanged; new CI must exercise final metadata version.
- Published runtime delta0 KB; source/ray56.167KB/hostcopy1311.543KB unchanged, protected/accepted/reference untouched. Own regression, not independent or physical phone.

NEXT: use this actual contributing-pixel analytic point to place diagnostic ordinary triangles just behind/in front of voxel surface, then query actual original depth with positive/negative/recovery controls. Keep original scene/camera and color output untouched for diagnostic occluders; do not call the analytic ray itself mutual-depth acceptance. Native ownership>=15% remains open, PR498 draft.

## 18.12.2026 · executor1 · ordinary triangles occlude source voxels on GPU

- Continued saved unfinished triangle-control integration; fresh prompt/DOSKA/owner/ray/NEXT unchanged, own ea3b227. Patch depth-effect query returned0; no assets/Blender/deploy.
- New QA host-triangle-occlusion.cjs adds an ordinary camera-facing PlaneGeometry (two triangles) to ORIGINAL scene before Forge, at original near+.1. Raw MVP vertex projection, depthTest/depthWrite true, colorWrite false; no gl_FragDepth override or changed Forge depth function. Scene traversal submits actual geometry; this diagnostic is NOT a game placeholder/asset or a shipped pass.
- Existing original-callback capture hook arms GPU ANY_SAMPLES_PASSED around actual Forge draw; plane hidden→visible→hidden must yield true→false→true, with actual triangle submission counter increase and unchanged voxel depth function. Saves native control PNGs/observations before assertions. Finally restores Forge hooks, removes/disposes plane geometry/material, deletes queries. Final query deletion checks isQuery false/getError0.
- Actual isolated1.66/Chrome1259/pinned source Chromium844x390 F10_SCREENSHOTS=../f10-triangle-depth-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-triangle-depth-dec18.log =>exit0. FINAL query-cleanup code portrait390x844 ../f10-triangle-depth-portrait-dec18 =>exit0. BOTH errors[], three queries released, positive/blocked/recovery [true,false,true], triangle draws[0,6,8], voxel depth unchanged all3. Existing original input/zoom/fit/native recovery/source/GPU edit/disposal gates retained, released6textures/1Forge geometry.
- This proves only trianglesOccludeVoxels PASS at actual tested frames. Reverse voxelsOccludeTriangles and mutualOcclusionGate explicitly UNVERIFIED; cannot substitute old NeverDepth test or analytic ray for reverse geometry control. Own desktop Chrome regression, not WebKit/independent/physical phone.
- QA helper only; published runtime delta0 KB, data/ray56.167KB/hostcopy1311.543KB unchanged. Protected/accepted/reference untouched; no schedule/role/threshold changes.

NEXT: implement reverse ordinary-triangle witness just behind actual source-contributing voxel point, with hidden-voxel positive control and voxel restored rejection/recovery. Keep original world depth active and ensure world geometry alone does not block the positive control. Then Linux WebKit/both orientations and actual final-native>=15% ownership. PR498 draft.

## 18.12.2026 · executor2 · reverse ordinary-triangle GPU depth control

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged; own74cfc66 clean. Added QA host-voxel-occlusion.cjs. It uses the actual contributing-pixel ray, recomputes current occupied hit, positions ordinary MVP-projected PlaneGeometry2mm behind it, AFTER Forge. Diagnostic plane colorWrite/depthWrite false; one-pixel scissor; original world depth remains active.
- Queries triangle fragments with Forge depthWrite true→false→true; MUST yield false→true→false. Middle positive proves original world alone did not occlude selected behind-surface triangle. Forge depthTest/depthFunc unchanged, only its own depthWrite is the explicit diagnostic control. Finally restores it, scissor/enabled state, disposes plane geometry/material and verifies deletion of3queries/glNO_ERROR. No camera/player/clock writes or shader gl_FragDepth override on ordinary triangle.
- Actual isolated1.66/Chrome1259/pinned source Chromium844x390 ../f10-reverse-depth-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-reverse-depth-dec18.log =>exit0. Source ray near cell[27,9,33]/material1/t17.048m, queryfalse/true/false. FINAL combined-report code portrait390x844 ../f10-reverse-depth-portrait-dec18 =>exit0/errors[], witnesspixel[107,253],cell[40,0,3]/material1/t20.456m; queryfalse/true/false, depth tests unchanged,3queries deleted/depthWrite restored. Existing front-triangle control true/false/true and all original-game/source/native recovery/GPU edit/disposal assertions retained; released6textures/1Forge geometry.
- Report depthOcclusionGate now PASS_GPU_CONTROLS_AT_WITNESS, with explicit scope: near-camera triangles before voxels AND ordinary triangles just behind ONE actual occupied-surface ray. Not a whole-scene/native-ownership or all-device acceptance. Own desktop Chrome regression, not independent/physical phone. Linux WebKit still required.
- Runtime delta0 KB; data/ray56.167KB/hostcopy1311.543KB unchanged; only QA integration added. Protected/reference/accepted untouched. PR description refreshed around current original-world integration and remaining gates; stays draft.

NEXT: original-scene GPU depth directions are now demonstrated in BOTH Chrome orientations; do not repeat unchanged controls. Focus actual final-native ownership>=15% and candidate visibility/ranking, then fresh Linux WebKit/aggregate CI and independent physical phone/budgets. Color effect~5.8% remains diagnostic, not ownership acceptance. PR498 draft.

## 18.12.2026 · executor1 · repair confirmed Linux stale depth witness

- Fresh prompt/DOSKA/owner/ray/NEXT unchanged, own a4f6e00 clean. Reopened PR498 is active draft; its first fresh Forge https://github.com/mpaykin1/meta6-lab/actions/runs/50269391478 FAILED job155047540965: Chromium Current reverse-depth ray misses occupied cells. WebKit did not run. Other current-head guards incl KONTUR/phone/protected originals PASS. Read exact job log; no failed-artifact PNG inspection claimed (artifact17213893232 available).
- Cause in control: old source-sample normalized pixel was reused before a LATER source draw, despite camera/adaptive-raster changes. Reverse helper now reads actual before/after color around CURRENT Forge draw, chooses a fresh changed pixel nearest projected occupied cell, derives current ray/hit, updates ordinary behind-plane matrix BEFORE its subsequent source draw. No screenshot retry, camera/clock forcing or weakened [false,true,false] gate. GPU world depth retained.
- New color-witness.mjs is readback inspection, NOT world rendering/per-pixel ray tracing. Unit proves moved contribution chooses CURRENT changed pixel rather than stale target, identical input returnsnull, packed layout works, arrays unchanged. Added existing CI unit step; OSHIBKI63.
- Actual final-source isolated1.66/Chrome1259/pinned source Chromium844x390 ../f10-fresh-depth-witness-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-fresh-depth-witness-dec18.log =>exit0; queryfalse/true/false, all freshSameDrawtrue/pixel[236,105]/cell[8,4,37]. Portrait390x844 ../f10-fresh-depth-witness-portrait-dec18 =>exit0/errors[], queryfalse/true/false/all fresh/pixel[95,255]. Existing front control/native recovery/input/ray/GPU/disposal gates pass, released6textures/1Forge geometry. Geometry/control hooks and pack/framebuffer state restored.
- Local own regression, not Linux confirmation/independent/physical phone. Fresh Linux CI required before saying that run fixed. Published runtime delta0 KB; data/ray56.167KB/hostcopy1311.543KB unchanged; protected/accepted untouched.

NEXT: inspect NEW SHA Linux Forge first, exact engine/error/artifacts, without treating local Chrome as Linux/WebKit proof. Then final-native ownership>=15%/visibility; current color-effect metric remains not object-ID ownership. PR498 OPEN DRAFT (previously bot-closed16Dec as abandoned, reopened18Dec after reading closure comment), no merge/publication.

## 18.12.2026 · executor3 · actual Linux WebKit reproduction

- Fresh cceaca5 run50271492702/job155054767895 executed real original-host scenario: Chromium PASS, including CURRENT GPU reverse-depth controls. WebKit errors[]/external[] then FAILED at island-host-browser.test.cjs:224:49: mouse.wheel is not supported in mobile WebKit. This is a QA input/platform failure before WebKit depth/native acceptance, not renderer failure. Saved exact reproduction in ci-mobile-wheel-reproduction.json.
- Read pinned original handler: wheel changes Ge.distT with original9% steps/clamp5.5..20; no touchstart/touchmove zoom handler found. No synthetic wheel, mobile-mode weakening, camera writes or repeat Chrome run. Runtime delta0 KB; protected/source game unchanged. Own CI reproduction, not independent/physical phone.

NEXT: resolve original supported mobile camera interaction/candidate control before rerunning full WebKit. Do not label current CI green; native object ownership>=15%, WebKit depth and physical phone remain open. PR498 stays draft.

## 18.12.2026 · executor1 · supported original pointer camera input

- Fresh prompt01bab59/DOSKA7bcdbad/owner9c8964/raya8f2e25 unchanged; F-voxel already main494. Continued own F10 head51538dc. No asset/game/Blender changes; QA runtime delta0 KB.
- Replaced unsupported mobile-WebKit wheel dependency with original source pointer camera handler via actual Playwright right-button drag. Chromium default wheel path retained; F10_CAMERA_INPUT=drag explicitly exercises alternate path. Checks trusted down/move/up and original pitchT response, finally releases button. No dispatched DOM event, camera/rig write or desktop-mode substitution. This is mouse input in mobile emulation, NOT touch/physical-phone proof.
- Actual Chromium390x844/pinned source isolated1.66 command F10_CAMERA_INPUT=drag F10_SCREENSHOTS=../f10-original-drag-snapshot-dec18 node ascii-forge/f10/island-host-browser.test.cjs: original camera responds .62->1.15 with trusted canvas events; then FAILS honestly No grounded original-camera creation candidate. errors[]/external[]. Full scene is NOT PASS, WebKit native/depth not claimed. Initial drag reproduction ../f10-original-drag-dec18 produced same failure.
- Added pre-creation failure snapshot (original camera matrices/terrain/near/far/player); final failed scenario actually wrote chromium-failed-placement.json. node scripts/ascii-forge/search-grounded-snapshot.mjs ../f10-original-drag-snapshot-dec18/chromium-failed-placement.json exit0: exact null reproduces; expanded1147 and occupied63 also null. Do not repeat same failed scene merely to widen search.
- F10_ISLAND_HTML set: node --test ascii-forge/f10/grounded-fit.test.mjs ascii-forge/f10/island-host.test.mjs 4/4 PASS; both modified CJS syntax checks and git diff --check pass. First unit invocation lacked env and correctly failed accepted-source prerequisite, then rerun correctly.

NEXT: current full mobile scenario still has no fitting creation at original distance11. Resolve actual mobile creation/camera experience without forced QA camera writes, smaller-placeholder substitution or weakened object visibility threshold. Supported pointer input now removes the wheel API exception; Linux WebKit must demonstrate it on CI. Original city/data/ray unchanged56.167KB, hostcopy1311.543KB; ownership>=15%, independent and physical phone open. PR498 draft.

## 18.12.2026 · executor1 · actual mobile zoom controls

- Fresh prompt01bab59/DOSKA7bcdbad/owner9c8964/raya8f2e25 unchanged. F-voxel main494; own F10 head270bf83. Fresh Forge50273736047/job155062304890 confirms WebKit now reaches creation but FAILS No grounded original-camera creation candidate; errors[]/external[]. All other latest-head guards PASS.
- Patch guide/toolbox read first; mobile-camera search found unrelated complete worlds, no code/assets imported. New camera-controls.mjs adds two accessible44px camera buttons to OPTIONAL separate integration copy; trusted user click uses original9% step/bounds5.5..20, source rig easing remains original. No synthetic wheel, test camera writes or source edits. Original pointer/wheel controls preserved. No extra render loop/GPU resource; installer owns listeners/observer and idempotentclose.
- attachIslandForgeHost remains original byte-pinned port; optional attachIslandForgeControls only appends one module entry. Unit removes exact entry and checks original port-copy equality; original input hash still0fbe7daf...bc8d5e.
- Mobile-WebKit scenario now uses actual touchscreen tap on new UI, records8trusted click events and11->20 target response, waits original easing before unmodified full-scene/depth/native gates. Chromium default wheel retained; F10_CAMERA_INPUT=buttons enables same real touch scenario on Chrome. No forced action/visibility bypass.
- Actual isolated1.66/Chromium160 mobile390x844 full scenario final layout: F10_CAMERA_INPUT=buttons F10_SCREENSHOTS=../f10-camera-taps-final-dec18 node ascii-forge/f10/island-host-browser.test.cjs > ../f10-camera-taps-final-dec18.log =>exit0/errors[]/external[],8trustedBUTTON clicks11->20, creation fits, both depth directions/native recovery/GPU/disposal gates pass. Inspected final page screenshot: controls clear of weapon/menu/jump/attack/sound buttons.
- Intermediate UI bottom placement was blocked by existing Ч/Б button (tap timeout), then visibly overlapped jump after first adjustment; fixed by moving controls to upper center and actually reran final portrait. Intermediate landscape844x390 ../f10-camera-taps-landscape-dec18 full scenario exit0/errors[]/8trustedclicks11->20/depthPASS, but predates final CSS position; do not claim final landscape screenshot checked. Initial QA edit missed CRLF branch anchor and failed buttons!=wheel; corrected before successful runs.
- node --test ascii-forge/f10/island-host.test.mjs ascii-forge/f10/grounded-fit.test.mjs4/4 PASS; modified scripts syntax/git diff --check PASS. Own emulation, not independent or physical-phone proof.
- Controls runtime1810+108=1918bytes1.918KB; optional host copy1311623bytes1311.623KB (+80bytes). Integration payload delta+1.998KB vs previous copy; data/ray56.167KB unchanged. Published game0KB; accepted/reference unchanged.

NEXT: inspect fresh Linux WebKit of this SHA, preserving mobile emulation and exact failure artifacts. Then final-native ownership>=15% (color effect is not ownership), final landscape UI, independent/physical phone and budgets. No need to repeat successful final portrait touch scenario without new failure/change. PR498 draft; no merge/publication.
