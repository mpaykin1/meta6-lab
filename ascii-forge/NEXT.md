# ASCII-Кузница — F-word-ash

## Сделано
- [F-word-ash.1](https://github.com/mpaykin1/meta6-lab/commit/1830b61d2da765db06d3ceb5143e2dba28ba64ea): `ascii-forge/mod/ash.mjs`, 4568 байт, blob 59788cbbf8db233ff0010e583df9bde2a7b6ca8a. 17 словоформ без коллизий со словарём F2.1; GPU-анимация пепла, текстура знака запятой, один Points, плавное включение/затухание, очистка ресурсов. Использованы контракты F1.2/F2.1 и схема расширения dawn. JavaScript parse and immutable lexicon extension passed. Реальный браузерный кадр и интеграция не подтверждены; не опубликовано.

## Следующий шаг
После интеграции F1/F2/F6 добавить `withAsh(lexicon)` в общий словарь и `createAshModifier(THREE,{scene})` в единый runtime. На каждом новом запросе вызывать `setActive(parsed.properties.includes('ash'),seed)`; в единственном tick вызывать `update(dt)` перед ascii.update(clock). Проверить «пепельный лес», другой seed, отключение эффекта, отсутствие квадратов, видимость мелких глифов ×3, Chromium/WebKit 390×844 и 844×390, GPU/FPS и отсутствие внешних запросов. Локальный runtime не имеет доступа к GitHub (DNS), поэтому визуальная проверка исходной сборки сейчас недоступна. Не менять занятые F1/F2, не закрывать claim до интеграции и независимой проверки. Синхронизация META ASSETS и полный cross-skill orchestration не подтверждены.
