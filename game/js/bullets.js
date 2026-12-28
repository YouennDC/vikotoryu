// bullets.js: pure logic, no engine import, so bots can run it in Node
export const STEP = 1 / 120;                       // one step per frame on a 120 Hz screen

export function makeClock(step = STEP) {            // same game speed at 60, 120 and 144 Hz
  let acc = 0;
  return (deltaMs, tick) => {
    acc += Math.min(deltaMs, 100) / 1000;           // after a freeze, slow down instead of jumping
    while (acc >= step - 1e-9) { tick(step); acc -= step; }
    return Math.max(0, acc / step);                 // alpha: draw at px + (x - px) * alpha
  };
}

export class Bullets {
  constructor(max = 1500, extra = []) {
    this.max = max; this.n = 0;
    this.keys = ['x', 'y', 'px', 'py', 'vx', 'vy', 'r', ...extra];
    for (const k of this.keys) this[k] = new Float32Array(max);
  }
  spawn(x, y, angle, speed, r = 4) {
    if (this.n >= this.max) return -1;              // full: skip the shot, never allocate mid-fight
    const i = this.n++;
    this.x[i] = this.px[i] = x; this.y[i] = this.py[i] = y;
    this.vx[i] = Math.cos(angle) * speed; this.vy[i] = Math.sin(angle) * speed; this.r[i] = r;
    for (let q = 7; q < this.keys.length; q++) this[this.keys[q]][i] = 0;          // slots are reused: forget the last shot
    if (this.c) this.c[i] = this.ink || 0;
    return i;
  }
  remove(i) {                                       // swap with the last: no holes, no splice
    const j = --this.n;
    if (i !== j) for (const k of this.keys) this[k][i] = this[k][j];
  }
  step(dt, w, h, margin = 30) {
    for (let i = this.n - 1; i >= 0; i--) {
      this.px[i] = this.x[i]; this.py[i] = this.y[i];
      this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt;
      const x = this.x[i], y = this.y[i];
      if (x < -margin || x > w + margin || y < -margin || y > h + margin) this.remove(i);
    }
  }
  // Swept test: a fast finger drag or bullet cannot tunnel through between two steps.
  hit(px0, py0, px1, py1, pr) {
    for (let i = 0; i < this.n; i++) {
      const ax = this.px[i] - px0, ay = this.py[i] - py0;
      const dx = this.x[i] - px1 - ax, dy = this.y[i] - py1 - ay;
      const len = dx * dx + dy * dy;
      const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
      const cx = ax + dx * t, cy = ay + dy * t, rr = this.r[i] + pr;
      if (cx * cx + cy * cy < rr * rr) return i;
    }
    return -1;
  }
}
