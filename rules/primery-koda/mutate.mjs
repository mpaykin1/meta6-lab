// node rules/primery-koda/mutate.mjs — портит копии кода и проверяет, что test.mjs это замечает (К5).
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const MUTATIONS = [
  ['hold-ignored', 'knopki.mjs', 'if (this.time < (this.slot.hold || 0)) return false;', ''],
  ['hold-carries-over', 'knopki.mjs', 'if (this.slot !== currentSlot) { this.reset(); return false; }', ''],
  ['fast-tap-lost', 'knopki.mjs', 'if (this.slot && this.slot.hold) this.reset();', 'this.reset();'],
  ['aim-at-peaceful', 'knopki.mjs', 'if (!unit.hostile && angle > 0.4) continue;', ''],
  ['slow-fires-early', 'knopki.mjs', 'if (slow && (this.drag !== null || this.time < 0.16)) return null;', ''],
  ['same-traitor', 'syuzhet.mjs', '(this.state.circle - 1) % this.plot.traitors.length', '0'],
  ['same-places', 'syuzhet.mjs', 'this.state.circle * 7919 + this.state.quest * 131 + this.attempt * 17', '5'],
  ['person-in-two-roles', 'syuzhet.mjs', 'filter(name => !busy.includes(name))', 'slice()'],
  ['cheat-fixed-ending', 'primer-tri-igry.mjs', "ending: s => (s.state.flags.close ?", "ending: s => (true ?"],
];
const TEST = path.join(import.meta.dirname, 'test.mjs');
if (spawnSync(process.execPath, [TEST]).status !== 0) throw new Error('сначала почини test.mjs: целый код не проходит');
let missed = 0;
for (const [name, file, from, to] of MUTATIONS) {
  const copy = mkdtempSync(path.join(tmpdir(), 'primery-'));
  cpSync(import.meta.dirname, copy, { recursive: true });
  const source = readFileSync(path.join(copy, file), 'utf8');
  if (source.split(from).length !== 2) throw new Error(`${name}: строка для порчи не найдена`);
  writeFileSync(path.join(copy, file), source.replace(from, to));
  const caught = spawnSync(process.execPath, [TEST, copy], { timeout: 120000 }).status !== 0;
  console.log(caught ? 'поймана  ' : 'ПРОПУЩЕНА', name);
  if (!caught) missed++;
  rmSync(copy, { recursive: true });
}
process.exit(missed ? 1 : 0);
