# ПЕРЕЧЕНЬ ИЗ ИСТОЧНИКА: считает слои, разделы и наполнение таблиц сюжета прямо в коде игры (а не по памяти).
# python3 inventar.py игра.html ИМЯ1 ИМЯ2 …   → строки таблицы для docs/INVENTORY_<игра>.md
import re, sys
h = open(sys.argv[1], encoding='utf-8').read()
def body(js, name):
    m = re.search(r'const ' + name + r'\s*=\s*([\[{])', js); i = m.end() - 1; d = 0; q = None; j = i
    while True:
        c = js[j]
        if q:
            if c == '\\': j += 2; continue
            if c == q: q = None
        elif c in '\'"`': q = c
        elif c in '[{(': d += 1
        elif c in ']})':
            d -= 1
            if d == 0: break
        j += 1
    return js[i + 1:j]
def top(b):  # сколько элементов верхнего уровня
    d = 0; q = None; i = 0; items = 0; ne = False
    while i < len(b):
        c = b[i]
        if q:
            if c == '\\': i += 2; continue
            if c == q: q = None
        elif c in '\'"`': q = c; ne = True
        elif c in '[{(': d += 1; ne = True
        elif c in ']})': d -= 1
        elif c == ',' and d == 0:
            items += ne; ne = False; i += 1; continue
        elif not c.isspace(): ne = True
        i += 1
    return items + ne
print('Слои:', *re.findall(r'^// =====\s*(.+?)\s*=====', h, re.M), sep='\n- ')
print('\nРазделов кода:', len(re.findall(r'^// -{5,}', h, re.M)))
for n in sys.argv[2:]:
    try: print(f'| {n} | {top(body(h, n))} |')
    except Exception: print(f'| {n} | нет в источнике |')
