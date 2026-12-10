# ПЕРЕЧЕНЬ MAYHEM CITY (из источника, скриптом)

Дата: 09.12.2026. Источник: артефакт https://claude.ai/artifact/CkZWXfMPpogPxiq3RU3E8V (index.html, 424 683 байта). Скрипт: [rules/primery-koda/krugi-i-lor/inventar.py](../rules/primery-koda/krugi-i-lor/inventar.py). Свод правил по каждой строке: [SVOD_SYUZHETNOY_IGRY.md](../rules/04-syuzhet-i-scenarii/SVOD_SYUZHETNOY_IGRY.md).

## Слои (11)
- Touch layer: floating stick + FIRE / CAR / TRICK, one meaning per button
- Story layer: 11 orders, choices by action, endless circles
- Laura layer (09.12.2026): comic talks, ambush, escort, her death, difficulty
- Laura layer 2 (09.12.2026): hospital fence, comic toast, bullet holes in the glider, a talk for every story turn
- Layer 3 (09.12.2026): death on a mission = mission failed, skip a talk, warm lamp-like music
- Layer 4 (09.12.2026): every order is a phone call with an answer — each mission grows out of the last one
- Layer 5 (09.12.2026): the living city — memory, boss, witnesses, phone booths, diary, radio, funeral, final ride
- Layer 6 (09.12.2026): chapters to replay, an unpredictable opening for every replay, platform hooks
- Layer 7 (09.12.2026): warm lamp sound everywhere + a light audio graph that never clogs
- Layer 8 (09.12.2026): «Удача» — the action stays loud, death stays rare; every difficulty has its own rule
- Layer 8b (09.12.2026): cheaper frames — what the player can't see is thought about less often

## Разделы кода
- collisions
- driving AI
- rendering
- rendering
- rendering
- player
- spawning
- police / wanted level
- camera
- main update
- rendering
- setup
- perf layer: adaptive resolution + ground-chunk prefetch
- aiming
- driving: the car goes where the stick points
- roll, barrel kick, car / trick buttons
- buttons' look: the DOM is touched only when something changed
- wrappers around the original game functions
- places: every circle and every retry picks new ones
- people
- helpers for orders
- trick chain: every different trick multiplies the prize
- walking on the roof
- drawing
- menu
- comic talk: tap to go on, the world waits
- sad piano: an elegy written by the music skill (Piano Music Generator, elegy, D minor, 58 bpm, seed 777)
- lines: short, dry, noir; every line tells something about people
- people of this order
- the order itself
- the circle where she is already dead
- failure screen + difficulty slider
- comic toast: a caption that does not stop the game
- police fence around the hospital entrance
- the glider gets shot: every hole makes it sink faster
- every story turn opens a comic talk that tells a bit more
- is the hero really on the mission right now? (sticky once true)
- warm, lamp-like sound: soft sine voices, slow tape wobble, a whisper of vinyl
- the hero's diary
- city places: bar, restaurant, jeweller, pharmacy
- the boss: thousands of cynical remarks out of four pieces
- radio: news about your deeds + always one useful tip, warm lo-fi music
- phone booths: ghosts of that night
- witnesses run to a booth
- characters live without you
- places: visiting
- posters: the city answers a failure
- funeral (circles where she dies before the story starts)
- final ride: the red car at the hospital
- story weather: rain before a betrayal, fog where someone is lost
- drawing
- the update of the living city
- the opening of a replayed chapter: same meaning, never the same start

## Таблицы содержания

| Таблица | Что это | Сколько |
|---|---|---|
| Q | заданий (приказов) | 11 |
| ENDS | финалов | 4 |
| TRUTH | правд о предателе | 4 |
| MUT | условий мира по кругам | 5 |
| LORE | кусков прошлого героя | 6 |
| WOMEN | имён для роли «близкий человек» | 6 |
| MEN | имён для роли «должник/свидетель» | 7 |
| TONE | голосов главного (по победителю) | 4 |
| FAILS | текстов провала | 11 |
| JOKES | шуток-подсказок про сложность | 8 |
| ENG | условий «герой в задании» | 12 |
| MORE | доп. сцен по событиям | 28 |
| REPLY | ответов героя на приказ-звонок | 11 |
| LL | сцен со спутником | 18 |
| GHOST | звонков из прошлого в будках | 8 |
| ENC | встреч персонажей без героя | 3 |
| FIN | финальных сцен-поездок | 4 |
| DIARYQ | строк дневника по заданиям | 10 |
| POST | плакатов после провала | 3 |
| OPEN_W | мест начала повтора | 6 |
| OPEN_S | ситуаций начала | 5 |
| HOW_PRE | способов получить приказ | 6 |
| DIFF | уровней сложности | 5 |
| WEAPONS | видов оружия | 7 |
| CAR_TYPES | типов машин | 6 |
| UPS | улучшений гаража | 3 |
