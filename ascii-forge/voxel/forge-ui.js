 // ---- ASCII-Кузница: фраза -> детали-штампы -> клетки Lithium. Вставляется build.py внутрь функции-области игры. ----
 let forgeTarget=lithium.toWorld(lithium.zone.cx,lithium.zone.y0+10,lithium.zone.cz),forgeDist=17,forgeDir=[-.85,.40,.34],camE=null,camT=null,forgeSeed=(Date.now()%100000)|1;
 [0,1,2,4,5,8,10,11,12,14,15,16].forEach(i=>{buttons[i].hidden=true;});
 const lex=JSON.parse(JSON.stringify(forgeLexicon)),known=new Set(Object.values(lex.entities).flat().concat(Object.values(lex.properties).flat(),Object.values(lex.actions).flat()));
 const addForms=(id,forms)=>{for(const f of forms)if(!known.has(f)){lex.entities[id].push(f);known.add(f);}};
 addForms('city',['собор','собора','собору','собором','соборе','соборы','соборов','cathedral','замок','замка','замку','замком','крепость','крепости']);
 addForms('forest',['дерево','дерева','деревья','деревьев','роща','рощу','рощи','рощей']);
 const parsePhrase=createParser(lex),WORKS=['giant','small','fire','ice','shadow','ruined','ancient'];
 const menuBtn=document.createElement('button');menuBtn.id='forgeMenu';menuBtn.setAttribute('aria-label','Кузница: меню');menuBtn.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
 menuBtn.style.cssText='position:fixed;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));width:50px;height:50px;border-radius:50%;border:1px solid #93a49b65;background:#142522c9;color:#dce5ce;display:grid;place-items:center;z-index:5;touch-action:manipulation';
 const panel=document.createElement('div');panel.id='forgePanel';panel.hidden=true;
 panel.style.cssText='position:fixed;inset:0;z-index:4;overflow:auto;padding:calc(72px + env(safe-area-inset-top)) 18px 24px;background:#0b1513e6;color:#dce5ce;font:16px/1.45 system-ui;touch-action:pan-y';
 const chip=(t)=>`<button type="button" class="fx" style="margin:4px;padding:8px 12px;border-radius:18px;border:1px solid #93a49b80;background:#1d332f;color:#f0e6c8;font:15px system-ui">${t}</button>`;
 panel.innerHTML='<div style="max-width:520px;margin:0 auto"><h2 style="margin:0 0 10px;font-size:21px">Кузница</h2><form id="forgeForm" style="display:flex;gap:8px"><input id="forgePhrase" maxlength="160" autocomplete="off" placeholder="прилетел огненный дракон" style="flex:1;min-width:0;font:16px system-ui;padding:11px;border-radius:10px;border:1px solid #93a49b;background:#13201e;color:#fff;user-select:text;-webkit-user-select:text"><button style="padding:0 16px;border-radius:10px;border:0;background:#6d5130;color:#fff;font:16px system-ui">Создать</button></form>'
  +'<p style="margin:14px 0 4px;color:#e5c98f">Готовые фразы</p>'+['построили готический собор','прилетел огненный дракон','огромный дракон','ледяной замок','разрушили древний город','вырос лес','огромное дерево','теневой дракон'].map(chip).join('')
  +'<p style="margin:14px 0 4px;color:#e5c98f">Что строит</p><p style="margin:0">дракон · город, собор, замок · лес, роща, дерево</p>'
  +'<p style="margin:12px 0 4px;color:#e5c98f">Какой</p><p style="margin:0">огромный (в 1,5 раза больше) · маленький · огненный (дракон из лавы, у города горят крыши) · ледяной · теневой (чёрный базальт) · разрушенный (верх обвалился) · древний (порос мхом)</p>'
  +'<p style="margin:12px 0 4px;color:#e5c98f">Что делает</p><p style="margin:0">построили / вырос — растёт слоями от земли · прилетел — спускается с неба · разрушили — строится и рушится</p>'
  +'<p style="margin:12px 0 4px;color:#e5c98f">Управление</p><p style="margin:0">Палец по экрану — облететь созданное. Двойное касание — карта. ⛏ — ломать, ✚ — строить, ✦ — оторвать и бросить кусок, ↶ — отменить, ↺ — очистить, ♫ — звук, ♟ — пройтись. Каждая новая фраза собирает новую, непохожую версию.</p></div>';
 document.body.append(panel,menuBtn);
 const openMenu=(open)=>{panel.hidden=!open;menuBtn.setAttribute('aria-label',open?'Закрыть меню':'Кузница: меню');};
 menuBtn.onclick=()=>openMenu(panel.hidden);
 let forgeFitCells=null,forgeFitEntity=null;
 function frameCreation(cells){
  const aspect=canvas.clientWidth/canvas.clientHeight,framing=fitForgeCamera(cells,{aspect,entity:forgeFitEntity});
  // toWorld() accepts cell centres and adds .5; the fit target is a corner-space point.
  forgeTarget=lithium.toWorld(...framing.target.map(n=>n-.5));forgeDir=framing.direction;
  // render() already applies Atlas's 1.23 portrait distance multiplier.
  forgeDist=framing.distance/(aspect<1?1.23:1);
 }
 addEventListener('resize',()=>{if(forgeFitCells){frameCreation(forgeFitCells);camE=null;camT=null;}});
 function forgeMake(text,seed){const p=parsePhrase(String(text||''));if(!p.entity){menuBtn.animate([{background:'#7a2b22'},{background:'#142522c9'}],{duration:900});return false;}
  const props=p.properties.filter(x=>WORKS.includes(x)),mode=p.action==='fly'?'fly':p.action==='collapse'?'collapse':'build';
  forgeSeed=seed===undefined?(forgeSeed*48271+7919)%2147483647:seed;
  const variant=p.entity==='city'?architectureVariant(text):undefined;
  if(variant==='cathedral'){if(seed===undefined&&forgeCathedralSeed!==null&&forgeSeed%3===forgeCathedralSeed%3)forgeSeed=forgeSeed%2147483646+1;forgeCathedralSeed=forgeSeed;}
  const r=forgeBuild(p.entity,props,p.action,forgeSeed,lithium.zone,{variant});if(!r.cells.length)return false;
  forgeFitCells=r.cells;forgeFitEntity=p.entity;frameCreation(forgeFitCells);
  stopTravel();flight=false;buttons[14].classList.remove('active');autoIntro=false;overview=false;focus=true;editMode=0;az=0;tilt=0;zoom=1;
  lithium.forge(r.cells,mode,props);forgeLast={entity:p.entity,properties:props,mode,cells:r.cells.length,parts:r.parts,variant:variant||null,seed:forgeSeed};return forgeLast;}
 panel.querySelector('#forgeForm').onsubmit=e=>{e.preventDefault();const v=panel.querySelector('#forgePhrase').value;if(forgeMake(v))openMenu(false);};
 panel.querySelectorAll('.fx').forEach(b=>b.onclick=()=>{if(forgeMake(b.textContent))openMenu(false);});
 let forgeLast=null,forgeCathedralSeed=null;
 window.Forge=Object.freeze({make:forgeMake,setDir:(d)=>{forgeDir=d;},busy:()=>lithium.forgeBusy(),state:()=>({...forgeLast,target:forgeTarget,dist:forgeDist,seed:forgeSeed})});
 setTimeout(()=>forgeMake('построили готический собор'),400);
