#!/usr/bin/env python3
"""Ставит новую игру ПЕРВОЙ в каталог playgama-catalog: 8 языков, жанры, SEO, sitemap, инвентарь.
  python3 scripts/katalog/dobavit.py scripts/katalog/winter-noir.json
Старые карточки не меняются. Повторный запуск с той же игрой ничего не делает. Не сошлось — ошибка, файлы не пишутся."""
import copy, datetime, html, json, pathlib, re, struct, sys
R = pathlib.Path(__file__).resolve().parents[2] / 'playgama-catalog'; BASE = 'https://mpaykin1.github.io/meta6/playgama-catalog/'
G = json.loads(pathlib.Path(sys.argv[1]).read_text('utf8')); DAY = datetime.date.today().isoformat()
LANGS = {'en': '', 'de': 'de/', 'ja': 'ja/', 'ko': 'ko/', 'fr': 'fr/', 'es': 'es/', 'pt-br': 'pt-br/', 'ru': 'ru/'}
URL, IMG, W, H = G['url'], BASE + 'covers/' + G['cover'], *G['cover_size']; esc = html.escape; LD = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)
assert re.fullmatch(r'https://playgama\.ai/play/\w+', URL), 'ссылка должна быть вида https://playgama.ai/play/<siteId>'
assert (R / 'covers' / G['cover']).stat().st_size < 200_000, 'обложка тяжелее 200 КБ'
assert set(G['text']) == set(LANGS), 'нужны тексты на всех 8 языках'

def first(s):                                    # первая карточка: <article class="…card …"> или <a class="card …">
    m = re.search(r'<(article|a) class="(?:game-)?card [^>]*>', s); e = s.index('</%s>' % m[1], m.start()) + len(m[1]) + 3
    return m.start(), e
def card(old, t, style=''):
    c = re.sub(r'(class="(?:game-)?card )[^"]+', r'\g<1>' + G['slug'], old, count=1); c = re.sub(r'https://playgama\.ai/play/\w+|' + BASE + r'games/[\w-]+/', URL, c)
    name = re.search(r'<h[23]>(?:<a[^>]*>)?([^<]+)', old)[1]; c = c.replace(name, esc(G['title']))
    img = f'<img src="{IMG}" alt="{esc(G["title"])} — {esc(t["alt"])}" width="{W}" height="{H}" loading="eager" decoding="async" fetchpriority="high"{style}>'
    c = re.sub(r'<img[^>]*>', lambda _: img, c, count=1); c = re.sub(r'(<(?:p class="(?:tag|genre)"|small)>)[^<]*', lambda m: m[1] + esc(t['tag']), c)
    return re.sub(r'(<p(?: class="desc")?>)[^<]*', lambda m: m[1] + esc(t['desc']), c, count=1)
def put(s, t, style=''):
    a, e = first(s); old = s[a:e]; lazy = old.replace('loading="eager"', 'loading="lazy"').replace(' fetchpriority="high"', '')
    return s[:a] + card(old, t, style) + '\n' + lazy + s[e:]
def items(s, make):                              # список игр для поисковиков: новая первая, номера заново
    def f(m):
        d = json.loads(m[2]); L = d.get('mainEntity', {}).get('itemListElement')
        if not L: return m[0]
        L.insert(0, make(copy.deepcopy(L[0]))); d['mainEntity']['numberOfItems'] = len(L)
        for i, x in enumerate(L, 1): x['position'] = i
        return m[1] + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + m[3]
    return LD.sub(f, s)

out = {}
for l, d in LANGS.items():
    t = G['text'][l]; p = R / d / 'index.html'; s = p.read_text('utf8')
    if URL in s: print(l, 'уже есть'); continue
    a, e = first(s); old = s[a:e]; n = len(re.findall(r'<article class="(?:game-)?card[" ]', s)); on = re.search(r'<h3>(?:<a[^>]*>)?([^<]+)', old)[1]; od = re.search(r'class="desc">([^<]*)', old)[1]; oi = re.search(r'<img src="([^"]+)', old)[1]
    def make(x):
        x['item'].update(name=G['title'], url=URL, image=IMG, description=t['desc'], genre=G['genre']); return x
    s = put(s, t); s = items(s, make); num = lambda z: re.sub(r'(?<![\d-])%d(?![\d-])' % n, str(n + 1), z)
    def ru(z):                                   # 21 игра, 22 игры, 25 игр
        k = n + 1; w = 0 if k % 10 == 1 and k % 100 != 11 else 1 if 2 <= k % 10 <= 4 and not 12 <= k % 100 <= 14 else 2
        return re.sub(r'%d бесплатн\S+ браузерн\S+ игр\w*(?= META| —)' % k, '%d %s' % (k, ('бесплатная браузерная игра', 'бесплатные браузерные игры', 'бесплатных браузерных игр')[w]), re.sub(r'%d (бесплатн\S+ авторск\S+ игр\w*)' % k, '%d %s' % (k, ('бесплатная авторская игра', 'бесплатные авторские игры', 'бесплатных авторских игр')[w]), re.sub(r'(<b>%d</b>) игр\w*' % k, r'\1 ' + ('игра', 'игры', 'игр')[w], z)))
    def seo(z):
        z = num(z).replace(on + ' — ' + od, esc(G['title']) + ' — ' + esc(t['desc'])); return ru(z) if l == 'ru' else z
    s = re.sub(r'<title>[^<]*</title>|<meta [^>]*>|<div class="stats">.*?</div>|<footer.*?</footer>', lambda m: seo(m[0]), s, flags=re.S)
    s = re.sub(r'<meta (?:property|name)="(?:og|twitter):image(?::alt)?"[^>]*>', lambda m: m[0].replace(oi, IMG).replace('content="' + on, 'content="' + esc(G['title'])), s); s = re.sub(r'(name="catalog-release" content=")[^"]*', r'\g<1>' + DAY + '-' + G['slug'], s)
    def top(m):
        d = json.loads(m[2])
        for k in ('name', 'description'):
            if k in d and 'mainEntity' in d: d[k] = html.unescape(seo(html.escape(d[k], quote=False)))
        return m[1] + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + m[3]
    s = LD.sub(top, s); assert len(re.findall(r'<article class="(?:game-)?card[" ]', s)) == n + 1 and s.count(URL) == 4 and G['slug'] in s[slice(*first(s))]; out[p] = s
    for g in G['pages']:
        p = R / d / 'genres' / g / 'index.html'; s = p.read_text('utf8')
        def gm(x): x.update(url=URL, name=G['title']); return x
        out[p] = items(put(s, t, ' style="aspect-ratio:%d/%d;height:auto"' % (W, H)), gm)
if out:
    p = R / 'sitemap.xml'; s = p.read_text('utf8')
    for f in list(out):
        loc = BASE + str(f.relative_to(R)).replace('index.html', ''); s, k = re.subn(r'(<loc>%s</loc>\s*<lastmod>)[^<]*' % re.escape(loc), r'\g<1>' + DAY, s); assert k == 1, 'нет в sitemap: ' + loc
    out[p] = s; p = R / 'playgama-inventory.json'; d = json.loads(p.read_text('utf8'))
    d['games'].insert(0, {'applicationId': G['applicationId'], 'title': G['title'], 'slug': G['slug'], 'coverUrl': IMG, 'playgamaUrl': URL, 'source': 'Playgama Developer Console', 'verification': f'PUBLISHED, {DAY}', 'indexable': True}); out[p] = json.dumps(d, ensure_ascii=False, indent=2) + '\n'
    for p, s in out.items(): p.write_text(s, 'utf8')
print('изменено файлов:', len(out))
