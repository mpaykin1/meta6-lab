// УМНЫЕ КНОПКИ — готовый код для любой игры. Без библиотек. Правило: ../02-igrovye-mekhaniki/UMNYE_KNOPKI.md

// 1. Умная кнопка: один смысл, значок и действие зависят от ситуации. Берётся первая подходящая строка.
//    const trick = [
//      { when: g => g.hero.flying, icon: 'cut',  hold: 0.5, run: g => g.cutWing() },
//      { when: g => g.hero.riding, icon: 'jump', run: g => g.jumpOff() },
//      { when: () => true,         icon: 'roll', run: g => g.roll() },
//    ];
export function pickAction(slots, game) {
  return slots.find(slot => slot.when(game)) || null; // null: кнопку спрятать
}

// 2. Опасное действие срабатывает только после удержания. progress() рисуется кольцом вокруг кнопки.
//    Смена ситуации сбрасывает удержание: палец, державший «прыжок», не отцепит крыло.
export class HoldGuard {
  constructor() { this.reset(); }
  reset() { this.slot = null; this.time = 0; this.fired = false; }
  press(slot) { this.slot = slot; this.time = 0; this.fired = false; }
  release() { if (this.slot && this.slot.hold) this.reset(); } // быстрый тап обычного действия не теряется
  progress() { return this.slot && this.slot.hold ? Math.min(1, this.time / this.slot.hold) : 0; }
  update(dt, currentSlot, game) {
    if (!this.slot || this.fired) return false;
    if (this.slot !== currentSlot) { this.reset(); return false; }
    this.time += dt;
    if (this.time < (this.slot.hold || 0)) return false;
    this.fired = true;
    this.slot.run(game);
    return true;
  }
}

// 3. Касание с захватом: палец, съехавший на соседнюю кнопку, её не нажимает.
export function bindPress(element, { down, move, up }) {
  let id = null;
  element.style.touchAction = 'none';
  element.addEventListener('pointerdown', event => {
    event.preventDefault();
    if (id !== null) return;
    id = event.pointerId;
    element.setPointerCapture(id);
    if (down) down(event);
  });
  element.addEventListener('pointermove', event => { if (event.pointerId === id && move) move(event); });
  const finish = ok => event => {
    if (event.pointerId !== id) return;
    id = null;
    if (up) up(event, ok); // ok = false: касание отменил телефон, выстрел не засчитывать
  };
  element.addEventListener('pointerup', finish(true));
  element.addEventListener('pointercancel', finish(false));
  element.addEventListener('lostpointercapture', finish(false));
}

// 4. Джойстик под пальцем. Палец ушёл далеко — центр тянется за ним.
export function moveStick(stick, x, y, radius = 46) {
  let dx = x - stick.cx, dy = y - stick.cy, length = Math.hypot(dx, dy);
  const limit = radius * 1.35;
  if (length > limit) {
    stick.cx += dx * (1 - limit / length);
    stick.cy += dy * (1 - limit / length);
    dx = x - stick.cx; dy = y - stick.cy; length = limit;
  }
  const power = length < radius * 0.15 ? 0 : Math.min(1, length / radius);
  stick.x = power ? dx / length * power : 0;
  stick.y = power ? dy / length * power : 0;
  return stick;
}

// 5. «Движется туда, куда тянешь»: машина, лошадь, лодка, дракон, корабль — всё, у чего есть нос.
//    heading — куда смотрит нос (радианы), stick — {x, y} джойстика на экране.
export function steerTo(heading, stick) {
  const power = Math.hypot(stick.x, stick.y);
  if (power < 0.12) return { turn: 0, power: 0, sharp: false, brake: true }; // отпустил — тормозим
  const diff = angleDiff(heading, Math.atan2(stick.y, stick.x));
  return {
    turn: Math.max(-1, Math.min(1, diff * 2.8)),
    power,
    sharp: Math.abs(diff) > 0.85, // резкий поворот: занос, вираж, брызги — без отдельной кнопки
    brake: false,
  };
}
export function angleDiff(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

// 6. Автоприцел: сначала тот, кто нападает. Мирных сам не выбирает, только если герой смотрит прямо на них.
export function chooseTarget(hero, list, range = 600) {
  let best = null, bestScore = Infinity;
  for (const unit of list) {
    const distance = Math.hypot(unit.x - hero.x, unit.y - hero.y);
    if (unit.dead || distance > range) continue;
    const angle = Math.abs(angleDiff(hero.facing, Math.atan2(unit.y - hero.y, unit.x - hero.x)));
    if (!unit.hostile && angle > 0.4) continue;
    const score = distance + (unit.hostile ? 0 : 10000);
    if (score < bestScore) { best = unit; bestScore = score; }
  }
  return best;
}

// 7. Кнопка атаки: тап и удержание бьют сами, протяжка целится. Медленное мощное (заклинание, граната,
//    заряженная стрела) при протяжке летит, когда палец отпущен.
export class AttackButton {
  constructor() { this.held = false; this.drag = null; this.time = 0; this.queue = null; }
  down(x, y) { this.held = true; this.startX = x; this.startY = y; this.drag = null; this.time = 0; this.queue = null; }
  move(x, y) {
    const dx = x - this.startX, dy = y - this.startY;
    if (Math.hypot(dx, dy) > 16) this.drag = Math.atan2(dy, dx);
  }
  up(ok = true) {
    if (ok && (this.drag !== null || this.time < 0.16)) this.queue = { angle: this.drag };
    this.held = false; this.drag = null;
  }
  // Возвращает null (не бить) или { angle }: число — ручной прицел, null — автоприцел.
  update(dt, slow) {
    const queued = this.queue;
    this.queue = null;
    if (!this.held) return queued && (slow || this.time === 0) ? queued : null;
    this.time += dt;
    if (slow && (this.drag !== null || this.time < 0.16)) return null;
    return { angle: this.drag };
  }
}
