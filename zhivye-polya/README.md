# Живые поля и стаи

**Открыть:** https://mpaykin1.github.io/meta6/zhivye-polya/

30 живых миров: бесконечный город и 12 городов разных стилей, лаванда, маки, подсолнухи, тюльпаны, бабочки, сакура, шары и салют, киты, луг, берег, пустыня, зима с поездом, зимнее озеро, подводный мир, город, космос, пекло. Восход, день, закат и ночь переключаются в меню ☰. Решение владельца (PASS/FAIL) ещё не записано.

| Что | Где |
|---|---|
| Готовая игра одним файлом (258 КБ) | [index.html](index.html) |
| Исходники: движок, формы, миры, сутки, поезд | [rules/primery-koda/zhivye-massy](../rules/primery-koda/zhivye-massy/) |
| Правило с кодом для любых игр | [ZHIVYE_MASSY.md](../rules/01-stil-i-grafika/ZHIVYE_MASSY.md) |
| Правило бесконечной архитектуры | [BESKONECHNAYA_ARHITEKTURA.md](../rules/01-stil-i-grafika/BESKONECHNAYA_ARHITEKTURA.md) |
| Файл владельца: анимации | [osnova/AtlasLivingWorlds_2.html](osnova/AtlasLivingWorlds_2.html) |
| Файл владельца: «Зимний экспресс» | [zima-ekspress-original.html](../rules/primery-koda/zhivye-massy/zima-ekspress-original.html) |
| Проверки в браузере (нужен playwright) | [proverki/](proverki/) |

`index.html` руками не править. Менять исходники, затем из корня репозитория:

```
node rules/primery-koda/zhivye-massy/test.mjs
node rules/primery-koda/zhivye-massy/sobrat.mjs zhivye-polya/index.html
node zhivye-polya/proverki/vse-miry.cjs      # все миры в Chromium, с буквой w — в WebKit
```
