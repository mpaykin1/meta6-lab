#!/usr/bin/env python3
"""Убирает из каталога игры, чьи ссылки больше не открываются. Только по решению владельца.
  python3 scripts/katalog/ubrat.py                      — проверить все ссылки, показать мёртвые, ничего не менять
  python3 scripts/katalog/ubrat.py <siteId> [<siteId>]  — убрать эти карточки на 8 языках, в жанрах, SEO и счётчике
Обложка остаётся в covers/, запись в инвентаре переезжает в "removed": игру можно вернуть через dobavit.py."""
import datetime, html, json, pathlib, re, sys, urllib.error, urllib.request
from obshchee import LANGS, LD, chislo
R = pathlib.Path(__file__).resolve().parents[2] / 'playgama-catalog'; P = 'https://playgama.ai/play/'; BASE = 'https://mpaykin1.github.io/meta6/playgama-catalog/'; DAY = datetime.date.today().isoformat()
def code(u):
    try: return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).status
    except urllib.error.HTTPError as e: return e.code
ids = sys.argv[1:]
if not ids:
    s = (R / 'index.html').read_text('utf8')
    for i in sorted(set(re.findall(re.escape(P) + r'(\w+)', s))):
        c = code(P + i)
        if c != 200: print(c, i, re.search(P + i + r'"[^>]*>([^<]+)</a></h3>', s)[1])
    sys.exit()
names = {html.unescape(m) for i in ids for m in re.findall(P + i + r'"[^>]*>([^<]+)</a></h3>', (R / 'index.html').read_text('utf8'))}; out = {}
for l, d in LANGS.items():
    for p in [R / d / 'index.html', *sorted((R / d / 'genres').glob('*/index.html'))]:
        s = p.read_text('utf8')
        if not any(P + i in s for i in ids): continue
        C = re.compile(r'<(article|a) class="(?:game-)?card[" ].*?</\1>\s*', re.S); n = len(C.findall(s))
        s = C.sub(lambda m: '' if any(P + i in m[0] for i in ids) else m[0], s); k = len(C.findall(s)); assert 0 < k < n
        main = p.parent == R / d
        def ld(m):
            j = json.loads(m[2]); L = j.get('mainEntity', {}).get('itemListElement')
            if not L: return m[0]
            L[:] = [x for x in L if not any(P + i in json.dumps(x) for i in ids)]; j['mainEntity']['numberOfItems'] = len(L); assert len(L) == k
            for i, x in enumerate(L, 1): x['position'] = i
            if main:
                for f in ('name', 'description'):
                    if f in j: j[f] = chislo(j[f], n, k, l)
            return m[1] + json.dumps(j, ensure_ascii=False, separators=(',', ':')) + m[3]
        s = LD.sub(ld, s)
        if main:
            s = re.sub(r'<title>[^<]*</title>|<meta [^>]*>|<div class="stats">.*?</div>|<footer.*?</footer>', lambda m: m[0] if 'verification' in m[0] else chislo(m[0], n, k, l), s, flags=re.S)
            s = re.sub(r'(name="catalog-release" content=")[^"]*', r'\g<1>%s-%d-games' % (DAY, k), s)
        assert not any(i in s for i in ids), 'ссылка осталась: %s' % p; out[p] = s
if out:
    p = R / 'sitemap.xml'; s = p.read_text('utf8')
    for f in list(out): s, c = re.subn(r'(<loc>%s</loc>\s*<lastmod>)[^<]*' % re.escape(BASE + str(f.relative_to(R)).replace('index.html', '')), r'\g<1>' + DAY, s); assert c == 1, f
    out[p] = s; p = R / 'playgama-inventory.json'; j = json.loads(p.read_text('utf8')); gone = []
    for part in ('games', 'pendingGames'):
        gone += [g for g in j.get(part, []) if g.get('title') in names]; j[part] = [g for g in j.get(part, []) if g.get('title') not in names]
    assert len(gone) == len(ids), names
    j.setdefault('removed', []).extend({**g, 'verification': 'REMOVED %s: page 404' % DAY, 'indexable': False} for g in gone); out[p] = json.dumps(j, ensure_ascii=False, indent=2) + '\n'
    for p, s in out.items(): p.write_text(s, 'utf8')
print('изменено файлов:', len(out))
