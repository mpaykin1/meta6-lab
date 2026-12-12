import { assemble } from '../assembler.js';

// The existing F3 assembler owns socket alignment, seeds and solid collisions.
// This adapter supplies cells instead of renderable meshes. No WebGL/texture
// writes occur until every part has been assembled and validated.
export function assembleVoxels(THREE, recipe, stamps, {
  seed = 0, properties = [], origin = [0, 0, 0], size
} = {}) {
  const integer3 = a => Array.isArray(a) && a.length === 3 && a.every(Number.isInteger);
  if (!integer3(origin) || !integer3(size) || size.some(n => n <= 0)) {
    throw new Error('Voxel origin and volume size must be integer triples');
  }
  const captured = new Map();
  const catalog = new Map([...stamps].map(([id, stamp]) => [id, {
    create(three, options) {
      const cells = new Map();
      const put = (x, y, z, material) => {
        if (![x, y, z, material].every(Number.isInteger) || material < 1 || material > 255) {
          throw new Error(`Invalid stamp cell: ${id}`);
        }
        cells.set(`${x},${y},${z}`, [x, y, z, material]);
      };
      const result = stamp(put, [0, 0, 0], options.seed);
      if (!result?.sockets || !integer3(result.size) || result.size.some(n => n <= 0) || !cells.size) {
        throw new Error(`Invalid voxel stamp: ${id}`);
      }
      const box = new three.Box3();
      for (const [x, y, z] of cells.values()) {
        box.expandByPoint(new three.Vector3(x, y, z));
        box.expandByPoint(new three.Vector3(x + 1, y + 1, z + 1));
      }
      if (box.getSize(new three.Vector3()).toArray().some((n, i) => n > result.size[i])) {
        throw new Error(`Stamp exceeds declared size: ${id}`);
      }
      const object = new three.Group();
      object.userData.voxelSeed = options.seed;
      captured.set(object, cells);
      return { object, sockets: result.sockets, solidBoxes: [box] };
    }
  }]));
  const assembly = assemble(THREE, recipe, catalog, { seed, properties });
  try {
    const merged = new Map();
    const point = new THREE.Vector3();
    for (const object of assembly.object.children) {
      const matrix = object.matrix.elements;
      // Rotating a lattice by an arbitrary angle needs an explicit resampler.
      // Accept only signed permutations and integer translation, never round a
      // diagonal stamp into a leaking or partially missing voxel structure.
      for (let col = 0; col < 3; col++) {
        const axis = [matrix[col * 4], matrix[col * 4 + 1], matrix[col * 4 + 2]];
        if (axis.some(n => Math.abs(n - Math.round(n)) > 1e-6) ||
            Math.abs(axis.reduce((sum, n) => sum + Math.abs(n), 0) - 1) > 1e-6) {
          throw new Error('Voxel sockets must preserve the integer grid');
        }
      }
      if ([12, 13, 14].some(i => Math.abs(matrix[i] - Math.round(matrix[i])) > 1e-6)) {
        throw new Error('Voxel socket translation must be integral');
      }
      for (const [x, y, z, material] of captured.get(object).values()) {
        point.set(x + .5, y + .5, z + .5).applyMatrix4(object.matrix);
        const cell = point.toArray().map((n, i) => Math.round(n - .5) + origin[i]);
        if (cell.some((n, i) => n < 0 || n >= size[i])) throw new Error('Voxel assembly outside volume');
        const key = cell[0] + size[0] * (cell[1] + size[1] * cell[2]);
        if (merged.has(key)) throw new Error('Voxel parts occupy the same cell');
        merged.set(key, [...cell, material]);
      }
    }
    const cells = Int32Array.from([...merged.values()].flat());
    return { ...assembly, cells };
  } catch (error) {
    assembly.dispose();
    throw error;
  }
}

// Build each height bucket once, outside the frame loop. advance() only walks
// active cells in the next layer and calls the renderer's existing dirty put().
export function createLayerGrowth(cells, put, { interval = .14 } = {}) {
  if (!(cells instanceof Int32Array) || cells.length % 4 ||
      typeof put !== 'function' || !Number.isFinite(interval) || interval <= 0) {
    throw new Error('Invalid voxel growth input');
  }
  const buckets = new Map();
  for (let i = 0; i < cells.length; i += 4) {
    const y = cells[i + 1];
    if (!buckets.has(y)) buckets.set(y, []);
    buckets.get(y).push(i);
  }
  const layers = [...buckets].sort((a, b) => a[0] - b[0]).map(([, indices]) => indices);
  let elapsed = 0, completed = 0, stopped = false;
  return {
    get complete() { return completed === layers.length; },
    get completedLayers() { return completed; },
    get layerCount() { return layers.length; },
    stop() { stopped = true; },
    advance(dt) {
      if (!Number.isFinite(dt) || dt < 0) throw new Error('Invalid growth delta');
      if (stopped || completed === layers.length) return 0;
      elapsed += dt;
      let written = 0;
      while (elapsed + 1e-9 >= interval && completed < layers.length) {
        elapsed -= interval;
        for (const i of layers[completed++]) {
          put(cells[i], cells[i + 1], cells[i + 2], cells[i + 3]);
          written++;
        }
      }
      return written;
    }
  };
}
