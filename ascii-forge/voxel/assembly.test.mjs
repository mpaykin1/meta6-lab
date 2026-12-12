import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../games/twilight-isles/lib/three.module.js';
import { assembleVoxels, createLayerGrowth } from './assembly.mjs';

const stamp = (put, o, seed) => {
  put(o[0], o[1], o[2], 1 + seed % 3);
  put(o[0], o[1] + 1, o[2], 2);
  return { size: [1, 2, 1], sockets: {
    bottom: { position: [0, 0, 0], normal: [0, -1, 0] },
    top: { position: [0, 2, 0], normal: [0, 1, 0] }
  } };
};
const catalog = new Map([['column', stamp]]);
const recipe = [
  { id: 'base', part: 'column' },
  { id: 'upper', part: 'column', attach: { parent: 'base', to: 'top', from: 'bottom' } }
];
const options = { size: [16, 16, 16], origin: [3, 4, 5], seed: 42 };

test('actual F3 sockets and deterministic seeds produce volume cells', () => {
  const a = assembleVoxels(THREE, recipe, catalog, options);
  const b = assembleVoxels(THREE, recipe, catalog, options);
  assert.deepEqual(a.cells, b.cells);
  assert.deepEqual(Array.from(a.cells).filter((_, i) => i % 4 === 1), [4, 5, 6, 7]);
  assert.equal(a.object.children[1].position.y, 2);
  assert.equal(a.object.children[0].children.length, 0, 'no triangle mesh substituted');
  a.dispose(); b.dispose();
});

test('failed assembly produces no writes: out of bounds, collision and invalid cells', () => {
  assert.throws(() => assembleVoxels(THREE, recipe, catalog, { ...options, size: [4, 6, 6] }), /outside volume/);
  const collision = structuredClone(recipe);
  collision[1].attach.seatDepth = 1;
  assert.throws(() => assembleVoxels(THREE, collision, catalog, options), /Parts overlap/);
  const invalid = new Map([['column', put => { put(.5, 0, 0, 1); }]]);
  assert.throws(() => assembleVoxels(THREE, recipe, invalid, options), /Invalid stamp cell/);
});

test('diagonal socket rotations are rejected rather than rounded into holes', () => {
  const diagonal = new Map([['column', (put, o, seed) => {
    const result = stamp(put, o, seed);
    result.sockets.top.normal = [1, 1, 0];
    result.sockets.top.position = [0, 4, 0];
    return result;
  }]]);
  assert.throws(() => assembleVoxels(THREE, recipe, diagonal, options), /integer grid/);
});

test('growth writes each active layer exactly once, stops and validates time', () => {
  const a = assembleVoxels(THREE, recipe, catalog, options);
  const writes = [];
  const growth = createLayerGrowth(a.cells, (...cell) => writes.push(cell));
  assert.equal(growth.advance(.13), 0);
  assert.equal(growth.advance(.01), 1);
  assert.equal(writes[0][1], 4);
  assert.equal(growth.advance(.42), 3);
  assert.equal(growth.complete, true);
  assert.equal(growth.advance(10), 0);
  assert.equal(new Set(writes.map(c => c.slice(0, 3).join())).size, 4);
  assert.throws(() => growth.advance(NaN), /delta/);
  const stopped = createLayerGrowth(a.cells, () => assert.fail('stopped growth wrote cells'));
  stopped.stop();
  assert.equal(stopped.advance(100), 0);
  a.dispose();
});
