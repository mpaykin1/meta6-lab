// F10 data adapter: existing Forge cells -> Three.js integer 3D textures.
// It does not render a substitute scene or modify the accepted Island runtime.
// Indexing, 8^3 dirty bricks and 2x coarse reduction follow Atlas/Lithium.
// Lithium: Copyright 2026 Sam Berkebile, Apache-2.0; full NOTICE/LICENSE remains
// in ascii-forge/voxel/index.html, the source renderer for the next integration.
export function createForgeVolume(THREE, cells, {
  sourceOrigin, anchor = [0, 0, 0], voxelSize = .16, maxSize = [96, 64, 80]
} = {}) {
  const triple = (v, predicate) => Array.isArray(v) && v.length === 3 && v.every(predicate);
  if (!Array.isArray(cells) || !cells.length || !triple(sourceOrigin, Number.isInteger) ||
      !triple(anchor, Number.isFinite) || !triple(maxSize, n => Number.isInteger(n) && n > 0 && n % 8 === 0) ||
      !Number.isFinite(voxelSize) || voxelSize <= 0) throw Error('Invalid Forge volume configuration');
  const minimum = [Infinity, Infinity, Infinity], maximum = [-Infinity, -Infinity, -Infinity];
  for (const cell of cells) {
    if (!Array.isArray(cell) || cell.length !== 4 || !cell.every(Number.isInteger) || cell[3] < 1 || cell[3] > 255) throw Error('Invalid Forge material cell');
    for (let axis = 0; axis < 3; axis++) {
      minimum[axis] = Math.min(minimum[axis], cell[axis]);
      maximum[axis] = Math.max(maximum[axis], cell[axis]);
    }
  }
  const size = maximum.map((n, axis) => Math.ceil((n - minimum[axis] + 1) / 8) * 8);
  if (size.some((n, axis) => n > maxSize[axis])) throw Error('Forge volume exceeds host budget');
  const [width, height, depth] = size, bw = width / 8, bh = height / 8, bd = depth / 8;
  const cw = width / 2, ch = height / 2, cd = depth / 2;
  const data = new Uint8Array(width * height * depth), bricks = new Uint8Array(bw * bh * bd), coarse = new Uint8Array(cw * ch * cd);
  const index = (x, y, z) => x + width * (y + height * z);
  for (const [x, y, z, material] of cells) {
    const at = index(x - minimum[0], y - minimum[1], z - minimum[2]);
    if (data[at]) throw Error('Duplicate Forge cell');
    data[at] = material;
  }
  const counts = new Uint8Array(256);
  function reduce(x, y, z) {
    counts.fill(0); let best = 0;
    for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const m = data[index(x * 2 + dx, y * 2 + dy, z * 2 + dz)];
      counts[m]++;
      if (m && (!best || counts[m] > counts[best])) best = m;
    }
    return counts[0] >= 7 ? 0 : best;
  }
  for (let z = 0; z < depth; z++) for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (data[index(x, y, z)]) bricks[(x >> 3) + bw * ((y >> 3) + bh * (z >> 3))] = 1;
  }
  for (let z = 0; z < cd; z++) for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) coarse[x + cw * (y + ch * z)] = reduce(x, y, z);
  const texture = (bytes, w, h, d) => {
    const result = new THREE.Data3DTexture(bytes, w, h, d);
    result.format = THREE.RedIntegerFormat; result.type = THREE.UnsignedByteType;
    result.internalFormat = 'R8UI'; result.minFilter = result.magFilter = THREE.NearestFilter;
    result.generateMipmaps = false; result.unpackAlignment = 1; result.needsUpdate = true;
    return result;
  };
  const textures = {cells: texture(data, width, height, depth), bricks: texture(bricks, bw, bh, bd), coarse: texture(coarse, cw, ch, cd)};
  const pending = new Set(); let disposed = false;
  // One reusable packet: uploadDirty's synchronous sink must consume it before
  // returning. No new byte arrays per edited frame; no full-volume re-upload.
  const packet = {cellOrigin: [0, 0, 0], brickOrigin: [0, 0, 0], coarseOrigin: [0, 0, 0],
    cells: new Uint8Array(512), brick: new Uint8Array(1), coarse: new Uint8Array(64)};
  const assertLive = () => {if (disposed) throw Error('Forge volume disposed');};
  return {
    size, sourceMinimum: minimum, voxelSize, textures,
    base: minimum.map((n, axis) => anchor[axis] + (n - sourceOrigin[axis]) * voxelSize),
    get dirtyBricks() {return pending.size;},
    put(x, y, z, material) {
      assertLive();
      if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(z) ||
          !Number.isInteger(material) || material < 0 || material > 255) throw Error('Invalid Forge edit');
      if (x < 0 || x >= width || y < 0 || y >= height || z < 0 || z >= depth) return false;
      const at = index(x, y, z); if (data[at] === material) return false;
      data[at] = material; pending.add((x >> 3) + bw * ((y >> 3) + bh * (z >> 3))); return true;
    },
    uploadDirty(write) {
      assertLive(); if (typeof write !== 'function') throw Error('Synchronous brick uploader required');
      for (const key of pending) {
        const bx = key % bw, by = Math.floor(key / bw) % bh, bz = Math.floor(key / (bw * bh));
        const x0 = bx * 8, y0 = by * 8, z0 = bz * 8;
        packet.cellOrigin[0] = x0; packet.cellOrigin[1] = y0; packet.cellOrigin[2] = z0;
        packet.brickOrigin[0] = bx; packet.brickOrigin[1] = by; packet.brickOrigin[2] = bz;
        packet.coarseOrigin[0] = x0 / 2; packet.coarseOrigin[1] = y0 / 2; packet.coarseOrigin[2] = z0 / 2;
        let n = 0, used = 0;
        for (let z = 0; z < 8; z++) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
          const m = data[index(x0 + x, y0 + y, z0 + z)]; packet.cells[n++] = m; used |= m;
        }
        packet.brick[0] = bricks[key] = used ? 1 : 0; n = 0;
        for (let z = 0; z < 4; z++) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
          const a = x0 / 2 + x, b = y0 / 2 + y, c = z0 / 2 + z;
          packet.coarse[n++] = coarse[a + cw * (b + ch * c)] = reduce(a, b, c);
        }
        const result = write(packet);
        if (result && typeof result.then === 'function') throw Error('Synchronous brick uploader required');
      }
      const count = pending.size; pending.clear(); return count;
    },
    dispose() {
      if (disposed) return; disposed = true; pending.clear();
      for (const value of Object.values(textures)) value.dispose();
    }
  };
}
