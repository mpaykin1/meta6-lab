export const SPEED = 3;
export const jump = p => { p.vy = -SPEED; };
export const swim = p => { p.vx += 1; };
export const scenes = ['Берег'];
