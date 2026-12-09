import json, re, sys
L = json.load(open('./lits.json'))
E = {}
for f in ['tr1', 'tr2', 'tr3', 'tr4']:
    ns = {}; exec(open(f'./{f}.py').read(), ns); E.update(ns['E'])
missing = [i for i in range(len(L)) if i not in E]
assert not missing, missing
HT = {'Гараж': 'Garage', 'Главы': 'Chapters', 'Движение': 'Move', 'Держи – стреляет сам. Потяни – целишься ты. Ракета и граната летят, когда отпустишь': 'Hold – it fires by itself. Drag – you aim. Rockets and grenades fly when you let go',
 'Дневник': 'Diary', 'ЗАДАНИЕ ПРОВАЛЕНО': 'MISSION FAILED', 'ЗАНОВО': 'AGAIN', 'Звук': 'Sound', 'ИГРАТЬ': 'PLAY', 'Картинка оружия слева вверху – сменить оружие': 'Weapon picture at the top left – switch weapon',
 'Кувырок: пули не ранят, бочка отлетает. В машине – катапульта. В полёте держи – отцепить крыло': 'Roll: bullets miss, barrels fly off. In a car – eject. In flight hold – cut the wing loose',
 'Машина': 'Car', 'Меню и задания': 'Menu and jobs', 'Моя история': 'My story', 'Начать историю сначала': 'Start the story over', 'Огонь': 'Fire', 'Пропустить диалог': 'Skip dialogue', 'Радио «Ночной город»': 'Night City Radio', 'Радио': 'Radio',
 'Сесть в машину или выйти, на скорости – выпрыгнуть': 'Get in or out of a car, at speed – jump out', 'Сменить оружие': 'Switch weapon', 'Сообщения': 'Messages', 'Состояние героя': 'Hero’s state', 'Трюк': 'Trick',
 'Тяни: герой, машина и планер движутся туда. Резкий поворот – дрифт. Отпустил – тормоз': 'Drag: hero, car and glider move that way. Sharp turn – drift. Let go – brake', 'Управление': 'Controls'}
def to_en(s):
    i = s.index("(function () {\n'use strict';"); h, js = s[:i], s[i:]
    a = h.index('<div id="splash">'); b = h.index('})();</script></div>') + len('})();</script></div>')
    hs = h[:a]; tail = h[b:]
    for k in sorted(HT, key=len, reverse=True): hs = hs.replace(k, HT[k]); tail = tail.replace(k, HT[k])
    for i_ in sorted(range(len(L)), key=lambda i: -len(L[i])):
        js = js.replace(L[i_], E[i_])
    out = hs + h[a:b] + tail + js
    out = out.replace('<head>', "<head>\n<script>window.__LANG='en'</script>", 1)
    return out
src = open(sys.argv[1]).read(); en = to_en(src)
left = set(re.findall(r'[А-Яа-яЁё]+', en[en.index("(function () {\n'use strict';"):]))
print('cyrillic left in js:', sorted(left)[:40])
hl = en[:en.index('<div id="splash">')] + en[en.index('})();</script></div>'):en.index("(function () {\n'use strict';")]
print('cyrillic left in html:', set(re.findall(r'[А-Яа-яЁё]+', hl)))
open(sys.argv[2], 'w').write(en)
