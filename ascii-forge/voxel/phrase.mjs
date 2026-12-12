import { createParser } from '../parser.js';

// Extend F2's vocabulary only for the new page; preserve the original parser,
// lexicon and previously accepted Forge page byte for byte.
export function createVoxelParser(lexicon) {
  const extended = structuredClone(lexicon);
  extended.entities.cathedral = ['собор', 'собора', 'собору', 'собором', 'соборе', 'соборы', 'соборов', 'cathedral'];
  return createParser(extended);
}
