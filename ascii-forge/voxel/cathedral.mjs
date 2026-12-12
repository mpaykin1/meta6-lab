// Sanctuary arches, rose tracery, ribbed vault and octagonal spires adapted
// from the owner's reference/atlas-lithium-3/index.html, kept read-only.
// Lithium: Copyright 2026 Sam Berkebile, Apache-2.0.
// NOTICE: browser adaptation of Lithium's voxel/material design. The complete
// upstream NOTICE and Apache-2.0 license remain embedded in voxel/index.html.
const socket = (y, direction) => ({ position: [0, y, 0], normal: [0, direction, 0], type: 'cathedral' });
const noise = (x, y, z, seed) => ((Math.imul(x + 11, 73856093) ^
  Math.imul(y + 27, 19349663) ^ Math.imul(z + 7, 83492791) ^ seed) >>> 0) / 4294967296;

export function foundation(put, o, seed) {
  for (let y = 0; y < 4; y++) for (let z = -26 + y; z <= 26 - y; z++) {
    for (let x = -34 + y; x <= 34 - y; x++) {
      // Stepped plinth, chipped outer corners and irregular limestone courses.
      if (Math.abs(x) + Math.abs(z) > 57 - 2 * y) continue;
      put(o[0] + x, o[1] + y, o[2] + z, y === 3 ? 1 : noise(x, y, z, seed) > .2 ? 2 : 1);
    }
  }
  return { size: [69, 4, 53], sockets: { nave: socket(4, 1) } };
}

function sanctuary(put, o, seed, start, end) {
  const variant = seed % 3;
  const stone = (x, y, z) => noise(Math.floor(x / 3), Math.floor(y / 2), Math.floor(z / 3), seed) > .2 ? 1 : 2;
  const emit = (x, y, z, m) => {
    if (y >= start && y < end) put(o[0] + x, o[1] + y - start, o[2] + z, m);
  };
  for (let z = -23; z <= 22; z++) for (let x = -23; x <= 23; x++) {
    for (let y = start; y < end; y++) {
      const u = Math.abs(x), v = y + 1, endWall = z < -20 || z > 19;
      const rib = ((z + 23) % 9) < 2, roof = 29 + variant - Math.floor(u * .68);
      let solid = false, material = stone(x, y, z);
      if (endWall && v <= roof) {
        solid = !(u < 7 && v < 15 + Math.max(0, 7 - u) * .8);
        const rose = Math.hypot(x, v - 24);
        if (rose < 4.6) {
          solid = u <= .8 || Math.abs(v - 24) <= .8 || Math.abs(u - Math.abs(v - 24)) < .75;
          material = 3;
          if (!solid && noise(x, y, z, seed) > .18) { solid = true; material = 6; }
        }
      }
      if (u >= 21 && v < 17) {
        solid = true;
        const q = Math.abs(((z + 21) % 10 + 10) % 10 - 5);
        if (q < 2.6 && v > 4 && v < 13 + (2.6 - q) * 1.2) {
          solid = false;
          if (q < .6) { solid = true; material = 3; }
          else if ((z + y + variant) % 4 !== 0) { solid = true; material = 6; }
        }
      }
      if (v >= roof - 1 && v <= roof && v > 15) { solid = true; material = rib ? 3 : 2; }
      if (rib && u >= 18 && v <= 19) { solid = true; material = 1; }
      if (solid) emit(x, y, z, material);
    }
  }
  for (const z of [-17, 15]) for (const x of [-28, 28]) for (let j = start; j < Math.min(end, 24 + variant * 2); j++) {
    const radius = j < 14 ? 4.7 : Math.max(.7, 5.7 - (j - 14) * (variant === 2 ? .4 : .49));
    for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
      const distance = Math.max(Math.abs(dx), Math.abs(dz), .72 * (Math.abs(dx) + Math.abs(dz)));
      if (distance <= radius && (j >= 14 || distance > radius - 1.7 || j % 7 === 0)) {
        emit(x + dx, j, z + dz, j >= 14 ? 2 : stone(x + dx, j, z + dz));
      }
    }
    emit(x, j, z, j > 21 ? 3 : 4);
  }
  for (let z = -19; z < 22; z += 9) for (const side of [-1, 1]) for (let y = 0; y < 15; y++) {
    const x = side * (28 - Math.floor((y + 1) * .42));
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) emit(x + dx, y, z + dz, 1);
  }
}

export function nave(put, origin, seed) {
  sanctuary(put, origin, seed, 0, 17);
  return { size: [67, 17, 46], sockets: { foundation: socket(0, -1), crown: socket(17, 1) } };
}

export function crown(put, origin, seed) {
  sanctuary(put, origin, seed, 17, 33);
  return { size: [67, 16, 46], sockets: { nave: socket(0, -1) } };
}

export const cathedralStamps = new Map([['cathedral-foundation', foundation], ['cathedral-nave', nave], ['cathedral-crown', crown]]);
export const cathedralRecipe = [
  { id: 'foundation', part: 'cathedral-foundation' },
  { id: 'nave', part: 'cathedral-nave', attach: { parent: 'foundation', to: 'nave', from: 'foundation' } },
  { id: 'crown', part: 'cathedral-crown', attach: { parent: 'nave', to: 'crown', from: 'nave' } }
];
