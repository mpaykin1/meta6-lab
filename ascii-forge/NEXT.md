# ASCII-Кузница — план и прогресс (F2)

Общий план: [main/ascii-forge/NEXT.md](https://github.com/mpaykin1/meta6-lab/blob/main/ascii-forge/NEXT.md).

## Сделано
- F2.1: словарь 3 сущностей, 10 свойств, 3 действий; офлайн-разбор, нормализация ё/е, падежи и синонимы, fallback для неизвестной сущности; 50 фраз и 3 мутации выполнены в JS. [Коммит F2.1 в истории ветки](https://github.com/mpaykin1/meta6-lab/commits/work/ascii-forge/F2/). Node и CI ещё не подтверждены.

## Следующий шаг
F2.2: выполнить `node ascii-forge/parser.test.mjs`, проверить свежий main, открыть PR, получить CI и независимое ревью. F2 не закрывать до подтверждения. Контракт F1/F6: `createParser(lexicon)(phrase)` возвращает `{entity, properties, action, unknown, fallback}`; fallback=true — сцена рисует мерцающий знак вопроса. При нескольких сущностях/действиях выбирается первое; свойства уникальны в порядке ввода. Рендер и генераторы не входят в F2.
