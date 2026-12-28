// pilot.js: a robot player. It flies the attract-mode demo, and the balance tests use the same one.
import { W, KINDS, rngOf } from './sim.js';
import { STEP } from './bullets.js';
// 'joueur' was tuned until it matched a real report from the first prototype; 'habitue' is a notch better
export const SKILL = {
  joueur: { react: 0.43, speed: 230, noise: 54, think: 0.24, look: 0.38 }, habitue: { react: 0.42, speed: 230, noise: 40, think: 0.22, look: 0.46 },
  bon: { react: 0.32, speed: 280, noise: 18, think: 0.14, look: 0.8 }, expert: { react: 0.18, speed: 380, noise: 3, think: 0.06, look: 1.1 },
};
export class Pilot {
  constructor(sim, skill = 'expert', seed = 1) { this.s = sim; this.K = { ...SKILL[skill] }; this.K.speed = Math.min(this.K.speed, sim.st.speed); this.g = rngOf(seed + 5); this.snaps = []; this.vx = this.vy = this.th = 0; }
  route() { return this.g() < 0.5 ? 1 : 0; }
  pick() { const s = this.s; return s.hp <= 2 && !s.picks ? 'repair' : s.cards[Math.floor(this.g() * s.cards.length)]; }
  step() {
    const { s, K, g } = this, b = s.foe, p = s.p;
    this.snaps.push([b.n, b.x.slice(0, b.n), b.y.slice(0, b.n), b.vx.slice(0, b.n), b.vy.slice(0, b.n), s.enemies.filter(e => e.size !== 0 && !e.ghost).map(e => [e.x, e.y, (e.x - e.px) / STEP, (e.y - e.py) / STEP, e.r])]); if (this.snaps.length > 60) this.snaps.shift();
    this.th -= STEP;
    if (this.th <= 0) {
      this.th = K.think; const [n, X, Y, VX, VY, E] = this.snaps[Math.max(0, this.snaps.length - 1 - Math.round(K.react / STEP))]; let best = -1e9, ax = W / 2, bx = 0, by = 0;
      const rock = e => KINDS[e.kind].cover ? 1 : -1, t = s.enemies.filter(e => e.y > 0 && e.y < p.y - 60).sort((a, c) => rock(a) - rock(c) || Math.abs(a.x - p.x) - Math.abs(c.x - p.x))[0]; if (t) ax = t.x; let ay = s.H * (s.ship === 'kabuto' ? 0.6 : 0.76); const me = s.dragons.find(d => d.me && d.t < s.st.uTime - 0.5);
      if (me) { const u = s.enemies.filter(e => e.y > 0 && !e.ghost).sort((a, c) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y))[0]; if (u) { const q = Math.atan2(u.y - p.y, u.x - p.x); this.vx = Math.cos(q) * K.speed; this.vy = Math.sin(q) * K.speed; p.tx = p.x + this.vx * STEP; p.ty = p.y + this.vy * STEP; return; } }
      const M = s.sup?.st === 'on' && s.sup.k === 'marchand' && s.sup.items.find(o => !o.sold && s.gems >= o.price); if (M) { ax = M.x; ay = M.y; }
      if (s.goal === 'garder') { const u = s.enemies.filter(e => e.y > 0 && e.y < p.y - 30 && !KINDS[e.kind].cover).sort((a, c) => c.y - a.y)[0]; if (u) ax = u.x; }
      else if (s.goal === 'sauver') { const h = s.enemies.find(e => e.hold && e.y > 0 && e.y < p.y), f = s.inn.filter(o => o.st === 'free' && o.y > s.H * 0.4).sort((a, c) => c.y - a.y)[0]; if (h) ax = h.x; else if (f) { ax = f.x; ay = Math.min(s.H - 40, Math.max(s.H * 0.5, f.y)); } }
      for (let a = -1; a < 10; a++) for (const f of a < 0 ? [0] : [0.5, 1]) {
        const cx = a < 0 ? 0 : Math.cos(a / 10 * 6.283) * K.speed * f, cy = a < 0 ? 0 : Math.sin(a / 10 * 6.283) * K.speed * f; let min = 60;
        const chk = (x, y, u, v, r) => { const ox = x + u * K.react - p.x + (g() - 0.5) * K.noise, oy = y + v * K.react - p.y + (g() - 0.5) * K.noise; if (ox * ox + oy * oy > 50000) return; for (let q = 0.05; q <= K.look; q += 0.14) { const d = Math.hypot(ox + (u - cx) * q, oy + (v - cy) * q) - r - 3; if (d < min) min = d; } };
        for (let i = 0; i < n; i++) chk(X[i], Y[i], VX[i], VY[i], 4); for (const e of E) chk(...e);
        const ex = p.x + cx * 0.5, ey = p.y + cy * 0.5; let sc = Math.min(min, 24) * 10 - (Math.abs(ex - ax) * 0.35 + Math.abs(ey - ay) * (s.goal === 'sauver' || M ? 0.4 : 0.15)) - Math.hypot(cx - this.vx, cy - this.vy) * 0.03;
        for (const e of s.enemies) if ((e.kind === 'comet' || e.kind === 'chute' || (e.kind === 'kasa' && !e.open) || (e.kind === 'twin' && e.alt)) && (e.tele || e.vy > 0) && e.y < p.y && Math.abs(ex - e.x) < (e.kind === 'kasa' ? 42 : 34)) sc -= 120;      // the dive is announced: a person steps aside
        for (const e of s.enemies) if (e.kind === 'rodeur' && !e.leg && (e.act > K.react) && e.y > p.y - 40 && Math.abs(ex - e.x) < 40) sc -= 220 - Math.abs(ex - e.x) + ((ex - e.x) * (p.x - e.x || 1) < 0 ? 60 : 0);
        for (const e of s.mini || []) if (e.jump && !e.dead && Math.hypot(ex - e.x1, ey - e.y1) < 62) sc -= 260 - Math.hypot(ex - e.x1, ey - e.y1);
        const K2 = s.mini?.[0]; if (K2?.kind === 'kasa' && !K2.dead && !K2.open && (K2.tele || K2.vy > 0) && (ex - K2.x) * (p.x - K2.x || 1) < 0) sc -= 90;      // pick a side and stick to it
        for (const e of s.beams) {                              // the line is drawn on screen: leave it, and never cross a live ray
          if (e.t < K.react - e.tele) continue; const jaw = e.a1 !== undefined, side = (x, y, a) => (y - e.y) * Math.cos(a) - (x - e.x) * Math.sin(a), now = side(p.x, p.y, e.a), then = side(ex, ey, e.a);
          if (Math.abs(then) < (jaw ? 32 : Math.max(28, e.w / 2 + 12))) sc -= 190; if (e.t > -0.3 && now * then < 0) sc -= 260;
          if (jaw) { const m = s.beams.filter(o => o.a1 !== undefined), mid = m.reduce((z, o) => z + (o.t > o.close ? o.a : o.a1), 0) / m.length; sc -= Math.abs(side(ex, ey, mid)) * 1.6; }
        }
        if (s.boss?.rush && s.boss.rush.t > K.react && s.boss.y < p.y + 380 && Math.abs(ex - s.boss.rush.x) < 68) sc -= 260 - Math.abs(ex - s.boss.rush.x);
        if (ex < 12 || ex > W - 12 || ey < s.H * (M ? 0.28 : 0.45) || ey > s.H - 20) sc -= 200; if (sc > best) { best = sc; bx = cx; by = cy; }
      }
      this.vx = bx; this.vy = by;
      if (s.charge >= 1) { let c = 0; for (let i = 0; i < b.n; i++) if (Math.hypot(b.x[i] - p.x, b.y[i] - p.y) < 130) c++; if (c > 7 || s.enemies.filter(e => !KINDS[e.kind].small && !KINDS[e.kind].cover).length > 1 || (s.hp <= 2 && c > 2)) s.ulti(); }
    }
    p.tx = p.x + this.vx * STEP; p.ty = p.y + this.vy * STEP;
  }
}
