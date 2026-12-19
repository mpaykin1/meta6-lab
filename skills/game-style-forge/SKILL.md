# Game Style Forge | GSF-VOLUME-002 — sandbox recipe

Companion to the installed Game Style Forge skill. Its reference-transfer and native-depth guards still apply. These files are not a replacement standalone plugin.


## GSF-VOLUME-002: машины и персонажи в объёмном виде сверху

Если изометрическая или верхняя камера выдаёт плоский кузов, людей из отдельных «палочек», неверное перекрытие колёс/рукавов или требуется перенести приёмы эталона на всю игру, после GSF-REFERENCE-TRANSFER-001 и GSF-NATIVE-DEPTH-001 открой [пошаговый план с кодом](references/mayhem-volume-plan.md). Научись менять форму каждого среза, опору и порядок материала, не коллизии и не исходную анимацию. [Мини-модуль](templates/vehicle-actor-volume.mjs) и [тест](scripts/test-vehicle-actor-volume.mjs) проверяют геометрию и растровую видимость фрагментов, но не запускают игру. Полное автономное учебное приложение: [Mayhem City](examples/mayhem/MayhemCity.html); запускай его локально и проверяй хеш именно этой версии. Сопоставимые машины оценивай отдельно от [художественного переноса на людей](references/vehicle-actor-volume-rubric.json). Отсутствующие игровые кадры, измерения на устройстве и непроверенные ветки не дают законченного визуального результата. Не добавляй изображения-вырезки из видео в игру. Все существующие guards остаются обязательными.
