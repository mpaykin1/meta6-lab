#!/usr/bin/env python3
"""ПОДСКАЗКА ИСЧЕЗАЕТ: палец, стрелка, клавиши обучения видны на старте и пропадают после действия.
  python3 bot.py <папка игры или https-ссылка> <игра.json>
  python3 bot.py selftest     — ловушка: сломанная игра обязана дать ПЛОХО, исправная — ХОРОШО
Поля json: ready — JS, игра готова; hint — JS, подсказка ВИДНА (по умолчанию ищет элементы из "els");
els — селекторы подсказок; touch — селектор джойстика или зоны касания; start — JS перед началом (закрыть диалог); keys — клавиши для ПК;
els_pk — что на ПК обязано погаснуть после этих клавиш (каждая подсказка гаснет после СВОЕГО действия).
Проверяет телефон и компьютер, Chromium и WebKit (iPhone), первый и второй заход. Код выхода 1 — подсказка висит."""
import http.server, json, pathlib, sys, tempfile, threading
from playwright.sync_api import sync_playwright
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
# Видимость меряем по экрану, а не по классу: класс могли снять, а палец остался (так было в Winter Noir 1.0.1)
SEEN = "els=>els.some(q=>[...document.querySelectorAll(q)].some(e=>{const r=e.getBoundingClientRect();return e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&r.width>2&&r.height>2&&r.right>0&&r.bottom>0&&r.x<innerWidth&&r.y<innerHeight}))"
# iPhone шлёт касания с pointerType=touch; мышью их не подменять
FIRE = "([q,t,dy])=>{const z=document.querySelector(q),r=z.getBoundingClientRect(),x=r.x+Math.min(r.width/2,90),y=r.bottom-Math.min(r.height/2,90),e=t=='pointerdown'?(window.__el=document.elementFromPoint(x,y)||z):window.__el;e.dispatchEvent(new PointerEvent(t,{pointerId:5,pointerType:'touch',isPrimary:true,bubbles:true,cancelable:true,clientX:x,clientY:y-dy,buttons:1}))}"
def serve(d):
    class Q(http.server.SimpleHTTPRequestHandler):
        def __init__(s, *a, **k): super().__init__(*a, directory=str(d), **k)
        def log_message(s, *a): pass
    v = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Q); threading.Thread(target=v.serve_forever, daemon=True).start(); return 'http://127.0.0.1:%d/index.html' % v.server_port
def check(url, c, quiet=False):
    bad = 0
    with sync_playwright() as p:
        for eng, phone in (('chromium', True), ('webkit', True), ('chromium', False)):
            if not phone and not c.get('keys'): continue
            b = p.chromium.launch(args=ARGS) if eng == 'chromium' else p.webkit.launch()
            x = b.new_context(**({**p.devices['iPhone 13'], 'viewport': {'width': 390, 'height': 780}} if phone else {'viewport': {'width': 1000, 'height': 640}})) if eng == 'webkit' or not phone else b.new_context(viewport={'width': 390, 'height': 780}, has_touch=True, is_mobile=True, user_agent=p.devices['iPhone 13']['user_agent'])
            errs = []; g = None
            for visit in (1, 2):
                if g: g.close()
                g = x.new_page(); g.on('pageerror', lambda e: errs.append(str(e)[:200])); g.goto(url, wait_until='commit', timeout=90000)   # второй заход: сохранения те же
                g.wait_for_function(c.get('ready', '()=>document.readyState=="complete"'), timeout=90000, polling=200); g.wait_for_timeout(1500)
                seen = lambda: bool(g.evaluate(c['hint']) if c.get('hint') else g.evaluate(SEEN, c['els'] if phone else c.get('els_pk', c['els'])))
                for _ in range(60 if c.get('start') else 0):             # диалогов в начале бывает несколько
                    if seen(): break
                    g.evaluate(c['start']); g.wait_for_timeout(700)
                a = seen()
                for _ in range(3):                                          # диалог мог перехватить первое касание — игрок попробует ещё раз
                    if phone:
                        g.evaluate(FIRE, [c['touch'], 'pointerdown', 0])
                        for _ in range(25): g.evaluate(FIRE, [c['touch'], 'pointermove', 40]); g.wait_for_timeout(100)
                        g.evaluate(FIRE, [c['touch'], 'pointerup', 40])
                    else:
                        for k in c['keys']: g.keyboard.down(k); g.wait_for_timeout(500); g.keyboard.up(k)
                    g.wait_for_timeout(1500)
                    if not seen(): break
                    if c.get('start'): g.evaluate(c['start']); g.wait_for_timeout(900)
                left = 200                                   # до 20 с на плавное исчезание и медленный тестовый браузер
                while left and seen(): g.wait_for_timeout(100); left -= 1
                z = seen(); ok = not z and not errs and (a or visit == 2); bad += not ok
                if not quiet: print('ХОРОШО' if ok else 'ПЛОХО', eng, 'телефон' if phone else 'компьютер', 'заход %d:' % visit, 'на старте', 'видна' if a else 'нет', '→ после действия', 'ВИСИТ' if z else 'исчезла', errs[:2] or '', flush=True)
            b.close()
    return bad
def selftest():
    page = '<!doctype html><meta name=viewport content="width=device-width"><style>#j{position:fixed;left:30px;bottom:30px;width:120px;height:120px;background:#345}#j svg{display:block}%s</style><body class=teach><div id=j><svg id=hand width=40 height=40><circle r=20 cx=20 cy=20 /></svg></div><script>const d=()=>document.body.classList.remove("teach");j.onpointermove=d;onkeydown=d</script>'
    cfg = {'els': ['#hand'], 'touch': '#j', 'keys': ['KeyW']}; res = []
    for css in ('#hand{display:none}.teach #hand{display:block}', '#j #hand{display:none}.teach #j #hand{display:block}'):   # первая — настоящая ошибка: «#j svg» сильнее «#hand»
        d = tempfile.mkdtemp(); pathlib.Path(d, 'index.html').write_text(page % css); res.append(check(serve(d), cfg, True))
    print('сломанная игра: плохих', res[0], '| исправная: плохих', res[1]); return 0 if res[0] and not res[1] else 1
if __name__ == '__main__':
    if sys.argv[1] == 'selftest': sys.exit(selftest())
    u = sys.argv[1]; bad = check(u if u.startswith('http') else serve(pathlib.Path(u).resolve()), json.loads(pathlib.Path(sys.argv[2]).read_text('utf8'))); print('ИТОГ:', 'подсказка исчезает' if not bad else 'ПЛОХО: %d' % bad); sys.exit(bool(bad))
