// node test.mjs — все движения и поверхности используются, нагрузка в пределах телефона, шейдеры на месте.
import assert from 'node:assert/strict';
import { MOTION, LOOK, groundHeight } from './dvizhok.mjs';
import { WORLDS } from './sceny.mjs';

const motions = new Set(), looks = new Set();
for (const [name, make] of Object.entries(WORLDS)) {
  const scene = make(); let triangles = 0, phone = 0;
  for (const g of scene.groups) {
    assert.ok(g.motion !== undefined, `${name}: нет движения ${g.name}`);
    assert.ok(g.look !== undefined, `${name}: нет поверхности ${g.lookName}`);
    assert.ok(g.mesh.length % 12 === 0 && g.mesh.every(Number.isFinite), `${name}/${g.name}: сломана форма`);
    assert.ok(g.items.length > 0 && g.items.length % 8 === 0 && g.items.every(Number.isFinite), `${name}/${g.name}: экземпляры`);
    motions.add(g.name); looks.add(g.lookName);
    const n = g.items.length / 8, t = g.mesh.length / 12 * (g.shadow ? 2 : 1); // тень — вторая отрисовка той же формы
    triangles += n * t; phone += (n > 200 ? Math.ceil(n * 0.5) : n) * t;
  }
  if (scene.town) { // город: каждый кусок строится, числа целы, соседние куски и дома не повторяются
    const seen = new Set(), start = Date.now(); let near = 0, far = 0;
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const close = Math.max(Math.abs(i), Math.abs(j)) < 2, c = scene.build(i, j, close), f = new Float32Array(c.data.buffer); for (let k = 0; k < c.count * 10; k += 10) assert.ok(Number.isFinite(f[k] + f[k + 1] + f[k + 2] + f[k + 3] + f[k + 4]), `${name}: сломана вершина`); close ? near += c.count / 3 : far += c.count / 3; seen.add(c.count + ':' + f[0] + ':' + c.top); assert.deepEqual(scene.build(i, j, close).count, c.count); }
    assert.equal(seen.size, 81); console.log(`   здания: рядом ${Math.round(near / 1000)} тыс., вдали ${Math.round(far / 1000)} тыс. треугольников (видна примерно треть), постройка ${Date.now() - start >> 1} мс`);
    assert.ok(near + far < 620000, `${name}: слишком много зданий`);
  }
  const things = scene.groups.reduce((a, g) => a + g.items.length / 8, 0);
  console.log(`${name.padEnd(7)} вызовов ${scene.groups.length + 1}, экземпляров ${Math.round(things)}, треугольников ${Math.round(triangles / 1000)} тыс., на телефоне ${Math.round(phone / 1000)} тыс.`);
  assert.ok(scene.groups.length < 60, 'много вызовов отрисовки'); assert.ok(phone <= 180000, `${name}: тяжело для телефона`);
  assert.ok(Number.isFinite(groundHeight(scene, 5, 5)));
}
assert.deepEqual(Object.keys(MOTION).filter(m => !motions.has(m) && !['walker', 'spark'].includes(m)), [], 'движения без дела');
assert.deepEqual(Object.keys(LOOK).filter(l => !looks.has(l) && l !== 'blend'), [], 'поверхности без дела');
console.log(`Движений ${motions.size}, поверхностей ${looks.size}. ВСЁ ИСПОЛЬЗУЕТСЯ`);
