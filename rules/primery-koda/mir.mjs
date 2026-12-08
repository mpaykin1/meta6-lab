// Маленький мир на клетках для примера и бота. В своей игре вместо него — твой мир с теми же функциями:
// hero, input, freePlace(), field(), walk(), alarm(), step().
import { random } from './syuzhet.mjs';

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export class Mir {
  constructor(seed = 1, width = 32, height = 24) {
    this.width = width; this.height = height;
    this.hero = { x: 1.5, y: 1.5 };
    this.input = { x: 0, y: 0, hit: false };
    this.alarms = 0; this.speedFactor = 1;
    const rnd = random(seed);
    this.wall = Array.from({ length: width * height }, (_, i) => {
      const x = i % width, y = Math.floor(i / width);
      return x === 0 || y === 0 || x === width - 1 || y === height - 1 || (x + y > 4 && rnd() < 0.2);
    });
    const reach = this.field(this.hero); // всё, куда нельзя дойти, закрываем: цель там не появится
    this.wall = this.wall.map((wall, i) => wall || reach[i] < 0);
  }
  solid(x, y) { return this.wall[Math.floor(y) * this.width + Math.floor(x)] !== false; }
  freePlace(rnd) {
    const x = Math.floor(rnd() * this.width) + 0.5, y = Math.floor(rnd() * this.height) + 0.5;
    return this.solid(x, y) ? null : { x, y };
  }
  // Карта расстояний до цели: по ней идут и персонажи, и бот. Никто не упирается в стену.
  field(goal) {
    const steps = new Array(this.width * this.height).fill(-1);
    const queue = [Math.floor(goal.y) * this.width + Math.floor(goal.x)];
    steps[queue[0]] = 0;
    for (const cell of queue) {
      for (const [dx, dy] of SIDES) {
        const next = cell + dx + dy * this.width;
        if (steps[next] === -1 && !this.wall[next]) { steps[next] = steps[cell] + 1; queue.push(next); }
      }
    }
    return steps;
  }
  nextCell(unit, steps) {
    const cell = Math.floor(unit.y) * this.width + Math.floor(unit.x);
    if (steps[cell] <= 0) return null;
    const [dx, dy] = SIDES.find(([a, b]) => steps[cell + a + b * this.width] === steps[cell] - 1);
    return { x: Math.floor(unit.x) + dx + 0.5, y: Math.floor(unit.y) + dy + 0.5 };
  }
  walk(unit, steps, speed, dt) { // true — дошёл
    const next = this.nextCell(unit, steps);
    if (!next) return true;
    const dx = next.x - unit.x, dy = next.y - unit.y, length = Math.hypot(dx, dy) || 1;
    unit.x += dx / length * speed * dt; unit.y += dy / length * speed * dt;
    return false;
  }
  alarm() { this.alarms++; }
  step(dt) {
    const speed = 5 * this.speedFactor * dt, hero = this.hero, r = 0.3;
    const free = (x, y) => [[-r, -r], [r, -r], [-r, r], [r, r]].every(([a, b]) => !this.solid(x + a, y + b));
    const x = hero.x + this.input.x * speed, y = hero.y + this.input.y * speed;
    if (free(x, hero.y)) hero.x = x;
    if (free(hero.x, y)) hero.y = y;
  }
}
