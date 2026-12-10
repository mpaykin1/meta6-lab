import { SPEED, jump, swim, scenes } from './kod.mjs';
const p = { vx: 0, vy: 0 }; jump(p); swim(p);
const ok = p.vy === -SPEED && p.vx === 1 && scenes[0] === 'Берег';
console.log(ok ? 'ИТОГ: PASS' : 'ИТОГ: FAIL'); process.exit(ok ? 0 : 1);
