# ASCII-Кузница — план и прогресс

Промпт: [work-notes/ai/prompts/ascii-forge-bot.md](../work-notes/ai/prompts/ascii-forge-bot.md)

Бот внутри игры: игрок пишет фразу («прилетел дракон», «построили готический город»), бот строит живой 3D-ассет в ASCII-виде принятого «Острова сумерек» 0.7.7.

## Сделано
(одна строка на шаг со ссылкой на коммит)
- Проверено Claude 04.12.2026: work/ascii-forge/F1 (сцена, перо, ASCII-проход) запускается в Chromium 390×844 без ошибок; work/ascii-forge/F2 (словарь 3 сущностей); work/ascii-forge/F-word-dawn (свойство «рассветный»). Ничего не влито в main и не опубликовано.
- 04.12.2026 решение владельца: бот собирает объекты из деталей — каталог ascii-forge/PARTS.md. Учителя не делать.
- 04.12.2026 решение владельца: максимальное разнообразие и гиганты — готика, мосты и виадуки, статуи и памятники, цветы, деревья, листья, трава, перья, костры, огни, факелы, огнемётные струи, пожары (PARTS.md разделы 9–12 + ГИГАНТЫ, участки P-bridge-*, P-statue-*, P-flower… P-fire-*, F-giant).

## Следующий шаг (Claude, 04.12.2026)
Порядок и полосы — единая доска https://github.com/mpaykin1/skills/blob/main/conveyor/DOSKA.md . Codex: F-merge (влить F1, F2, F-word-* в main) → F3 сборщик → F8 бот → F10. ChatGPT: F2b, P-детали из PARTS.md (до F3 — на временной подставке), F6, F7. Новые F-word-* до сдачи F3 не брать.

## P-arch-roof — gpt-8d43ac
- Сделано, шаг 1/3: `ascii-forge/parts/architecture/roof.js` — три объёмных варианта (готика, мансарда, пагода), seed, рельеф черепицы, сокеты. Коммит: [история рабочей ветки](https://github.com/mpaykin1/meta6-lab/commits/work/ascii-forge/P-arch-roof/).
- Следующий шаг 2/3: создать временную сцену `ascii-forge/parts/architecture/roof-demo.html` с тремя вариантами, используя существующий GPU Real ASCII renderer из work/ascii-forge/F1 (только чтение); показать крыши на опоре, проверить сокет facade и отсутствие просвечивания, сделать скриншот ×3 в Chromium и iPhone WebKit. После этого шаг 3: проверка и PR. В main не сливать.
