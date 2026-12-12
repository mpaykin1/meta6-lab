import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { build } from './parts.js';
import { architectureVariant, stampCathedral } from './cathedral-variant.mjs';
import { createParser } from '../parser.js';

const zone = {cx:48,cz:39,y0:20,w:26,d:28,h:43};
const signature = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

test('existing city, dragon and forest builds stay identical', () => {
  const expected = {
    city:'2b004bbe077aa6bcf41c887c9b1d617b1bd3a01b931623cd7217fcb7fd3d8814',
    dragon:'2395a8223340f5d70297b9969e3d4d7fe46b9345cf4af6229598cdf361b732b6',
    forest:'f421458bc5d71b5f1f7e643ddda86a4ba5bf1b89c5437d5a56c4a38fd68549fd'
  };
  for (const [entity, hash] of Object.entries(expected)) {
    assert.equal(signature(build(entity, [], 'build', 17, zone)), hash);
  }
});

test('cathedral noun forms select the new variant; other architecture stays unchanged', () => {
  for (const form of ['собор','собора','собору','собором','соборе','соборы','соборов','CATHEDRAL']) {
    assert.equal(architectureVariant('построили готический ' + form + '!'), 'cathedral');
  }
  for (const phrase of ['город', 'замок', 'соборно', 'лес', 'дракон']) {
    assert.equal(architectureVariant(phrase), undefined);
  }
  const lexicon = JSON.parse(readFileSync(new URL('../lexicon.json', import.meta.url)));
  assert.equal(createParser(lexicon)('построили готический город').entity, 'city');
});

test('three socket stamps fit the live zone with openings and distinct seeded geometry', () => {
  for (const props of [[], ['giant'], ['small'], ['ice'], ['shadow'], ['ancient'], ['fire'], ['ruined']]) {
    const volumes = new Set();
    for (const seed of [11, 12, 13]) {
      const result = build('city', props, 'build', seed, zone, {variant:'cathedral'});
      assert.deepEqual(result.parts, ['cathedral-foundation','cathedral-nave','cathedral-crown']);
      assert(result.cells.length > 500);
      const positions = new Set();
      for (const [x, y, z, material] of result.cells) {
        assert(Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(z));
        assert(Math.abs(x-zone.cx)<=zone.w && Math.abs(z-zone.cz)<=zone.d && y>=zone.y0 && y<=zone.y0+zone.h);
        assert(material >= 1 && material <= 20);
        const key = [x,y,z].join();
        assert(!positions.has(key), 'one final material per voxel');
        positions.add(key);
      }
      if (!props.length) {
        assert(!positions.has('48,26,27'), 'front portal remains open after resampling');
        assert(!positions.has('48,26,39'), 'interior nave remains empty');
        assert(result.cells.some(c=>c[3]===6), 'stained glass remains');
        assert(result.cells.some(c=>c[3]===3), 'rose tracery remains');
      }
      if (props.includes('fire')) assert(result.cells.some(c=>c[3]===7), 'fire still has a wooden crown to ignite');
      if (props.includes('ice')) assert(result.cells.some(c=>c[3]===12));
      if (props.includes('shadow')) assert(result.cells.some(c=>c[3]===14));
      volumes.add(signature(result.cells));
    }
    assert.equal(volumes.size, 3, 'different seeds change actual cell volumes');
  }
});

test('scale variants preserve a complete stamp footprint without zone clipping', () => {
  for (const [props, scale] of [[[], .5], [['giant'], .725], [['small'], .3]]) {
    const expected = new Set();
    stampCathedral((x,y,z) => expected.add([x,y,z].join()), [48,20,39], 11, scale);
    const result = build('city', props, 'build', 11, zone, {variant:'cathedral'});
    assert.equal(result.cells.length, expected.size, 'no template cells were clipped or lost as specks');
    assert(Math.min(...result.cells.map(c=>c[1])) === zone.y0);
  }
});
