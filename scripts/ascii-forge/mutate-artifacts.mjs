// Permanent mutations: screenshot bytes and scene labels must be checked.
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = new URL('../../', import.meta.url);
const validatorURL = new URL('ascii-forge/check-phrase-artifacts.mjs', root);
const testURL = new URL('ascii-forge/check-phrase-artifacts.test.mjs', root);
const source = await readFile(validatorURL, 'utf8');
const suite = await readFile(testURL, 'utf8');
const directory = await mkdtemp(join(tmpdir(), 'forge-artifact-mutations-'));
function run(file) {
  const result = spawnSync(process.execPath, [file], { encoding: 'utf8', timeout: 30000 });
  assert(!result.error, result.error?.message);
  return result;
}
try {
  const baseline = run(fileURLToPath(testURL));
  assert.equal(baseline.status, 0, baseline.stdout + baseline.stderr);
  const mutations = [
    ['unchecked-png', "checkPNG(await readFile(join(directory, file)), engine + '/' + file);"],
    ['unchecked-phrase', "assert.equal(phrase, selected.map(([word]) => word).join(' '), file + ' phrase does not match its effect mask');"]
  ];
  for (const [name, line] of mutations) {
    assert(source.includes(line), name + ' must alter the real checker');
    const checker = join(directory, name + '.mjs');
    const test = join(directory, name + '.test.mjs');
    await writeFile(checker, source.replace(line, '/* mutation: evidence check removed */'));
    const fixture = suite.replace("'./check-phrase-artifacts.mjs'", JSON.stringify(pathToFileURL(checker).href));
    assert.notEqual(fixture, suite, 'Mutation suite must run the changed checker');
    await writeFile(test, fixture);
    const result = run(test);
    assert.notEqual(result.status, 0, name + ' mutation survived');
    assert.match(result.stderr, /AssertionError/, name + ' must fail an evidence assertion');
    console.log('Forge evidence mutation rejected: ' + name);
  }
} finally {
  await rm(directory, { recursive: true, force: true });
}
