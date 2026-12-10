// ГИБРИДНАЯ ГРАФИКА: земля, трава, цветы, снег, птицы — на видеокарте (WebGL2); машины и люди — на 2D-слое поверх.
// Логика и шейдер считают ОДИН и тот же шум (один хеш), поэтому «где маки — там укрытие» совпадает до пикселя.
// Правило: ../../01-stil-i-grafika/GIBRID_GPU_2D.md. Проверка: node test-pogonya.mjs (логика; шейдеры проверяет бот в браузере).
export const OFS = 32768;
// Целочисленный хеш — точная копия GLSL-версии ниже (uint-арифметика = Math.imul + >>> 0)
export function ih(x, y) { let h = (Math.imul(x + OFS, 374761393) + Math.imul(y + OFS, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function vnoise(x, y) { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = ih(ix, iy), b = ih(ix + 1, iy), c = ih(ix, iy + 1), d = ih(ix + 1, iy + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
export const GLSL_NOISE = `
uint ih(ivec2 p){ uint h=uint(p.x+${OFS})*374761393u+uint(p.y+${OFS})*668265263u; h=(h^(h>>13u))*1274126177u; return h^(h>>16u); }
float h01(ivec2 p){ return float(ih(p))/4294967296.; }
float vn(vec2 x){ vec2 i=floor(x), f=x-i; f=f*f*(3.-2.*f); ivec2 a=ivec2(i);
  return mix(mix(h01(a),h01(a+ivec2(1,0)),f.x),mix(h01(a+ivec2(0,1)),h01(a+ivec2(1,1)),f.x),f.y); }`;
// Маска поля (маки / ельник / подсолнухи): одна формула в JS (укрытие, огонь) и в GLSL (рисунок)
export const fieldMask = (x, y, road = 0) => { const n = vnoise(x / 520, y / 520) * 0.65 + vnoise(x / 190 + 7.3, y / 190) * 0.35, s = Math.min(1, Math.max(0, (n - 0.4) / 0.13)), m = s * s * (3 - 2 * s); return m * Math.min(1, Math.max(0, (road - 44) / 30)); };

// СЛЕД НА ЗЕМЛЕ: текстура 512² на 4096² мира, повторяется (REPEAT); R — примятость (медленно выпрямляется ×uK.x),
// G — гарь (исчезает −uK.y). Два буфера «пинг-понг»: прошлый кадр → затухание → штампы MAX-смешением.
export const TRAIL = 512, SPAN = 4096;
export const FS_DECAY = `#version 300 es
precision mediump float; in vec2 vP; out vec4 o; uniform sampler2D uPrev; uniform vec2 uK;
void main(){ vec4 t=texture(uPrev, vP*.5+.5); o=vec4(t.r*uK.x, max(0.,t.g-uK.y), 0., 1.); }`;
export const VS_STAMP = `#version 300 es
in vec4 aS; out vec2 vV; void main(){ vec2 uv=fract(aS.xy/${SPAN}.); gl_Position=vec4(uv*2.-1.,0.,1.); gl_PointSize=aS.z/${SPAN}.*${TRAIL}.*2.; vV=vec2(aS.w,0.); }`;
export const FS_STAMP = `#version 300 es
precision mediump float; in vec2 vV; out vec4 o;
void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.3,r); o = vV.x>1.5 ? vec4(a*.9, a, 0., 1.) : vec4(a*vV.x, 0., 0., 1.); }`;
// Порядок вызовов WebGL для следа (один раз за кадр): bind(fbo[1-cur]) → draw FS_DECAY(tex[cur]) → blendEquation(MAX) →
// drawArrays(POINTS, stamps) → cur = 1-cur → земля читает tex[cur]. Штампы — один Float32Array (sledy.createStamps).
// uK: трава выпрямляется exp(−0,14·dt) (в метель следы заметает вдвое быстрее — 0,3), гарь сходит на 0,002·dt
export const decayK = (dt, storm = 0) => [Math.exp(-dt * (storm > 0.5 ? 0.3 : 0.14)), dt * 0.002];

// АДАПТИВНОЕ КАЧЕСТВО: каждые 2 с средний кадр. > 24 мс — снизить разрешение на 15% (не ниже 55%);
// < 14 мс три окна подряд — поднять. Гистерезис нужен: каждое изменение пересоздаёт буферы, частая смена = рывки.
export function createAdapt({ hi = 24, lo = 14, step = 0.15, min = 0.55, window = 2, good = 3 } = {}) {
  const A = { q: 1, t: 0, acc: 0, n: 0, good: 0, changes: 0 };
  A.tick = (dtSec, frameMs) => { A.t += dtSec; A.acc += frameMs; A.n++; if (A.t < window) return false; const avg = A.acc / A.n; A.t = A.acc = A.n = 0;
    if (avg > hi && A.q > min) { A.q = Math.max(min, A.q - step); A.good = 0; A.changes++; return true; }
    if (avg < lo && A.q < 1) { if (++A.good >= good) { A.good = 0; A.q = Math.min(1, A.q + step); A.changes++; return true; } } else A.good = 0; return false; };
  return A; }
// Разрешение слоёв: GL-слой = dpr·q; 2D-слой = dpr·max(0,75; q) — машины и люди остаются чёткими даже при просадке.
export const layerScale = (dpr, q) => ({ gl: Math.min(dpr, 2) * q, ui: Math.min(dpr, 2) * Math.max(0.75, q) });

// РЕЖИМЫ: A — земля на GPU + 2D-слой (основной); B — всё на GPU (спрайты из атласа инстансами); C — без видеокарты (только 2D).
// Потеря контекста: ждём восстановления 2,5 с, потом сами переходим в C (игра не замирает).
export function chooseMode({ glOK, lostAt = null, now = 0, prefer = 'A' }) { if (glOK) return prefer; if (lostAt !== null && now - lostAt > 2500) return 'C'; return lostAt === null ? 'C' : prefer; }
// Спрайт в режиме B: 12 float на экземпляр (aA: x,y,угол,масштаб; aB: uv-рамка атласа; aC: цвет+альфа) — один drawArraysInstanced
export const SPRITE_FLOATS = 12, SPRITE_MAX = 900;
