import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.argv[2];
assert(root, 'Usage: node ascii-forge/check-phrase-artifacts.mjs <screenshots directory>');
const engines = ['chromium', 'webkit'];
const lists = await Promise.all(engines.map(engine => readFile(join(root, engine, 'phrases.json'), 'utf8')));
assert.equal(lists[0], lists[1], 'Chromium and WebKit phrase lists differ');
const phrases = JSON.parse(lists[0]);
assert.equal(phrases.length, 30, 'Expected 30 phrase cases');
assert.equal(new Set(phrases.map(({ phrase }) => phrase)).size, 30, 'Expected 30 distinct phrases');
const expected = phrases.map(({ file }) => file).sort();
assert(expected.every(file => typeof file === 'string' && /^(0[1-9]|[12][0-9]|3[01])\.png$/.test(file)), 'Unexpected frame name');
assert.equal(new Set(expected).size, 30, 'Expected 30 distinct frames');
assert(expected.includes('31.png'), 'Missing frame for the all-effects case');

for (const engine of engines) {
  const directory = join(root, engine);
  const actual = (await readdir(directory)).filter(file => file.endsWith('.png')).sort();
  assert.deepEqual(actual, expected, engine + ' frame list differs from phrases.json');
  const frames = await Promise.all(expected.map(file => stat(join(directory, file))));
  assert(frames.every(frame => frame.isFile() && frame.size > 0), engine + ' has a missing or empty frame');
}
console.log('Chromium and WebKit captured the same 30 phrase cases');
