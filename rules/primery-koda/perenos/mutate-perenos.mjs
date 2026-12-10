// node mutate-perenos.mjs — портит копии сверки и проверяет, что test-sverka.mjs это замечает (К5: три мутации, одна — обман).
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..'), TEST = path.join(import.meta.dirname, 'test-sverka.mjs');
const MUTATIONS = [
  ['полнота-не-проверяется', 'perenos/sverka.mjs', "if (!P[key]) bad(1, `не перенесено: ${key}`);", ''],
  ['правило-не-читается', 'perenos/sverka.mjs', "!ruleText[e.pravilo].includes(norm(String(e.metka)))", 'false'],
  ['тест-не-запускается', 'perenos/sverka.mjs', "if (r.status !== 0 || !/ИТОГ: PASS/.test(r.stdout))", 'if (false)'],
  ['обман-всегда-PASS', 'perenos/sverka.mjs', "process.exit(total ? 1 : 0);", "process.exit(0);"],
  ['обман-служебное-без-лимита', 'perenos/sverka.mjs', 'if (sluzh.length > Math.max(3, found.size * 0.1))', 'if (false)'],
  ['извлечение-без-функций', 'perenos/izvlech.mjs', "add('функция', m[1]);", ''],
];
if (spawnSync(process.execPath, [TEST]).status !== 0) throw new Error('сначала почини test-sverka.mjs: целый код не проходит');
let missed = 0;
for (const [name, file, from, to] of MUTATIONS) {
  const copy = mkdtempSync(path.join(tmpdir(), 'perenos-')); cpSync(ROOT, copy, { recursive: true, filter: s => !s.includes('node_modules') });
  const src = readFileSync(path.join(copy, file), 'utf8'); if (src.split(from).length !== 2) throw new Error(`${name}: строка для порчи не найдена`);
  writeFileSync(path.join(copy, file), src.replace(from, to));
  const caught = spawnSync(process.execPath, [path.join(copy, 'perenos', 'test-sverka.mjs'), copy], { timeout: 600000 }).status !== 0;
  console.log(caught ? 'поймана  ' : 'ПРОПУЩЕНА', name); if (!caught) missed++; rmSync(copy, { recursive: true });
}
process.exit(missed ? 1 : 0);
