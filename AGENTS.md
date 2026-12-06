## УЛУЧШАТЕЛЬ ИГР И СЮЖЕТА — универсальные правила для любой игры (владелец, 01.12.2026)
Все сохранённые улучшения игр и исправления сюжета сведены в универсальные правила (17 разделов, у каждого ID, проверка и источник): [automation/uluchshatel/PRAVILA.md](https://github.com/mpaykin1/meta6-lab/blob/main/automation/uluchshatel/PRAVILA.md). При доработке любой игры МГ/МГЛ — пройти их все (PASS / FAIL / N/A). Новое улучшение в одной игре, которое поможет другим, — сразу новое правило там же (без имени игры). Скил ChatGPT «Улучшатель игр и сюжета» строится и развивается по карточке [Z24](https://github.com/mpaykin1/meta6-lab/blob/main/automation/zadachi/Z24_ULUCHSHATEL.md).

## УДЕРЖАНИЕ (правило владельца, 06.12.2026)
Все игры: геймплей с первой минуты (без долгих логотипов и заставок); туториал порциями по ≤ 3 механики и визуальный, без чтения; демо лёгкое и проходимое, сложность растёт очень медленно; «платная» смерть — собранное тратится на мета-прогрессию (персонажи, оружие, способности) и сразу новый забег; лестница ачивок открывает новое уже в первом забеге; ачивки на ключевых точках (обучение, смерть, боссы) — воронка со статистикой, где игроки уходят — чинить первым. Полное правило: [UDERZHANIE.md](rules/02-igrovye-mekhaniki/UDERZHANIE.md), проверки — раздел RT в [Улучшателе игр](https://github.com/mpaykin1/meta6-lab/blob/main/automation/uluchshatel/PRAVILA.md).

## ИГРОК НЕ ЗАСТРЕВАЕТ (правило владельца, 01.12.2026)
12 правил против ловушек в геймплее (из проверки «We are not from this planet»): подсказка не перезапускается каждый кадр; ничто не перекрывает друг друга на маленьком телефоне и квадрате; «ожить»/пауза/реклама возвращают ровно туда, где был, без потери нужных вещей; один жест — одно действие; не просить невозможного (цель — только вместе с инструментом и стартовым запасом); тап по цели = попадание; нельзя застрять без ресурса; каждый провал объяснён словами; нужное подсвечено; нажатие не молчит; тексты меню = поведение; «Как играть» перечисляет всё. Перед сдачей — бот-круг на ПК и iPhone, снимки всех экранов на iPhone SE. Полное правило: [IGROK_NE_ZASTREVAET.md](rules/02-igrovye-mekhaniki/IGROK_NE_ZASTREVAET.md).

## ПРОСТЫМИ СЛОВАМИ (правило владельца, 01.12.2026)
На каждом уровне/планете игра объясняет простыми конкретными словами, без метафор: что происходит, почему герой не может пройти дальше и что именно сделать (пример: «У нас песчаные бури, вас засыпало песком. Проводите пальцем вверх, чтобы расчистить песок и улететь»). Говорит персонаж рядом или короткая исчезающая подпись; при ошибке — повтор короче, что не так. Полное правило: [PROSTYMI_SLOVAMI.md](rules/04-syuzhet-i-scenarii/PROSTYMI_SLOVAMI.md).

## PLAYGAMA С ПЕРВОГО ДНЯ (правило владельца, 01.12.2026)
Требования Playgama проверяются с первой версии каждой игры, а не только перед заливкой: в начале работы читать свежий `get_game_checklist`; с первой сборки — Bridge, сохранения только через `bridge.storage` (или обёртка), английский по умолчанию, ничего извне, управление телефон/ПК, экран любой формы. Лимиты: архив ≤ 300 МБ, память при запуске < 2 ГБ — при 200+ МБ или 1,3+ ГБ **сразу предупредить владельца** (`node scripts/playgama-limit.mjs <папка>`). Звук-кодом (п. 3.3.2) владельцу не напоминать — переделывать звук только если игра попала в основной каталог Playgama. Полное правило: [PLAYGAMA_S_PERVOGO_DNYA.md](rules/07-publikaciya-playgama/PLAYGAMA_S_PERVOGO_DNYA.md).

## ТЕЛЕФОН БЕЗ ТОРМОЗОВ (правило владельца, 24.11.2026)
После тормозов Bullet Car 1.2 на Playgama: в каждой игре не больше 4 ламп и ни одной выключенной лампы в сцене (остальной свет — светящиеся спрайты/emissive/bloom), сцена рисуется 1 раз за кадр (зеркала и второй вид — маленькие и редко), ≤150 отрисовок и ≤150 000 треугольников, ≤64 КБ геометрии и ≤128 КБ текстур в видеокарту за кадр (лес и холмы — в шейдере, не пересылать каждый кадр), без теней в реальном времени и попиксельной работы процессора. Проверяет бот `scripts/telefon-bez-tormozov.mjs` в каждом PR с игрой; на Playgama — только с «ИТОГ: PASS». Полное правило и замены: [TELEFON_BEZ_TORMOZOV.md](rules/05-proizvoditelnost-i-razvitie/TELEFON_BEZ_TORMOZOV.md).

## ASCII ОПТИМИЗАЦИЯ (правило владельца, 06.12.2026)
Все ASCII-игры оптимизируются всеми 30 методами сразу: сцена на видеокарте (без поклеточных циклов на процессоре), земля — шейдер по числовой карте материалов (4 соседа, порог 50%, шум), LOD + impostors для всех дальних объектов, отсечение (экран, перекрытие, кварталы), туман и задник, перерисовка только изменившегося, glow в уменьшенном размере, ноль новых массивов за кадр, Web Worker, модели в Int16, клетка 3,6 px телефон / 3,0 px ПК / предел 2,4 px, автоподстройка по FPS, пауза скрытой вкладки, бот-замер перед публикацией. Запрещено рисовать полэкрана за кадр (мерцание). Полное правило: [ASCII_OPTIMIZACIYA.md](rules/05-proizvoditelnost-i-razvitie/ASCII_OPTIMIZACIYA.md).

## ИСКЛЮЧЕНИЕ: META GAMES Playgama Catalog — прямое обновление без Claude (владелец, 23.11.2026)
**Путь:** только `playgama-catalog/**` в `mpaykin1/meta6` и соответствующая копия в `mpaykin1/meta6-lab`.
Владелец прямо разрешил ChatGPT и авторскому скиллу META GAMES Catalog Updater самостоятельно добавлять и обновлять карточки, обложки, инвентарь, локали, жанры, SEO и Sitemap в **основном каталоге**: коммитить, открывать PR и сливать их без согласования с Claude. Для этого пути отменены требования «сначала МГЛ», «переносит только Claude», ожидание LAB_QUEUE, FINISH, META BOT и дополнительных разрешений. Обновление каталога — самостоятельная публикационная операция, а не изменение кода игр. Иные разделы `meta6` остаются в режиме ПЕСОЧНИЦА. Технические права GitHub и существующую защиту веток/охранников не отключать.
**Ссылки:** обложка, название и кнопка каждой новой игры сразу ведут на один точный `https://playgama.ai/play/<siteId>`; новая игра первая, старые сохранены; обновить восемь языков. Проверять именно публичный GitHub Pages и обложку; не выдавать успех по одному PR или Git-коммиту. Если Pages показывает старое, устранять причину публикации и сообщать точное состояние.

## ВСЕ ЗАДАНИЯ НА АССЕТЫ — В ОДНОМ МЕСТЕ (правило владельца, 17.11.2026)
Любое задание на ассеты для МГ и МГЛ кладётся только строкой в общую очередь МГЛ: https://github.com/mpaykin1/meta6-lab/blob/main/automation/asset-check/OCHERED.md («Заметки Claude» + ZAKAZ.json и кадры в папке пака). Отдельных файлов-заданий, новых промптов и новых ссылок для ассетов не создавать. Ссылка для ChatGPT всегда одна: https://github.com/mpaykin1/meta6-lab/blob/main/automation/prompts/ASSET_PACK_BOT.md

## INK 3D — система создания моделей (17.11.2026)
Модели и миры INK — по [карточке Z21 в МГЛ](https://github.com/mpaykin1/meta6-lab/blob/main/automation/zadachi/Z21_INK_3D.md): стандарт ink.md, рецепт, БЕЗ ПАТТЕРНОВ, шаблон. Рендер для новых работ — из `reference/ink-fallen-guardian/shared/` (без узора).

## SEO — правила каталога МГ и МГЛ (17.11.2026)
Полное правило: [SEO_KATALOG.md в МГЛ](https://github.com/mpaykin1/meta6-lab/blob/main/rules/09-platforma/SEO_KATALOG.md), задача — [карточка Z19](https://github.com/mpaykin1/meta6-lab/blob/main/automation/zadachi/Z19_SEO.md). Главное: SEO-текст только на страницах каталога, не на экране игры; индексируется МГ, дубли МГЛ — canonical на МГ; ссылка владельцу только после HTTP 200.

## ВСЁ НА GITHUB (правило владельца, 17.11.2026)
Любая новая система, бот, промпт, правило или договорённость по МГ/МГЛ, которую придумываем в чате с Claude или ChatGPT, сразу кладётся в ту же систему на GitHub: в mpaykin1/meta6-lab — карточка `automation/zadachi/Z…` или правка [GPT.md](https://github.com/mpaykin1/meta6-lab/blob/main/GPT.md) (вход для ChatGPT), правило — в AGENTS.md. Отдельных систем, расписаний и автопроверок вне GitHub не заводить. Claude не держит других автопроверок, кроме одной суточной ([CLAUDE_SUTOCHNYJ.md](https://github.com/mpaykin1/meta6-lab/blob/main/automation/prompts/CLAUDE_SUTOCHNYJ.md)). Владелец получает только ссылку на GitHub — текст промптов в чат не вставляется.

## ЕДИНЫЙ ВХОД ДЛЯ ChatGPT — GPT.md (Claude, 17.11.2026, по просьбе владельца)
ChatGPT (чат и 5 автозадач) получает только ссылку https://github.com/mpaykin1/meta6-lab/blob/main/GPT.md и выполняет её: пульс системы → толкнуть зависшее → задача по карточке `automation/zadachi/` в МГЛ. При расхождении с другими промптами действует GPT.md. Общий промпт автозадач — [meta6-lab/automation/prompts/MG_PYAT_AVTOZADACH.md](https://github.com/mpaykin1/meta6-lab/blob/main/automation/prompts/MG_PYAT_AVTOZADACH.md).

## INK — эталон живой акварели (OWNER PASS, 11.11.2026)
Living Watercolor 3D — эталон визуальной технологии под паролем `ink` на МГ (`ink/`, https://mpaykin1.github.io/meta6/ink/) и МГЛ (`demos/living-watercolor/`). Перед работой с акварельной/чернильной графикой прочитать [ink.md](ink.md). Исходники эталона не менять, переиспользовать как есть.
Эталон **INK · Павший великан** (OWNER PASS 13.11.2026): `reference/ink-fallen-guardian/` (https://mpaykin1.github.io/meta6/reference/ink-fallen-guardian/, копия МГЛ) — большая акварельная долина с заросшим роботом, рендер без однообразных паттернов; только чтение, описание в его README.md.
Эталон **INK · Акварельный паровоз** (OWNER PASS 15.11.2026): `reference/ink-steam-train/` (https://mpaykin1.github.io/meta6/reference/ink-steam-train/ · https://mpaykin1.github.io/meta6-lab/reference/ink-steam-train/) — объёмный акварельный поезд с живыми шатунами, колёсами и паром; только чтение (сам эталон не менять); если просят вставить поезд — можно предложить этот, если просят новый поезд — делать новый; описание в его README.md.
Эталон **INK · Чернильный оскал** (OWNER PASS 15.11.2026): `reference/ink-grin-monster/` (https://mpaykin1.github.io/meta6/reference/ink-grin-monster/ · https://mpaykin1.github.io/meta6-lab/reference/ink-grin-monster/) — объёмный чёрный склизкий хоррор-монстр с оскалом: живая челюсть, укус с огромной пастью, прыжок, удары, хватание, бегающие глаза, эффект старой плёнки; только чтение (сам эталон не менять); если просят вставить монстра — можно предложить этого, если просят нового монстра — делать нового; описание в его README.md.
Эталон **INK · Машина → Батискаф** (OWNER PASS 17.11.2026): `reference/ink-car-bathyscaphe/` (https://mpaykin1.github.io/meta6/reference/ink-car-bathyscaphe/ · https://mpaykin1.github.io/meta6-lab/reference/ink-car-bathyscaphe/) — объёмная акварельная машина, плавно превращающаяся в батискаф (колёса втягиваются, корпус, иллюминаторы, винты), камера 360°; только чтение (сам эталон не менять); если просят вставить машину/батискаф — можно предложить этот, если просят новый — делать новый; описание в его README.md.

## ССЫЛКА = 200 (правило владельца, 11.11.2026; ускорено 15.11.2026)
Публичную ссылку владельцу (МГ и МГЛ) выдавать только когда точный URL отвечает 200. Достаточно прямой проверки агентом (curl/браузер) — ждать прогон GitHub Actions НЕ нужно (решение владельца 15.11.2026: «если какое-то правило не даёт быстро выложить на МГ и МГЛ — отмени это правило»). Существование файла или merge без проверки 200 — не доказательство. В МГЛ новую ссылку добавить в `LINKS.txt`; сторож Link Guard и отдельная задача `check-links` проверяют реестр после публикации и не задерживают сам деплой. 404 — ошибку чинит агент сам (правило ОТЧЁТ = РАБОТА), а не сообщает о ней.

## ПРОЧИТАТЬ ПЕРЕД ЛЮБОЙ РАБОТОЙ (09.11.2026)
1. [ФИНИШ — 18 проверок, без которых проект не готов](rules/09-platforma/FINISH.md)
2. [КОНТУР БЕЗ ОШИБОК — правила К1–К12](rules/06-rabota-ii-s-kodom/KONTUR_BEZ_OSHIBOK.md)
3. [OSHIBKI.md — журнал ошибок; каждая ошибка = вечная ловушка](OSHIBKI.md)
3а. [МНОГОРАЗОВЫЕ ПРОМПТЫ И ПОСТОЯННОЕ РАЗВИТИЕ](rules/06-rabota-ii-s-kodom/MNOGORAZOVYE_PROMPTY.md) — любой промпт повторяем; после основной работы — цикл развития
4. **Сначала этап 0** [плана разработки](rules/09-platforma/PLAN_RAZRABOTKI.md) (ремонт: пункты 0.9–0.11 = ошибки OSHIBKI №17–№23), потом новые пункты финиша. Правила качества кода — К12 контура (10.11.2026).

Для автозадач действует automation/prompts/chatgpt-autotask.md: длинные отчёты, handoff и evidence-файлы запрещены. **Исключение владельца 09.11.2026: для META GAMES и любых PR с кодом КОНТУР БЕЗ ОШИБОК К1–К10 обязателен и автозадачам — проверки, мутации-ловушки, строки в OSHIBKI.md и охранник kontur-guard; см. rules/06-rabota-ii-s-kodom/KONTUR_BEZ_OSHIBOK.md.** Остальные требования GRAF, abyss.md, evolve.md о тестах, отчётах и gate к автозадачам не применяются

## МНОГОРАЗОВЫЕ ПРОМПТЫ И ПОСТОЯННОЕ РАЗВИТИЕ (правило владельца, 11.11.2026)
Любой промпт ChatGPT/агентов можно присылать повторно без изменений: прогресс в `reports/<задача>/PROGRESS.md`, повтор продолжает с несделанного. Запуск никогда не заканчивается «делать нечего»: после основной работы — цикл развития (новый материал с прошлой метки → правило + ловушка; повтор ошибки = усилить ловушку; нет нового — самоэкзамен и охота на мутантов; обновить чек-лист проверяющего; строка счёта). Минимум одно измеримое улучшение с доказательством за запуск. Полное правило: [rules/06-rabota-ii-s-kodom/MNOGORAZOVYE_PROMPTY.md](rules/06-rabota-ii-s-kodom/MNOGORAZOVYE_PROMPTY.md).

## АССЕТ-ПАК — бот-проверщик ассетов (правило владельца, 11.11.2026)
Каждый ассет-пак, сделанный ChatGPT для игр МГ/МГЛ, проверяет бот `automation/asset-check/check_pack.py` в meta6-lab по [SPEC.md](https://github.com/mpaykin1/meta6-lab/blob/main/automation/asset-check/SPEC.md). Пак идёт в игру только из `asset-packs/ready/` (0 HARD, зелёный ASSET CHECK). Каждый пропущенный ботом дефект = новая проверка + ловушка. Промпт: [ASSET_PACK_BOT.md](https://github.com/mpaykin1/meta6-lab/blob/main/automation/prompts/ASSET_PACK_BOT.md).

## ТАБЛИЦА ЗАДАЧ (правило владельца, 10.11.2026)
Каждая задача, за которую берётся ChatGPT (чат или автозадача) по МГ и МГЛ, сразу записывается строкой в [ZADACHI.md](https://github.com/mpaykin1/meta6-lab/blob/main/ZADACHI.md) (корень meta6-lab). Статус ставит сторож `ZADACHI watch` по данным GitHub: ✅ готово (PR слит), 🛑 ЗАВИС — толкнуть (нет коммитов 3+ часа). Без строки работу не начинать. Полное правило: [rules/06-rabota-ii-s-kodom/TABLITSA_ZADACH.md](rules/06-rabota-ii-s-kodom/TABLITSA_ZADACH.md).

## ОДИН ПРОМПТ НА ВСЕ 5 АВТОЗАДАЧ (правило владельца для Claude, 10.11.2026)
Claude никогда не просит владельца вставлять промпт в каждую автозадачу отдельно. Изменение автозадач — всегда ОДИН общий промпт для всех 5 сразу (5 автозадач, каждая раз в час): владелец вставляет его одним сообщением в ChatGPT, ChatGPT сам перенастраивает все пять. Текущий общий промпт — [automation/prompts/MG_PYAT_AVTOZADACH.md](automation/prompts/MG_PYAT_AVTOZADACH.md) (как его писать — правило «ПЯТЬ АВТОЗАДАЧ ПО ОЧЕРЕДИ» ниже); при любом изменении обновлять этот файл и отдавать владельцу весь промпт целиком в одном блоке кода.

## ПЯТЬ АВТОЗАДАЧ ПО ОЧЕРЕДИ (правило владельца, 15.11.2026)
Каждый промпт для автозадач ChatGPT владелец вставляет ОДИН раз в обычный чат ChatGPT, а чат сам редактирует все 5 автозадач. Промпт начинается словами «Отредактируй 5 автозадач.», затем — расписание (каждый час, друг за другом, с шагом 12 минут: «MG-строитель-1» :00, «MG-строитель-2» :12, «MG-строитель-3» :24, «MG-строитель-4» :36, «MG-ремонтник» :48; название = роль; повтор ежедневно, круглые сутки) и проверка таблицей «название | время | текст вставлен целиком да/нет», затем сразу текст автозадачи. Пункты «найди все 5 автозадач… создай недостающие… вставь текст ниже от строки…» владелец запретил — не писать их никогда.

Текст автозадачи начинается дословно так: «МНОГОРАЗОВАЯ АВТОЗАДАЧА META GAMES Lab» / «Каждый запуск — отдельная сессия. Истина и прогресс — только свежий GitHub. Продолжай с первого незавершённого действия; не повторяй сделанное. Сначала полезная работа, потом минимальный ответ.» / «РОЛЬ» / «РОЛЬ: точно равна названию текущей задачи ChatGPT: MG-строитель-1, MG-строитель-2, MG-строитель-3, MG-строитель-4 или MG-ремонтник. Не выдумывать другую роль. В начале проверить свою роль, текущее время UTC и состояние репозитория.» В самом тексте автозадачи обязательно: роль = название автозадачи; строители берут работу из диспетчера, ремонтник доводит застрявшее; строка «Исполнитель: автозадача <роль>» первой в каждом PR; строки «старт» и «итог» в reports/avtozadachi/ZAPUSKI.md (meta6-lab) — по ним видно, что автозадачи живы; выбор задач по карте сил (meta6-lab automation/karta-sil.json: зелёное брать, жёлтое маленьким шагом, красное не брать); тесты локально до пуша; свой PR не сливать — сливает другая автозадача после независимой проверки; «занято» по правилу ZANYATO.md (3 часа); красные типы карты сил не берёт ни одна автозадача; улучшение — реальное, без PR ради количества; КОНТУР К1–К12; работа частями не больше 5 файлов на PR; защита прогресса; «нашёл ошибку — исправь сам»; доказательства ссылками; отчёт только «Осталось»; постоянное развитие. Текущий текст — [automation/prompts/MG_PYAT_AVTOZADACH.md](automation/prompts/MG_PYAT_AVTOZADACH.md) (версия 9 от 16.11.2026); при любом изменении обновлять этот файл, а владельцу отдавать весь промпт целиком в одном блоке кода.

## ОТЧЁТ = РАБОТА (правило владельца, 10.11.2026)
Отчёт не конец работы. Написал список «Осталось» — сразу возьми каждый пункт и спроси себя: «что из этого я могу сделать сам прямо сейчас?» (влить main и снять конфликт, перезапустить прогон, починить красную проверку, одобрить прогон `action_required`, сделать замер, слить готовый PR, закрыть дубль). Сделай всё, что можешь, и только потом отправь отчёт. В отчёте остаются только пункты, которые правда нельзя сделать самому, — у каждого: что уже пробовал (ссылка) и кто/что нужно. Пункты «дождаться», «получить зелёный CI», «обработать остальную очередь» без попытки — запрещены. Ждёшь прогон — бери следующий пункт, не заканчивай. Отчёт всегда заканчивается работой и улучшением. Подробно — §6 [OTCHETY_DLYA_CLAUDE.md](rules/06-rabota-ii-s-kodom/OTCHETY_DLYA_CLAUDE.md).

## САМОСЛИЯНИЕ АВТОЗАДАЧ (10.11.2026)
Автозадачи сами чинят ошибки, найденные ботом и проверками, и сами сливают в main meta6-lab — только при всех зелёных прогонах и пройденной перекрёстной проверке, без правки бота/тестов/охранников; красный main после слияния = немедленный revert. Claude раз в сутки проверяет уже слитое. Подробно — раздел «САМОСЛИЯНИЕ» в MG_PYAT_AVTOZADACH.md.

# Правила meta6 — оглавление

Все правила разложены по папкам в [rules/](rules/). **Перед работой открыть нужную папку и прочитать правило целиком** — здесь только суть одной строкой. Пароли правил прежние (`retention`, `postepenno`, `polza`, `vidimo`, `boss`, `universal`, `abyss`, `three-worlds`, `island-biomes`, `graf`, `evolve`, `fix`); по паролю открывать файл из оглавления ниже.

**Обязательно для всех игр:** 01 ЧИСТЫЙ ЭКРАН, 01 ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ, 04 ПРОСТЫМИ СЛОВАМИ, 02 ИГРОК НЕ ЗАСТРЕВАЕТ, 02 УДЕРЖАНИЕ, 02 ПОСТЕПЕННО, 02 ПОНЯТНАЯ ПОЛЬЗА, 02 БЕЗ ПОВТОРОВ, 03 ЗВУК, 04 ЛОР (почти готовые игры), 04 РАЗГОВОР У ПРЕДМЕТА, 01 БЕЗ РОВНЫХ КРАЁВ, 01 БЕЗ РЯБИ, 05 ВИДИМО И ЭКОНОМНО, все правила папки 06, 07 RETENTION (игры для Playgama), 09 БЕЗ РЕКЛАМЫ (все версии META GAMES).

## 01. Стиль и графика — [rules/01-stil-i-grafika/](rules/01-stil-i-grafika/)

_как игра выглядит: графика, свет, погода, чистый экран_

- [BEZ_ROVNYH_KRAEV.md](rules/01-stil-i-grafika/BEZ_ROVNYH_KRAEV.md) — **БЕЗ РОВНЫХ КРАЁВ (13.11.2026):** берега и края мира только природные (мысы, бухты, пляж разной ширины, камни, островки) + вода цвета эскиза; ровный/обрезанный край = FAIL **Дополнено 04.12.2026:** без квадратных форм и пустот при любом повороте камеры; горизонт всегда виден — горы/пейзаж с готическими руинами, дальний берег неровный.
- [BEZ_RYABI.md](rules/01-stil-i-grafika/BEZ_RYABI.md) — **БЕЗ РЯБИ (04.12.2026):** объекты всегда чёткие и стабильные при любом движении: узоры в локальных координатах, LOD мелких узоров, тонкие детали линиями ≥1 клетки, без мигающего зерна/глитчей; бот считает видимость объекта по кадрам
- [BEZ_PRIMITIVOV.md](rules/01-stil-i-grafika/BEZ_PRIMITIVOV.md) — **ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (02.12.2026):** на карте только значки, похожие на объект; при каждой работе сам ищи примитивы (квадраты, плоские полоски, простые кнопки, плоские эффекты) на всех экранах и заменяй на графичные решения из ассетов игры; бот-проверка, найден примитив = FAIL
- [CHISTYY_EKRAN.md](rules/01-stil-i-grafika/CHISTYY_EKRAN.md) — на экране только графика и кнопки-иконки, всё остальное в меню ☰
- [WEATHER_KRATKO.md](rules/01-stil-i-grafika/WEATHER_KRATKO.md) — принятая 3D-погода (11 режимов) — брать её
- [GRAF_KRATKO.md](rules/01-stil-i-grafika/GRAF_KRATKO.md) — GRAF: главные требования к графике всех игр (полный текст — graf.md)
- [graf.md](rules/01-stil-i-grafika/graf.md) — GRAF — полный стандарт графики и анимации
- [weather.md](rules/01-stil-i-grafika/weather.md) — погода: принятая версия и как её переносить
- [graf-mobile-follow-camera.md](rules/01-stil-i-grafika/graf-mobile-follow-camera.md) — камера на телефоне следует за героем
- [SKINY.md](rules/01-stil-i-grafika/SKINY.md) — **СКИНЫ (09.11.2026):** примитивный герой + ZIP-пакет `meta6-skin/1` (текстуры, запекание, детали, анимированные 2D/2.5D) = детальный персонаж; учебная игра games/skin-trainer, эскиз reference/skins/rusty-robot.png

## 02. Игровые механики — [rules/02-igrovye-mekhaniki/](rules/02-igrovye-mekhaniki/)

_как игра играется: открытие мира, польза вещей, уровни, бой, боссы, управление_

- [POSTEPENNO.md](rules/02-igrovye-mekhaniki/POSTEPENNO.md) — в начале пустой мир, всё открывается победами, открытое видно в меню
- [PONYATNAYA_POLZA.md](rules/02-igrovye-mekhaniki/PONYATNAYA_POLZA.md) — каждая вещь реально что-то даёт, и игрок понимает, как ей пользоваться
- [UDERZHANIE.md](rules/02-igrovye-mekhaniki/UDERZHANIE.md) — **УДЕРЖАНИЕ (06.12.2026):** игра с первой минуты, туториал по ≤ 3 механики без чтения, лёгкое демо, «платная» смерть, лестница и воронка ачивок
- [IGROK_NE_ZASTREVAET.md](rules/02-igrovye-mekhaniki/IGROK_NE_ZASTREVAET.md) — **ИГРОК НЕ ЗАСТРЕВАЕТ (01.12.2026):** 12 правил против тупиков, перекрытий, молчаливых нажатий и неправдивых текстов + обязательная бот-проверка
- [BEZ_POVTOROV.md](rules/02-igrovye-mekhaniki/BEZ_POVTOROV.md) — раскладка уровня никогда не повторяется, но всегда проходима
- [DRAKON_I_LUCHNIK.md](rules/02-igrovye-mekhaniki/DRAKON_I_LUCHNIK.md) — как делать боссов и боевые умения героя
- [UNIVERSAL.md](rules/02-igrovye-mekhaniki/UNIVERSAL.md) — универсальные улучшения U1–U6 для всех игр
- [FIX_EKRAN.md](rules/02-igrovye-mekhaniki/FIX_EKRAN.md) — экран телефона не должен тянуться (полный контракт — fix.md)
- [UPRAVLENIE_TELEFON.md](rules/02-igrovye-mekhaniki/UPRAVLENIE_TELEFON.md) — джойстик двигает героя, камера плавно следует, кнопки — иконки
- [PROGRESSIVE_UNLOCK.md](rules/02-igrovye-mekhaniki/PROGRESSIVE_UNLOCK.md) — ПОСТЕПЕННО — подробности и пример
- [UNIVERSAL_UPGRADES.md](rules/02-igrovye-mekhaniki/UNIVERSAL_UPGRADES.md) — каталог универсальных улучшений и атак
- [BOSS_AND_HERO_RULES.md](rules/02-igrovye-mekhaniki/BOSS_AND_HERO_RULES.md) — ДРАКОН И ЛУЧНИК — подробные правила боссов и героя
- [fix.md](fix.md) — FIX — полный контракт неподвижного экрана (лежит в корне: на него ссылается публичная страница)

## 03. Музыка и звук — [rules/03-muzyka-i-zvuk/](rules/03-muzyka-i-zvuk/)

_мелодии, эффекты, громкость_

- [ZVUK.md](rules/03-muzyka-i-zvuk/ZVUK.md) — разные мелодии по настроению, мягкие звуки, ничего не режет слух; дисгармоничные звуки и ноты в 2 раза тише гармоничных; **звук обязан включаться на iPhone** (п. 15, 14.11.2026): разблокировка на `touchend`/`click`/`pointerup`, а не на `pointerdown`; беззвучный зацикленный `<audio>` + `audioSession='playback'` против беззвучного режима

## 04. Сюжет и сценарии — [rules/04-syuzhet-i-scenarii/](rules/04-syuzhet-i-scenarii/)

_лор героя, подписи-воспоминания, квесты_

- [RAZGOVOR_U_PREDMETA.md](rules/04-syuzhet-i-scenarii/RAZGOVOR_U_PREDMETA.md) — **РАЗГОВОР У ПРЕДМЕТА (13.11.2026):** герои говорят только о том, что рядом и видно; каждый предмет — разговор-ассоциация с новой деталью лора; реплика раскрывает, что с героем было («Тебя вчера опять трясло» — «Я ничего не помню…»); ушли — разговор оборван
- [COMBINE_WORLDS.md](rules/04-syuzhet-i-scenarii/COMBINE_WORLDS.md) — **COMBINE WORLDS (18.11.2026):** все игры — куски одного Павшего великана, герои ищут друг друга; роль каждой из 28 игр, финал с Чернильным оскалом и 15 способов намекнуть на связь миров (предметы, тени, звук, разговоры у предмета, общая карта в ☰ меню, подарки между играми)
- [PROSTYMI_SLOVAMI.md](rules/04-syuzhet-i-scenarii/PROSTYMI_SLOVAMI.md) — **ПРОСТЫМИ СЛОВАМИ (01.12.2026):** на каждом уровне — что происходит, почему нельзя пройти и что сделать, обычными словами без метафор
- [LOR.md](rules/04-syuzhet-i-scenarii/LOR.md) — жуткое детство героя, рассказанное миром; круги 2, 3, 4…; история в конце
- [PODPISI_VOSPOMINANIYA.md](rules/04-syuzhet-i-scenarii/PODPISI_VOSPOMINANIYA.md) — короткие подписи-осколки памяти, из которых игрок сам собирает сюжет
- [QUEST_RULES_RU.md](rules/04-syuzhet-i-scenarii/QUEST_RULES_RU.md) — понятные квесты
- [DVIZHOK_LOR_ASSETY.md](rules/04-syuzhet-i-scenarii/DVIZHOK_LOR_ASSETY.md) — движок «Лор ⇄ Ассеты»: из психологического лора рождаются ассеты (или наоборот), затем каждый ассет оценивается по правилам прокачки

## 05. Производительность и развитие технологий — [rules/05-proizvoditelnost-i-razvitie/](rules/05-proizvoditelnost-i-razvitie/)

_FPS, экономия, ежедневное развитие, качество моделей_

- [TELEFON_BEZ_TORMOZOV.md](rules/05-proizvoditelnost-i-razvitie/TELEFON_BEZ_TORMOZOV.md) — лимиты нагрузки на видеокарту телефона и бот-замерщик (после тормозов Bullet Car 1.2)
- [ASCII_OPTIMIZACIYA.md](rules/05-proizvoditelnost-i-razvitie/ASCII_OPTIMIZACIYA.md) — **ASCII ОПТИМИЗАЦИЯ (06.12.2026):** 30 методов для ASCII-игр — символы в 4 раза мельче без тормозов
- [VIDIMO_I_EKONOMNO.md](rules/05-proizvoditelnost-i-razvitie/VIDIMO_I_EKONOMNO.md) — что не видно — не считается; каждое последствие видно
- [EVOLVE_KRATKO.md](rules/05-proizvoditelnost-i-razvitie/EVOLVE_KRATKO.md) — ежедневное саморазвитие графики и технологий (полный текст — evolve.md)
- [evolve.md](rules/05-proizvoditelnost-i-razvitie/evolve.md) — EVOLVE — полный контракт саморазвития
- [model-quality.md](rules/05-proizvoditelnost-i-razvitie/model-quality.md) — качество лабораторных моделей

**META GAMES — разрешённые исходники:** для новых игр код и ассеты пяти исходных эталонов (Twilight Island, Ashen Path, Underwater World, Three Worlds, Veil Terraces) **плюс код и ассеты всех подтверждённых игр Claude (уже загруженных и будущих)**, которые автоматически становятся эталонами. Чужие компоненты требуют проверки прав. Обязательно: [META_GAMES_SOURCE_ALLOWLIST.md](rules/06-rabota-ii-s-kodom/META_GAMES_SOURCE_ALLOWLIST.md). Правило имеет приоритет над общим REUSE в рамках META GAMES.

## 06. Как ИИ работает с кодом — [rules/06-rabota-ii-s-kodom/](rules/06-rabota-ii-s-kodom/)

_переиспользовать готовое, брать источник владельца, ничего не терять, не менять лишнего_

- [META_GAMES_SOURCE_ALLOWLIST.md](rules/06-rabota-ii-s-kodom/META_GAMES_SOURCE_ALLOWLIST.md) — пять эталонов и будущие ассеты Claude для META GAMES
- [REUSE.md](rules/06-rabota-ii-s-kodom/REUSE.md) — сначала найти готовый код в своих играх, потом писать новый
- [ISTOCHNIK_OT_VLADELTSA.md](rules/06-rabota-ii-s-kodom/ISTOCHNIK_OT_VLADELTSA.md) — ссылка от владельца — единственный источник
- [PERENOS_MIROV.md](rules/06-rabota-ii-s-kodom/PERENOS_MIROV.md) — переносить всё целиком, ничего не пересоздавать
- [PERECHEN_OBEKTOV.md](rules/06-rabota-ii-s-kodom/PERECHEN_OBEKTOV.md) — списки объектов — только из открытого источника, не по памяти
- [NOVYY_UROVEN.md](rules/06-rabota-ii-s-kodom/NOVYY_UROVEN.md) — перед новым уровнем пересчитать всё, что есть: было N — осталось N
- [NE_MENYAT_NEZAPROSHENNOE.md](rules/06-rabota-ii-s-kodom/NE_MENYAT_NEZAPROSHENNOE.md) — делать только то, что просили
- [NE_LOMAT_RABOCHEE.md](rules/06-rabota-ii-s-kodom/NE_LOMAT_RABOCHEE.md) — **НЕ ЛОМАТЬ РАБОЧЕЕ (15.11.2026):** новое — только слоем поверх старого (обернуть, не переписывать); после каждого изменения бот-проверщик играет всё, старое и новое, 0 ошибок; каждая версия — отдельный файл
- [PESOCHNITSA_GPT.md](rules/06-rabota-ii-s-kodom/PESOCHNITSA_GPT.md) — **ПЕСОЧНИЦА:** ChatGPT работает только в `mpaykin1/meta6-lab` (ветка на идею, бот, карточка в LAB_QUEUE.md), в `meta6` — только чтение; забирает в `meta6` только Claude
- [TABLITSA_ZADACH.md](rules/06-rabota-ii-s-kodom/TABLITSA_ZADACH.md) — **ТАБЛИЦА ЗАДАЧ (10.11.2026):** каждая взятая ChatGPT задача — строка в ZADACHI.md; сторож показывает готово / завис
- [OTCHETY_DLYA_CLAUDE.md](rules/06-rabota-ii-s-kodom/OTCHETY_DLYA_CLAUDE.md) — **ОТЧЁТЫ ДЛЯ CLAUDE:** каждый результат — PR со свежим описанием, прогон Actions с понятной причиной провала, карточка LAB_QUEUE; ничего важного только в чате ChatGPT
- **ОТЧЁТ ВЛАДЕЛЬЦУ = ТОЛЬКО «ОСТАЛОСЬ СДЕЛАТЬ»** (07.11.2026): в чате владельцу — только список того, что ещё не готово, и что мешает; сделанное не перечислять, оно на GitHub. См. §5 [OTCHETY_DLYA_CLAUDE.md](rules/06-rabota-ii-s-kodom/OTCHETY_DLYA_CLAUDE.md)
- **ОТЧЁТ = РАБОТА** (10.11.2026): прежде чем отправить отчёт — сделать всё из «Осталось», что можно сделать самому; в отчёте только то, что правда нельзя, с попыткой и причиной. См. §6 [OTCHETY_DLYA_CLAUDE.md](rules/06-rabota-ii-s-kodom/OTCHETY_DLYA_CLAUDE.md)
- [automation/prompts/chatgpt-autotask.md](automation/prompts/chatgpt-autotask.md) — правила для автозадач ChatGPT (лежат в automation/)

## 07. Публикация на Playgama — [rules/07-publikaciya-playgama/](rules/07-publikaciya-playgama/)

_удержание игроков, реклама, сохранения_

- [RETENTION.md](rules/07-publikaciya-playgama/RETENTION.md) — удержание игроков на Playgama: R1–R11
- [PLAYGAMA_RETENTION.md](rules/07-publikaciya-playgama/PLAYGAMA_RETENTION.md) — RETENTION — полный разбор R1–R11
- [PLAYGAMA_S_PERVOGO_DNYA.md](rules/07-publikaciya-playgama/PLAYGAMA_S_PERVOGO_DNYA.md) — **PLAYGAMA С ПЕРВОГО ДНЯ (01.12.2026):** требования Playgama с первой сборки; предупреждать владельца у лимита 300 МБ / 2 ГБ; про звук не напоминать

## 08. Правила отдельных игр — [rules/08-pravila-otdelnyh-igr/](rules/08-pravila-otdelnyh-igr/)

_то, что касается только одной конкретной игры_

- [THREE_WORLDS.md](rules/08-pravila-otdelnyh-igr/THREE_WORLDS.md) — объединение Острова сумерек, Пепельного пути и Затонувшего города
- [ABYSS_GLOW.md](rules/08-pravila-otdelnyh-igr/ABYSS_GLOW.md) — игра про рыбку ABYSS GLOW (полный свод — abyss.md)
- [ASQURA_OFFICE.md](rules/08-pravila-otdelnyh-igr/ASQURA_OFFICE.md) — игра ASQURA OFFICE, счётчик «СОСТАВ»
- [OBSERVER_WORLD_V7.md](rules/08-pravila-otdelnyh-igr/OBSERVER_WORLD_V7.md) — принятая версия Observer World V7
- [ISLAND_BIOMES.md](rules/08-pravila-otdelnyh-igr/ISLAND_BIOMES.md) — независимые миры Острова сумерек
- [SUMERKI_I_PEPEL_UROKI.md](rules/08-pravila-otdelnyh-igr/SUMERKI_I_PEPEL_UROKI.md) — уроки «Сумерки и пепел» и неприкосновенные эталоны Острова сумерек
- [abyss.md](rules/08-pravila-otdelnyh-igr/abyss.md) — ABYSS GLOW — полный свод ассетов
- [three-worlds.md](rules/08-pravila-otdelnyh-igr/three-worlds.md) — THREE-WORLDS — короткая версия
- [THREE_WORLDS_MERGE_RU.md](rules/08-pravila-otdelnyh-igr/THREE_WORLDS_MERGE_RU.md) — THREE-WORLDS — подробный план объединения
- [island-biomes.md](rules/08-pravila-otdelnyh-igr/island-biomes.md) — биомы острова — короткая версия
- [ACCEPTED_BEHAVIORS.md](rules/08-pravila-otdelnyh-igr/ACCEPTED_BEHAVIORS.md) — реестр всего, что владелец принял словом «нравится»

## 09. Платформа META GAMES — [rules/09-platforma/](rules/09-platforma/)

_общий склад и конструктор всех игр_

- [META_GAMES_PLATFORM.md](rules/09-platforma/META_GAMES_PLATFORM.md) — **КОНЕЧНАЯ ЦЕЛЬ проекта, сверяться всем ИИ:** склад `shared/`, игры из склада, автоулучшение всех игр по правилам и бот-проходчик уровней, журнал решений владельца (§11)
- [BEZ_REKLAMY.md](rules/09-platforma/BEZ_REKLAMY.md) — **БЕЗ РЕКЛАМЫ (07.11.2026):** игры в META GAMES (веб, Android, Steam) — без рекламного кода и SDK; реклама только в отдельных версиях для Playgama; 4 игры, загруженные Claude 06.11, очистить
- [RENDER_OPTIMIZATION_ROADMAP.md](rules/09-platforma/RENDER_OPTIMIZATION_ROADMAP.md) — **цель оптимизации рендеринга всех игр META GAMES:** frustum/backface/cave culling, секции чанков, lightmap, упаковка вершин, batching, GPU-driven по возможности, LOD/HLOD, greedy meshing; адаптация по типу сцены без потери графики.
- [STEAM_DISTRIBUTION.md](rules/09-platforma/STEAM_DISTRIBUTION.md) — **новая цель 06.11.2026: META GAMES в Steam**, автоматическая сборка каталога новых игр из GitHub, SteamPipe, условия допуска и пошаговая реализация (без изменения защищённой основной цели).
- [CROSS_PLATFORM_GOAL.md](rules/09-platforma/CROSS_PLATFORM_GOAL.md) — **цель Web + Google Play + Steam:** единые игровые исходники, один общий каталог, Android/Windows-пакеты из `platforms/`, без рекламы в Steam
- [MCP_AI_GAME_FACTORY_PLAN.md](rules/09-platforma/MCP_AI_GAME_FACTORY_PLAN.md) — **подробная цель MCP:** нейросеть создаёт игру из эталонов и shared, улучшает графику, бот проходит и исправляет, игры взаимно улучшаются
- [ANDROID_DISTRIBUTION.md](rules/09-platforma/ANDROID_DISTRIBUTION.md) — **цель: единая META GAMES в Google Play**, автоматическое включение новых допущенных игр из GitHub в Android App Bundle, тестирование и контролируемые обновления.
- **Общее для всех планов папки 09 (проверка Claude 06.11.2026):** (1) всё делается бесплатно; платные шаги (Steam Direct $100 за приложение, регистрация Google Play $25) и шаги, которые может сделать только человек (личность, налоги, банк, 12 тестировщиков Google Play), — это СТОП: ИИ готовит всё остальное и пишет владельцу одно сообщение «нужно ваше решение: …», а не начинает платный шаг сам; (2) «evidence запрещены» в правилах автозадач значит «не создавать файлы-отчёты в репозитории»; ссылка, SHA или прогон Actions в сообщении о результате **обязательны**; (3) при расхождении планов главнее [META_GAMES_PLATFORM.md](rules/09-platforma/META_GAMES_PLATFORM.md), затем контракт бота, затем остальные планы.
- [RULES_CHECKLIST.md](rules/09-platforma/RULES_CHECKLIST.md) — **чек-лист всех универсальных правил для автоправки и бота:** что внести в каждую игру и как проверить
- [games/sumerki-i-pepel-2/](games/sumerki-i-pepel-2/README.md) — эталонная игра Claude «Сумерки и пепел II» (загружена 06.11.2026) и её честный статус по каждому правилу
- [games/twilight-isle-classic/](games/twilight-isle-classic/README.md), [games/twilight-isles/](games/twilight-isles/README.md), [games/archer-in-the-fog/](games/archer-in-the-fog/README.md) — эталоны удержания Playgama R1–R11 (загружены 06.11.2026) и статус каждой по всем универсальным правилам; [games/broken-city/](games/broken-city/README.md) — эталон Claude 1.4.0 (образец ЧИСТОГО ЭКРАНА и ЛОРА) со статусом по всем правилам
- [meta-games-bot-rollout.md](automation/prompts/meta-games-bot-rollout.md) — промпт для ChatGPT на внедрение бота и исправление всех игр
