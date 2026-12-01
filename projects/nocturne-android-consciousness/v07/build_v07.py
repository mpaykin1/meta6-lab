#!/usr/bin/env python3
"""Build NOCTURNE v0.7 standalone HTML from the immutable v0.6 baseline + pipeline assets.
Run (from v07/):  python3 build_v07.py
Inputs : ../NOCTURNE_Android_Consciousness_v06.html (restore with ../restore_baseline.py, SHA-256 checked)
         assets/a017/pack/*.webp + a017_sprites.json, assets/city21/city21_catwalk.png/.json, game/walker.js
Output : NOCTURNE_Android_Consciousness_v07.html (everything embedded, no network)
Every patch anchor must match exactly once, otherwise the build fails (no silent drift)."""
import base64, hashlib, json, pathlib, sys
R = pathlib.Path(__file__).resolve().parent
BASE = R.parent / "NOCTURNE_Android_Consciousness_v06.html"
SHA = "d370e91f2c61a56c46a10ce569699adb23d35c0e5ccdc189a4f3b03533090835"
src = BASE.read_bytes()
if hashlib.sha256(src).hexdigest() != SHA: sys.exit("baseline SHA mismatch: run ../restore_baseline.py")
html = src.decode("utf-8")
def uri(p, mime): return f"data:{mime};base64," + base64.b64encode(p.read_bytes()).decode()
pack = R / "assets/a017/pack"; meta = json.loads((pack / "a017_sprites.json").read_text())
for c in meta["clips"].values():
    for d, pages in c["pages"].items(): c["pages"][d] = [uri(pack / f, "image/webp") for f in pages]
    c.pop("kind", None)
cwm = json.loads((R / "assets/city21/city21_catwalk.json").read_text())
cw = {"img": uri(R / "assets/city21/city21_catwalk.webp", "image/webp"), **{k: cwm[k] for k in ("w", "h", "origin", "scale", "dx", "dy")}}
walker = (R / "game/walker.js").read_text().replace("__A017_DATA__", json.dumps(meta, separators=(",", ":"))).replace("__CATWALK_DATA__", json.dumps(cw, separators=(",", ":")))
blockers = (R / "BLOCKERS.md").read_text()
def patch(old, new, count=1):
    global html
    n = html.count(old)
    if n != count: sys.exit(f"anchor matched {n}x (expected {count}): {old[:90]!r}")
    html = html.replace(old, new)
patch("<title>NOCTURNE · Android Consciousness 0.6</title>",
      "<title>NOCTURNE · Android Consciousness 0.7</title>\n<!-- NOCTURNE v0.7 OPEN BLOCKERS (developer notes, never shown to the player)\n" + blockers.replace("--", "—") + "\n-->")
patch("</head>", """<style>#walkPad{display:none;position:fixed;bottom:max(14px,env(safe-area-inset-bottom));left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));justify-content:space-between;align-items:end;pointer-events:none;z-index:3}#hud.walking #walkPad:not([hidden]){display:flex}#walkPad button{width:54px;height:54px;padding:0;font-size:22px;touch-action:none;background:#17191259;border-radius:50%;border-color:#a49a7860}#walkPad .cross,#walkPad .rightActions{display:flex;gap:10px;pointer-events:none}#walkPad .rightActions{align-items:end}#walkPad .rightActions .stack{display:flex;flex-direction:column;gap:10px}#walkPad button{pointer-events:auto}#hud.walking #panel,#hud.walking #nav,#hud.walking #bottom,#hud.walking #economy,#hud.walking #head>div:first-child,#hud.walking #cityButton,#hud.walking #flightButton{display:none}#walkButton[hidden]{display:none}#hud.walking #head{justify-content:flex-end}@media(max-height:450px){#walkPad button{width:46px;height:46px;font-size:19px}}</style></head>""")
patch('<button id="soundButton"', '<button id="walkButton" hidden aria-label="Тело А-017" title="Тело А-017">웃</button><button id="soundButton"')
patch('<button id="flyExit" aria-label="Вернуться к лодке">↩</button></div></div>',
      '<button id="flyExit" aria-label="Вернуться к лодке">↩</button></div></div><div id="walkPad" hidden><div class="cross"><button id="wLeft" aria-label="Влево">◀</button><button id="wRight" aria-label="Вправо">▶</button></div><div class="rightActions"><button id="wExit" aria-label="Вернуть управление">↩</button><button id="wAct" aria-label="Действие">◎</button><div class="stack"><button id="wUp" aria-label="Прыжок или подъём">▲</button><button id="wDown" aria-label="Спуск">▼</button></div></div></div>')
patch("function drawPlayer(time){animated('NPC-01','idle',", "function drawPlayerV06(time){animated('NPC-01','idle',")
patch("waterline=H*((W<H?.875:.89)+(.70-(W<H?.875:.89))*marine.cameraBlend+.12*flight.cameraBlend);",
      "waterline=H*((W<H?.875:.89)+(.70-(W<H?.875:.89))*marine.cameraBlend+.12*flight.cameraBlend);{const wb=walker.cameraBlend;if(wb>.001){sc*=1+.85*wb;let s=sc*24/(24-walker.camZ),want=H*.64+walker.camY*s-(walker.camZ-5)*sc*.075;waterline+=(want-waterline)*wb;}}")
patch("for(let o of city)if(o.z>=2)model(o);beam(pa,t);drawActor(t);drawPlayer(t);",
      "{let wd=false;for(let o of city)if(o.z>=2){if(!wd&&o.z>walker.z){drawPlayer(t);wd=true}model(o)}if(!wd)drawPlayer(t)}beam(pa,t);drawActor(t);")
patch("g.globalAlpha=distant;g.drawImage(im,left,top,w,h);if(o.id==='CITY-01')",
      "g.globalAlpha=distant;if(o.flip){g.translate(x,0);g.scale(-1,1);g.translate(-x,0)}g.drawImage(im,left,top,w,h);if(o.id==='CITY-01')")
patch("function updateGame(dt,time){updateAtmosphere(time);", "function updateGame(dt,time){updateAtmosphere(time);const __dir=dir;updateWalker(dt,time);if(walker.active)dir=0;")
patch("viewTarget=clamp(viewTarget,-35,35);viewX+=(viewTarget-viewX)*(1-Math.exp(-dt*7));",
      "if(walker.active)walkerCamera(dt);viewTarget=clamp(viewTarget,walker.active?-48:-35,walker.active?51:35);viewX+=(viewTarget-viewX)*(1-Math.exp(-dt*(walker.active?2.6:7)));dir=__dir;")
patch("service:serviceSnapshot()};", "service:serviceSnapshot(),walker:walkerSnapshot()};")
patch("saveStatus='Прогресс восстановлен'", "restoreWalker(p.walker);saveStatus='Прогресс восстановлен'")
patch("const clock=new WorldClock(", walker + "\n// ===== end v0.7 module =====\nconst clock=new WorldClock(")
out = R / "NOCTURNE_Android_Consciousness_v07.html"
out.write_text(html, encoding="utf-8")
print("BUILT", out.name, len(html.encode()), "bytes, sha256", hashlib.sha256(html.encode()).hexdigest())
