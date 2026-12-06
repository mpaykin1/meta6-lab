import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}


function chunk(type, payload) {
  const body = Buffer.concat([Buffer.from(type), payload]);
  const bytes = Buffer.alloc(body.length + 8);
  bytes.writeUInt32BE(payload.length);
  body.copy(bytes, 4);
  bytes.writeUInt32BE(crc32(body), bytes.length - 4);
  return bytes;
}
const header = Buffer.alloc(13);
header.writeUInt32BE(2, 0);
header.writeUInt32BE(2, 4);
header[8] = 8;
header[9] = 2;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', header),
  chunk('IDAT', deflateSync(Buffer.from([0, 255, 0, 0, 0, 255, 0, 0, 0, 0, 255, 255, 255, 255]))),
  chunk('IEND', Buffer.alloc(0))
]);
const effects = [['рассвет', 'dawn'], ['светлячки', 'fireflies'], ['дождь', 'rain'], ['снег', 'snow'], ['пепел', 'ash']];
const cases = Array.from({ length: 30 }, (_, index) => {
  const mask = index + 2;
  const selected = effects.filter((_, bit) => mask & (1 << bit));
  return {
    phrase: selected.map(([word]) => word).join(' '),
    expected: 'Effects: ' + selected.map(([, id]) => id).join(', ') + '.',
    file: String(mask).padStart(2, '0') + '.png'
  };
});
const root = await mkdtemp(join(tmpdir(), 'forge-evidence-'));
const script = fileURLToPath(new URL('./check-phrase-artifacts.mjs', import.meta.url));
function run(passes, reason) {
  const result = spawnSync(process.execPath, [script, root], { encoding: 'utf8' });
  assert.equal(result.status === 0, passes, result.stdout + result.stderr);
  if (reason) assert.match(result.stderr, reason);
}
async function lists(value, engines = ['chromium', 'webkit']) {
  for (const engine of engines) await writeFile(join(root, engine, 'phrases.json'), JSON.stringify(value));
}
try {
  for (const engine of ['chromium', 'webkit']) {
    await mkdir(join(root, engine));
    for (const { file } of cases) await writeFile(join(root, engine, file), png);
  }
  await lists(cases);
  run(true);
  await lists(cases.slice(1), ['webkit']);
  run(false, /phrase lists differ/);
  const wrong = structuredClone(cases);
  wrong[0].phrase = 'не та сцена';
  await lists(wrong);
  run(false, /phrase does not match/);
  wrong[0] = { ...cases[0], expected: 'Effects: ash.' };
  await lists(wrong);
  run(false, /expected effects differ/);
  await lists(cases);
  const frame = join(root, 'webkit', cases[0].file);
  await writeFile(frame, 'not a screenshot');
  run(false, /is not PNG/);
  await writeFile(frame, png.subarray(0, png.length - 6));
  run(false, /truncated PNG/);
  const corrupted = Buffer.from(png);
  corrupted[45] ^= 1;
  await writeFile(frame, corrupted);
  run(false, /corrupt PNG checksum/);
  await writeFile(frame, png);
  const incomplete = Buffer.concat([
    png.subarray(0, 33),
    chunk('IDAT', deflateSync(Buffer.from([0, 255, 0, 0]))),
    chunk('IEND', Buffer.alloc(0))
  ]);
  await writeFile(frame, incomplete);
  run(false, /incomplete scanlines/);
  await writeFile(frame, png);
  await rm(frame);
  run(false, /frame list differs/);
  console.log('Forge evidence: valid matrix passes; mismatched phrases, responses, missing and corrupt images rejected');
} finally {
  await rm(root, { recursive: true, force: true });
}
