# ASCII-Кузница — план и прогресс

Промпт: [work-notes/ai/prompts/ascii-forge-bot.md](../work-notes/ai/prompts/ascii-forge-bot.md)

Бот внутри игры: игрок пишет фразу, бот строит живой 3D-ассет в ASCII-виде принятого «Острова сумерек» 0.7.7.

## Сделано
- F1.1: перенесены исходные модули Real ASCII Converter без изменений; [коммит переноса в истории рабочей ветки](https://github.com/mpaykin1/meta6-lab/commits/work/ascii-forge/F1/). Исходный [коммит](https://github.com/mpaykin1/skills/commit/4b887508bfd2f7b146838241e0f1f00bb00daa6b).

- `vendor/three-ascii.mjs` — исходный Git blob SHA `151a77dcd44229c730cc82e8df18bc288c0b253a`.
- `vendor/surface.mjs` — исходный Git blob SHA `e7d1550a9876132596cac48f7867060ee08c7cfd`.
- `vendor/three-bridge-source.mjs` — исходный Git blob SHA `171f9101c6005a205175ef9fd02dff5c84aaff75`.

## Следующий шаг
F1.2: подготовить `ascii-forge/index.html` и локальный Three.js 0.160.0 (из разрешённого исходника, без CDN). В единственном цикле кадра подключить `vendor/three-ascii.mjs` через createAsciiConverter(THREE,{mode:'replace'}), scan(scene), update по игровому времени. Создать атмосферную 3D-сцену, плавную камеру, иконку-перо и меню фразы; не вводить второй ASCII-шейдер. Проверить браузером отсутствие сетевых запросов, ошибок и сравнить визуально с 0.7.7, включая ×3 фрагмент. F1 пока не закрыт; сцена и браузерная проверка ещё не выполнены.
