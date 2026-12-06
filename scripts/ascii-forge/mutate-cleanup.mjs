// Permanent regression: a failing disposer must not stop cleanup of other parts.
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = new URL('../../', import.meta.url);
const assemblerURL = new URL('ascii-forge/assembler.js', root);
const testURL = new URL('ascii-forge/assembler.test.mjs', root);
const assembler = await readFile(assemblerURL, 'utf8');
const suite = await readFile(testURL, 'utf8');
const protectedLine = 'try { releases[index](); } catch (error) { errors.push(error); }';
assert(assembler.includes(protectedLine), 'Cleanup mutation must alter the actual disposer');
const directory = await mkdtemp(join(tmpdir(), 'forge-cleanup-'));
function run(test) {
  const result = spawnSync(process.execPath, [test], { encoding: 'utf8', timeout: 30000 });
  assert(!result.error, result.error?.message);
  return result;
}
try {
  const baseline = run(fileURLToPath(testURL));
  assert.equal(baseline.status, 0, baseline.stdout + baseline.stderr);
  const mutantPath = join(directory, 'assembler.mjs');
  await writeFile(mutantPath, assembler.replace(protectedLine, 'releases[index]();'));
  const mutantTest = suite
    .replace("'./assembler.js'", JSON.stringify(pathToFileURL(mutantPath).href))
    .replace("'./recipes.js'", JSON.stringify(new URL('ascii-forge/recipes.js', root).href))
    .replace("'../games/twilight-isles/lib/three.module.js'", JSON.stringify(new URL('games/twilight-isles/lib/three.module.js', root).href));
  const testPath = join(directory, 'cleanup.test.mjs');
  await writeFile(testPath, mutantTest);
  const result = run(testPath);
  assert.notEqual(result.status, 0, 'Cleanup mutation survived');
  assert.match(result.stderr, /broken part cleanup/, 'Mutation must fail at the cleanup regression');
  console.log('Forge cleanup: baseline PASS; stop-on-error disposer mutation rejected');
} finally {
  await rm(directory, { recursive: true, force: true });
}
