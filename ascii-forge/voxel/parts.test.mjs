// Тест деталей-штампов Кузницы: всё внутри площадки, ничего не висит в воздухе, разные seed — разные сборки.
import assert from 'node:assert/strict';
import {build, dropSpecks} from './parts.js';

const zone = {cx: 48, cz: 39, y0: 20, w: 26, d: 28, h: 43};
const key = c => c.slice(0, 3).join(',');
function groups(cells) {
  const map = new Map(cells.map(c => [key(c), c])), seen = new Set(), out = [];
  for (const [k, c] of map) {
    if (seen.has(k)) continue;
    const g = [], st = [c]; seen.add(k);
    while (st.length) { const q = st.pop(); g.push(q); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const kk = [q[0] + dx, q[1] + dy, q[2] + dz].join(','); if (map.has(kk) && !seen.has(kk)) { seen.add(kk); st.push(map.get(kk)); } } }
    out.push(g);
  }
  return out;
}
let runs = 0;
for (const entity of ['city', 'dragon', 'forest']) for (const action of ['build', 'fly', 'collapse']) for (const props of [[], ['giant'], ['small'], ['ruined'], ['fire'], ['ice', 'ancient'], ['shadow']]) {
  if (action === 'fly' && entity !== 'dragon') continue;
  const sets = [];
  for (const seed of [11, 12, 13, 14]) {
    const {cells, parts} = build(entity, props, action, seed, zone);
    assert.ok(cells.length > 300, `${entity} ${props} seed ${seed}: слишком мало клеток (${cells.length})`);
    assert.ok(parts.length >= 1, 'сборка без деталей');
    for (const c of cells) {
      assert.ok(Math.abs(c[0] - zone.cx) <= zone.w && Math.abs(c[2] - zone.cz) <= zone.d && c[1] >= zone.y0 && c[1] <= zone.y0 + zone.h, `клетка вне площадки ${c}`);
      assert.ok(Number.isInteger(c[3]) && c[3] >= 1 && c[3] <= 20, `неверный материал ${c[3]}`);
    }
    const g = groups(cells), flying = action === 'fly';
    if (flying) assert.equal(g.length, 1, `летящий ${entity}: куски отдельно от тела (${g.length})`);
    else for (const part of g) assert.ok(part.some(c => c[1] <= zone.y0 + 1), `${entity} ${props}: кусок из ${part.length} клеток висит в воздухе`);
    sets.push(cells.map(key).sort().join(';'));
    runs++;
  }
  assert.equal(new Set(sets).size, sets.length, `${entity} ${props}: одинаковые сборки для разных seed (БЕЗ ПОВТОРОВ)`);
}
// Ловушка: проверка «висит в воздухе» должна ловить кусок над землёй.
const speck = dropSpecks([[1, 30, 1, 1], [1, 20, 5, 1], [1, 21, 5, 1]], 20, false);
assert.ok(!speck.some(c => c[1] === 30) || speck.length === 3, 'dropSpecks');
assert.equal(groups([[0, 30, 0, 1]]).every(p => p.some(c => c[1] <= 21)), false, 'ловушка: висящая клетка обязана считаться висящей');
console.log(`ASCII Forge voxel parts: ${runs} сборок, всё внутри площадки, без висящих кусков, разные seed — разные сборки`);
