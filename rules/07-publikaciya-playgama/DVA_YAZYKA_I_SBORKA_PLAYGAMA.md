# ДВА ЯЗЫКА И СБОРКА ДЛЯ PLAYGAMA — из одной игры три версии без ручной работы (все игры, 09.12.2026)

Правило собрано из выпуска Mayhem City на Playgama (09.12.2026). Оно дополняет [PLAYGAMA_S_PERVOGO_DNYA.md](PLAYGAMA_S_PERVOGO_DNYA.md) и [BEZ_REKLAMY.md](../09-platforma/BEZ_REKLAMY.md). Готовые инструменты: [primery-koda/playgama-dva-yazyka/](../primery-koda/playgama-dva-yazyka/).

## Суть одной строкой
Игру пишут на одном языке в одном файле. Скрипт делает из неё: русскую версию **без рекламы**, английскую версию **без рекламы** (обе для артефактов и META GAMES) и архив Playgama, где Bridge стоит первым, язык берётся у платформы, а сохранения идут через `bridge.storage`. После каждой правки все три пересобираются и проверяются ботом.

## Правила

**А. Две языковые версии из одного исходника**
1. Исходник — один HTML с игрой внутри своей области видимости (IIFE). В нём все надписи остаются обычными строками на русском.
2. Скрипт вытаскивает **все строки с кириллицей** из кода в `lits.json` (номер → строка). Переводы лежат в отдельных файлах `tr1…trN.py` (номер → перевод), по ~200 строк на файл.
3. Английская версия собирается **заменой точных подстрок**, от длинных строк к коротким, чтобы короткая строка не разрушила длинную. Статичный HTML (меню, aria-label) переводится отдельной картой. Скрипт в конце печатает, какая кириллица осталась: такие строки либо переводятся, либо это заведомо неиспользуемая ветка `tx(ru, en)`.
4. Ключи, по которым код ищет фразы (например, начало реплики), должны оставаться **подстрокой и в переводе**. Проверяется ботом на английской версии.
5. Новые надписи в новых слоях сразу пишутся парой: `const tx = (ru, en) => window.__LANG === 'en' ? en : ru`. Тогда они не нужны в `lits.json`.

**Б. Версии без рекламы и версия для Playgama**
6. Артефакты и META GAMES (рус. и англ.) выпускаются без рекламного кода. Реклама (interstitial `game_over` после провала, перед «заново») есть только в сборке Playgama.
7. Сохранение во всех версиях идёт через одну обёртку `Store` (`window.__STORE || localStorage`). В Playgama загрузчик подставляет `__STORE` на `bridge.storage`: все ключи читаются **одним** `storage.get([...])` при старте, а запись происходит только при изменении.
8. Порядок загрузки в Playgama строгий: `<script src="playgama-bridge.js">` **первым** в `<head>` → `await bridge.initialize()` → язык из `bridge.platform.language` (ru → русская игра, иначе английская) → чтение сохранения → динамическая загрузка `game-ru.js` или `game-en.js` с `setGameLoadingProgress` → `platform.sendMessage('game_ready')` **после** того, как загрузочный экран ушёл и игрок может играть.
9. Звук и пауза: при старте проверяется `isAudioEnabled`, игра подписывается на `PAUSE_STATE_CHANGED` и `AUDIO_STATE_CHANGED` и на скрытие вкладки. Шрифты лежат в архиве (woff2), ничего не грузится извне.
10. **Bridge всегда свежий:** перед каждой заливкой скачать `https://bridge.playgama.com/v2/stable/playgama-bridge.js` и сравнить версию. Урок 09.12.2026: проверка Playgama начала отклонять даже ранее прошедший архив (`BRIDGE_NOT_INITIALIZED`), пока 2.5.1 не заменили на 2.5.2.

**В. Выпуск**
11. Перед заливкой ботом проверяются обе языковые версии Playgama (Chromium + WebKit iPhone с занятыми глобальными именами): `game_ready` отправлен, язык правильный, 0 ошибок.
12. Архив называется с версией (`игра-1.1.0.zip`). После заливки ждут `get_archive_status` = PASSED. Публикация на страницу квалификации — только после «да» владельца.
13. Владельцу сообщают: ссылку на игру, что изменилось и сколько КБ весит архив.

## Готовый код

```js
// загрузчик Playgama (сокращённо; полностью — primery-koda/playgama-dva-yazyka/zagruzchik-playgama.html.txt)
(async function () {
  const B = window.bridge, KEY = 'my_game_save', cache = {}; let ok = false, lang = 'en';
  try { await B.initialize(); ok = true; } catch (_) {}
  if (ok) {
    try { lang = String(B.platform.language || 'en').slice(0, 2).toLowerCase() === 'ru' ? 'ru' : 'en'; } catch (_) {}
    try { const r = await B.storage.get([KEY]); const v = Array.isArray(r) ? r[0] : r; if (v != null) cache[KEY] = typeof v === 'string' ? v : JSON.stringify(v); } catch (_) {}
  }
  window.__LANG = lang;
  window.__STORE = { get: k => cache[k] ?? null, set: (k, v) => { if (cache[k] === v) return; cache[k] = v; if (ok) B.storage.set([k], [v]).catch(() => {}); } };
  window.__PG = { interstitial: () => ok && Promise.resolve(B.advertisement.showInterstitial('game_over')).catch(() => {}),
                  ready: () => { B.setGameLoadingProgress(100); setTimeout(() => ok && B.platform.sendMessage('game_ready'), 700); } };
  const s = document.createElement('script'); s.src = lang === 'ru' ? 'game-ru.js' : 'game-en.js'; document.body.appendChild(s);
})();
```

```python
# английская версия: точная замена подстрок, длинные первыми (полностью — build_en.py)
for i in sorted(range(len(L)), key=lambda i: -len(L[i])):
    js = js.replace(L[i], E[i])
left = set(re.findall(r'[А-Яа-яЁё]+', js)); print('кириллица осталась:', sorted(left)[:40])
```
