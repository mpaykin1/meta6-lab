# F-voxel · Codex ascii-codex-2

Приоритет и рендер: свежие `conveyor/DOSKA.md`, `ASCII_CODEX.md`,
`ascii-forge/NEXT.md` и `rules/01-stil-i-grafika/VOKSELNYY_LUCH.md`.
F3/F8 уже в main (#493); старые предположения об отсутствии сборщика не применять.

## Сохранённый шаг · 12.12.2026

- Созданы claim/work `ascii-forge/F-voxel`; задача зарегистрирована одной строкой
  в main ZADACHI.md коммитом `09c28c373c3638de4666e43a582118cbfac666eb`.
- Patch guide/toolbox проверены. Его voxel-destruction — другая технология;
  внешние модули/ассеты не импортированы. Берётся точный эталон владельца.
- `ascii-forge/voxel/index.html` — пока только побайтная исходная копия
  `reference/atlas-lithium-3/index.html`: 114730 байт,
  SHA-256 `a1ee05d7e6af9493bf19853f92201eb10c9511c2aa2ea4cc2b477a8887efa24f`.
  Эталон не менялся. Атрибуция Lithium / Sam Berkebile, NOTICE и Apache-2.0 сохранены.
- Это НЕ готовая Кузница и не новый визуальный/телефонный PASS. Parser/assembler
  ещё не подключены, штампы/рост отсутствуют. Базовая витрина известным образом
  превышает лимит треугольников телефона; публикация не выполнялась.

## Точный следующий шаг

1. Переиспользовать `parser.js`, `assembler.js`, seed/сокеты/проверку пересечений F3.
   У assembler фабрика `create(THREE, options)` возвращает object/sockets/solidBoxes;
   нужен адаптер voxel-штампов, а не вторая независимая система сборки.
2. Сделать три неплоских штампа готического собора с контрактом
   `part(put, origin, seed) → {sockets, size}` и ростом слоями для фразы
   «построили готический собор». Не заменять готовую деталь голым кубом.
3. Урезать избыточные траву/листья/сетку/стриминг по VOKSELNYY_LUCH.md;
   сохранить R8UI, dirty 8³ uploads, scissor, gl_FragDepth и единый цикл.
4. Chromium + WebKit 390×844 с занятыми t/P/g/W/H: 0 ошибок, настоящий объект
   ≥15% кадра, варианты/рост/dirty-upload; telefon-bez-tormozov только с реальным PASS.
   Принятые игры/эталон не менять. Новая игра публикуется на Patch, когда играет.

C06 сохранён отдельно в skills `b1cf5d7`: усилены native/page capture; WebKit
CI ещё требует проверки, прежний пустой page-world не скрывать успехом другого прогона.
