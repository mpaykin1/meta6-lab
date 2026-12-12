import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

// Screenshots are non-interlaced, 8-bit RGB/RGBA PNGs from Playwright.
// Verify decoded scanline lengths as well as the header: nonempty garbage
// or a truncated screenshot must never count as visual evidence.
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function checkPNG(bytes, label) {
  assert(bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), label + ' is not PNG');
  let offset = 8, width, height, channels, ended = false;
  const data = [];
  while (offset < bytes.length) {
    assert(offset + 12 <= bytes.length, label + ' has a truncated PNG chunk');
    const size = bytes.readUInt32BE(offset);
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    assert(size <= bytes.length - offset - 12, label + ' has a truncated PNG payload');
    const payload = bytes.subarray(offset + 8, offset + 8 + size);
    assert.equal(crc32(bytes.subarray(offset + 4, offset + 8 + size)), bytes.readUInt32BE(offset + 8 + size), label + ' has a corrupt PNG checksum');
    if (offset === 8) {
      assert(type === 'IHDR' && size === 13, label + ' is missing IHDR');
      width = payload.readUInt32BE(0);
      height = payload.readUInt32BE(4);
      channels = { 2: 3, 6: 4 }[payload[9]];
      assert(width > 0 && height > 0 && width <= 8192 && height <= 8192 &&
        payload[8] === 8 && channels && payload[10] === 0 &&
        payload[11] === 0 && payload[12] === 0, label + ' has unsupported screenshot dimensions or format');
    }
    if (type === 'IDAT') data.push(payload);
    offset += size + 12;
    if (type === 'IEND') {
      assert(size === 0 && offset === bytes.length, label + ' has an invalid PNG end');
      ended = true;
      break;
    }
  }
  assert(ended && data.length, label + ' has no complete image');
  const stride = width * channels + 1;
  const pixels = inflateSync(Buffer.concat(data), { maxOutputLength: height * stride });
  assert.equal(pixels.length, height * stride, label + ' has incomplete scanlines');
  for (let row = 0; row < height; row++) {
    assert(pixels[row * stride] <= 4, label + ' has an invalid PNG row filter');
  }
}

const effects = [["рассвет","dawn"],["светлячки","fireflies"],["дождь","rain"],["снег","snow"],["пепел","ash"]];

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

for (const { file, phrase, expected: response } of phrases) {
  const mask = Number(file.slice(0, 2));
  const selected = effects.filter((_, index) => mask & (1 << index));
  assert.equal(phrase, selected.map(([word]) => word).join(' '), file + ' phrase does not match its effect mask');
  assert.equal(response, 'Effects: ' + selected.map(([, id]) => id).join(', ') + '.', file + ' expected effects differ');
}

for (const engine of engines) {
  const directory = join(root, engine);
  const actual = (await readdir(directory)).filter(file => file.endsWith('.png')).sort();
  assert.deepEqual(actual, expected, engine + ' frame list differs from phrases.json');
  for (const file of expected) {
    checkPNG(await readFile(join(directory, file)), engine + '/' + file);
  }
}
console.log('Chromium and WebKit captured the same 30 phrase cases');
