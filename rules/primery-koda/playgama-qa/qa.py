#!/usr/bin/env python3
"""Прогон игры через QA Tool Playgama (mode=agent) без ручной работы.
  python3 qa.py list URL               — список проверок на сегодня
  python3 qa.py run  URL adapter.py    — полный прогон, ответы только по измерениям
URL — из get_archive_qa_tool_link или get_local_game_qa_tool_link (mode: agent), сам адрес не составлять.
Адаптер — под игру, пример: adapter-winter-noir.py. Не прошло условие → ответ не даётся, проверка остаётся в pending."""
import asyncio, json, sys, time, urllib.request, importlib.util
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
LAY = """()=>{const v=[...document.querySelectorAll('button')].filter(e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(e=>[e.id||e.innerText.slice(0,12),e.getBoundingClientRect()]).filter(x=>x[1].width);
const top=v.filter(([i,r])=>{const x=Math.min(innerWidth-1,Math.max(0,r.x+r.width/2)),y=Math.min(innerHeight-1,Math.max(0,r.y+r.height/2)),h=document.elementFromPoint(x,y);return h&&h.closest('button')});const over=[];
for(let i=0;i<top.length;i++)for(let j=0;j<i;j++){const a=top[i][1],b=top[j][1];if(Math.min(a.right,b.right)-Math.max(a.x,b.x)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1)over.push(top[i][0]+'/'+top[j][0])}
const c=Math.max(0,...[...document.querySelectorAll('canvas')].map(c=>{const r=c.getBoundingClientRect();return Math.min(r.width/innerWidth,r.height/innerHeight)}));
return{win:innerWidth+'x'+innerHeight,fill:c>=.999,out:top.filter(([i,r])=>r.x<-1||r.y<-1||r.right>innerWidth+1||r.bottom>innerHeight+1).map(x=>x[0]),over,scroll:document.documentElement.scrollHeight>innerHeight+1}}"""

class QA:
    def __init__(s, page, url): s.g, s.url, s.aud, s.errs, s.log = page, url, [], [], []
    def frame(s):
        fs = [f for f in s.g.frames if f.parent_frame and f.name != 'x' and f.url.startswith('http')]
        for f in fs:
            if 'platform_id=qa_tool' in f.url: return f
    async def api(s, call, *a): return await s.g.evaluate("([c,a])=>window.playgamaCertification[c](...a)", [call, list(a)])
    async def st(s): return await s.api('getState')
    async def ev(s, js): return await s.frame().evaluate(js)
    def rms(s, sec=1.5): v = [a for t, a in s.aud if t > time.time() - sec]; return max(v) if v else None
    async def sensors(s):                       # громкость игры каждые 100 мс → QA Tool
        gen = None
        while True:
            try:
                f = s.frame(); r = f and await f.evaluate("()=>window.playgamaSensors&&{g:playgamaSensors.generation,a:playgamaSensors.getSamples().audio}")
                if r:
                    if r['g'] != gen: gen = r['g']; await s.api('registerSensor', 'audio')
                    if r['a'] is not None: s.aud.append((time.time(), r['a'])); await s.api('reportSensorSample', 'audio', r['a'])
            except Exception: pass
            await asyncio.sleep(.1)
    def note(s, ok, what, fact=''): s.log.append((ok, what, fact)); print('PASS' if ok else 'FAIL', what, fact, flush=True)
    async def ans(s, i, k, ok, why=''):         # ответ только при доказательстве
        s.note(ok, i, why)
        if ok: await s.api('answerQuestion', i, k, why or None)
    async def press(s, word, ok=True, why=''):
        x = await s.st(); s.note(ok, x['activeTestId'], why)
        if ok: await s.api('pressButton', x['activeTestId'], next(b['index'] for b in x['buttons'] if b['text'].startswith(word)), why or None)
        return ok
    async def ready(s, js):
        for _ in range(120):
            await asyncio.sleep(.5)
            try:
                if await s.ev(js): await asyncio.sleep(1.5); return True
            except Exception: pass
        raise RuntimeError('игра не загрузилась за 60 с')
    async def close_ad(s):
        b = s.g.get_by_role('button', name='Close')
        if await b.count(): await b.first.click(timeout=8000); await asyncio.sleep(1.5)

async def run(q, A):
    st = lambda: q.ev(A.STATE)                  # {'progress','lives','dead','frozenKey','save'}
    async def click(sel): await q.frame().locator(sel).click(timeout=8000)
    async def bot(on): await q.ev(A.BOT_ON if on else A.BOT_OFF)
    async def die():
        await bot(False)
        for _ in range(120):
            if (await st())['dead']: await asyncio.sleep(1); return True
            await asyncio.sleep(1.5)
        raise RuntimeError('бот не смог проиграть')
    async def frozen():
        k = []
        for _ in range(4): k.append(json.dumps((await st())['frozenKey'])); await asyncio.sleep(.7)
        return len(set(k)) == 1
    async def wake(): b = await q.g.locator('#qatool-game-frame').bounding_box(); await q.g.mouse.click(b['x'] + 300, b['y'] + 300)
    # 1. начало, игра, звук
    await q.ans('quality:ux:tutorial', 0, bool(await q.ev(A.TUTORIAL)), 'Подсказки видны с первой секунды.')  # исчезают ли они — проверяет ../podskazka-ischezaet/bot.py
    await wake(); await bot(True); a = await st(); await asyncio.sleep(125); b = await st()
    await q.ans('quality:ux:representative-playable', 0, b['progress'] > a['progress'], f"2 мин игры: {a['progress']} -> {b['progress']}")
    r = q.rms(10); await q.ans('quality:audio:exists', 0, bool(r and r > .001), f'RMS {r}')
    # 2. пауза платформы
    await q.api('openItem', 'systemEvents:pause'); await q.press('Ready'); await q.api('waitForAction', 15000); await asyncio.sleep(2)
    fz = await frozen(); await q.press('Yes', fz and q.rms() <= .001, 'Состояние одинаковое в 4 замерах, тишина.')
    # 3. реклама за награду: сбой, закрыли рано, досмотрели
    await die(); await q.api('answerQuestion', 'ad:rewarded:implemented', 0)
    txt = await q.frame().locator(A.REWARD_BTN).inner_text()
    await q.ans('ad:rewarded:ux:clear', 0, any(w in txt.lower() for w in (' ad', 'реклам')), txt)
    for i in ('noblocking', 'decline'): await q.ans('ad:rewarded:ux:' + i, 0, await q.frame().locator(A.AGAIN_BTN).is_visible(), 'Кнопка без рекламы рядом.')
    for grp in ('error', 'noreward', 'success'):
        await q.api('openItem', 'ad:rewarded:' + grp); await click(A.REWARD_BTN); await asyncio.sleep(3.5)
        if grp == 'success': q.note(q.rms(.8) <= .001, 'тишина во время рекламы')
        await q.close_ad(); await asyncio.sleep(3); s = await st()
        if grp == 'error': await q.press('Yes', await q.frame().locator(A.AGAIN_BTN).is_enabled(), 'Экран отвечает.')
        await q.press('Granted' if grp == 'success' else 'Not', (not s['dead'] and s['lives'] > 0) if grp == 'success' else s['dead'], f"dead={s['dead']} lives={s['lives']}")
    # 4. реклама между попытками
    await die(); await q.api('answerQuestion', 'ad:interstitial:implemented', 0); await q.api('openItem', 'ad:interstitial:success'); await click(A.AGAIN_BTN); await asyncio.sleep(3.5)
    fz = await frozen(); await q.press('Yes', fz and q.rms() <= .001, 'Игра стоит, тишина.'); await q.close_ad(); await asyncio.sleep(2)
    # 5. кнопка звука в игре
    await A.toggle_sound(q, click); await asyncio.sleep(3); m0 = q.rms(); await A.toggle_sound(q, click); await asyncio.sleep(3); m1 = q.rms()
    await q.ans('quality:audio:mute', 0, m0 <= .001 < m1, f'RMS {m0} -> {m1}')
    await q.ans('category:sensitive', 0 if A.SENSITIVE else 1, True, A.SENSITIVE_WHY); await q.ans('auth:implemented', 0 if A.AUTH else 1, True)
    # 6. звук выключила платформа, потом перезагрузка (ловит и поломку у ВЕРНУВШЕГОСЯ игрока)
    await q.api('openItem', 'systemEvents:mute'); await q.press('Ready'); await q.api('waitForAction', 25000); await q.ready(A.READY); await wake(); a = await st(); await bot(True); await asyncio.sleep(25); b = await st()
    q.note(b['progress'] > a['progress'], 'игра идёт после перезагрузки', f"{a['progress']} -> {b['progress']}"); await q.press('Yes', q.rms(20) <= .001, 'Тихо 20 с в игре.'); await asyncio.sleep(1); await q.ready(A.READY); await wake()
    # 7. сохранение
    await q.api('openItem', 'storage:save'); await bot(True)
    for _ in range(60):
        await asyncio.sleep(2)
        if (await q.st())['activeTestId'] != 'storage:save:write': break
    await bot(False); await asyncio.sleep(3); a = (await st())['save']; await q.press('Reload'); await asyncio.sleep(2); await q.ready(A.READY); await asyncio.sleep(1); b = (await st())['save']; await q.press('Yes', a == b, 'Сохранение то же после перезагрузки.')
    # 8. реклама недоступна
    await q.api('openItem', 'ad:rewarded:disabled'); await asyncio.sleep(1); await q.ready(A.READY); await die(); await q.press('Yes', not await q.frame().locator(A.REWARD_BTN).is_visible(), 'Кнопки рекламы нет.')
    await click(A.AGAIN_BTN); await asyncio.sleep(4); await q.close_ad(); await asyncio.sleep(3); await q.press('Yes', (await st())['lives'] > 0, 'Новая попытка началась.')
    # 9. языки
    for i, ru in (('localization:default:english', 0), ('localization:switch', 1)):
        await q.api('openItem', i); await asyncio.sleep(1); await q.ready(A.READY); t = await q.ev("()=>document.body.innerText"); await click(A.MENU_BTN); await asyncio.sleep(.7); t += await q.ev("()=>document.body.innerText"); await q.g.screenshot(path=f'lang{ru}.png'); await click(A.RESUME_BTN)
        cy = sum('а' <= c.lower() <= 'я' for c in t); await q.press('Yes', cy > 30 if ru else cy == 0, f'русских букв: {cy}')
    # 10. три размера: 640x640, 390x844, 844x390
    await q.g.set_viewport_size({'width': 1300, 'height': 960}); await q.api('openItem', 'scale')
    for n in ('square', 'portrait', 'landscape'):
        await asyncio.sleep(1); await q.ready(A.READY); L = [await q.ev(LAY)]; await q.g.screenshot(path=n + '-game.png'); await click(A.MENU_BTN); await asyncio.sleep(.8); L.append(await q.ev(LAY)); await q.g.screenshot(path=n + '-menu.png'); await click(A.RESUME_BTN)
        await die(); L.append(await q.ev(LAY)); await q.g.screenshot(path=n + '-dead.png'); await click(A.AGAIN_BTN); await asyncio.sleep(4); await q.close_ad(); await asyncio.sleep(2); go = (await st())['lives'] > 0
        for ok in (all(x['fill'] and not x['scroll'] for x in L), not any(x['over'] for x in L), not any(x['out'] for x in L), go):
            if not await q.press('Yes', ok, L[0]['win'] + ' ' + str([x['out'] + x['over'] for x in L])): return

async def main():
    mode, url = sys.argv[1:3]; o = urlsplit(url); src = urllib.request.urlopen(f'{o.scheme}://{o.netloc}/qa-tool/sensors.js').read().decode()
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS); c = await b.new_context(viewport={'width': 900, 'height': 600}); await c.add_init_script(src)   # датчик ДО открытия страницы
        g = await c.new_page(); q = QA(g, url); g.on('pageerror', lambda e: (q.errs.append(str(e)), print('ОШИБКА ИГРЫ', e))); await g.goto(url)
        await g.wait_for_function('()=>!!window.playgamaCertification', timeout=60000)
        if mode == 'list':
            def w(ts, k=0):
                for t in ts: print('  ' * k + t['id'], '|', t.get('text') or t.get('title') or ''); w(t.get('tests', []), k + 1)
            return w(await q.api('getTests'))
        s = importlib.util.spec_from_file_location('adapter', sys.argv[3]); A = importlib.util.module_from_spec(s); s.loader.exec_module(A)
        asyncio.create_task(q.sensors()); await q.ready(A.READY)
        try: await run(q, A)
        finally:
            r = await q.api('finish'); print('\nИТОГ', {k: r[k] for k in ('complete', 'passed', 'pendingTestIds', 'issues', 'automationIssues')}, 'ошибок в игре:', len(set(q.errs)))
if __name__ == '__main__': asyncio.run(main())
