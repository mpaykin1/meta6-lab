# Собирает ascii-forge/voxel/index.html из эталона reference/atlas-lithium-3/index.html (эталон не меняется).
# Запуск из корня репозитория: python3 ascii-forge/voxel/build.py
import re, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
src = (root / 'reference/atlas-lithium-3/index.html').read_text(encoding='utf-8')
s = src

def sub(old, new, count=1):
    global s
    assert s.count(old) == count, (old[:60], s.count(old))
    s = s.replace(old, new)

sub('<title>HYBRID · Atlas × Lithium 3</title>', '<title>Кузница · Воксельный луч</title><link rel="icon" href="data:,">')
# Global world shortcuts must not consume Space/letters while entering a phrase.
sub("addEventListener('keydown',e=>{held.add(e.code);", "addEventListener('keydown',e=>{if(e.target instanceof Element&&(e.target.isContentEditable||e.target.closest('input,textarea,select')))return;held.add(e.code);")
# 1. Модуль: словарь Кузницы и детали-штампы; код игры остаётся в своей функции-области.
sub("<script>(()=>{'use strict';",
    "<script type=\"module\">import {createParser} from '../parser.js';import {build as forgeBuild} from './parts.js';import {fitForgeCamera} from './camera-fit.mjs';import {architectureVariant} from './cathedral-variant.mjs';"
    "const forgeLexicon=await fetch(new URL('../lexicon.json',import.meta.url)).then(r=>r.json());(()=>{'use strict';")
# 2. Площадка вместо храма: храм, башни, контрфорсы и лампы убраны, террасы, родник и роща остались.
a = s.index('for(let z=14;z<=59;z++)'); b = s.index(' // Separate spring basin')
s = s[:a] + '// Forge zone: the sanctuary is replaced by an empty terrace; creations are stamped here.\n' + s[b:]
sub('for(let z=19;z<59;z+=8)for(let x of [31,65]){put(x,floor+1,z,3);put(x,floor+2,z,4);}', '')
sub('for(let [x,z] of [[10,54],[13,60],[82,48],[83,57],[9,19]])', 'for(let [x,z] of [[82,48],[83,57]])')  # деревья рощи перед камерой закрывали созданное
sub('if(Math.abs(x)<7&&z<0||Math.abs(x+1)<2)continue;', 'if(Math.abs(x)<7&&z<0||Math.abs(x+1)<2||x>-25&&x<-4&&z>-23&&z<-3)continue;')  # деревья деревни не растут на площадке Кузницы
# 3. Новые материалы деталей: чешуя, перепонка, кость, сланец, береста, хвоя.
sub('if(m==14)return vec3(.11,.12,.15);', 'if(m==14)return vec3(.11,.12,.15);if(m==15)return vec3(.46,.14,.09);if(m==16)return vec3(.40,.12,.14);if(m==17)return vec3(.86,.80,.64);if(m==18)return vec3(.21,.25,.33);if(m==19)return vec3(.86,.85,.80);if(m==20)return vec3(.09,.30,.19);')
sub('m<0||m>14', 'm<0||m>20')
sub('c[3]<1||c[3]>14', 'c[3]<1||c[3]>20')
sub('const counts=new Uint8Array(16);function reduceCell(', 'const counts=new Uint8Array(21);function reduceCell(')
sub('[1,2,3,7,8,10,11,14].includes(m)', '[1,2,3,7,8,10,11,14,15,16,17,18,19,20].includes(m)')
# 4. Очередь Кузницы внутри Lithium: рост слоями, прилёт сверху, обрушение, поджог.
sub('function update(t){if(t<next||(!water.length&&!fire.length&&!fall.length&&!grow.length&&!lava.length&&!bodies.length))return;',
    'function update(t){if(t<next||(!forgeQ&&!water.length&&!fire.length&&!fall.length&&!grow.length&&!lava.length&&!bodies.length))return;')
sub('next=t+.14;tick++;updateBodies();', 'next=t+.14;tick++;updateBodies();if(forgeQ)stepForge();')
sub('if(lightDirty&&time-lastLight>.40)', 'if(lightDirty&&time-lastLight>(forgeQ?1.2:.40))')
# Fixed world-space microglyph footprint: the original 5.5 cm glyphs collapse
# into dots in the adaptive phone framebuffer. Keep the original ink contrast.
# Both the direct ray and existing compose path must use the same grid.
sub('grid=q/max(.055,h.d*.004)', 'grid=q/max(.08,h.d*.004)')
sub('grid=v/max(.055,d*.004)', 'grid=v/max(.08,d*.004)')
# Temporal camera history owns stable storage; uniforms consume values before
# the current camera is copied. Keep null invalidation on resize/direct draws.
sub('let targets=null,prev=null,historyIndex=0,filterEnabled=true;',
    'let targets=null,prev=null,historyIndex=0,filterEnabled=true;const previousFrame={E:[0,0,0],F:[0,0,0],R:[0,0,0],U:[0,0,0],lens:0,revision:0};const colorOnly=[gl.COLOR_ATTACHMENT0],colorAndGeo=[gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1];')
sub('prev={E:E.slice(),F:F.slice(),R:R.slice(),U:U.slice(),lens,revision};',
    'for(let j=0;j<3;j++){previousFrame.E[j]=E[j];previousFrame.F[j]=F[j];previousFrame.R[j]=R[j];previousFrame.U[j]=U[j];}previousFrame.lens=lens;previousFrame.revision=revision;prev=previousFrame;')
# Temporal has consumed the old history before spatial filtering. Reuse its
# color attachment for the first spatial pass; next history remains untouched.
# Restore both draw buffers before this history slot is a temporal destination.
sub('spatial=[make(1),make(1)]', 'spatial=[make(1)]')
sub('for(let i=0;i<2;i++){startPass(atrous,targets.spatial[i],E,F,R,U,lens);',
    'for(let i=0;i<2;i++){const target=i===0?old:targets.spatial[0];startPass(atrous,target,E,F,R,U,lens);if(i===0)gl.drawBuffers(colorOnly);')
sub('gl.drawArrays(gl.TRIANGLES,0,3);input=targets.spatial[i].tex[0];}',
    'gl.drawArrays(gl.TRIANGLES,0,3);if(i===0)gl.drawBuffers(colorAndGeo);input=target.tex[0];}')
# Same light propagation, in the same neighbour order, without allocating a
# nested direction array/iterator for every probe in every diffusion pass.
sub('for(let [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){let X=x+dx,Y=y+dy,Z=z+dz;if(X>=0&&Y>=0&&Z>=0&&X<LX&&Y<LY&&Z<LZ){let j=li(X,Y,Z);v=Math.max(v,lightA[j]*.69*(1-.75*occ[k]));}}',
    'const transmission=1-.75*occ[k];if(x+1<LX)v=Math.max(v,lightA[k+1]*.69*transmission);if(x>0)v=Math.max(v,lightA[k-1]*.69*transmission);if(y+1<LY)v=Math.max(v,lightA[k+LX]*.69*transmission);if(y>0)v=Math.max(v,lightA[k-LX]*.69*transmission);if(z+1<LZ)v=Math.max(v,lightA[k+LX*LY]*.69*transmission);if(z>0)v=Math.max(v,lightA[k-LX*LY]*.69*transmission);')
sub('for(let [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){let X=x+dx,Z=z+dz;if(X>=0&&Z>=0&&X<LX&&Z<LZ){a+=skyVis[li(X,y,Z)];n++;}}',
    'if(x+1<LX){a+=skyVis[k+1];n++;}if(x>0){a+=skyVis[k-1];n++;}if(z+1<LZ){a+=skyVis[k+LX*LY];n++;}if(z>0){a+=skyVis[k-LX*LY];n++;}')
# Same conservative source projection, with one reusable rectangle instead of
# per-corner vectors, reduce/map closures and a fresh scissor array each draw.
start = s.index('let corners=[];', s.index(' function draw(E,F,R,U,lens,scale)'))
end = s.index('\n let filtered=', start)
s = s[:start] + 'const sc=projectVoxelScissor(E,F,R,U,lens);if(sc===false)return;' + s[end:]
scissor = r'''
 const scissorPixels=new Int32Array(4),scissorSpanX=W*S,scissorSpanY=H*S,scissorSpanZ=D*S;
 function projectVoxelScissor(E,F,R,U,lens){
  const w=canvas.width,h=canvas.height;let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(let i=0;i<8;i++){
   const dx=base[0]+(i&1?scissorSpanX:0)-E[0],dy=base[1]+(i&2?scissorSpanY:0)-E[1],dz=base[2]+(i&4?scissorSpanZ:0)-E[2];
   const z=0+dx*F[0]+dy*F[1]+dz*F[2];if(z<=.1)return null;
   const x=w*.5+(0+dx*R[0]+dy*R[1]+dz*R[2])*lens*h/(2*z),y=h*.5+(0+dx*U[0]+dy*U[1]+dz*U[2])*lens*h/(2*z);
   minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
  }
  const x=Math.max(0,Math.floor(minX)),y=Math.max(0,Math.floor(minY)),X=Math.min(w,Math.ceil(maxX)),Y=Math.min(h,Math.ceil(maxY));
  if(X<=x||Y<=y)return false;
  scissorPixels[0]=x;scissorPixels[1]=y;scissorPixels[2]=X-x;scissorPixels[3]=Y-y;return scissorPixels;
 }
'''
sub(' function draw(E,F,R,U,lens,scale){', scissor + ' function draw(E,F,R,U,lens,scale){')
sub('gl.scissor(...sc);', 'gl.scissor(sc[0],sc[1],sc[2],sc[3]);')
forge = r'''
 const FZ={cx:48,cz:39,y0:floor+1,w:26,d:28,h:H-2-floor};let forgeQ=null;
 function clearZone(){for(let z=FZ.cz-FZ.d;z<=FZ.cz+FZ.d;z++)for(let y=FZ.y0;y<H;y++)for(let x=FZ.cx-FZ.w;x<=FZ.cx+FZ.w;x++)if(get(x,y,z))put(x,y,z,0);}
 function forge(cells,mode,props){const near=c=>(c[0]-FZ.cx)**2+(c[2]-FZ.cz)**2;command(()=>{clearZone();forgeQ={cells:mode==='fly'?cells:cells.slice().sort((a,b)=>a[1]-b[1]||near(a)-near(b)),i:0,mode,props,off:mode==='fly'?36:0,placed:null,per:Math.ceil(cells.length/(mode==='collapse'?9:34))};});next=0;}
 function stepForge(){const q=forgeQ;if(q.mode==='fly'){if(q.placed)for(const c of q.placed)if(get(c[0],c[1],c[2])===c[3])put(c[0],c[1],c[2],0);q.off=Math.max(0,q.off-Math.max(1,Math.round(q.off*.17)));q.placed=[];for(const c of q.cells){const y=c[1]+q.off;if(inside(c[0],y,c[2])&&!get(c[0],y,c[2])){put(c[0],y,c[2],c[3]);q.placed.push([c[0],y,c[2],c[3]]);}}if(q.off===0)finishForge();return;}const end=Math.min(q.cells.length,q.i+q.per);for(;q.i<end;q.i++){const c=q.cells[q.i];put(c[0],c[1],c[2],c[3]);}if(q.i>=q.cells.length)finishForge();}
 function finishForge(){const q=forgeQ;forgeQ=null;if(q.mode==='collapse'){for(const c of q.cells)if(c[1]>FZ.y0+2&&hash(c[0],c[1],c[2])>.5)put(c[0],c[1],c[2],0);for(const c of q.cells.slice().sort((a,b)=>a[1]-b[1]))if(get(c[0],c[1],c[2])===c[3])fall.push(c.slice());}if(q.props.includes('fire')){let n=0;for(const c of q.cells){if(n>16)break;const m=get(c[0],c[1],c[2]);if((m===7||m===8||m===11)&&hash(c[0],c[1],c[2])>.86){put(c[0],c[1],c[2],9);fire.push([c[0],c[1],c[2],0]);n++;}}}}
 const toWorld=(x,y,z)=>[base[0]+(x+.5)*S,base[1]+(y+.5)*S,base[2]+(z+.5)*S];
'''
sub(' return {draw,dig:', forge + ' return {forge,forgeBusy:()=>!!forgeQ,zone:FZ,toWorld,draw,dig:')
# 5. Телефон без тормозов: меньше травинок и листьев, сетка дальней земли реже.
sub('for(let k=0;k<6800;k++)', 'for(let k=0;k<1100;k++)')
sub('for(let i=0;i<11;i++){let a=i*2.4;ell(leaf,', 'for(let i=0;i<4;i++){let a=i*2.4;ell(leaf,')
sub('let blade=[];for(let k=0;k<2;k++)', 'let blade=[];for(let k=0;k<1;k++)')
sub('for(let k=0;k<125;k++){let a=rand(0,TAU),r=rand(5.0,13)', 'for(let k=0;k<55;k++){let a=rand(0,TAU),r=rand(5.0,13)')
sub('for(let k=0;k<21;k++){let a=rand(0,TAU),r=rand(6,10)', 'for(let k=0;k<12;k++){let a=rand(0,TAU),r=rand(6,10)')
sub('.43,.35,.43,7,4,.85)}', '.58,.45,.58,6,3,.85)}')
sub('for(let k=0;k<39;k++){let x=(rnd()-.5)*43', 'for(let k=0;k<24;k++){let x=(rnd()-.5)*43')
sub('for(let k=0;k<2300;k++)', 'for(let k=0;k<700;k++)')
sub('for(let k=0;k<11;k++){let l=k/11', 'for(let k=0;k<5;k++){let l=k/5')
sub('for(let i=0;i<9;i++)blade(x+rand', 'for(let i=0;i<4;i++)blade(x+rand')
sub('const N=144,steps=42;for(let j=0;j<steps;j++){let a=57+j*2.2,b=a+2.2;', 'const N=96,steps=21;for(let j=0;j<steps;j++){let a=57+j*4.4,b=a+4.4;')
sub('function pool(s,m){const N=68', 'function pool(s,m){const N=34')
sub('if(d>2&&rnd()<.017)ferns', 'if(d>2&&rnd()<.008)ferns')
sub('const step=1.0,min=-100', 'const step=2.5,min=-100')
sub('if(flight||Math.hypot(E[0],E[2])>100)stream.draw(E,F,Rt,Up,lens);', 'if(flight)stream.draw(E,F,Rt,Up,lens);')
sub('let cnt=b.count;if(b.mode===1&&cnt>1000)cnt=Math.floor(cnt*(high?.20:scale<.8?.65:1));', 'let cnt=b.count;if(b.mode===1&&high)continue;if(b.mode===1&&cnt>1000)cnt=Math.floor(cnt*(scale<.8?.65:1));')
# 6. Камера: смотрит на созданное и плавно (с инерцией) переходит к нему.
sub('if(focus){E=[-3,8.8,2.5];target=[-14.3,4.7,-12.3]}', 'if(focus){target=forgeTarget.slice();E=add(forgeTarget,mul(forgeDir,forgeDist));}')
sub('let F=norm(sub(target,E)),', 'if(!flight&&!travelMode){if(!camE){camE=E.slice();camT=target.slice();}const kk=1-Math.exp(-stepTime*2.6);camE=camE.map((v,i)=>v+(E[i]-v)*kk);camT=camT.map((v,i)=>v+(target[i]-v)*kk);E=camE.slice();target=camT.slice();}else{camE=E.slice();camT=target.slice();}let F=norm(sub(target,E)),')
# 7. Кнопки: на экране только нужные значки; меню Кузницы — справа вверху.
glue = (root / 'ascii-forge/voxel/forge-ui.js').read_text(encoding='utf-8')
sub(' function resume(){', glue + '\n function resume(){')
s = s.replace('focus=true,editMode', 'focus=true,editMode', 1)
(root / 'ascii-forge/voxel/index.html').write_text(s, encoding='utf-8', newline='\n')
print('index.html', len(s.encode()), 'bytes')
