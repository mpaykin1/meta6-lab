import test from 'node:test';
import './cathedral-variant.test.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from '../../games/twilight-isles/lib/three.module.js';
import { assembleVoxels, createLayerGrowth } from './assembly.mjs';
import { cathedralStamps, cathedralRecipe } from './cathedral.mjs';
import { createVoxelParser } from './phrase.mjs';

test('requested phrase uses the existing F2 parser without changing its vocabulary', () => {
  const lexicon = JSON.parse(readFileSync(new URL('../lexicon.json', import.meta.url), 'utf8'));
  const before = JSON.stringify(lexicon);
  const parsed = createVoxelParser(lexicon)('построили готический собор');
  assert.deepEqual(parsed, { entity: 'cathedral', properties: ['gothic'], action: 'build', unknown: [], fallback: false });
  assert.equal(JSON.stringify(lexicon), before);
});

test('three seeded cathedral stamps assemble through real F3, retain openings and grow once', () => {
  const signatures = new Set();
  for (const seed of [0, 1, 2]) {
    const assembly = assembleVoxels(THREE, cathedralRecipe, cathedralStamps, {
      seed, size: [96, 64, 80], origin: [48, 10, 40]
    });
    assert.equal(assembly.object.children.length, 3);
    assert.ok(assembly.cells.length / 4 > 20000);
    const positions = new Set();
    const materials = new Set();
    for (let i = 0; i < assembly.cells.length; i += 4) {
      positions.add(Array.from(assembly.cells.slice(i, i + 3)).join());
      materials.add(assembly.cells[i + 3]);
    }
    assert.equal(positions.has('48,24,17'), false, 'pointed front doorway is open');
    assert.equal(positions.has('48,24,40'), false, 'nave has interior volume');
    assert.ok(materials.has(6), 'stained glass remains');
    assert.ok(materials.has(3), 'stone tracery remains');
    const signature = cells => createHash('sha256').update(new Uint8Array(cells.buffer, cells.byteOffset, cells.byteLength)).digest('hex');
    signatures.add(signature(assembly.cells));
    let previousY = -1, writes = 0;
    const growth = createLayerGrowth(assembly.cells, (x, y, z, material) => {
      assert.ok(y >= previousY);
      assert.ok(positions.has(`${x},${y},${z}`));
      assert.ok(material >= 1 && material <= 14);
      previousY = y; writes++;
    });
    while (!growth.complete) growth.advance(.14);
    assert.equal(writes, assembly.cells.length / 4);
    assert.equal(growth.advance(1), 0);
    assembly.dispose();
  }
  assert.equal(signatures.size, 3, 'three different seeded cell volumes');
});
