// Пример из Mayhem City (09.12.2026). Слой-обёртка поверх рабочего кода игры: использует её функции (update, explode, fireWeapon, Ped, Car, Sfx…).
// В другой игре заменить эти имена на свои; логика и числа — универсальные. Правила: rules/05-proizvoditelnost-i-razvitie/OPTIMIZACIYA_KAZHDYY_VITOK.md
// ===== Layer 8b (09.12.2026): cheaper frames — what the player can't see is thought about less often =====
{
  // far-away traffic decides its steering 10 times a second instead of every step (chases stay full speed)
  const ai8 = aiDrive; aiDrive = (car, dt) => {
    if (car.driver === 'cop' || (car.ai && (car.ai.mode === 'chase' || car.ai.gang)) || inView(car.x, car.y, 700)) { car.aiAcc = 0; return ai8(car, dt); }
    car.aiAcc = (car.aiAcc || 0) + dt;
    if (car.aiInp && car.aiAcc < 0.1) return car.aiInp;
    const a = car.aiAcc; car.aiAcc = 0; return (car.aiInp = ai8(car, a));
  };
  // far-away ordinary passers-by think 10 times a second
  const pu8 = Ped.prototype.update; Ped.prototype.update = function (dt) {
    if (this.type !== 'civ' || this.npc || this.keep || this.burnT > 0 || this.state === 'flee' || inView(this.x, this.y, 600)) { if (this.puAcc) { dt += this.puAcc; this.puAcc = 0; } return pu8.call(this, dt); }
    this.puAcc = (this.puAcc || 0) + dt; if (this.puAcc < 0.1) return;
    const a = Math.min(0.25, this.puAcc); this.puAcc = 0; return pu8.call(this, a);
  };
}

