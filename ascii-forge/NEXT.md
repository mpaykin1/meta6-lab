# ASCII-Кузница — F-word-rain

## Сделано
- [F-word-rain.1](https://github.com/mpaykin1/meta6-lab/commit/9373c6294e2b2ddd8a24bc886cbf649619a5111e): ascii-forge/mod/rain.mjs, 4631 байт, 21 уникальная нормализованная словоформа; 5 фраз реально разобраны существующим F2 parser. Один Points, GPU-падение косых глифов с ветром и затуханием, без новых ламп/рендера. Основано на ash.mjs и контрактах F1/F2. Визуальная проверка и GLSL compile в браузере не выполнены; не опубликовано.

## Следующий шаг
После F1/F2/F6 подключить withRain(lexicon), создать createRainModifier(THREE,{scene}), на запросе setActive(parsed.properties.includes('rain'),seed), в единственном tick update(dt) до ascii.update(clock). Проверить «дождливый лес», смену seed, отключение, глифы ×3, Chromium/WebKit обеих ориентаций, бюджет draw calls и iPhone FPS. Не закрывать claim до интеграции и независимой проверки. Не менять main и чужие work-ветки. Синхронизация META ASSETS и полный cross-skill orchestration не подтверждены.
