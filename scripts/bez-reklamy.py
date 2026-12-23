#!/usr/bin/env python3
"""Проверка: в версии для артефакта нет рекламы и подключения к Playgama.
python3 scripts/bez-reklamy.py игра-ru.html игра-en.html   -> ИТОГ: PASS / FAIL"""
import re, sys
PLOHO = {
    'подключён Playgama Bridge': r'<script[^>]+src=["\'][^"\']*playgama-bridge[^"\']*["\']|bridge\.playgama\.com',
    'запуск Bridge': r'\bbridge\.initialize\s*\(',
    'показ рекламы': r'\b(?:showInterstitial|showRewarded|showBanner)\s*\(',
    'рекламный код Google': r'googlesyndication|doubleclick\.net|adsbygoogle',
}
faily, plohie = sys.argv[1:], 0
if not faily:
    sys.exit(__doc__)
for f in faily:
    # в играх с вложенными окнами код лежит строкой JSON: снимаем экранирование
    t = open(f, encoding='utf-8').read().replace('\\"', '"').replace('\\/', '/')
    nashel = [n for n, r in PLOHO.items() if re.search(r, t, re.I)]
    plohie += bool(nashel)
    print(f, '—', ', '.join(nashel) if nashel else 'чисто')
print('ИТОГ:', 'FAIL' if plohie else 'PASS')
sys.exit(bool(plohie))
