# ПРИМЕРЫ КОДА — бери и вставляй в любую игру

Рабочий код к трём правилам. Без библиотек и без привязки к жанру.

| Файл | Что даёт | Правило |
|---|---|---|
| [knopki.mjs](knopki.mjs) | умная кнопка, удержание, джойстик под пальцем, «движется туда, куда тянешь», автоприцел, кнопка атаки | [УМНЫЕ КНОПКИ](../02-igrovye-mekhaniki/UMNYE_KNOPKI.md) |
| [syuzhet.mjs](syuzhet.mjs) | задания, метки, выбор поступком, финалы, бесконечные круги, сохранение | [СЮЖЕТ ИЗ ОТНОШЕНИЙ](../04-syuzhet-i-scenarii/SYUZHET_IZ_OTNOSHENIY.md) |
| [primer-tri-igry.mjs](primer-tri-igry.mjs) | три разные игры на одном движке: подводный город, сказочный лес, космическая станция | то же |
| [bot.mjs](bot.mjs), [mir.mjs](mir.mjs) | бот, который сам проходит круги; поиск пути | [БОТ СЮЖЕТА](../06-rabota-ii-s-kodom/BOT_SYUZHETA.md) |
| [zhivye-massy/](zhivye-massy/) | поля травы, стаи, стада, потоки: 45 движений, 30 миров, сутки с восходом, закатом и луной | [ЖИВЫЕ МАССЫ](../01-stil-i-grafika/ZHIVYE_MASSY.md) |
| [udacha-i-teplyy-zvuk/](udacha-i-teplyy-zvuk/) | живые слои Mayhem City: удача и Кураж по сложностям, перемотка, тёплый звук, оптимизация далёкой логики + 4 бота (удача, проходимость лёгкой, длинные кадры, утечка звука) | [ЛЁГКАЯ СЛОЖНОСТЬ](../02-igrovye-mekhaniki/LEGKAYA_SLOZHNOST_UDACHA.md), [ТЁПЛЫЙ ЗВУК](../03-muzyka-i-zvuk/TEPLYY_ZVUK.md), [ОПТИМИЗАЦИЯ](../05-proizvoditelnost-i-razvitie/OPTIMIZACIYA_KAZHDYY_VITOK.md) |
| [mayhem-syuzhet/](mayhem-syuzhet/) | шесть сюжетных слоёв Mayhem City: живой спутник и его смерть, провал голосом персонажа, диалог на каждом повороте, приказ-звонок, живой город (свидетели, будки, радио, дневник, похороны), главы с непредсказуемым началом | [КАЖДЫЙ ПОВОРОТ — СЦЕНА](../04-syuzhet-i-scenarii/SYUZHET_ZHIVOY_MIR.md) |
| [krugi-i-lor/](krugi-i-lor/) | бесконечные круги (тон победителя, спутник погиб в каждом 3-м круге, правда, провалы, звонки, главы, непредсказуемые начала) + банк диалогов с лором и проверкой улик + 4 темы (город, море, лес, космос) + тест 12 кругов + скрипт перечня | [КРУГИ](../04-syuzhet-i-scenarii/BESKONECHNYE_KRUGI.md), [ЛОР](../04-syuzhet-i-scenarii/DIALOGI_RASKRYVAYUT_LOR.md), [СВОД](../04-syuzhet-i-scenarii/SVOD_SYUZHETNOY_IGRY.md) |
| [beskonechnye-tajny/](beskonechnye-tajny/) | память, реплики без повтора, возвращение людей, тайна из трёх частей, сломанный факт + test.mjs | [ЖИВОЙ ГРУЗ, план сюжета](../08-pravila-otdelnyh-igr/ZHIVOY_GRUZ_PLAN_SYUZHETA.md) |
| [ii-personazhey/](ii-personazhey/) | мозги персонажей без нейросетей: спутник, враг, прохожий и свидетель, помощник, погоня, пуля в миллиметре, контроль качества, «далёкое думает реже» + тест в мире на клетках | [ИИ ПЕРСОНАЖЕЙ](../02-igrovye-mekhaniki/II_PERSONAZHEY.md) |
| [dvizhok-sverhu/](dvizhok-sverhu/) | движок вида сверху: fizika, oruzhie, fx, kamera, mir-kuski, polet, znachki, ui + test-dvizhok | [ДВИЖОК ВИД СВЕРХУ](../02-igrovye-mekhaniki/DVIZHOK_VID_SVERHU.md) |
| [mir-i-zhiteli/](mir-i-zhiteli/) | мир по seed, транспорт по полосам и пешеходы, розыск, HUD, погода, места с услугами + test-mir | [МИР И ЖИТЕЛИ](../02-igrovye-mekhaniki/MIR_I_ZHITELI.md) |
| [zhivoy-dialog/](zhivoy-dialog/) | проверка диалога: пафос, правда жизни, ритм, реакция собеседника + test-dialog | [ЖИВОЙ ДИАЛОГ](../04-syuzhet-i-scenarii/ZHIVOY_DIALOG.md) |
| [lor-v-dialogah/](lor-v-dialogah/) | проверка подробностей в диалогах любой игры: подробность в сцене, доля тайны, возвраты, версии, варианты | [ЛОР В ДИАЛОГАХ](../04-syuzhet-i-scenarii/LOR_V_DIALOGAH.md) |
| [pogonya-i-sezony/](pogonya-i-sezony/) | погоня и времена года: время, следы, лёд/киты/льдины, поезда, волки, оружие, город и свет, враги, режиссёр с разговорами, гибридная графика + 124 проверки + 13 мутаций + три пробы целиком | [ПОГОНЯ И СЕЗОНЫ](../02-igrovye-mekhaniki/POGONYA_I_SEZONY.md), [ГИБРИД](../01-stil-i-grafika/GIBRID_GPU_2D.md), [ПРЕЗЕНТАЦИЯ](../04-syuzhet-i-scenarii/PREZENTACIYA_KRUGI.md) |
| [perenos/](perenos/) | сверка переноса игры в правила: полнота, правило, код + тест; карта на 244 пункта; учебный пример | [ПЕРЕНОС В ПРАВИЛА](../06-rabota-ii-s-kodom/PERENOS_V_PRAVILA.md) |
| [udacha/](udacha/) | удача и Кураж отдельным модулем: правила по 5 сложностям, пуля в миллиметре, твёрдая рука, перемотка, тексты меню + тест | [ЛЁГКАЯ СЛОЖНОСТЬ](../02-igrovye-mekhaniki/LEGKAYA_SLOZHNOST_UDACHA.md) |
| [teplyy-zvuk/](teplyy-zvuk/) | тёплый звук отдельным модулем: тракт, мягкие тона и шумы, ноты без утечек, сигналы, радио с развитием + тест на поддельном AudioContext | [ТЁПЛЫЙ ЗВУК](../03-muzyka-i-zvuk/TEPLYY_ZVUK.md) |
| [playgama-dva-yazyka/](playgama-dva-yazyka/) | загрузчик Playgama, сборка англ. версии и архива, бот обеих языковых версий | [ДВА ЯЗЫКА И СБОРКА](../07-publikaciya-playgama/DVA_YAZYKA_I_SBORKA_PLAYGAMA.md) |
| [playgama-qa/](playgama-qa/) | бот проходит 59 проверок QA Tool Playgama: реклама в 4 исходах, пауза, громкость, сохранение, языки, 3 экрана; к игре подключается адаптером | [ПРОВЕРКА PLAYGAMA](../07-publikaciya-playgama/PROVERKA_PLAYGAMA_QA.md) |
| [index.html](index.html) | всё вместе, играется на телефоне | |

**Поиграть:** https://mpaykin1.github.io/meta6/rules/primery-koda/

Графика в примере учебная. В настоящей игре действуют правила графики (GRAF, ЗНАЧКИ, НЕ КВАДРАТИКИ).

## Как сделать свою игру (шаги для GPT, по одному за запуск)

1. Прочитать три правила из таблицы и `primer-tri-igry.mjs`.
2. Добавить в `THEMES` свою тему: кто приказывает, кого везём, кто свидетель, слова, значки. Запустить `node test.mjs`.
3. Заменить `mir.mjs` своим миром с теми же функциями: `hero`, `input`, `freePlace`, `field`, `walk`, `alarm`, `step`.
4. Придумать каждому заданию свою игру и поворот, написать `start` и `tick`. После каждого задания запускать бота.
5. Подключить кнопки из `knopki.mjs`: список `when / icon / run` под свои ситуации.

Нашёл ошибку: исправь сам, добавь проверку в `test.mjs` и порчу в `mutate.mjs`, потом отчитайся со ссылкой на коммит.

## Проверка

```
node rules/primery-koda/test.mjs     # кнопки + 3 игры × 4 прогона × 8 кругов
node rules/primery-koda/mutate.mjs   # 9 порч кода, все должны быть пойманы
```

## Смешай миры — смешивание стихий как главное действие игры

Играть: https://mpaykin1.github.io/meta6/smeshat-miry/ · код: [smeshat-miry/index.html](smeshat-miry/index.html) · бот-проходчик: [test-bot.cjs](smeshat-miry/test-bot.cjs). Проба, решение владельца ожидается.

Для любой игры, где одно вещество меняет другое. Карта хранит два слоя: `A` — что было, `B` — что принесли. Новая капля сдвигает слои, поэтому смеси можно смешивать дальше без новых правил:

```js
A = mix(A, B, w);          // прежний верх становится основой
B = mix(B, принесённое, w); // w плавно растёт от центра пятна
// вещь видна только в своей смеси: вес = A[куда] * B[что принесли]
```

Управление: вести пальцем — лететь, тап — взять, ещё тап — выпустить. Обучение показывает рисованная рука, без текста. Сборка: `node rules/primery-koda/zhivye-massy/sobrat.mjs smeshat-miry/index.html ../smeshat-miry/index.html arhitektura.mjs`.
