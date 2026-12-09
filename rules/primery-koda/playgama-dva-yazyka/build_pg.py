import re, json
ru = open('./index.html').read(); en = open('./en.html').read()
MARK = "(function () {\n'use strict';"
def parts(s):
    i = s.index('<script>\n' + MARK) if ('<script>\n' + MARK) in s else s.index(MARK)
    j = s.index(MARK); k = s.rindex('</script>')
    return s[:j], s[j:k]
h_en, js_en = parts(en); h_ru, js_ru = parts(ru)
def fixjs(js, lang):
    js = js.replace("window.addEventListener('load', start);", "if (document.readyState === 'complete') start(); else window.addEventListener('load', start);")
    if lang == 'ru': js = js.replace("'Твою мать…'", "'Проклятье…'")
    return js
open('pg/game-ru.js', 'w').write(fixjs(js_ru, 'ru')); open('pg/game-en.js', 'w').write(fixjs(js_en, 'en'))
h = h_en
h = h.replace("<script>window.__LANG='en'</script>", '')
h = re.sub(r'<link rel="stylesheet" href="https://cdn\.jsdelivr\.net[^>]*>', '', h)
h = h.replace('<head>', '<head>\n<script src="playgama-bridge.js"></script>', 1)
h = h.replace('</style>', "@font-face{font-family:Pangolin;font-style:normal;font-weight:400;font-display:swap;src:url(pangolin-cyrillic.woff2) format('woff2');unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116}@font-face{font-family:Pangolin;font-style:normal;font-weight:400;font-display:swap;src:url(pangolin-latin.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}\nbody.boot>*{visibility:hidden!important}\n</style>", 1)
h = h.replace('<body>', '<body class="boot">', 1)
h = h.replace("<script>(function(){\nvar en=window.__LANG", "<script>window.__SPLASH_INIT=(function(){\nvar en=window.__LANG", 1)
h = h.replace("addEventListener('keydown',function(e){if(ready&&(e.code==='Space'||e.code==='Enter')&&!document.getElementById('splash').classList.contains('out')){e.preventDefault();go();}});\n})();</script></div>", "addEventListener('keydown',function(e){if(ready&&(e.code==='Space'||e.code==='Enter')&&!document.getElementById('splash').classList.contains('out')){e.preventDefault();go();}});\n});</script></div>", 1)
assert 'window.__SPLASH_INIT=(function(){' in h and '});</script></div>' in h
# html text map EN -> RU for the static parts
HT = {}
ns = {}; exec(open('./build_en.py').read().split('def to_en')[0].split("E = {}")[0] if False else '', ns)
src = open('./build_en.py').read(); HT = eval(src[src.index('HT = {') + 5: src.index('}', src.index('HT = {')) + 1])
back = {v: k for k, v in HT.items()}
boot = """<script>
(function () {
  var KEY = 'mayhem_city_save', B = window.bridge, cache = {}, PG = { ok: false };
  var RU = %s;
  function translateStatic() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var t = n.nodeValue.trim(); if (RU[t]) n.nodeValue = n.nodeValue.replace(t, RU[t]); }
    document.querySelectorAll('[aria-label]').forEach(function (e) { var a = e.getAttribute('aria-label'); if (RU[a]) e.setAttribute('aria-label', RU[a]); });
  }
  function prog(v) { try { B.setGameLoadingProgress(Math.round(v)); } catch (_) {} }
  async function boot() {
    var lang = 'en';
    try { await B.initialize(); PG.ok = true; } catch (e) {}
    if (PG.ok) {
      try { lang = String(B.platform.language || 'en').slice(0, 2).toLowerCase() === 'ru' ? 'ru' : 'en'; } catch (_) {}
      try { var r = await B.storage.get([KEY]); var v = Array.isArray(r) ? r[0] : r; if (v != null) cache[KEY] = typeof v === 'string' ? v : JSON.stringify(v); } catch (_) {}
    }
    prog(15);
    window.__LANG = lang;
    window.__STORE = {
      get: function (k) { return cache[k] == null ? null : cache[k]; },
      set: function (k, v) { if (cache[k] === v) return; cache[k] = v; if (PG.ok) try { B.storage.set([k], [v]).catch(function () {}); } catch (_) {} },
      del: function (k) { delete cache[k]; if (PG.ok) try { B.storage.delete([k]).catch(function () {}); } catch (_) {} }
    };
    window.__PG = {
      event: function (n, d) { if (PG.ok) try { B.analytics.send(n, d || {}); } catch (_) {} },
      interstitial: function () { if (PG.ok) try { Promise.resolve(B.advertisement.showInterstitial('game_over')).catch(function () {}); } catch (_) {} },
      ready: function () {
        prog(100);
        setTimeout(function () {
          if (window.__SPLASH_GO) window.__SPLASH_GO();
          setTimeout(function () { if (PG.ok) try { B.platform.sendMessage('game_ready'); window.__gameReadySent = performance.now() | 0; } catch (_) {} }, 700);
        }, 1600);
      }
    };
    if (lang === 'ru') { document.documentElement.lang = 'ru'; translateStatic(); }
    document.body.classList.remove('boot');
    if (window.__SPLASH_INIT) window.__SPLASH_INIT();
    var p0 = window.__PROG; window.__PROG = function (v) { if (p0) p0(v); prog(15 + v * 70); };
    var s = document.createElement('script'); s.src = lang === 'ru' ? 'game-ru.js' : 'game-en.js';
    s.onload = function () {
      prog(90);
      var G = window.__GAME;
      if (PG.ok && G) {
        try { if (B.platform.isAudioEnabled === false) G.mute(true); } catch (_) {}
        try { B.platform.on(B.EVENT_NAME.AUDIO_STATE_CHANGED, function (on) { G.mute(!on); }); } catch (_) {}
        try { B.platform.on(B.EVENT_NAME.PAUSE_STATE_CHANGED, function (p) { G.mute(!!p || (B.platform.isAudioEnabled === false)); if (p) G.pause(true); }); } catch (_) {}
      }
    };
    document.body.appendChild(s);
  }
  boot();
})();
</script>
""" % json.dumps(back, ensure_ascii=False)
out = h + '</script>' if False else h
hh = h.rstrip()
assert hh.endswith('<script>'); hh = hh[:-len('<script>')]
html = hh + '\n' + boot + '</body>\n</html>\n'
# h ends right before the IIFE inside <script>; cut that dangling <script> tag
html = html.replace('<script>\n' + boot, boot) if False else html
open('pg/index.html', 'w').write(html)
print(html[-300:][:120])
