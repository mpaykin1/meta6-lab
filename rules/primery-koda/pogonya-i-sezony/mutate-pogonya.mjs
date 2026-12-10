// node mutate-pogonya.mjs — портит копии модулей и проверяет, что test-pogonya.mjs это замечает (К5; «обман» — хардкод).
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..'), TEST = path.join(import.meta.dirname, 'test-pogonya.mjs');
const MUTATIONS = [
  ['разговор-не-ставит-паузу', 'rezhisser.mjs', 'if (!talk.on) update(dt);', 'update(dt);'],
  ['тап-проскакивает', 'rezhisser.mjs', 'if (T.on && now() - T.t0 > 260)', 'if (T.on)'],
  ['замедление-без-перерыва', 'vremya.mjs', 'if (eventVisible && M.cd <= 0 && M.t <= 0) M.t = dur;', 'if (eventVisible) M.t = dur;'],
  ['льдина-держит-всё', 'lyod.mjs', 'export const capacity = f => f.area / 260;', 'export const capacity = f => 999;'],
  ['льдина-не-кренится', 'lyod.mjs', 'k = 2.5 / (f.R * cap)', 'k = 0'],
  ['кит-под-машиной', 'lyod.mjs', 'tgt.x + tgt.vx * 1.6', 'tgt.x'],
  ['поезд-без-причины', 'poezda.mjs', "t.why = 'опора';", ''],
  ['волки-толпой', 'volki.mjs', 'const off = w.rank * 2.4, ring = bd > 80 ? 30 * Math.min(w.rank, 3) : 0;', 'const off = 0, ring = 0;'],
  ['огонь-зимой', 'oruzhie.mjs', 'if (fires.length > 40 || winter) return null;', 'if (fires.length > 40) return null;'],
  ['фонари-сеткой', 'gorod-svet.mjs', 'if (h < 0.35) continue;', ''],
  ['обман-видимость-константа', 'sledy.mjs', 'if (inCar) return 1000;', 'return 300;'],
  ['хеш-не-как-в-шейдере', 'gibrid.mjs', 'Math.imul(h ^ (h >>> 13), 1274126177)', 'Math.imul(h ^ (h >>> 12), 1274126177)'],
  ['качество-дёргается', 'gibrid.mjs', 'if (++A.good >= good)', 'if (++A.good >= 1)'],
];
if (spawnSync(process.execPath, [TEST]).status !== 0) throw new Error('сначала почини test-pogonya.mjs: целый код не проходит');
let missed = 0;
for (const [name, file, from, to] of MUTATIONS) {
  const copy = mkdtempSync(path.join(tmpdir(), 'pogonya-')); cpSync(path.join(ROOT, 'pogonya-i-sezony'), path.join(copy, 'pogonya-i-sezony'), { recursive: true, filter: s => !s.includes('istochnik') });
  const f = path.join(copy, 'pogonya-i-sezony', file), src = readFileSync(f, 'utf8'); if (src.split(from).length !== 2) throw new Error(`${name}: строка для порчи не найдена`);
  writeFileSync(f, src.replace(from, to));
  const caught = spawnSync(process.execPath, [TEST, copy], { timeout: 120000 }).status !== 0;
  console.log(caught ? 'поймана  ' : 'ПРОПУЩЕНА', name); if (!caught) missed++; rmSync(copy, { recursive: true });
}
process.exit(missed ? 1 : 0);
