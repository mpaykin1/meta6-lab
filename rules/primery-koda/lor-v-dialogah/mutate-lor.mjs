// node mutate-lor.mjs — портит копии модулей и проверяет, что test-lor.mjs это замечает (К5; «обман» — хардкод).
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..'), TEST = path.join(import.meta.dirname, 'test-lor.mjs');
const MUTATIONS = [
  ['подробность-всегда-есть', 'podrobnosti.mjs', 'if (o.number.test(text) || o.time.test(text)) return true;', 'return true;'],
  ['служебные-не-ловятся', 'podrobnosti.mjs', "if (sc.lines.every(l => isService(l[1], opts))) errs.push('только служебные реплики');", ''],
  ['тайна-не-считается', 'podrobnosti.mjs', 'if (mystery && report.mysteryShare < minMysteryShare)', 'if (false)'],
  ['возвраты-не-нужны', 'podrobnosti.mjs', 'if (mystery && report.callbacks < needCb)', 'if (false)'],
  ['версии-не-сравниваются', 'podrobnosti.mjs', '.length >= 3)); if (differ)', '.length >= 0)); if (differ)'],
  ['кириллица-через-b', 'podrobnosti.mjs', "flags = 'iu') => new RegExp(`(?<!\\\\p{L})", "flags = 'iu') => new RegExp(`(?<!\\\\w)"],
  ['обман-всё-хорошо', 'podrobnosti.mjs', 'report.ok = report.errors.length === 0; return report;', 'report.errors = []; report.ok = true; return report;'],
];
if (spawnSync(process.execPath, [TEST]).status !== 0) throw new Error('сначала почини test-lor.mjs: целый код не проходит');
let missed = 0;
for (const [name, file, from, to] of MUTATIONS) {
  const copy = mkdtempSync(path.join(tmpdir(), 'lor-')); cpSync(path.join(ROOT, 'lor-v-dialogah'), path.join(copy, 'lor-v-dialogah'), { recursive: true,  });
  const f = path.join(copy, 'lor-v-dialogah', file), src = readFileSync(f, 'utf8'); if (src.split(from).length !== 2) throw new Error(`${name}: строка для порчи не найдена`);
  writeFileSync(f, src.replace(from, to));
  const caught = spawnSync(process.execPath, [TEST, copy], { timeout: 120000 }).status !== 0;
  console.log(caught ? 'поймана  ' : 'ПРОПУЩЕНА', name); if (!caught) missed++; rmSync(copy, { recursive: true });
}
process.exit(missed ? 1 : 0);
