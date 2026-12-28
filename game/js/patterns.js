// patterns.js: a pattern is data plus one emit(). s = {ex, ey, px, py, w, rng}
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const aim = s => Math.atan2(s.py - s.ey, s.px - s.ex);

export function tune(base, rank) {                  // rank 0..1 changes ONLY these three numbers
  return {
    ...base,
    n: Math.max(1, Math.round(base.n * lerp(0.65, 1.35, rank))),
    speed: base.speed * lerp(0.7, 1.3, rank),
    every: Math.max(base.least || 0, base.every * lerp(1.35, 0.75, rank)),
  };
}

export const patterns = {
  ring: {                                           // read the gaps
    base: { n: 16, speed: 110, every: 0.9, count: 6, telegraph: 0.5 },
    emit(p, k, s, b) {
      for (let i = 0; i < p.n; i++) b.spawn(s.ex, s.ey, (i + (k % 2) / 2) / p.n * TAU, p.speed);
    },
  },
  fan: {                                            // aimed: small steps are enough
    base: { n: 5, speed: 150, every: 0.7, count: 7, telegraph: 0.4 },
    emit(p, k, s, b) {
      const a = aim(s);
      for (let i = 0; i < p.n; i++) b.spawn(s.ex, s.ey, a + (i - (p.n - 1) / 2) * 0.22, p.speed);
    },
  },
  spiral: {                                         // move with the rotation
    base: { n: 3, speed: 105, every: 0.11, count: 45, telegraph: 0.6 },
    emit(p, k, s, b) {
      for (let i = 0; i < p.n; i++) b.spawn(s.ex, s.ey, k * 0.19 + i / p.n * TAU, p.speed);
    },
  },
  single: {                                         // one aimed shot: keep moving
    base: { n: 1, speed: 165, every: 1, count: 1, telegraph: 0.35 },
    emit(p, k, s, b) { b.spawn(s.ex, s.ey, aim(s), p.speed); },
  },
  lances: {                                         // three fast lines, aimed once: step aside, then come back
    base: { n: 3, speed: 215, every: 0.075, count: 21, telegraph: 0.65 },
    emit(p, k, s, b) {
      const volley = Math.floor(k / 7);
      if (k % 7 === 0) s.lock = aim(s);
      if (k % 7 > 3) return;                        // a gap between volleys
      for (let i = 0; i < p.n; i++) b.spawn(s.ex, s.ey, s.lock + (i - (p.n - 1) / 2) * (0.3 + volley * 0.05), p.speed);
    },
  },
  rose: {                                           // two spirals that cross: boss finale
    base: { n: 3, speed: 92, every: 0.2, count: 34, telegraph: 0.8 },
    emit(p, k, s, b) {
      for (let i = 0; i < p.n; i++) {
        b.spawn(s.ex, s.ey, k * 0.15 + i / p.n * TAU, p.speed);
        b.spawn(s.ex, s.ey, -k * 0.15 + (i + 0.5) / p.n * TAU, p.speed);
      }
    },
  },
  scatter: {                                        // a cone of mixed speeds: back off, or slip through early
    base: { n: 8, speed: 142, every: 0.95, count: 4, telegraph: 0.65 },
    emit(p, k, s, b) { const a = aim(s); for (let i = 0; i < p.n; i++) b.spawn(s.ex, s.ey, a + (i - (p.n - 1) / 2) * 0.13, p.speed * (0.72 + ((i * 5 + k * 3) % 7) * 0.09)); },
  },
  spores: {                                         // slow and swaying: they close the space, so clear a path early
    base: { n: 7, speed: 62, every: 0.6, count: 6, telegraph: 0.5 },
    emit(p, k, s, b) { for (let i = 0; i < p.n; i++) { const j = b.spawn(s.ex, s.ey, Math.PI / 2 + (i - (p.n - 1) / 2) * 0.4 + (k % 2) * 0.2, p.speed * (1 + (i % 3) * 0.16), 5); if (j >= 0) { b.k[j] = 1; b.a0[j] = i * 1.7 + k; } } },
  },
  sickle: {                                         // boomerangs thrown as far as you are, that come back from behind
    base: { n: 3, speed: 96, every: 1.8, count: 2, telegraph: 0.6 },
    emit(p, k, s, b) {
      const a = aim(s), d = Math.hypot(s.px - s.ex, s.py - s.ey);
      for (let i = 0; i < p.n; i++) { const o = i - (p.n - 1) / 2, j = b.spawn(s.ex, s.ey, a + o * 0.2, p.speed, 5); if (j >= 0) { b.k[j] = 2; b.a0[j] = a + o * 0.2 + (k % 2 ? 0.1 : 0); b.rg[j] = Math.max(300, d + 135 - Math.abs(o) * 30); b.sd[j] = ((i + k) % 2 ? 1 : -1) * 205 / p.speed; } }
    },
  },
  bloom: {                                          // two small rings, one fast, one slow
    base: { n: 10, speed: 100, every: 1.15, count: 4, telegraph: 0.55 },
    emit(p, k, s, b) { for (let i = 0; i < p.n; i++) { b.spawn(s.ex, s.ey, (i + (k % 2) / 2) / p.n * TAU, p.speed); if (i % 2 === 0) b.spawn(s.ex, s.ey, (i + 0.5) / p.n * TAU, p.speed * 0.68); } },
  },
  petals: {                                         // a ring drawn as a five-petal flower that opens as it grows
    base: { n: 26, speed: 86, every: 1.25, count: 5, telegraph: 0.8 },
    emit(p, k, s, b) { for (let i = 0; i < p.n; i++) { const a = i / p.n * TAU; b.spawn(s.ex, s.ey, a + k * 0.31, p.speed * (1 + 0.36 * Math.cos(a * 5))); } },
  },
  verrou: {                                         // two walls lock you in, then two shots down the middle: small steps only
    base: { n: 1, speed: 205, every: 0.075, count: 22, telegraph: 0.6 },
    emit(p, k, s, b) { if (!k) s.lock = aim(s); if (k < 15) for (const q of [-1, 1]) for (let i = 0; i < p.n; i++) b.spawn(s.ex, s.ey, s.lock + q * (0.2 + i * 0.16), p.speed); else if (k === 16 || k === 21) b.spawn(s.ex, s.ey, aim(s), p.speed * 0.9); },
  },
  helice: {                                         // braided strands: pass where they cross
    base: { n: 2, speed: 118, every: 0.11, count: 26, telegraph: 0.55 },
    emit(p, k, s, b) { if (!k) s.lock = aim(s); for (let i = 0; i < p.n; i++) for (const q of [0, Math.PI]) { const j = b.spawn(s.ex, s.ey, s.lock + (i - (p.n - 1) / 2) * 0.62, p.speed); if (j >= 0) { b.k[j] = 3; b.a0[j] = q; } } },
  },
  croix: {                                          // blades of a windmill: turn with them
    base: { n: 4, speed: 66, every: 1.05, count: 5, telegraph: 0.65 },
    emit(p, k, s, b) { for (let i = 0; i < p.n; i++) for (let j = 0; j < 6; j++) b.spawn(s.ex, s.ey, i / p.n * TAU + k * 0.42 + j * 0.075, p.speed * (1 + j * 0.2)); },
  },
  grille: {                                         // rows falling from the sky, and a staircase of gaps to follow
    base: { n: 10, speed: 112, every: 0.72, count: 9, telegraph: 0.7 },
    emit(p, k, s, b) {
      const gap = s.w / p.n; if (!k) { s.dir = s.px > s.w / 2 ? -1 : 1; s.door = Math.max(50, Math.min(s.w - 50, s.px)); } else { s.door += s.dir * 34; if (s.door < 46 || s.door > s.w - 46) { s.dir *= -1; s.door += s.dir * 68; } }
      for (let i = 0; i < p.n; i++) { const x = (i + 0.5) * gap; if (Math.abs(x - s.door) > 42) b.spawn(x, -10, Math.PI / 2, p.speed); }
    },
  },
  rayon: {                                          // a line, then a laser: leave the line, or hide behind a car
    base: { n: 1, speed: 100, every: 1.9, count: 2, telegraph: 0.2 },
    emit(p, k, s, b) { b.beam?.({ src: s.src, a: aim(s), tele: 1.1, dur: 0.45, track: 1 }); },
  },
  machoire: {                                       // two rays close on a corridor shown in advance
    base: { n: 2, speed: 125, every: 0.62, count: 6, telegraph: 0.3 },
    emit(p, k, s, b) {
      if (!k) { const c = Math.atan2(s.py - s.ey - 40, Math.max(95, Math.min(s.w - 95, s.px)) - s.ex); for (const q of [-1, 1]) b.beam?.({ src: s.src, a0: c + q * 1.0, a1: c + q * 0.2, tele: 1.05, dur: 3.9, close: 1.5, w: 12, sway: (s.px > s.w / 2 ? 1 : -1) * 0.2 }); }
      else if (k > 2) b.spawn(s.ex, s.ey + 40, aim(s), p.speed);
    },
  },
  voies: {                                          // the tracks light up, then burn: jump to a dark one
    base: { n: 3, speed: 120, every: 1.5, least: 1.36, count: 4, telegraph: 0.2 },
    emit(p, k, s, b) {
      const all = [30, 90, 150, 210, 270, 330], near = all.reduce((u, v) => Math.abs(v - s.px) < Math.abs(u - s.px) ? v : u), side = [near - 60, near + 60].filter(x => all.includes(x)), calm = side[Math.floor(s.rng() * side.length)], free = all.filter(x => x !== near && x !== calm), out = [near];      // the one under you always burns, one beside it never does
      while (out.length < 4) out.push(free.splice(Math.floor(s.rng() * free.length), 1)[0]);
      for (const x of out) b.beam?.({ src: s.src, a: Math.PI / 2, fx: x, tele: 0.9, dur: 0.42, w: 44 });
    },
  },
  volets: {                                         // a fan of rays, then the same fan half a step aside
    base: { n: 5, speed: 120, every: 1.4, least: 1.28, count: 4, telegraph: 0.2 },
    emit(p, k, s, b) {
      if (!k) s.off = s.rng() < 0.5 ? 0 : 0.5; const g = 0.3; for (let i = -3; i <= 3; i++) b.beam?.({ src: s.src, a: Math.PI / 2 + (i + ((k % 2) / 2 + s.off) % 1) * g, tele: 0.85, dur: 0.4, w: 11 });
      if (k) b.spawn(s.ex, s.ey + 40, aim(s), p.speed);
    },
  },
  tenaille: {                                       // danger only: two arms that bend back toward you
    base: { n: 4, speed: 150, every: 0.85, count: 4, telegraph: 0.6 },
    emit(p, k, s, b) { const a = aim(s); for (const q of [-1, 1]) for (let i = 0; i < p.n; i++) { const j = b.spawn(s.ex, s.ey, a + q * (0.42 + i * 0.17), p.speed); if (j >= 0) { b.k[j] = 4; b.sd[j] = -q * (0.36 + i * 0.15); } } },
  },
  ressac: {                                         // danger only: a ring that stops, thinks, then comes for you
    base: { n: 11, speed: 190, every: 1.7, count: 3, telegraph: 0.6 },
    emit(p, k, s, b) { for (let i = 0; i < p.n; i++) { const j = b.spawn(s.ex, s.ey, (i + (k % 2) / 2) / p.n * TAU, p.speed); if (j >= 0) { b.k[j] = 5; b.rg[j] = p.speed * 0.86; b.sd[j] = i * 0.035; } } },
  },
  rosace: {                                         // danger only: two small spirals, one each way
    base: { n: 2, speed: 100, every: 0.24, count: 20, telegraph: 0.6 },
    emit(p, k, s, b) { for (let i = 0; i < p.n; i++) for (const q of [1, -1]) b.spawn(s.ex, s.ey, q * k * 0.21 + (i + (q < 0 ? 0.5 : 0)) / p.n * TAU, p.speed); },
  },
  fourche: {                                        // danger only: two rays on either side, then one down the middle
    base: { n: 1, speed: 100, every: 1.75, count: 3, telegraph: 0.2 },
    emit(p, k, s, b) { const a = aim(s); for (const q of k % 2 ? [0] : [-0.15, 0.15]) b.beam?.({ src: s.src, a: a + q, tele: 1, dur: 0.45, track: k % 2 }); },
  },
  curtain: {                                        // a wall with one door, never far from the last door
    base: { n: 13, speed: 120, every: 1.5, count: 4, telegraph: 0.7, door: 78, maxShift: 110 },
    emit(p, k, s, b) {
      const last = s.door ?? s.px, half = p.door / 2;
      s.door = Math.max(half, Math.min(s.w - half, last + (s.rng() * 2 - 1) * p.maxShift));
      for (let i = 0; i < p.n; i++) {
        const x = (i + 0.5) / p.n * s.w;
        if (Math.abs(x - s.door) > half) b.spawn(x, -10, Math.PI / 2, p.speed);
      }
    },
  },
};

// what an enemy does once it has a master
export const EVO = { fan: 'tenaille', scatter: 'tenaille', verrou: 'tenaille', ring: 'ressac', bloom: 'ressac', helice: 'ressac', spiral: 'rosace', croix: 'rosace', curtain: 'grille', rayon: 'fourche' };

export class Emitter {
  constructor(pattern, rank) {
    this.pattern = pattern;
    this.p = tune(pattern.base, rank);              // frozen here: rank never changes a live pattern
    this.t = -this.p.telegraph; this.k = 0;         // t < 0: play the warning, fire nothing
  }
  step(dt, s, bullets, safeRadius = 90) {
    this.t += dt;
    while (this.k < this.p.count && this.t >= this.k * this.p.every) {
      const near = Math.hypot(s.px - s.ex, s.py - s.ey) < safeRadius;
      if (!near) this.pattern.emit(this.p, this.k, s, bullets);   // no point-blank shots
      this.k++;
    }
    return this.k >= this.p.count;
  }
}

// Rank also decides how many patterns overlap: this is what separates a novice from an expert.
export const layersFor = rank => 1 + (rank > 0.3) + (rank > 0.6) + (rank > 0.85);
