# Адаптер: 12 строк знаний об игре. Для другой игры поменять имена объектов и кнопок.
READY = "()=>!!window.__ready"
STATE = """()=>{const G=NoirWorld.game,H=G.H;return{progress:G.kills,lives:H.hp,dead:document.getElementById('dead').classList.contains('on'),frozenKey:[H.p,H.t,G.mons.map(m=>[m.x,m.z])],save:JSON.stringify(NoirWorld.save)}}"""
TUTORIAL = "()=>['keys','hand'].some(i=>document.getElementById(i)?.checkVisibility())"
BOT_ON = """()=>{const G=NoirWorld.game;clearInterval(window.__bot);let i=0;window.__bot=setInterval(()=>{i++;const H=G.H;let b=null,bd=99;for(const m of G.mons)if(!m.dead){const d=Math.hypot(m.x-H.p[0],m.z-H.p[2]);if(d<bd){bd=d;b=m}}G.IN.x=G.IN.y=0;const q=b?[b.x,b.z]:G.gp;if(!q)return;const r=Math.atan2(q[0]-H.p[0],q[1]-H.p[2])-(G.CAM.az+Math.PI);if(!b||bd>2.2){G.IN.x=-Math.sin(r);G.IN.y=Math.cos(r)}if(b&&bd<3.1&&i%5===0)G.IN.atk=.3;if(b&&b.warn>.8&&Math.random()<.3)G.IN.roll=.25},40)}"""
BOT_OFF = "()=>{clearInterval(window.__bot);NoirWorld.game.IN.x=NoirWorld.game.IN.y=0}"
REWARD_BTN, AGAIN_BTN, MENU_BTN, RESUME_BTN = '#rev', '#go', '#menu', '#res'
SENSITIVE, SENSITIVE_WHY, AUTH = False, 'Монстры из листьев рассыпаются, крови и людей нет.', False
async def toggle_sound(q, click):
    await click(MENU_BTN); await click('#snd'); await click(RESUME_BTN)
