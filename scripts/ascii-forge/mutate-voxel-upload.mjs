// Sparse voxel upload regression for the owner's Atlas x Lithium renderer.
// This executes the renderer's actual put/reduceCell/upload code with a GL recorder;
// it verifies upload commands and bytes, not real GPU rendering or phone performance.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const root = fileURLToPath(new URL('../../', import.meta.url));
const defaults = ['reference/atlas-lithium-3/index.html', 'ascii-forge/voxel/index.html'];
const paths = process.argv.slice(2).length ? process.argv.slice(2) : defaults.filter(p => existsSync(resolve(root, p)));

function instrument(source) {
  const start = source.indexOf('function createLithiumLayer(){');
  assert(start >= 0, 'Missing Lithium layer');
  const body = source.slice(start);
  const end = body.indexOf(' const hash=');
  assert(end > 0, 'Missing put contract boundary');
  const core = body.slice(body.indexOf('{') + 1, end);
  const line = marker => {
    const found = body.split('\n').find(value => value.includes(marker));
    assert(found, 'Missing renderer contract: ' + marker);
    return found;
  };
  const calls = [], alignment = [];
  let unit, texture;
  const gl = {
    TEXTURE3: 3, TEXTURE4: 4, TEXTURE5: 5, TEXTURE_3D: 32879,
    UNPACK_ALIGNMENT: 3317, RED_INTEGER: 36244, UNSIGNED_BYTE: 5121,
    pixelStorei(_name, value) { alignment.push(value); },
    activeTexture(value) { unit = value; },
    bindTexture(_target, value) { texture = value; },
    texImage3D() { throw new Error('Full volume upload is forbidden'); },
    texSubImage3D(...args) {
      calls.push({ unit, texture, offset: args.slice(2, 5), size: args.slice(5, 8),
        bytes: Array.from(args.at(-1)) });
    }
  };
  const context = vm.createContext({ gl });
  const setup = [
    core, line('const CW='), line('function reduceCell('),
    line('const block=new Uint8Array(512)'),
    'const tex="cells",bt="bricks",ct="coarse";let dirty=false,revision=0,lightDirty=false;',
    line('function upload(){'),
    'track=true;globalThis.api={put,get,upload,pending,bricks,coarse,coarseIdx,W,H,D,BW,BH,BD,revision:()=>revision};'
  ].join('\n');
  vm.runInContext(setup, context, { timeout: 5000 });
  return { ...context.api, calls, alignment };
}

function verify(source) {
  const a = instrument(source);
  const { put, upload, calls, alignment, W, H, D } = a;
  const drain = expected => {
    calls.length = 0;
    upload();
    assert.equal(calls.length, expected * 3, 'Exactly three texture patches per dirty brick');
    assert.equal(a.pending.size, 0, 'Dirty bricks must clear after upload');
    if (expected) assert.equal(alignment.at(-1), 4, 'Restore unpack alignment');
    for (let i = 0; i < calls.length; i += 3) {
      assert.deepEqual(calls.slice(i, i + 3).map(c => c.unit), [3, 4, 5]);
      assert.deepEqual(calls.slice(i, i + 3).map(c => c.texture), ['cells', 'bricks', 'coarse']);
      assert.deepEqual(calls[i].size, [8, 8, 8]);
      assert.equal(calls[i].bytes.length, 512);
      assert.deepEqual(calls[i + 1].size, [1, 1, 1]);
      assert.equal(calls[i + 1].bytes.length, 1);
      assert.deepEqual(calls[i + 2].size, [4, 4, 4]);
      assert.equal(calls[i + 2].bytes.length, 64);
    }
    return calls.slice();
  };
  drain(0);
  assert.equal(a.revision(), 0);
  for (const p of [[-1, 0, 0], [W, 0, 0], [0, H, 0], [0, 0, D]]) put(...p, 7);
  drain(0);
  put(1, 2, 3, 7);
  put(0, 2, 3, 7);
  put(2, 2, 3, 8);
  put(1, 2, 3, 7);
  assert.equal(a.pending.size, 1, 'Deduplicate edits inside a brick');
  const first = drain(1);
  assert.deepEqual(first[0].offset, [0, 0, 0]);
  assert.equal(first[0].bytes[1 + 8 * (2 + 8 * 3)], 7, 'Material bytes match edited cell');
  assert.equal(first[0].bytes[2 + 8 * (2 + 8 * 3)], 8);
  assert.equal(first[1].bytes[0], 1, 'Nonempty brick is visible');
  assert.equal(first[2].bytes[4 * (1 + 4)], 7, 'Coarse volume receives reduced material');
  assert.equal(a.coarse[a.coarseIdx(0, 1, 1)], 7);
  assert.equal(a.revision(), 1);
  drain(0);
  assert.equal(a.revision(), 1, 'Unchanged frame does not advance revision');
  put(1, 2, 3, 7);
  drain(0);
  put(W - 1, H - 1, D - 1, 9);
  const last = drain(1);
  assert.deepEqual(last[0].offset, [W - 8, H - 8, D - 8], 'Correct last brick address');
  assert.equal(last[0].bytes[511], 9);
  assert.deepEqual(last[1].offset, [a.BW - 1, a.BH - 1, a.BD - 1]);
  assert.deepEqual(last[2].offset, [(W - 8) / 2, (H - 8) / 2, (D - 8) / 2]);
  put(7, 7, 7, 4);
  put(8, 8, 8, 5);
  const boundary = drain(2);
  assert.deepEqual(boundary.filter(c => c.unit === 3).map(c => c.offset), [[0, 0, 0], [8, 8, 8]]);
  for (const p of [[1, 2, 3], [0, 2, 3], [2, 2, 3], [7, 7, 7]]) put(...p, 0);
  const erased = drain(1);
  assert.equal(erased[1].bytes[0], 0, 'Erased brick must be marked empty');
  assert(erased[0].bytes.every(m => m === 0));
  assert(erased[2].bytes.every(m => m === 0));
  assert.equal(a.coarse[a.coarseIdx(0, 1, 1)], 0);
  const limit = Number(/m<0\|\|m>(\d+)/.exec(source)?.[1]);
  assert(Number.isInteger(limit) && limit > 0, 'Renderer must declare its valid material range');
  for (let material = 2; material <= limit; material++) {
    for (let i = 0; i < 8; i++) {
      put(24 + (i & 1), 24 + ((i >> 1) & 1), 24 + (i >> 2), i < 3 ? 1 : material);
    }
    drain(1);
    assert.equal(a.coarse[a.coarseIdx(12, 12, 12)], material, 'Coarse material majority must cover every valid ID');
  }
  drain(0);
}

for (const path of paths) {
  const source = readFileSync(resolve(root, path), 'utf8');
  verify(source);
  const mutations = [
    ['persistent dirty queue', 'pending.clear();', '/* dirty queue retained */', /Dirty bricks must clear/],
    ['redundant same-value edit', 'if(data[i]===m)return;', '', /Exactly three texture patches/],
    ['entire volume traversal', 'for(let k of pending)', 'for(let k of bricks.keys())', /Exactly three texture patches/],
    ['erased brick stays occupied', 'mask[0]=bricks[k]=used?1:0', 'mask[0]=bricks[k]=1', /Erased brick must be marked empty/],
    ['full texture upload', 'gl.texSubImage3D(gl.TEXTURE_3D,0,X,Y,Z,8,8,8', 'gl.texImage3D(gl.TEXTURE_3D,0,X,Y,Z,8,8,8', /Full volume upload is forbidden/]
  ];
  if (source.includes('const counts=new Uint8Array(21);')) {
    mutations.push(['truncated material palette', 'const counts=new Uint8Array(21);',
      'const counts=new Uint8Array(16);', /Coarse material majority/]);
  }
  for (const [name, before, after, expected] of mutations) {
    assert(source.includes(before), 'Mutation must target real code: ' + name);
    assert.throws(() => verify(source.replace(before, after)), expected, name + ' must be rejected');
  }
  console.log(JSON.stringify({ path, sha256: createHash('sha256').update(source).digest('hex'),
    result: 'PASS', mutantsRejected: mutations.length,
    scope: 'recorded GL commands and bytes; not GPU rendering or phone FPS' }));
}
assert(paths.length > 0, 'No renderer sources to check');
