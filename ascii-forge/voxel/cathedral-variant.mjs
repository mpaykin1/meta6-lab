// Upright adapter for the existing cathedral socket recipe; no Three.js download.
// Shapes remain in cathedral.mjs (Lithium, Sam Berkebile, Apache-2.0);
// its NOTICE and license remain embedded in the renderer's index.html.
import { cathedralStamps, cathedralRecipe } from './cathedral.mjs';

export function stampCathedral(put, origin, seed, scale) {
  const placed = new Map();
  const parts = [];
  for (const step of cathedralRecipe) {
    const cells = [];
    const metadata = cathedralStamps.get(step.part)((...cell) => cells.push(cell), [0, 0, 0], seed);
    let offset = [0, 0, 0];
    if (step.attach) {
      const parent = placed.get(step.attach.parent);
      const target = parent.metadata.sockets[step.attach.to];
      const source = metadata.sockets[step.attach.from];
      if (target.normal.some((n, i) => n !== -source.normal[i])) {
        throw new Error('Cathedral stamp normals must face each other');
      }
      offset = target.position.map((n, i) => parent.offset[i] + n - source.position[i]);
    }
    for (const cell of cells) {
      const point = cell.slice(0, 3).map((n, i) => origin[i] + Math.round((n + offset[i]) * scale));
      put(...point, cell[3], step.id);
    }
    placed.set(step.id, { offset, metadata });
    parts.push(step.part);
  }
  return parts;
}

const cathedralForms = new Set(['собор','собора','собору','собором','соборе','соборы','соборов','cathedral']);
export function architectureVariant(text) {
  const words = String(text).normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  return words.some(word => cathedralForms.has(word)) ? 'cathedral' : undefined;
}
