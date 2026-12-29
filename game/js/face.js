// face.js: ship against ship. Each phone runs its own half: it moves its own pilot, replays the other one from what the link says, and only judges the hits on its own hull.
// So whatever hits you was on your screen, however slow the network. Side shots are the same for both, turned round.
import { Sim, rngOf } from './sim.js';
const W = 360, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// one gun per ship. n shots, gap (side by side) or fan (spread), every (seconds), v (speed), r (size), and a trick: mirror, wave, turn, split
export const GUNS = {
  hayabusa: { n: 2, gap: 18, every: 0.58, v: 285, text: 'Deux tirs droits et rapides.' },
  genbu: { n: 3, fan: 0.2, every: 0.95, v: 205, r: 5.5, text: 'Trois gros tirs lents.' },
  tsubame: { n: 1, every: 0.49, v: 345, text: 'Des tirs très rapides, un par un.' },
  kage: { n: 1, mirror: 1, every: 0.77, v: 260, text: 'Son reflet tire aussi : deux angles à surveiller.' },
  kabuto: { n: 5, fan: 0.17, every: 1.05, v: 270, text: 'Une gerbe de cinq tirs.' },
  hebi: { n: 2, wave: 1, every: 0.35, v: 230, text: 'Deux tirs qui ondulent et se croisent.' },
  kumo: { n: 2, fan: 0.8, turn: 0.55, every: 0.7, v: 215, text: 'Deux tirs écartés qui reviennent sur la cible.' },
  kitsune: { n: 3, gap: 46, every: 1.1, v: 240, text: 'Trois tirs espacés : le passage est entre eux.' },
  karasu: { n: 1, turn: 0.6, every: 0.32, v: 235, text: 'Un tir qui te cherche.' },
  kuma: { n: 1, r: 7, split: 0.8, every: 1.1, v: 215, text: 'Un obus qui éclate en cinq.' },
  hoshi: { n: 5, fan: 0.24, every: 0.86, v: 240, text: 'Un éventail de cinq étoiles.' },
};
export const REACH = 0.5, WAVE = 105, BEAT = 5.5;      // how far a gun turns by itself towards the other pilot (radians), and how the waves swing
export const HULLS = [3, 5, 7], NEED = 6;             // chosen by each pilot; first to six rounds, so eleven at most
// whoever loses a round takes one of these, and keeps it to the end: the names are the game's own, the effects are made for two pilots
export const PERKS = [
  { id: 'canon', name: 'Canon multiple', max: 2, icon: 'canon', text: 'Un tir de plus à chaque salve.' },
  { id: 'cadence', name: 'Cadence', max: 3, icon: 'cadence', text: 'Tu tires 18 % plus vite.' },
  { id: 'power', name: 'Puissance', max: 2, icon: 'power', text: 'Tes tirs sont plus gros.' },
  { id: 'missiles', name: 'Missiles', max: 2, icon: 'missile', text: 'Un missile part régulièrement et cherche l’autre pilote.' },
  { id: 'orbs', name: 'Orbes gardiennes', max: 2, icon: 'orb', text: 'Une orbe tourne autour de toi et arrête des tirs.' },
  { id: 'graze', name: 'Frôleur', max: 1, icon: 'graze', text: 'Frôler les tirs charge deux fois plus le dragon.' },
  { id: 'hull', name: 'Coque renforcée', max: 2, icon: 'hull', text: 'Un point de coque en plus à chaque manche.' },
  { id: 'phase', name: 'Bouclier de phase', max: 2, icon: 'phase', text: 'Absorbe un coup, puis se recharge.' },
  { id: 'rage', name: 'Dos au mur', max: 1, icon: 'rage', text: 'Tu tires bien plus vite à deux points de coque ou moins.' },
  { id: 'rHaste', name: 'Dragon impatient', max: 1, icon: 'haste', text: 'Ton dragon commence chaque manche presque prêt.' },
  { id: 'uGain', name: 'Appétit', max: 2, ulti: true, text: 'Ton dragon se charge 25 % plus vite.' },
  { id: 'uBody', name: 'Grand dragon', max: 1, ulti: true, text: 'Ton dragon enlève un point de coque de plus.' },
  { id: 'uTwin', name: 'Dragon jumeau', max: 1, ulti: true, text: 'Un second dragon suit le premier.' },
  { id: 'uStasis', name: 'Temps figé', max: 1, ulti: true, text: 'Libérer ton dragon ralentit les tirs chez toi.' },
  { id: 'uHeal', name: 'Sang du dragon', max: 1, ulti: true, text: 'Ton premier dragon de chaque manche répare un point.' },
];
export const PERK = Object.fromEntries(PERKS.map(c => [c.id, c]));
const MIS = { n: 1, r: 5, turn: 1.15, v: 165 }, pack = up => PERKS.map(c => up[c.id] || 0).join(''), unpack = s => Object.fromEntries(PERKS.map((c, i) => [c.id, clamp(+String(s)[i] || 0, 0, c.max)]));
const tuned = (g, up, hp) => ({ ...g, n: g.n + (up.canon || 0), gap: g.gap || (g.fan || !up.canon ? 0 : 20), r: (g.r || 4) + 1.4 * (up.power || 0), every: g.every * (1 + (up.canon || 0) / g.n) / (1 + 0.75 * (up.canon || 0)) * 0.85 ** (up.cadence || 0) * (up.rage && hp <= 2 ? 0.6 : 1) });
export class Face extends Sim {
  constructor({ ship, foe, seed, H, hull = 5, world = 0, need = NEED, perks = true }) {
    super({ ship, seed, H, world, level: 'normal', adaptive: false, rank: 0.3 }); this.face = true; this.state = 'room'; this.cards = null; this.picks = 0; this.waves = []; this.sup = null; this.up = {}; this.enemies = []; this.armor = false; this.room = world * 7 + 1;
    this.st = { ...this.st, phaseCd: 0, orbs: 0, uStock: 1, hitR: 3.4, speed: 780 };      // same size of target for all: only the guns differ
    this.hull0 = hull; this.maxHp = hull; this.need = need; this.perks = perks; this.picked = 0; this.gun = GUNS[ship]; this.won = this.lost = 0; this.wyrms = []; this.warns = [];
    this.rival = { ship: foe, gun: GUNS[foe], x: W / 2, y: H * 0.2, px: W / 2, py: H * 0.2, tx: W / 2, ty: H * 0.2, hp: 5, mx: 5, up: {}, pk: 0, l: 0, fire: 0, mis: 3, sent: 0, hit: 0 }; this.ev.length = 0; this.round();
  }
  get top() { return this.H * 0.56; }
  sweep(x, y, r) { const b = this.foe; for (let i = b.n - 1; i >= 0; i--) if (r === undefined ? b.y[i] > this.H / 2 : (b.x[i] - x) ** 2 + (b.y[i] - y) ** 2 < r * r) { this.emit('pop', { x: b.x[i], y: b.y[i] }); b.remove(i); } }
  round() {
    const u = this.up; this.maxHp = this.hull0 + (u.hull || 0); Object.assign(this.st, { orbs: u.orbs || 0, phaseCd: [0, 18, 11][u.phase || 0] }); this.p.phase = 0; this.p.orbCd = [0, 0]; this.healed = false; this.stasis = 0; this.p.mis = this.rival.mis = 2.5;
    this.rd = this.won + this.lost; this.hp = this.maxHp; this.phase = 'ready'; this.phT = this.roundT = 0; this.foe.n = this.shots.n = 0; this.wyrms = []; this.warns = []; this.charge = u.rHaste ? 0.75 : 0.25; this.eg = rngOf(this.seed + this.rd * 7919); this.envT = 3; this.rival.hp = this.rival.mx; this.rival.fire = this.p.fire = 0.3; this.p.inv = 0; this.emit('round', { n: this.rd + 1 });
  }
  end(win) { this.phase = 'end'; this.phT = 0; this.warns = []; this.foe.n = 0; this.emit('roundEnd', { win }); }
  offer() { const l = PERKS.filter(c => (this.up[c.id] || 0) < c.max), out = []; while (out.length < 3 && l.length) out.push(l.splice(Math.floor(this.rng() * l.length), 1)[0].id); this.cards = out; this.phase = 'pick'; this.phT = 0; this.emit('pick'); }
  take(id) { if (this.phase !== 'pick' || !this.cards.includes(id)) return false; this.up[id] = (this.up[id] || 0) + 1; this.picked++; this.cards = null; this.phase = 'wait'; this.phT = 0; return true; }
  volley(pool, g, x, y, up, own, tag) {                // guns lean towards the other pilot by themselves: being roughly in front is enough
    const T = up ? this.rival : this.p, S = [[x, 1]]; if (g.mirror) S.push([W - x, -1]); const odd = g.n % 2 || g.turn || g.wave ? 0 : up ? (this.sw = -(this.sw || 1)) / 2 : (this.swF = -(this.swF || 1)) / 2;      // an even volley would pass on both sides of its target: slide it, left then right
    for (const [X, sd] of S) for (let i = 0; i < g.n; i++) { const lean = clamp(Math.atan2(T.x - X, Math.abs(T.y - y)), -REACH, REACH), a = up ? -PI / 2 + lean : PI / 2 - lean; const q = i - (g.n - 1) / 2 + odd, k = pool.spawn(X + (g.gap || 0) * q, y, a + (g.fan || 0) * q, g.v, g.r || 4); if (k < 0) return; if (own) { pool.life[k] = 0; pool.w[k] = tag || sd * (this.flip = -(this.flip || 1)); } else { pool.c[k] = 2; pool.sd[k] = tag || (this.flipF = -(this.flipF || 1)); pool.age[k] = 0; } if (g.wave) pool.vx[k] += WAVE * (own ? pool.w : pool.sd)[k]; }
  }
  bend(pool, gun, tx, ty, up, own, dt) {               // the tricks, on every shot of one side
    const age = own ? pool.life : pool.age, sd = own ? pool.w : pool.sd;
    for (let i = pool.n - 1; i >= 0; i--) {
      if (!own && pool.c[i] !== 2) continue; const t = age[i] += dt; if (t > 90) continue; const g = sd[i] === 9 ? MIS : gun;
      if (g.wave) pool.vx[i] += WAVE * sd[i] * (Math.cos(t * BEAT) - Math.cos((t - dt) * BEAT));
      if (g.turn && (up ? pool.y[i] > ty + 40 : pool.y[i] < ty - 40)) { const a = Math.atan2(pool.vy[i], pool.vx[i]); let d = Math.atan2(ty - pool.y[i], tx - pool.x[i]) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); const b = a + clamp(d, -g.turn * dt, g.turn * dt); pool.vx[i] = Math.cos(b) * g.v; pool.vy[i] = Math.sin(b) * g.v; }
      if (g.split && t > g.split) { const x = pool.x[i], y = pool.y[i], A = Math.atan2(pool.vy[i], pool.vx[i]); pool.remove(i); for (let q = -2; q <= 2; q++) { const k = pool.spawn(x, y, A + q * 0.24, 235, 4); if (k < 0) break; age[k] = 100; if (!own) pool.c[k] = 2; } this.emit('blast', { x, y }); }
    }
  }
  side(y, s, v, a = 0) {                             // from the left (1) or the right (-1); its twin crosses the other half
    const x = s > 0 ? -8 : W + 8, q = s > 0 ? a : PI - a; for (const [X, Y, A] of [[x, y, q], [W - x, this.H - y, q + PI]]) { const k = this.foe.spawn(X, Y, A, v, 4); if (k >= 0) this.foe.c[k] = 3; }
  }
  sides(dt) {
    const g = this.eg, late = Math.min(1, this.roundT / 45), lo = this.top + 6, hi = this.H - 26, v = 115 + 65 * late;
    if ((this.envT -= dt) <= 0) {
      this.envT = 4.4 - 1.6 * late; const k = Math.floor(g() * 4), s = g() < 0.5 ? 1 : -1, add = (y, d, w = 0, a = 0, V = v) => this.warns.push({ y, s: d, t: 0.8 + w, a, v: V });
      if (k === 0) { const n = Math.floor((hi - lo) / 30), gap = Math.floor(g() * (n - 3)); for (let i = 0; i <= n; i++) if (i < gap || i > gap + 3) add(lo + i * (hi - lo) / n, s); }
      else if (k === 1) { const n = Math.floor((hi - lo) / 84); for (let i = 0; i <= n; i++) add(lo + (i + g() * 0.3) * (hi - lo) / (n + 0.4), i % 2 ? s : -s, 0, 0, v * 1.15); }
      else if (k === 2) for (const d of [s, -s]) { const y = lo + g() * (hi - lo); for (let i = 0; i < 4 + 2 * late; i++) add(y, d, i * 0.17, 0, v * 1.2); }
      else for (let i = 0; i < 3 + 2 * late; i++) add(lo + 4, i % 2 ? s : -s, i * 0.12, 0.12 + i * 0.13);
    }
    for (const w of this.warns) if ((w.t -= dt) <= 0) this.side(w.y, w.s, w.v, w.a); this.warns = this.warns.filter(w => w.t > 0);
  }
  ulti() {                                           // sweeps your half clean, and goes for the other pilot
    if (this.phase !== 'fight' || this.charge < 1) return false; this.charge = 0; this.ultis++; this.p.inv = Math.max(this.p.inv, 1); if (this.up.uStasis) this.stasis = 2.2; if (this.up.uHeal && !this.healed) { this.healed = true; this.hp = Math.min(this.maxHp, this.hp + 1); } this.sweep(); this.wyrms.push({ x: this.p.x, y: this.p.y - 20, a: -PI / 2, t: 0, mine: 1, kind: this.st.kind, trail: [] }); if (this.up.uTwin) this.wyrms.push({ x: this.p.x, y: this.p.y, a: -PI / 2, t: -0.5, mine: 1, kind: this.st.kind, trail: [] }); this.emit('ulti', { x: this.p.x, y: this.p.y }); return true;
  }
  wyrm(dt) {
    const p = this.p; for (const d of this.wyrms) {
      d.t += dt; if (d.t < 0) continue; const v = d.mine ? 520 : 330, T = d.mine ? { x: this.rival.x, y: this.rival.y } : p, on = d.mine ? d.y > T.y + 30 : d.y < T.y - 30;
      if (on) { let q = Math.atan2(T.y - d.y, T.x - d.x) - d.a; q = Math.atan2(Math.sin(q), Math.cos(q)); d.a += clamp(q, -1.15 * dt, 1.15 * dt); } d.x += Math.cos(d.a) * v * dt; d.y += Math.sin(d.a) * v * dt; d.trail.unshift({ x: d.x, y: d.y, a: d.a }); d.gap = 9 / (v * dt); const keep = Math.ceil(16 * d.gap) + 2; if (d.trail.length > keep) d.trail.length = keep;
      if (!d.mine && this.phase === 'fight' && p.inv <= 0) for (let i = 0; i < Math.min(d.trail.length, 10 * d.gap); i += 4) if (Math.hypot(d.trail[i].x - p.x, d.trail[i].y - p.y) < 19) { this.wound(this.rival.up.uBody ? 3 : 2, 'dragon'); break; }
    }
    this.wyrms = this.wyrms.filter(d => d.t < 3.2);
  }
  wound(n, by) {
    const p = this.p; if (this.st.phaseCd && p.phase <= 0) { p.phase = this.st.phaseCd; p.inv = 1; this.emit('phaseHit'); return; }
    this.hp = Math.max(0, this.hp - n); p.inv = 1.25; this.hits.push([Math.round(this.t), this.rd + 1, by]); this.sweep(p.x, p.y, 70); this.emit('hurt', { x: p.x, y: p.y }); if (!this.hp) { this.lost++; this.emit('downed', { x: p.x, y: p.y }); this.end(false); }
  }
  hear(n) {                                          // what the other phone says: place, hull, rounds lost, dragons sent
    const r = this.rival; r.tx = clamp(W - n.a, 8, W - 8); r.ty = clamp(this.H * (1 - n.b / 1000), 20, this.H * 0.46); r.mx = n.mx || r.mx; r.pk = n.pk || 0; if (n.up !== r.us) { r.us = n.up; r.up = unpack(n.up); }
    if (n.rd === this.rd && this.phase !== 'end') { if (n.hp < r.hp) { r.hit = 0.25; this.emit('struck', { x: r.x, y: r.y }); } r.hp = n.hp; }
    if (n.x > r.sent) { r.sent = n.x; if (this.phase === 'fight') { this.wyrms.push({ x: r.x, y: -20, a: PI / 2, t: -0.75, kind: null, trail: [] }); if (r.up.uTwin) this.wyrms.push({ x: W - r.x, y: -20, a: PI / 2, t: -1.3, kind: null, trail: [] }); this.emit('warnDragon', { x: r.x, y: 40 }); } }
    if (n.l > this.won) { this.won = n.l; r.hp = 0; this.emit('foeDown', { x: r.x, y: r.y }); if (this.phase !== 'end') this.end(true); }
  }
  get aimed() { const p = this.p, r = this.rival; return Math.abs(Math.atan2(r.x - p.x, p.y - 24 - r.y)) <= REACH; }
  say1() { return { a: Math.round(this.p.x), b: Math.round(this.p.y / this.H * 1000), hp: this.hp, mx: this.maxHp, l: this.lost, rd: this.rd, x: this.ultis, pk: this.picked, up: pack(this.up) }; }
  step(dt) {
    if (this.over || this.frozen) return; this.t += dt; this.phT += dt; const p = this.p, r = this.rival, f = this.phase === 'fight';
    r.px = r.x; r.py = r.y; r.x += (r.tx - r.x) * Math.min(1, dt * 11); r.y += (r.ty - r.y) * Math.min(1, dt * 11); r.hit -= dt; p.ty = clamp(p.ty, this.top, this.H - 22); this.player(dt);
    if (this.phase === 'ready' && this.phT > 1.8) { this.phase = 'fight'; this.emit('go'); }
    if (this.phase === 'end' && this.phT > 2.4) { if (this.won >= this.need || this.lost >= this.need) { this.over = true; return this.emit('faceEnd'); } if (this.perks && this.picked < this.lost) this.offer(); else { this.phase = 'wait'; this.phT = 0; } }
    if (this.phase === 'pick' && this.phT > 20) { this.take(this.cards[0]); this.emit('picked'); }
    if (this.phase === 'wait' && (!this.perks || r.pk >= this.won || this.phT > 26)) return this.round();
    if (f) {
      this.roundT += dt; this.charge = Math.min(1, this.charge + dt / 24 * (1 + 0.25 * (this.up.uGain || 0))); this.sides(dt);
      if ((p.fire -= dt) <= 0) { const g = tuned(this.gun, this.up, this.hp); p.fire += g.every; this.volley(this.shots, g, p.x, p.y - 24, true, true); this.emit('shot', { x: p.x, y: p.y }); }
      if ((r.fire -= dt) <= 0) { const g = tuned(r.gun, r.up, r.hp); r.fire += g.every; this.volley(this.foe, g, r.x, r.y + 24, false, false); }
      if (this.up.missiles && (p.mis -= dt) <= 0) { p.mis += 4.2 / this.up.missiles; this.volley(this.shots, MIS, p.x, p.y - 20, true, true, 9); } if (r.up.missiles && (r.mis -= dt) <= 0) { r.mis += 4.2 / r.up.missiles; this.volley(this.foe, MIS, r.x, r.y + 20, false, false, 9); }
    }
    this.bend(this.shots, this.gun, r.x, r.y, true, true, dt); this.bend(this.foe, r.gun, p.x, p.y, false, false, dt); this.shots.step(dt, W, this.H, 20); this.stasis -= dt; this.foe.step(this.stasis > 0 ? dt * 0.4 : dt, W, this.H); this.wyrm(dt); if (f && this.phase === 'fight') this.touch();
  }
  touch() {
    const b = this.foe, s = this.shots, p = this.p, r = this.rival; for (let i = s.n - 1; i >= 0; i--) if ((s.x[i] - r.x) ** 2 + (s.y[i] - r.y) ** 2 < 260) { this.emit('hit', { x: s.x[i], y: s.y[i] }); s.remove(i); }
    for (let i = 0; i < b.n; i++) if (!b.gz[i] && b.y[i] > this.H / 2 && (b.x[i] - p.x) ** 2 + (b.y[i] - p.y) ** 2 < 620) { b.gz[i] = 1; this.grazes++; this.charge = Math.min(1, this.charge + 0.035 * (this.up.graze ? 2 : 1)); this.emit('graze', { x: b.x[i], y: b.y[i] }); }
    for (let o = 0; o < this.st.orbs; o++) { if (p.orbCd[o] > 0) continue; const q = p.orbA + o * PI, X = p.x + Math.cos(q) * 34, Y = p.y + Math.sin(q) * 34; for (let j = b.n - 1; j >= 0; j--) if ((b.x[j] - X) ** 2 + (b.y[j] - Y) ** 2 < 170) { p.orbCd[o] = 2; b.remove(j); this.emit('pop', { x: X, y: Y }); break; } }
    if (p.inv > 0) return; const i = b.hit(p.px, p.py, p.x, p.y, this.st.hitR); if (i >= 0) { const by = b.c[i] === 3 ? 'côté' : 'tir'; b.remove(i); this.wound(1, by); }
  }
}
// ---------- a pilot for training, and for trying every pair of ships ----------
export const SKILL = { facile: { think: 0.2, blind: 0.32, far: 0.6 }, normal: { think: 0.12, blind: 0.13, far: 0.8 }, difficile: { think: 0.07, blind: 0.03, far: 0.95 },
  humain: { think: 0.24, blind: 0.15, far: 0.7, near: 5, slip: 20 } };      // set on a real match between two people: they watch only what is close, and their thumb is not exact
export class FaceBot {
  constructor(s, skill = 'normal', seed = 1) { this.s = s; this.K = SKILL[skill]; this.g = rngOf(seed * 97 + 5); this.th = 0; this.off = 0; }
  step(dt) {
    const s = this.s, K = this.K, p = s.p, g = this.g; if (s.phase === 'pick' && s.phT > 1.5) s.take(s.cards[Math.floor(g() * s.cards.length)]); if ((this.th -= dt) > 0) return; this.th = K.think; const see = []; for (let i = 0; i < s.foe.n; i++) if (g() > K.blind && s.foe.y[i] > s.H * 0.3) see.push(i);
    if (K.near && see.length > K.near) { const d = i => (s.foe.x[i] - p.x) ** 2 + (s.foe.y[i] - p.y) ** 2; see.sort((a, b) => d(a) - d(b)); see.length = K.near; }
    if (g() < 0.06) this.off = (g() - 0.5) * 90; let best = -1e9, bx = p.x, by = p.y; const sp = s.st.speed * 0.6, b = s.foe, wv = s.rival.gun.wave, dx = (i, t) => wv && b.c[i] === 2 && b.sd[i] !== 9 ? (b.vx[i] - WAVE * b.sd[i] * Math.cos(b.age[i] * BEAT)) * t + WAVE * b.sd[i] / BEAT * (Math.sin((b.age[i] + t) * BEAT) - Math.sin(b.age[i] * BEAT)) : b.vx[i] * t;
    for (let k = 0; k < 17; k++) { const a = k * PI / 8, m = k === 16 ? 0 : 1, vx = Math.cos(a) * sp * m, vy = Math.sin(a) * sp * m; let bad = 0;
      for (let t = 0.1; t <= K.far; t += 0.12) { const d = Math.min(t, 0.4), X = clamp(p.x + vx * d, 14, W - 14), Y = clamp(p.y + vy * d, s.top, s.H - 24); for (const i of see) { const q = (b.x[i] + dx(i, t) - X) ** 2 + (b.y[i] + b.vy[i] * t - Y) ** 2; if (q < 340) bad += (q < 130 ? 9 : 2) * (1.2 - t); } for (const w of s.wyrms) if (!w.mine && w.t > 0 && Math.hypot(w.x + Math.cos(w.a) * 330 * t - X, w.y + Math.sin(w.a) * 330 * t - Y) < 44) bad += 8; }
      const X = clamp(p.x + vx * 0.4, 14, W - 14), Y = clamp(p.y + vy * 0.4, s.top, s.H - 24), v = -bad * 3 - Math.max(0, Math.abs(X - clamp(s.rival.x + this.off, 30, W - 30)) - 60) * 0.02 - Math.abs(Y - s.H * 0.8) * 0.012 + g() * 0.05; if (v > best) { best = v; bx = p.x + vx * 0.4; by = p.y + vy * 0.4; } }
    if (K.slip) { bx += (g() + g() - 1) * K.slip; by += (g() + g() - 1) * K.slip; }
    p.tx = bx; p.ty = by; if (s.charge >= 1 && (s.foe.n > 26 || g() < 0.03)) s.ulti();
  }
}
