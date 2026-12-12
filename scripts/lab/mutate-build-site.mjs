// Ловушка (OSHIBKI №48): превью без ссылок meta6 не должно ронять сборку сайта LAB.
// 12.12.2026 ветка lab/sand-throne-preview-20261211 (один HTML без ссылок) уронила build-site.sh:
// grep без совпадений -> код 1 -> set -o pipefail -> весь сайт не публиковался.
import {readFileSync, mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const src = readFileSync(join(root, 'scripts/lab/build-site.sh'), 'utf8');
const fn = src.match(/^rewrite\(\) \{[\s\S]*?^\}$/m);
const relink = src.split('\n').find(l => l.includes("grep -rlI 'mpaykin1.github.io/meta6-lab/' \"$dest\""));
if (!fn || !relink) { console.error('build-site.sh: rewrite() or preview relink line not found'); process.exit(1); }

function run(fnText, relinkLine) {
  const dir = mkdtempSync(join(tmpdir(), 'lab-preview-'));
  writeFileSync(join(dir, 'Sand_Throne.html'), '<!doctype html><p>standalone, no links</p>');
  const script = `set -euo pipefail\n${fnText}\ndest="${dir}"; safe=sample\nrewrite "$dest"\n${relinkLine.trim()}\necho BUILD_SITE_EMPTY_PREVIEW_OK\n`;
  const r = spawnSync('bash', ['-c', script], {encoding: 'utf8'});
  rmSync(dir, {recursive: true, force: true});
  return r.status === 0 && r.stdout.includes('BUILD_SITE_EMPTY_PREVIEW_OK');
}

if (!run(fn[0], relink)) { console.error('BASELINE FAIL: build-site.sh dies on a preview without meta6 links'); process.exit(1); }
const mutants = {
  'rewrite-without-guard': [fn[0].replace(/\|\| true\s*$/m, ''), relink],
  'relink-without-guard': [fn[0], relink.replace(/\s*\|\| true\s*$/, '')]
};
for (const [name, [f, l]] of Object.entries(mutants)) {
  if (f === fn[0] && l === relink) { console.error('MUTATION_NOT_APPLIED ' + name); process.exit(1); }
  if (run(f, l)) { console.error('MUTATION_SURVIVED ' + name); process.exit(1); }
  console.log('MUTATION_KILLED ' + name);
}
console.log('BUILD_SITE_EMPTY_PREVIEW_MUTATIONS_PASS 2');
