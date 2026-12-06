import assert from 'node:assert/strict';
import * as THREE from '../games/twilight-isles/lib/three.module.js';
import { assemble } from './assembler.js';
import { recipes } from './recipes.js';

const releases = [];
const frames = [];
const factory = {
  variants: ['a', 'b', 'c'],
  create(_three, { seed, variant, collision = false }) {
    const object = new THREE.Group();
    object.userData = { seed, variant };
    return {
      object,
      sockets: {
        top: { position: [0, 1, 0], normal: [0, 1, 0], type: 'joint' },
        side: { position: [1, 0, 0], normal: [1, 0, 0], type: 'joint' },
        bottom: { position: [0, -1, 0], normal: [0, -1, 0], type: 'joint' }
      },
      solidBoxes: [new THREE.Box3(
        new THREE.Vector3(-1, collision ? -2 : -1, -1),
        new THREE.Vector3(1, 1, 1)
      )],
      update(time) { frames.push([seed, time]); },
      dispose() { releases.push(seed); }
    };
  }
};
const catalog = new Map([['fixture', factory]]);
const base = { id: 'base', part: 'fixture' };
const child = { id: 'child', part: 'fixture', attach: { parent: 'base', to: 'side', from: 'bottom' } };
const tip = { id: 'tip', part: 'fixture', attach: { parent: 'child', to: 'top', from: 'bottom' } };
const chain = [base, child, tip];
const first = assemble(THREE, chain, catalog, { seed: 27 });
const second = assemble(THREE, chain, catalog, { seed: 27 });
const third = assemble(THREE, chain, catalog, { seed: 28 });
assert.ok(first.object.children[1].position.distanceTo(new THREE.Vector3(2, 0, 0)) < 1e-6);
assert.ok(first.object.children[2].position.distanceTo(new THREE.Vector3(4, 0, 0)) < 1e-6);
const choices = assembly => assembly.object.children.map(part => part.userData);
assert.deepEqual(choices(first), choices(second));
assert.notDeepEqual(choices(first), choices(third));
first.update(1.25);
assert.deepEqual(frames, choices(first).map(({ seed }) => [seed, 1.25]));
for (const assembly of [first, second, third]) assembly.dispose();
first.update(2);
assert.equal(frames.length, 3);
first.dispose();
assert.equal(releases.length, 9);

assert.throws(() => assemble(THREE, [base, { ...child, options: { collision: true } }], catalog), /Parts overlap/);
assert.equal(releases.length, 11);
assert.throws(() => assemble(THREE, [base, child, { ...child, id: 'other' }], catalog), /Socket already occupied/);
assert.throws(() => assemble(THREE, [child, base], catalog), /Unknown parent/);
assert.throws(() => assemble(THREE, [base, { ...base, id: 'other' }], catalog), /one root/);
assert.throws(() => assemble(THREE, recipes.city, catalog), /Missing Forge part: arch-foundation/);
assert.deepEqual(Object.keys(recipes).sort(), ['character', 'city', 'dragon', 'firearm']);

const rotatedCatalog = new Map([
  ['base', { create: () => ({
    object: new THREE.Group(),
    sockets: { edge: { position: [0, 0, 0], normal: [1, -1, 0] } },
    solidBoxes: [new THREE.Box3(new THREE.Vector3(-0.25, -0.25, -0.25), new THREE.Vector3(0.25, 0.25, 0.25))]
  }) }],
  ['beam', { create: (_three, { minX }) => ({
    object: new THREE.Group(),
    sockets: { edge: { position: [0, 0, 0], normal: [0, 1, 0] } },
    solidBoxes: [new THREE.Box3(new THREE.Vector3(minX, -2, -0.2), new THREE.Vector3(2, 2, 0.2))]
  }) }]
]);
const beamRecipe = minX => [
  { id: 'base', part: 'base' },
  { id: 'beam', part: 'beam', options: { minX }, attach: { parent: 'base', to: 'edge', from: 'edge' } }
];
// Both beams overlap the base's world-aligned bounding box. Only the second enters the base.
assemble(THREE, beamRecipe(1), rotatedCatalog).dispose();
assert.throws(() => assemble(THREE, beamRecipe(0.1), rotatedCatalog), /Parts overlap: beam and base/);
const seatCatalog = new Map(rotatedCatalog);
seatCatalog.set('beam', { create: () => ({
  object: new THREE.Group(),
  sockets: { edge: { position: [0, 0, 0], normal: [0, 1, 0] } }
}) });
const seatedRecipe = beamRecipe(1);
seatedRecipe[1].attach.seatDepth = 0.012;
const seated = assemble(THREE, seatedRecipe, seatCatalog);
const expectedSeat = new THREE.Vector3(-1, 1, 0).normalize().multiplyScalar(0.012);
assert.ok(seated.object.children[1].position.distanceTo(expectedSeat) < 1e-8);
seated.dispose();
seatedRecipe[1].attach.seatDepth = -1;
assert.throws(() => assemble(THREE, seatedRecipe, seatCatalog), /Invalid seat depth/);
// A broken factory cleanup must not strand the remaining parts or keep callbacks alive.
const cleanupCalls = [];
const cleanupFailure = new Error('broken part cleanup');
const cleanupCatalog = new Map([['cleanup', { create: (_three, { broken = false }) => ({
  object: new THREE.Group(),
  sockets: {
    top: { position: [0, 1, 0], normal: [0, 1, 0] },
    bottom: { position: [0, -1, 0], normal: [0, -1, 0] }
  },
  dispose() {
    cleanupCalls.push(broken ? 'broken' : 'healthy');
    if (broken) throw cleanupFailure;
  }
}) }]]);
const cleanupRecipe = [
  { id: 'base', part: 'cleanup' },
  { id: 'child', part: 'cleanup', options: { broken: true },
    attach: { parent: 'base', to: 'top', from: 'bottom' } }
];
const cleanupAssembly = assemble(THREE, cleanupRecipe, cleanupCatalog);
assert.throws(() => cleanupAssembly.dispose(), error =>
  error instanceof AggregateError && error.errors.includes(cleanupFailure));
assert.deepEqual(cleanupCalls, ['broken', 'healthy']);
assert.equal(cleanupAssembly.object.children.length, 0);
cleanupAssembly.dispose();
assert.equal(cleanupCalls.length, 2);
cleanupCalls.length = 0;
assert.throws(() => assemble(THREE, [
  ...cleanupRecipe,
  { id: 'missing', part: 'missing' }
], cleanupCatalog), error =>
  error instanceof AggregateError &&
  /Missing Forge part/.test(error.errors[0].message) &&
  error.errors[1].errors.includes(cleanupFailure));
assert.deepEqual(cleanupCalls, ['broken', 'healthy']);
console.log('Forge assembler: socket alignment, deterministic seeds, occupancy and disposal pass');
