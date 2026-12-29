// render.js: draws a Sim with Phaser, in pixel art. It never changes the rules, it only reads them and reacts to events.
import { SHIPS as FLEET } from './ships.js';
const KINDOF = Object.fromEntries(Object.entries(FLEET).map(([k, v]) => [k, v.kind]));
import { repaint, PAINT } from './atelier.js';
import { W, KINDS, SCROLL, RAILS } from './sim.js';
import { ALT } from './variants.js';
import { ATLAS } from './frames.js';
export const PX = 1.5;                               // one drawn pixel is 1.5 game units
const TAU = Math.PI * 2, DEG = 180 / Math.PI;
const GLOW = { hayabusa: 0x4dffe1, genbu: 0xb6ec48, tsubame: 0x66bdf0, kage: 0xa99bf6, fire: 0xff8a2a, ice: 0x8fe8ff, bolt: 0xc9b8ff, dark: 0x8a5cff, kabuto: 0xffd24a, hebi: 0xb6ec48, kumo: 0x8fd0ff, stone: 0xffcf7a, venom: 0xa6ff3a, wind: 0xc8fff0, kitsune: 0xffa04a, karasu: 0x9fb8ff, kuma: 0xffb233, mirage: 0x6ef5dc, light: 0xffe794, iron: 0xff8145, star: 0xffd98a, hoshi: 0x9cc4ff };
const HOT = { chute: 0xffb233, cargo: 0xffd24a, ace: 0xff4a3a, rapt: 0xa99bf6, dart: 0xff9a3a, saucer: 0x66bdf0, spinner: 0xa99bf6, pulsar: 0xb6ec48, herse: 0xff6a3a, comet: 0xffd24a, pod: 0xffb233, boss: 0xff9a3a, rock: 0xa49cb0, wasp: 0xffd24a, beetle: 0xffa040, moth: 0x7fe0d0, mantis: 0xb6ec48, spitter: 0xff9a3a, centi: 0xffa040, centih: 0xffa040, thorn: 0x86b04a, puff: 0xffe08a, snapper: 0xb6ec48, queen: 0xa99bf6, moto: 0xffd24a, auto: 0xffc070, vigie: 0x66bdf0, rotor: 0xd2dcc0, toit: 0x66bdf0, brouil: 0x6ef5dc, fourgon: 0xffb233, oni: 0xff6a3a, wagon: 0x8fc4f0, affut: 0xff8145, express: 0xff8145, twin: 0x8a9cf0, toad: 0x72c878, kasa: 0xffb52e, rodeur: 0xec6a3a, totem: 0xb6ec48, spectre: 0x84ecec };
const CUT = { cargo: [6, 4], ginga: [4, 4], chute1: [3, 3], chute2: [3, 3], saucer: [4, 3], pulsar: [4, 4], herse: [7, 4], comet: [3, 4], pod: [3, 3], dart_0: [2, 2], spinner_0: [4, 4], rock3_0: [4, 4], rock2_0: [3, 3], rock1_0: [2, 2], ring1_0: [7, 7], core: [4, 4], hayabusa: [4, 4], genbu: [4, 4], tsubame: [4, 4], kage: [4, 4], kabuto: [4, 4], hebi: [4, 4], kumo: [4, 4], wasp0_0: [2, 2], beetle_1: [4, 4], moth_0: [4, 3], mantis: [4, 4], spitter_1: [4, 4], centi: [2, 2], centih: [3, 3], thorn: [2, 2], puff_0: [3, 3], snapper_1: [4, 4], petals2: [7, 7], heartq: [4, 4], moto_0: [2, 2], auto_0: [3, 4], auto_1: [3, 4], auto_2: [3, 4], vigie: [4, 3], rotor_0: [4, 4], toit: [4, 4], brouil_0: [4, 4], fourgon: [6, 4], oni: [4, 4], wagon_0: [3, 2], affut: [3, 3], loco2: [5, 8], voiture: [4, 5], escorte: [3, 6], kitsune: [4, 4], karasu: [4, 4], kuma: [4, 4], hoshi: [4, 4], twin: [4, 4], toad_1: [5, 5], kasa_0: [6, 6], rodeur: [4, 5], totem_0: [4, 6], spectre: [4, 4] };
// which drawing stands for an enemy right now, and which one breaks apart when it dies
const WRECK = { ace: 'ginga', rapt: 'rapt_0', dart: 'dart_0', spinner: 'spinner_0', rock3: 'rock3_0', rock2: 'rock2_0', rock1: 'rock1_0', wasp: 'wasp0_0', beetle: 'beetle_1', moth: 'moth_0', spitter: 'spitter_1', puff: 'puff_0', snapper: 'snapper_1', moto: 'moto_0', auto: 'auto_0', rotor: 'rotor_0', brouil: 'brouil_0', wagon: 'wagon_0', toad: 'toad_1', kasa: 'kasa_0', totem: 'totem_0' };
for (const k of ['ring1_0', 'core', 'pod', 'snapper_1', 'petals2', 'heartq', 'affut', 'loco2', 'twin', 'toad_1', 'kasa_0']) CUT[k + '_alt'] = CUT[k];      // the repainted machines break the same way
const turn16 = deg => ((Math.round((deg - 90) / 22.5) % 16) + 16) % 16;
const BOSSES = { boss: { ring: ['ring0_0', 'ring1_0', 'ring1_0'], core: 'core', iris: 'iris', glow: 0xff6a2a, wreck: 'ring1_0' }, queen: { ring: ['petals0', 'petals1', 'petals2'], core: 'heartq', iris: 'irisq', glow: 0x9a6bff, wreck: 'petals2' }, express: { core: 'loco2', glow: 0xff6a2a, wreck: 'loco2' } };
const RINGS = [32, 72, 150, 300];                      // drawn at four sizes, so a big ring stays thin
const PLANET_X = [250, 70, 200, 95, 265, 110, 180, 190, 110, 180, 215, 160, 185, 180, 175, 180, 180, 180, 180, 180, 180, 180], PLANET_Y = [120, 170, 150, 210, 140, 190, 150, 90, 60, 100, 40, 90, 60, 120, 90, 120, 110, 140, 100, 90, -100, 110];

class Pool {                                         // Images taken in order each frame, the rest hidden
  constructor(scene, depth, o = {}) { Object.assign(this, { scene, depth, tex: 'a', a: [], n: 0, shown: 0 }, o); }
  get(f, x, y, rot = 0, sc = 1, al = 1) {
    let o = this.a[this.n]; if (!o) { o = this.a[this.n] = this.scene.add.image(0, 0, this.tex, f).setDepth(this.depth); o.fr = f; if (this.add) o.setBlendMode('ADD'); }
    if (o.fr !== f) { o.setFrame(f); o.fr = f; } if (this.n >= this.shown) o.setVisible(true); this.n++; o.x = x; o.y = y; o.rotation = rot; o.scaleX = o.scaleY = sc * (this.unit || PX); o.alpha = al; return o;
  }
  end() { for (let i = this.n; i < this.shown; i++) this.a[i].setVisible(false); this.shown = this.n; this.n = 0; }
}

export function makeScene(P, host) {
  return class Game extends P.Scene {
    preload() {
      this.load.on('progress', v => host.progress(v)); this.load.setPath('img/'); this.load.image('sheet', 'atlas.png'); this.load.image('fin', 'fin.png');
      for (let i = 0; i < 22; i++) for (const k of i < 7 ? ['neb', 'planet', 'far'] : ['neb', 'planet', 'far', 'edge']) this.load.image(k + i, `${k}${i}.png`);
    }
    create() {
      const T = this.textures; T.addAtlasJSONHash('a', T.get('sheet').getSourceImage(), ATLAS);
      const a = T.get('a'); this.cuts = {};
      for (const k in CUT) { const f = a.get(k), [nx, ny] = CUT[k], w = Math.floor(f.cutWidth / nx), h = Math.floor(f.cutHeight / ny); this.cuts[k] = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const n = `${k}#${i},${j}`; a.add(n, 0, f.cutX + i * w, f.cutY + j * h, w, h); this.cuts[k].push([n, (i + 0.5 - nx / 2) * w, (j + 0.5 - ny / 2) * h]); } }
      const smooth = (key, n, draw) => { const t = T.createCanvas(key, n, n); draw(t.getContext(), n); t.refresh(); t.setFilter(P.Textures.FilterMode.LINEAR); };
      smooth('glow', 64, (c, n) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, n, n); });
      const pix = (key, n, draw) => { const t = T.createCanvas(key, n, n), c = t.getContext(); draw(c, n); t.refresh(); };
      pix('night', 220, (c, n) => { const d = c.createImageData(n, n), m = n / 2; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = Math.hypot(x - m + 0.5, (y - m + 0.5) * 0.9), k = Math.max(0, Math.min(1, (q - 13) / 11)), i = (y * n + x) * 4, lv = Math.min(1, Math.floor(k * 5 + ((x + y) % 2) * 0.5) / 5); d.data[i] = 3; d.data[i + 1] = 3; d.data[i + 2] = 10; d.data[i + 3] = lv * 246; } c.putImageData(d, 0, 0); });
      RINGS.forEach((n, k) => pix('ring' + k, n, c => { c.fillStyle = '#fff'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = n / 2 - Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2); if (q > 0.6 && q < 2.8) c.fillRect(x, y, 1, 1); } }));
      pix('shell', 48, (c, n) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = Math.hypot(x + 0.5 - 24, y + 0.5 - 24); if (q > 21 && q < 23.2) { c.fillStyle = '#c4efff'; c.fillRect(x, y, 1, 1); } else if (q <= 21 && (x + y) % 3 === 0 && q > 14 + (y - x) * 0.12) { c.fillStyle = 'rgba(120,200,255,.35)'; c.fillRect(x, y, 1, 1); } } });
      Object.assign(this, { lite: 0, trauma: 0, shake: 1, time0: 0, kick: 0, fx: [], bits: [], pops: [], zaps: [], rings: [], skyI: -1, flashA: 0, demoD: { t: 0, trail: [] }, scroll: 0 });
      const img = (k, d) => this.add.image(0, 0, k).setDepth(d).setScale(PX).setOrigin(0.5, 0);
      this.neb = [img('neb0', 0), img('neb0', 0)]; this.planet = img('planet0', 1).setOrigin(0.5); this.far = [img('far0', 2), img('far0', 2)]; this.edge = [img('edge7', 3), img('edge7', 3)];
      this.motes = Array.from({ length: 22 }, (_, i) => ({ o: this.add.image(0, 0, 'glow').setDepth(4).setBlendMode('ADD').setTint([0xffe08a, 0xb6ff9a, 0x8ff0e0][i % 3]), x: Math.random() * W, y: Math.random() * 800, p: Math.random() * 6, z: 0.4 + Math.random() }));
      this.rain = Array.from({ length: 46 }, (_, i) => ({ o: this.add.rectangle(0, 0, PX * (i % 3 ? 0.67 : 1), 10 + (i % 5) * 5, 0xa8d0ff).setDepth(i % 4 ? 4 : 48).setAlpha(0.13 + (i % 4) * 0.05).setRotation(0.1), x: Math.random() * W, y: Math.random() * 800, z: 620 + (i % 7) * 60 }));
      this.cars = Array.from({ length: 12 }, (_, i) => ({ o: this.add.rectangle(0, 0, PX * 2, PX * 3, [0xffe2a0, 0xffe2a0, 0xff7a4a][i % 3]).setDepth(1.5).setAlpha(0.6), x: 104 + (i % 6) * 30, y: Math.random() * 800, v: i % 3 === 2 ? -(30 + i * 4) : 90 + i * 9 }));
      this.dust = Array.from({ length: 34 }, (_, i) => ({ o: this.add.rectangle(0, 0, PX, PX, [0xffffff, 0xffe2a8, 0xa8e8ff][i % 3]).setDepth(3).setAlpha(0.3 + (i % 5) * 0.11), x: Math.random() * W, y: Math.random() * 800, z: 0.5 + (i % 7) / 5 }));
      const L = this.L = {}; for (const [k, d, o] of [['halo', 18, { tex: 'glow', add: 1, unit: 1 / 32 }], ['gem', 20], ['foe', 25], ['foe2', 26], ['vine', 24], ['chunk', 28], ['cloud', 23, { tex: 'glow', add: 1, unit: 1 / 32 }], ['drone', 41], ['inn', 38], ['lure', 37], ['mis', 31], ['shotG', 29, { tex: 'glow', add: 1, unit: 1 / 32 }], ['shot', 30], ['aura', 43, { tex: 'glow', add: 1, unit: 1 / 32 }], ['rim', 44], ['leg', 45], ['seg', 46], ['head', 47], ['orb', 41], ['fx', 50], ['fxG', 51, { tex: 'glow', add: 1, unit: 1 / 32 }], ['blG', 59, { tex: 'glow', add: 1, unit: 1 / 32 }], ['bl', 60], ['spark', 52, { add: 1 }], ['num', 65], ...RINGS.map((n, k) => ['ring' + k, 36, { tex: 'ring' + k, add: 1, unit: 2 / n }])]) L[k] = new Pool(this, d, o);
      this.flame = this.add.image(0, 0, 'glow').setDepth(39).setBlendMode('ADD'); this.ghost = this.add.image(0, 0, 'a', 'kage').setDepth(38).setScale(PX).setAlpha(0.4).setTint(0xa99bf6); this.ship = this.add.image(0, 0, 'a', 'hayabusa').setDepth(40).setScale(PX); this.core = this.add.rectangle(0, 0, PX * 3, PX * 3, 0xffffff).setDepth(61).setStrokeStyle(PX, 0x0a0c16); this.shell = this.add.image(0, 0, 'shell').setDepth(42).setScale(PX);
      this.rays = this.add.graphics().setDepth(57); this.night = this.add.image(0, 0, 'night').setDepth(28.5).setScale(8).setVisible(false); this.lines = this.add.graphics().setDepth(28.6).setBlendMode('ADD'); this.flash = this.add.rectangle(W / 2, 400, W + 80, 1100, 0xffffff).setDepth(90).setAlpha(0).setBlendMode('ADD');
      host.ready(this);
    }
    layout(H, res) { this.H = H; this.res = res; this.cameras.main.setZoom(res); this.cameras.main.centerOn(W / 2, H / 2); if (this.skyI < 0) this.setSky(0); }
    setSky(i) { i %= 22; if (this.skyI === -2) { this.far.forEach(o => o.setVisible(true)); this.neb[1].setVisible(true); this.planet.setVisible(true); this.neb.forEach(o => o.setScale(PX)); } this.city = i >= 14; if (i === this.skyI) return; this.skyI = i; this.land = i >= 7; this.neb.forEach(o => o.setTexture('neb' + i)); this.far.forEach(o => o.setTexture('far' + i)); if (this.land) this.edge.forEach(o => o.setTexture('edge' + i)); this.show(); this.planet.setTexture('planet' + i); this.pY = PLANET_Y[i]; }
    // when the phone cannot follow, drop light and rain first, then sharpness. Rules never change.
    ease(n) { this.lite = n; this.show(); }
    show() { const on = (list, yes) => list.forEach((m, i) => m.o.setVisible(yes && (!this.lite || i % 2 === 0))); if (this.skyI < 0) return; on(this.motes, this.land && !this.city); on(this.rain, this.city); on(this.cars, this.city && this.skyI !== 20 && this.skyI !== 17); on(this.dust, !this.land); this.edge.forEach(o => o.setVisible(this.land && this.lite < 2)); }
    ring(x, y, from, to, d, tint, al = 0.9) { if (this.rings.length < 26) this.rings.push({ x, y, from, to, d, tint, al, t: 0 }); }
    boom(k, x, y, d, wait = 0, s = 1) { if (this.fx.length < 70) this.fx.push({ k, n: { s: 9, m: 11, l: 13 }[k[1]], x, y, d, t: -wait, s }); }
    chunks(k, x, y, rot, power, max = 14, vx = 0, vy = 0) {
      const list = this.cuts[k]; if (!list) return; const step = Math.max(1, list.length / max), c = Math.cos(rot), s = Math.sin(rot);
      for (let q = 0; q < list.length; q += step) { if (this.bits.length > (this.lite ? 50 : 130)) return; const [f, u, v] = list[Math.floor(q)], ox = (u * c - v * s) * PX, oy = (u * s + v * c) * PX, a = Math.atan2(oy, ox) + (Math.random() - 0.5) * 0.9, p = power * (0.35 + Math.random() * 0.9); this.bits.push({ f, x: x + ox, y: y + oy, vx: Math.cos(a) * p + vx * 0.35, vy: Math.sin(a) * p + vy * 0.35 + 20, r: rot, vr: (Math.random() - 0.5) * 9, t: 0, d: 0.6 + Math.random() * 0.8, hot: Math.random() < 0.5 }); }
    }
    sparks(x, y, n, tint, v = 170) { for (let i = 0; i < n && this.bits.length < (this.lite ? 70 : 190); i++) { const a = Math.random() * TAU, p = v * (0.3 + Math.random()); this.bits.push({ x, y, vx: Math.cos(a) * p, vy: Math.sin(a) * p, t: 0, d: 0.18 + Math.random() * 0.35, tint }); } }
    points(x, y, n) { if (this.pops.length < 18) this.pops.push({ x, y, s: String(n), t: 0 }); }
    flashOf(a, tint = 0xffffff) { this.flash.setFillStyle(tint); this.flashA = Math.max(this.flashA, this.calm ? a * 0.3 : a); }
    bump(v) { this.trauma = Math.max(this.trauma, v); }
    react(e, sim) {
      const rock = e.k && KINDS[e.k]?.cover, hot = HOT[e.k?.startsWith('rock') ? 'rock' : e.k] || 0xffffff;
      switch (e.t) {
        case 'boom': {
          const big = e.r / 30, k = (e.k === 'chute' ? ['rock2_0', 'chute1', 'chute2'][sim.world] : WRECK[e.k] || e.k) + (e.alt ? '_alt' : ''), swarm = KINDS[e.k].swarm;
          this.chunks(k, e.x, e.y, swarm ? e.rot - Math.PI / 2 : rock ? e.rot : 0, 60 + e.r * 3.4, swarm ? 4 : 16, e.vx, e.vy); this.sparks(e.x, e.y, 5 + e.r * 0.4, hot);
          if (rock) { this.boom('bs' + (e.r > 25 ? 1 : 0), e.x, e.y, 0.35); } else if (e.r < 14) this.boom('bs0', e.x, e.y, 0.36); else { this.boom('bm' + (e.r % 2 ? 1 : 0), e.x, e.y, 0.55, 0, e.r > 30 ? 1.35 : 1); for (let i = 0; i < 3; i++) this.boom('bs' + i % 2, e.x + (Math.random() - 0.5) * e.r * 1.8, e.y + (Math.random() - 0.5) * e.r * 1.5, 0.4, 0.06 + i * 0.07); this.ring(e.x, e.y, 10, e.r * 3 + 14, 0.38, hot); }
          if (!swarm && e.r > 14) this.bump(0.22 + big * 0.33); if (e.pts >= 200) this.points(e.x, e.y - e.r, e.pts); break;
        }
        case 'spark': if (Math.random() < 0.6) this.sparks(e.x + (Math.random() - 0.5) * 16, e.y, 1, hot, 90); break;
        case 'pop': this.sparks(e.x, e.y, 1, 0xffd24a, 50); break;
        case 'graze': this.sparks(e.x, e.y, 2, GLOW[sim.ship], 130); break;
        case 'charge': this.ring(e.x, e.y, 52, 10, 0.42, 0xffffff, 0.55); break;
        case 'tink': this.sparks(e.x + (Math.random() - 0.5) * 26, e.y, 1, 0xffffff, 120); break;
        case 'venom': this.sparks(e.x, e.y, 5, 0xa6ff3a, 120); break;
        case 'web': this.ring(e.x, e.y, 26, 4, 0.25, 0xffffff, 0.8); this.zaps.push({ t: 0.1, web: 1, pts: [[this.ship.x, this.ship.y], [e.x, e.y]] }); break;
        case 'quake': this.bump(0.5); this.ring(e.x, e.y, 8, 90, 0.35, 0xffcf7a); for (let i = 0; i < 4; i++) this.chunks('rock1_0', e.x, e.y, 0, 190, 2); break;
        case 'ram': this.bump(0.7); this.ring(e.x, e.y, 10, 110, 0.35, 0xffd24a); this.boom('bm1', e.x, e.y, 0.45); this.sparks(e.x, e.y, 16, 0xffd24a, 260); break;
        case 'dash': this.sparks(e.x, e.y, 10, 0xffd24a, 190); this.bump(0.28); break;
        case 'hurt': this.boom('bm0', e.x, e.y, 0.45); this.sparks(e.x, e.y, 26, 0xffb233, 260); this.ring(e.x, e.y, 10, 110, 0.42, 0xff7a3c); this.flashOf(0.4, 0xff5a2c); this.bump(0.9); break;
        case 'struck': this.boom('bm0', e.x, e.y, 0.4); this.sparks(e.x, e.y, 22, 0xffd24a, 240); this.ring(e.x, e.y, 8, 80, 0.35, 0xffd24a); this.bump(0.35); break;
        case 'downed': case 'foeDown': this.chunks(e.t === 'downed' ? sim.ship : sim.rival.ship, e.x, e.y, 0, 200, 14); this.boom('bl0', e.x, e.y, 0.8); for (let i = 0; i < 4; i++) this.boom('bm' + i % 2, e.x + (Math.random() - 0.5) * 60, e.y + (Math.random() - 0.5) * 60, 0.45, 0.08 + i * 0.1); this.ring(e.x, e.y, 10, 240, 0.8, 0xffd24a); this.bump(1); break;
        case 'phaseHit': this.ring(this.ship.x, this.ship.y, 20, 100, 0.4, 0x8fe8ff); this.bump(0.4); break;
        case 'over': this.chunks(sim.ship, e.x, e.y, 0, 210, 16); this.boom('bl0', e.x, e.y, 0.95); for (let i = 0; i < 5; i++) this.boom('bm' + i % 2, e.x + (Math.random() - 0.5) * 60, e.y + (Math.random() - 0.5) * 60, 0.5, 0.1 + i * 0.1); this.ring(e.x, e.y, 10, 280, 0.9, 0xffd24a); this.flashOf(0.7); this.bump(1); break;
        case 'ulti': { const g = GLOW[sim.st.kind]; this.sparks(e.x, e.y, 40, g, 330); this.ring(e.x, e.y, 10, 160, 0.4, g); this.ring(e.x, e.y, 10, 330, 0.8, 0xffffff, 0.5); this.flashOf(0.5, g); this.bump(0.75); this.kick = 1; break; }
        case 'implode': this.boom('bl0', e.x, e.y, 0.8); this.ring(e.x, e.y, 210, 10, 0.3, 0xa99bf6); this.ring(e.x, e.y, 10, 230, 0.6, 0x8a5cff); this.flashOf(0.5, 0x8a5cff); this.bump(0.9); break;
        case 'phase': this.chunks(BOSSES[sim.boss.kind].wreck + (sim.boss.alt ? '_alt' : ''), e.x, e.y, 0, 190, 22);  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; this.boom('bm' + i % 2, e.x + Math.cos(a) * 66, e.y + Math.sin(a) * 66, 0.55, i * 0.06, 1.2); } this.ring(e.x, e.y, 20, 340, 0.8, 0xffb233); this.flashOf(0.55); this.bump(0.95); break;
        case 'bossDead': for (let i = 0; i < 14; i++) { const x = e.x + (Math.random() - 0.5) * 170, y = e.y + (Math.random() - 0.5) * 170; this.boom(i % 4 === 3 ? 'bl0' : 'bm' + i % 2, x, y, 0.65, i * 0.13, 1 + (i % 3) * 0.2); } this.finale = { t: 1.9, x: e.x, y: e.y, b: BOSSES[sim.boss.kind], z: sim.boss.alt ? '_alt' : '' }; break;
        case 'raise': this.ring(e.x, e.y, 60, 8, 0.45, 0xb6ec48, 0.9); this.sparks(e.x, e.y, 16, 0xb6ec48, 160); this.zaps.push({ t: 0.14, pts: [[e.x0, e.y0], [e.x, e.y]] }); break;
        case 'land': this.ring(e.x, e.y, 12, 150, 0.45, 0xb6ec48, 0.9); this.ring(e.x, e.y, 8, 90, 0.3, 0xffffff, 0.6); this.chunks('rock1_0', e.x, e.y + 14, 0, 150, 6); this.sparks(e.x, e.y + 10, 16, 0x9ad06a, 230); this.bump(0.6); break;
        case 'ready': this.ring(sim.p.x, sim.p.y, 14, 110, 0.6, GLOW[sim.st.kind], 0.95); this.ring(sim.p.x, sim.p.y, 10, 70, 0.4, 0xffffff, 0.7); break;
        case 'catch': this.ring(e.x, e.y, 26, 6, 0.25, 0xffffff, 0.9); this.sparks(e.x, e.y, 6, 0xffffff, 120); break;
        case 'home': this.sparks(e.x, e.y, 8, 0xffe794, 150); this.points(e.x, e.y - 14, 500); break;
        case 'grab': this.ring(e.x, e.y, 40, 8, 0.3, 0xff5a4a, 0.9); break;
        case 'drop': this.ring(e.x, e.y, 6, 40, 0.3, 0xffffff, 0.7); break;
        case 'lost': this.ring(e.x, e.y, 8, 90, 0.5, 0xff4a3a, 0.9); this.flashOf(0.16, 0xff3a2a); this.bump(0.3); break;
        case 'breach': this.wallHit = 1; this.ring(e.x, e.y, 8, 40 + e.d * 24, 0.35, 0xff8145, 0.9); this.sparks(e.x, e.y, 6 + e.d * 4, 0xffb233, 220); this.bump(0.2 + e.d * 0.12); if (e.d > 1) this.flashOf(0.18, 0xff5a2c); break;
        case 'fall': this.flashOf(0.7, 0xff3a2a); this.bump(1); this.ring(e.x, e.y, 10, 420, 0.9, 0xff4a3a); break;
        case 'won': this.flashOf(0.5, 0xffc83d); this.ring(W / 2, this.H * 0.5, 10, 460, 1, 0xffd24a, 0.7); break;
        case 'sup': if (e.k === 'nuit') this.flashOf(e.s === 'in' ? 0.35 : 0.7, e.s === 'in' ? 0x7f9cff : 0xffffff); else if (e.s === 'out' && e.win && e.k !== 'averse') { this.ring(W / 2, 150, 10, 260, 0.6, 0xffd24a); this.flashOf(0.3, 0xffc83d); } break;
        case 'buy': this.ring(e.x, e.y, 36, 120, 0.45, 0xffd24a, 0.95); this.sparks(e.x, e.y, 22, 0xffd98a, 220); break;
        case 'reborn': this.ring(e.x, e.y, 10, 420, 0.9, 0xffb233); this.ring(e.x, e.y, 10, 260, 0.6, 0xffffff, 0.7); this.sparks(e.x, e.y, 50, 0xff8a2a, 340); this.flashOf(0.9, 0xffb233); this.bump(0.9); break;
        case 'unform': this.ring(e.x, e.y, 120, 14, 0.35, 0x9cc4ff, 0.9); this.sparks(e.x, e.y, 26, 0xffd98a, 240); break;
        case 'fold': this.ring(e.x, e.y, 70, 12, 0.3, 0xffb52e, 0.8); this.sparks(e.x, e.y, 14, 0xffe85a, 220); this.bump(0.3); break;
        case 'phase0': for (let i = 0; i < 6; i++) this.boom('bm' + i % 2, e.x + (Math.random() - 0.5) * 80, e.y + (Math.random() - 0.5) * 80, 0.55, i * 0.07, 1.2); this.ring(e.x, e.y, 12, 260, 0.7, 0xffd24a); this.flashOf(0.4); this.bump(0.85); break;
        case 'lure': this.ring(e.x, e.y, 6, 44, 0.35, 0x6ef5dc, 0.8); break;
        case 'blast': this.boom('bs' + (Math.random() < 0.5 ? 0 : 1), e.x, e.y, 0.3, 0, 1.25); this.ring(e.x, e.y, 6, 50, 0.24, 0xffb233, 0.55); break;
        case 'beam': this.bump(0.3); this.ring(e.x, e.y, 6, 46, 0.25, 0xffffff, 0.7); break;
        case 'horn': this.bump(0.7); this.ring(e.x, e.y, 20, 240, 0.5, 0xffd24a, 0.7); break;
        case 'roar': this.ring(e.x, e.y, 10, 420, 0.8, GLOW[sim.st.kind]); this.ring(e.x, e.y, 10, 300, 0.6, 0xffffff, 0.5); this.flashOf(0.45, GLOW[sim.st.kind]); this.bump(0.8); break;
        case 'zap': this.zaps.push({ pts: e.pts, t: 0.14 }); break;
        case 'clear': this.ring(W / 2, this.H * 0.5, 10, 440, 0.9, 0xffd24a, 0.4); break;
        case 'gust': this.ring(e.x, e.y, 14, 62, 0.35, 0xffd98a, 0.95); break;
        case 'aid': this.ring(e.x, e.y, 30, 210, 0.7, 0xff5a4a, 0.8); break;
        case 'heal': this.ring(this.ship.x, this.ship.y, 6, 60, 0.4, 0xb6ec48); break;
      }
    }
    update(_, delta) { host.frame(delta); }
    backdrop(dt, sim, speed, H = this.H) {
      if (this.skyI === 20) speed *= 4.2;                       // the express never stops
      this.time0 += dt; this.scroll += dt * speed; const px = sim ? sim.p.x - W / 2 : 0, tall = 600 * PX;
      const wrap = (pair, v, sh) => { const y = (this.scroll * v) % tall; pair[0].setPosition(W / 2 - px * sh, y - tall); pair[1].setPosition(W / 2 - px * sh, y); };
      const g = this.land; wrap(this.neb, g ? SCROLL : 7, 0); wrap(this.far, g ? 62 : 34, g ? 0.03 : 0.05); if (g) wrap(this.edge, 128, 0.12); this.pY += dt * (g ? SCROLL : 4.5) * speed; if (this.pY > H + 260) this.pY = g ? (this.skyI === 20 ? -900 : -620) : -260; this.planet.setPosition(PLANET_X[this.skyI] - (g ? 0 : px * 0.03), this.pY);
      if (this.city) {
        for (const r of this.rain) { r.y += dt * r.z * Math.min(speed, 2.4); r.x -= dt * 60; if (r.y > H + 20) { r.y = -20; r.x = Math.random() * (W + 60); } r.o.setPosition(r.x - px * 0.06, r.y); }
        for (const c of this.cars) { c.y += dt * (SCROLL * speed + c.v); if (c.y > H + 30) c.y = -30; if (c.y < -40) c.y = H + 20; c.o.setPosition(c.x, c.y); }
      } else if (g) for (const m of this.motes) { m.y += dt * (26 + m.z * 40) * speed; m.x += Math.sin(this.time0 * 1.3 + m.p) * 14 * dt; if (m.y > H + 8) { m.y = -8; m.x = Math.random() * W; } m.o.setPosition(m.x - px * 0.05 * m.z, m.y).setScale((4 + m.z * 3) / 32, (4 + m.z * 3) / 32 * (speed > 2 ? 7 : 1)).setAlpha(0.25 + 0.45 * Math.max(0, Math.sin(this.time0 * 2 + m.p * 3))); }
      else
      for (const s of this.dust) { s.y += dt * (70 + s.z * 190) * speed; if (s.y > H + 12) { s.y = -12; s.x = Math.random() * W; } s.o.setPosition(s.x - px * s.z * 0.08, s.y).setScale(1, speed > 2 ? 16 : 1 + s.z * 2.2); }
      this.trauma = Math.max(0, this.trauma - dt * 1.7); this.kick = Math.max(0, this.kick - dt * 2.6); const q = this.trauma ** 2 * this.shake, c = this.cameras.main, t = this.time0 * 34;
      c.setZoom(this.res * (1 + this.kick * 0.045 * this.shake)); c.centerOn(W / 2 + Math.sin(t * 1.7) * 12 * q, H / 2 + Math.cos(t * 1.3) * 12 * q); this.flashA = Math.max(0, this.flashA - dt * 2.4); this.flash.setAlpha(this.flashA);
    }
    pose(k, name, layer, x, y, a, sc = 1, al = 1) {  // 17 drawn angles, mirrored for the other half, so the light always comes from above
      const f = Math.cos(a) < 0; let b = f ? Math.PI - a : a; b = ((b + Math.PI) % TAU + TAU) % TAU - Math.PI; const i = Math.max(0, Math.min(16, Math.round((b * DEG + 90) / 11.25)));
      return this.L[layer].get(`${k}_${name}_${i}`, x, y, 0, sc, al).setFlipX(f);
    }
    body(k, trail, len, gap, sc = 1) {
      const at = i => trail[Math.round(i * gap)], size = i => { const f = i / len; return i < 3 ? 1 : f < 0.4 ? 0 : Math.min(7, 1 + Math.floor((f - 0.4) / 0.6 * 7)); };
      let last = 0; for (let i = 0; i < len; i++) if (at(i)) last = i; const tl = at(last);
      if (last > 2) this.pose(k, 'tail', 'leg', tl.x, tl.y, tl.a, sc);
      for (let i = last; i > 0; i--) { const p = at(i), n = size(i); this.L.rim.get('rim_' + n, p.x, p.y, 0, sc); this.pose(k, 's' + n, 'seg', p.x, p.y, p.a, sc); if (i % 4 === 0) this.L.aura.get(undefined, p.x, p.y, 0, 34 * sc, 0.2).setTint(GLOW[k]); if (i === 6 || i === Math.round(len * 0.55)) this.pose(k, 'leg', 'leg', p.x, p.y + 13 * sc, p.a + Math.sin(this.time0 * 11 + i) * 0.3, sc); }
      const h = trail[0]; if (h) { this.L.aura.get(undefined, h.x, h.y, 0, 64 * sc, 0.42).setTint(GLOW[k]); this.pose(k, 'head', 'head', h.x + Math.cos(h.a) * 12 * sc, h.y + Math.sin(h.a) * 12 * sc, h.a, sc); }
    }
    effects(dt) {
      const L = this.L;
      for (const f of this.fx) { f.t += dt; if (f.t < 0) continue; const i = Math.floor(f.t / f.d * f.n); if (i < f.n) { L.fx.get(`${f.k}_${i}`, f.x, f.y, 0, f.s); const q = 1 - f.t / f.d; if (q > 0.3) L.fxG.get(undefined, f.x, f.y, 0, { s: 40, m: 74, l: 130 }[f.k[1]] * f.s, q * 0.55).setTint(0xff9a3a); } } this.fx = this.fx.filter(f => f.t < f.d);
      for (const b of this.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; const q = 1 - b.t / b.d; if (q <= 0) continue; if (b.f) { b.r += b.vr * dt; b.vx *= 1 - dt; L.chunk.get(b.f, b.x, b.y, Math.round(b.r / 0.3927) * 0.3927, 1, q < 0.25 ? q * 4 : 1); if (b.hot && Math.random() < dt * 9) this.boom('bs0', b.x, b.y, 0.22, 0, 0.45); } else { b.vx *= 1 - 2.6 * dt; b.vy *= 1 - 2.6 * dt; L.fxG.get(undefined, b.x, b.y, 0, 5 + q * 5, q).setTint(b.tint); } } this.bits = this.bits.filter(b => b.t < b.d);
      for (const r of this.rings) { r.t += dt; const q = Math.min(1, r.t / r.d), e = 1 - (1 - q) ** 3; this.circle( r.x, r.y, 0, r.from + (r.to - r.from) * e, r.al * (1 - q)).setTint(r.tint); } this.rings = this.rings.filter(r => r.t < r.d);
      for (const p of this.pops) { p.t += dt; const w = p.s.length * 4 * PX * 1.3; for (let i = 0; i < p.s.length; i++) L.num.get('n' + p.s[i], p.x + (i + 0.5) * 4 * PX * 1.3 - w / 2, p.y - p.t * 34, 0, 1.3, Math.min(1, (0.9 - p.t) * 4)).setTint(p.t % 0.16 < 0.08 ? 0xffd24a : 0xffffff); } this.pops = this.pops.filter(p => p.t < 0.9);
      if (this.finale && dt > 0 && (this.finale.t -= dt) <= 0) { const { x, y, b, z } = this.finale; this.finale = null; this.bossGone = true; this.chunks(b.wreck + z, x, y, 0, 330, 40); this.chunks(b.core + z, x, y, 0, 260, 16); this.boom('bl0', x, y, 1.1, 0, 2.2); this.ring(x, y, 20, 520, 1.3, 0xffffff); this.flashOf(1); this.bump(1); }
      if (this.finale) this.bump(0.45);
    }
    circle(x, y, rot, r, al) { let k = RINGS.findIndex(n => n * PX / 2 >= r * 0.8); return this.L['ring' + (k < 0 ? 3 : k)].get(undefined, x, y, 0, r, al); }
    end() { for (const k in this.L) this.L[k].end(); }
    coat(ship, id) {                                       // the same sprite in another livery, painted once
      const key = `coat_${ship}_${id}`; if (this.textures.exists(key)) return key; const f = this.textures.getFrame('a', ship), c = document.createElement('canvas'); c.width = f.realWidth; c.height = f.realHeight;
      const x = c.getContext('2d'); x.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, f.x, f.y, f.cutWidth, f.cutHeight); if (id) { const d = x.getImageData(0, 0, c.width, c.height); repaint(d.data, PAINT[id]); x.putImageData(d, 0, 0); } this.textures.addCanvas(key, c); return key;
    }
    hideShip() { for (const o of [this.ship, this.ghost, this.core, this.shell, this.flame]) o.setVisible(false); this.lines.clear(); this.rays.clear(); }
    title(dt, kind = 'fire') {
      const d = this.demoD; d.acc = Math.min(d.acc ?? 5, 5) + dt;
      while (d.acc > 1 / 60) { d.acc -= 1 / 60; d.t += 1 / 60; const a = d.t * 0.72, x = W / 2 + Math.sin(a) * 112 + Math.sin(a * 2.3) * 20, y = this.H * 0.5 + Math.sin(a * 2) * this.H * 0.12 + Math.cos(a * 0.7) * 26, l = d.trail[0]; d.trail.unshift({ x, y, a: l ? Math.atan2(y - l.y, x - l.x) : 0 }); if (d.trail.length > 300) d.trail.length = 300; }
      this.dim(0xffffff, 0xffffff); if (!this.land) this.pY = this.H * 0.47; else this.dim(0xb8b8b0, 0xb8b8b0, 0xb0b0a8); this.backdrop(dt, null, 0.6); this.effects(dt); this.hideShip(); this.body(kind, d.trail, 40, 5.4, 1.25); this.end();
    }
    dawn(dt, kind) {                                 // the true ending: the rain has stopped, and the dragon crosses the sun
      if (this.skyI !== -2) { this.skyI = -2; this.city = this.land = false; for (const o of [...this.far, ...this.edge, ...this.motes.map(m => m.o), ...this.rain.map(m => m.o), ...this.cars.map(m => m.o), ...this.dust.map(m => m.o), this.planet]) o.setVisible(false); this.neb[1].setVisible(false); this.neb[0].setTexture('fin'); this.demoD = { t: 0, trail: [] }; }
      this.dim(0xffffff, 0xffffff); this.neb[0].setPosition(W / 2, 0).setScale(Math.max(PX, this.H / 528)); this.time0 += dt; const d = this.demoD; d.acc = Math.min(d.acc ?? 5, 5) + dt;
      while (d.acc > 1 / 60) { d.acc -= 1 / 60; d.t += 1 / 60; const a = d.t * 0.42, x = W / 2 + Math.sin(a) * 215, y = this.H * 0.3 + Math.sin(a * 2.0 + 0.5) * 52, l = d.trail[0]; d.trail.unshift({ x, y, a: l ? Math.atan2(y - l.y, x - l.x) : 0 }); if (d.trail.length > 300) d.trail.length = 300; }
      this.effects(dt); this.hideShip(); this.body(kind, d.trail, 40, 5.4, 1.1); this.end();
    }
    dim(p, n, f = 0xffffff) { this.planet.setTint(p); this.neb.forEach(o => o.setTint(n)); this.far.forEach(o => o.setTint(f)); }
    still(dt) { this.land ? this.dim(0xb0b0a8, 0xb0b0a8, 0xa0a098) : this.dim(0xc0c0cc, 0xffffff); this.backdrop(dt, null, 0.6); this.effects(dt); this.hideShip(); this.end(); }
    reset() { this.fx = []; this.bits = []; this.pops = []; this.zaps = []; this.rings = []; this.finale = null; this.bossGone = false; this.flashA = 0; }
    draw(sim, a, dt, speed) {
      this.city ? this.dim(0x9c9ca8, 0x9a9aa8, 0x84848f) : this.land ? this.dim(0x9a9a94, 0x9a9a94, 0x8c8c86) : this.dim(0xa2a0b0, 0xc4c4d0); this.backdrop(dt, sim, speed); const L = this.L, X = o => o.px + (o.x - o.px) * a, Y = o => o.py + (o.y - o.py) * a, t = this.time0, g = this.lines; g.clear(); this.beams(sim, t);
      const list = sim.state === 'dying' && sim.boss && !this.bossGone && !sim.enemies.includes(sim.boss) ? [...sim.enemies, sim.boss] : sim.enemies;
      for (const e of list) {
        const x = X(e), y0 = Y(e), k = e.kind; e.kick = Math.max(0, (e.kick || 0) - dt * 7); const y = y0 - (e.kick || 0) * 4, A = e.alt ? '_alt' : '', hot = (e.alt && ALT[k]?.hot) || HOT[k.startsWith('rock') ? 'rock' : k];
        const deg = ((e.rot * DEG) % 360 + 360) % 360, wing = Math.floor(t * 24 + e.t * 3) % 2;
        const f0 = k === 'chute' ? (e.v ? 'chute' + e.v : `rock2_${Math.floor(deg / 22.5) % 16}`) : k === 'ace' ? 'ginga' : k === 'dart' ? 'dart_' + turn16(deg) : k === 'wasp' ? `wasp${wing}_${turn16(deg)}` : k.startsWith('rock') ? `${k}_${Math.floor(deg / 22.5) % 16}` : k === 'spinner' ? 'spinner_' + Math.floor(deg % 120 / 10) : k === 'beetle' ? 'beetle_' + (e.open ? 1 : 0) : k === 'spitter' ? 'spitter_' + (e.em ? 1 : 0) : k === 'moth' ? 'moth_' + Math.floor(t * 9 + e.ph) % 2 : k === 'puff' ? 'puff_' + Math.floor(t * 3) % 2 : k === 'totem' ? 'totem_' + Math.floor(t * 6) % 2 : k === 'toad' ? 'toad_' + (e.jump || e.em ? 1 : 0) : k === 'kasa' ? (e.open ? 'kasa_' + Math.floor((e.rot * DEG % 60 + 60) % 60 / 10) : 'kasa_fold') : k === 'rapt' ? 'rapt_' + (e.hold || !e.prey ? 0 : 1) : k === 'moto' ? 'moto_' + turn16(deg) : k === 'auto' ? 'auto_' + e.v : k === 'rotor' ? 'rotor_' + Math.floor(t * 26) % 2 : k === 'brouil' ? 'brouil_' + Math.floor(t * 7) % 2 : k === 'wagon' ? 'wagon_' + (e.lead ? 1 : 0) : k === 'snapper' ? 'snapper_' + (e.lunge > 0 || Math.sin(t * 5 + e.slot * 2) > 0.3 ? 1 : 0) : k, f = f0 + A;
        const spin = k === 'rodeur' ? e.rot : k === 'ace' ? -(e.lean || 0) * 0.3 : k === 'chute' && e.v ? Math.round(e.rot / 0.19635) * 0.19635 : k === 'spectre' ? Math.round(e.rot / 0.19635) * 0.19635 : k === 'snapper' || k === 'centi' || k === 'centih' ? Math.round((e.rot - Math.PI / 2) / 0.19635) * 0.19635 : 0;
        const soft = KINDS[k].mini || k === 'ace', paint = o => { if (e.flash > 0 && !soft) o.setTint(0xffffff).setTintMode(P.TintModes.FILL); else o.setTintMode(P.TintModes.MULTIPLY).setTint(e.ice > 0 ? 0x86d8ff : e.venom > 0.8 ? 0xc6ff86 : e.shield ? 0xa8a0a0 : 0xffffff); return o; };
        if (k === 'express') { this.train(e, x, y, t, dt, g, paint, sim); continue; }
        if (e.main) {
          const B = BOSSES[k]; L.halo.get(undefined, x, y, 0, 130, 0.4 + (e.warn || 0) * 0.35).setTint(e.alt ? hot : B.glow); L.foe.get(B.ring[e.phase] + A, x, y, Math.round(e.rot / 0.0654) * 0.0654).setTintMode(P.TintModes.MULTIPLY).setTint(e.ice > 0 ? 0x86d8ff : e.shield ? 0xa8a0a0 : 0xffffff); paint(L.foe2.get(B.core + A, x, y)); const q = Math.atan2(sim.p.y - y, sim.p.x - x); L.foe2.get(B.iris + A, x + Math.cos(q) * 7, y + Math.sin(q) * 7, 0, 1).setTint(0xffffff).setTintMode(P.TintModes.MULTIPLY);
          if (e.shield) this.circle( x, y, 0, 106 + Math.sin(t * 5) * 3, 0.45).setTint(0x66bdf0); if (e.phase && Math.random() < dt * 9) this.boom('bs' + (Math.random() < 0.5 ? 0 : 1), x + (Math.random() - 0.5) * 130, y + (Math.random() - 0.5) * 130, 0.4);
          if (e.warn > 0) L.fxG.get(undefined, x, y, 0, 20 + e.warn * 46, e.warn * 0.8).setTint(0xffd9a0); continue;
        }
        if (e.size === 0) continue;
        if (k === 'snapper') { const B = e.boss, bx = B.x, by = B.y; for (let i = 1; i < 9; i++) { const q = i / 9; L.vine.get('vine', bx + (x - bx) * q + Math.sin(q * 3.1) * Math.sin(t * 2 + e.slot) * 14, by + (y - by) * q + Math.sin(q * 3.1) * 12, 0, 0.8); } }
        if (e.ghost) { L.lure.get('spectre', x, y, spin, 0.9, 0.16 + (Math.random() < 0.1 ? 0.2 : 0)).setTint(0x84ecec); continue; }
        if (k === 'rodeur' && !e.leg && e.tele) { g.fillStyle(0xffd24a, (0.08 + e.tele * 0.16) * (Math.sin(t * 34) > 0 ? 1 : 0.5)).fillRect(x - 20, 0, 40, this.H); g.fillStyle(0xffd24a, 0.8); for (let q = 0; q < 3; q++) for (let i = 0; i < 7; i++) g.fillRect(x - 21 + i * 6, this.H - 20 - q * 34 - (t * 160) % 34 + Math.abs(i - 3) * 6, 6, 9); }
        if (!KINDS[k].cover && (!this.lite || e.elite)) L.halo.get(undefined, x, y, 0, e.r * (e.elite ? 2.9 : 1.9), e.elite ? 0.55 + Math.sin(t * 8) * 0.12 : 0.26).setTint(e.elite ? 0x5dffb0 : hot);
        if (k === 'toad' && e.jump) { const f2 = Math.min(1, e.jump / 0.65); this.circle(e.x1, e.y1, 0, 58 - f2 * 16, 0.35 + 0.5 * f2).setTint(0xffd24a); this.circle(e.x1, e.y1, 0, 20, 0.5).setTint(0xffd24a); }
        if (k === 'twin' && !e.rage) { const o = sim.mini.find(v => v !== e); if (o && !o.dead && e.slot === 0) { g.lineStyle(PX, 0x8a9cf0, 0.25 + 0.2 * Math.sin(t * 20)); for (let q = 0; q < 1; q += 0.12) g.lineBetween(x + (o.x - x) * q, y + (o.y - y) * q, x + (o.x - x) * (q + 0.06), y + (o.y - y) * (q + 0.06)); } }
        const body = paint(L.foe.get(f, x, y - (e.high || 0) * 46, spin, (e.elite ? 1.2 : 1) * (e.size ?? 1) * (1 + (e.high || 0) * 0.35))); if (soft && e.flash > 0) L.fxG.get(undefined, x, y, 0, e.r * 0.8, 0.75).setTint(0xfff0c0); if (k === 'ace') L.halo.get(undefined, x + (e.lean || 0) * 8, y - 27, 0, 11 + Math.sin(t * 40) * 2, 0.9).setTint(0xff7a4a); body.setFlipX((k === 'wagon' && e.path.dir < 0) || (k === 'cargo' && e.dir < 0) || (k === 'twin' && e.slot === 0)); if (e.rage && Math.random() < dt * 8) this.boom('bs1', x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 40, 0.35, 0, 0.6);
        if (k === 'toit' || k === 'affut') paint(L.foe2.get('canon_' + (k === 'affut' || e.em ? 1 : 0), x, y, Math.round((e.ga || 0) / 0.0982) * 0.0982, k === 'affut' ? 0.9 : 1)).setFlipX(false);
        if (e.jam > 0 && e.jammer && !e.jammer.dead) { const J = e.jammer; this.circle(x, y, 0, e.r + 11 + Math.sin(t * 9) * 2, 0.5).setTint(0x6ef5dc); g.lineStyle(PX, 0x6ef5dc, 0.35 + 0.25 * Math.sin(t * 22)); g.lineBetween(J.x, J.y, x, y); }
        if (k === 'auto') L.halo.get(undefined, x, y + 40, 0, 26, 0.22).setTint(0xffe2a0);
        if (k === 'comet' && e.vy > 0) for (let i = 1; i < 5; i++) L.halo.get(undefined, x, y - 16 - i * 11, 0, 15 - i * 2, 0.5 - i * 0.1).setTint(0xffb233);
        if (e.burn > 0 && Math.random() < dt * 14) this.boom('bs0', x + (Math.random() - 0.5) * e.r * 1.6, y + (Math.random() - 0.5) * e.r * 1.4, 0.3, 0, 0.55);
        if (e.hp < e.max * 0.45 && e.r > 15 && !KINDS[k].cover && Math.random() < dt * 5) this.boom('bs1', x + (Math.random() - 0.5) * e.r, y + (Math.random() - 0.5) * e.r, 0.35, 0, 0.5);
        if (e.warn > 0) L.fxG.get(undefined, x, y + e.r * 0.3, 0, 8 + e.warn * 30, e.warn * 0.85).setTint(0xffe8c8);
        if (e.tele && k === 'snapper') { const w = 4 + (1 - e.tele) * 14; g.lineStyle(w, 0xb6ec48, 0.15 + e.tele * 0.35 * (Math.sin(t * 40) > 0 ? 1 : 0.5)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(e.la) * 270, y + Math.sin(e.la) * 270); g.strokePath(); }
        else if (e.tele && k !== 'express') { const w = 3 + (1 - e.tele) * 16; g.fillStyle(0xffd24a, 0.12 + e.tele * 0.3 * (Math.sin(t * 40) > 0 ? 1 : 0.55)); for (let q = y + 26; q < this.H; q += 9) g.fillRect(x - w / 2, q, w, 6); }
        if (e.hp < e.max && !KINDS[k].small && !KINDS[k].cover && k !== 'comet' && !KINDS[k].mini) { const w = 33, f2 = Math.max(0, e.hp / e.max), yy = y - e.r - 12; g.fillStyle(0xffffff, 0.22).fillRect(x - w / 2, yy, w, 3); g.fillStyle(0xffe7a0, 1).fillRect(x - w / 2, yy, Math.round(w * f2 / PX) * PX, 3); }
      }
      this.dusk = Math.max(0, Math.min(1, (this.dusk || 0) + (sim.dark ? dt * 1.6 : -dt * 2.2))); this.night.setVisible(this.dusk > 0); if (this.dusk > 0) { this.night.setAlpha(this.dusk * 0.95).setPosition(sim.p.x, sim.p.y - 30); if (sim.dark) for (const e of sim.enemies) if (e.size !== 0 && !e.ghost) L.fxG.get(undefined, X(e), Y(e), 0, Math.min(22, e.r * 0.75), 0.5 + Math.sin(t * 5 + e.ph) * 0.12).setTint(HOT[e.kind.startsWith('rock') ? 'rock' : e.kind] || 0xffffff); }
      const shop = sim.sup?.k === 'marchand' && sim.sup.st === 'on'; this.shopY = (this.shopY ?? -120) + ((shop ? 142 : -120) - (this.shopY ?? -120)) * Math.min(1, dt * (shop ? 3 : 2)); if (this.shopY > -100) { const y = this.shopY + Math.sin(t * 2) * 5, r = Math.sin(t * 1.4) * 0.03; for (const q of [-1, 1]) L.halo.get(undefined, W / 2 + q * 54, y + 4, 0, 40, 0.5 + Math.sin(t * 7 + q) * 0.08).setTint(0xffb050); L.foe.get('shop', W / 2, y, r, 1.15).setTintMode(P.TintModes.MULTIPLY).setTint(0xffffff).setFlipX(false); }
      if (sim.goal === 'garder') this.cradle(sim, t, g);
      for (const s of sim.inn) {                               // everyone to save wears the same white halo: nothing else in the game does
        const x = X(s), y = Y(s), w = sim.world, up = s.st === 'home' || s.st === 'held' || (s.st === 'free' && Math.sin(t * 9 + s.ph) > 0);
        if (s.st === 'home') L.halo.get(undefined, x, y + 14, 0, 18, 0.7).setTint(0xffffff); else L.halo.get(undefined, x, y, 0, s.st === 'tail' ? 17 : 26, s.st === 'tail' ? 0.4 : 0.55 + Math.sin(t * 6 + s.ph) * 0.15).setTint(s.st === 'held' ? 0xff5a4a : 0xffffff);
        // turquoise bubble: out of reach. red ring: a claw is coming for him
        if (s.st === 'free') { const hunted = s.claim && !s.claim.dead && s.claim.prey === s, B = s.safe > 0 && (s.safe > 1.5 || Math.sin(t * 22) > 0); if (B) { g.fillStyle(0x19e0bd, 0.28); g.fillCircle(x, y, 23); for (const r of [23, 21.8]) this.circle(x, y, 0, r, 1).setTint(0x19e0bd); } else if (!(s.safe > 0)) this.circle(x, y, 0, 18 + Math.sin(t * (hunted ? 14 : 5) + s.ph) * 2, hunted ? 1 : 0.75).setTint(hunted ? 0xff5a4a : 0xffffff); } L.inn.get(`inno${w}_${up ? 1 : 0}`, x, y, s.st === 'tail' ? Math.sin(t * 5 + s.ph) * 0.2 : s.st === 'free' ? Math.sin(t * 1.6 + s.ph) * 0.3 : 0);
        if (s.st === 'held' && Math.sin(t * 20) > 0) { g.lineStyle(PX, 0xff5a4a, 0.9); g.strokeRect(x - 15, y - 15, 30, 30); }
        if (s.st === 'free' && s.y > this.H - 150 && Math.sin(t * 16) > 0) { g.fillStyle(0xffffff, 0.9); for (let i = 0; i < 3; i++) g.fillRect(x - 4.5 + i * 1.5, y + 22 + i * 3, 9 - i * 3, 3); }
      }
      for (const s of sim.shards) { const x = X(s), y = Y(s); if (s.heart) { L.halo.get(undefined, x, y, 0, 26, 0.5).setTint(0xb6ec48); L.gem.get('heart', x, y, 0, 1); } else L.gem.get('gem_' + Math.floor(t * 9 + s.x) % 4, x, y); }
      for (const m of sim.missiles) { const x = X(m), y = Y(m); L.mis.get('missile_' + ((Math.round((m.a * DEG + 90) / 22.5) % 16 + 16) % 16), x, y); L.shotG.get(undefined, x - Math.cos(m.a) * 7, y - Math.sin(m.a) * 7, 0, 7, 0.8).setTint(0xffa040); }
      for (const d of sim.dragons) { this.body(sim.st.kind, d.trail, sim.st.kind === 'mirage' ? Math.round(sim.st.uLen * 0.7) : sim.st.uLen, d.gap, (0.92 + (sim.st.uR - 22) / 32) * (sim.st.kind === 'mirage' ? 0.8 : 1)); if (sim.st.kind === 'bolt' && dt > 0 && Math.random() < 0.5) this.zaps.push({ t: 0.07, pts: [[d.x, d.y], [d.x + (Math.random() - 0.5) * 120, d.y + (Math.random() - 0.5) * 120]] }); if (sim.st.kind === 'fire' && dt > 0 && d.trail.length && Math.random() < 0.16) { const p = d.trail[Math.floor(Math.random() * d.trail.length)]; this.boom('bs' + (Math.random() < 0.5 ? 0 : 1), p.x + (Math.random() - 0.5) * 24, p.y + (Math.random() - 0.5) * 24, 0.35, 0, 0.7); } if (sim.st.kind === 'ice' && dt > 0) this.sparks(d.x + (Math.random() - 0.5) * 30, d.y + (Math.random() - 0.5) * 30, 1, 0xc4efff, 60); if (sim.st.kind === 'wind' && dt > 0 && Math.random() < dt * 16) this.ring(d.x, d.y, 10, 60, 0.35, 0xc8fff0, 0.6); if (sim.st.kind === 'stone' && dt > 0 && Math.random() < dt * 10) this.chunks('rock1_0', d.x, d.y, 0, 70, 1); if (sim.st.kind === 'dark' && dt > 0 && Math.random() < dt * 6) this.ring(W / 2 + (sim.st.uTwin > 1 ? [-78, 78, 0][d.i % 3] : 0), this.H * 0.36, 190, 12, 0.5, 0x8a5cff, 0.5); if (sim.st.kind === 'iron' && dt > 0) this.sparks(d.x, d.y, 1, 0xffb233, 120); if (sim.st.kind === 'mirage' && dt > 0 && Math.random() < 0.3) this.sparks(d.x, d.y, 1, 0x6ef5dc, 80); }
      for (const d of sim.dragons) if (d.ray) { const c = Math.cos(d.a), q = Math.sin(d.a), x = d.x + c * 34, y = d.y + q * 34, w = 12 + sim.st.uR * 0.4; for (const [m, col, al] of [[2, 0xffb233, 0.25], [1.2, 0xffe794, 0.6], [0.5, 0xffffff, 1]]) { g.lineStyle(w * m * (1 + Math.sin(t * 60) * 0.12), col, al); g.lineBetween(x, y, x + c * 900, y + q * 900); } }
      if (sim.lure) { const q = sim.lure, al = Math.min(1, q.t * 3) * (Math.sin(t * 50) > -0.6 ? 0.75 : 0.3); L.lure.get(sim.ship, q.x + (Math.random() < 0.06 ? 4 : 0), q.y, 0, 1, al).setFlipX(false).setTint(0x6ef5dc); this.circle(q.x, q.y, 0, 30 + Math.sin(t * 6) * 3, 0.35).setTint(0x6ef5dc); }
      const S = sim.shots, F = sim.foe, sf = 'shot_' + sim.ship, sg = GLOW[sim.ship];
      for (let i = 0; i < S.n; i++) { const x = X2(S, i, a), y = Y2(S, i, a); sim.face ? S.w[i] === 9 ? L.mis.get('missile_' + ((Math.round((Math.atan2(S.vy[i], S.vx[i]) * DEG + 90) / 22.5) % 16 + 16) % 16), x, y) : L.shot.get(sf, x, y, 0, S.r[i] / 4) : L.shot.get(sf, x, y); if (!this.lite && i % 2 === 0) L.shotG.get(undefined, x, y, 0, 13, 0.4).setTint(sg); }
      for (let i = 0; i < F.n; i++) { const x = X2(F, i, a), y = Y2(F, i, a); if (this.lite < 2) L.blG.get(undefined, x, y, 0, 14, 0.62).setTint(INKS[this.mono ? 0 : F.c[i]]); const c = this.mono || !F.c[i] ? '' : '_i' + F.c[i]; F.k[i] === 5 && F.age[i] > 0.6 ? L.bl.get('foe' + c, x, y, 0, 1 + Math.sin(t * 30) * 0.18) : F.k[i] === 1 ? L.bl.get('spore' + c, x, y) : F.k[i] === 2 ? L.bl.get('sickle_' + Math.floor(t * 18 + i) % 8 + c, x, y) : sim.face && F.sd[i] === 9 ? L.mis.get('missile_' + ((Math.round((Math.atan2(F.vy[i], F.vx[i]) * DEG + 90) / 22.5) % 16 + 16) % 16), x, y).setTint(0xffb090) : L.bl.get('foe' + c, x, y, 0, sim.face ? F.r[i] / 4 : 1); }
      if (sim.face) this.facing(sim, t, g);
      for (const c of sim.clouds) { const q = Math.min(1, c.t, (4 - c.t) * 4 + 0.2); L.cloud.get(undefined, c.x + Math.sin(t + c.x) * 4, c.y, 0, c.r * 1.25, 0.34 * q).setTint(0x7ad41a); L.cloud.get(undefined, c.x + Math.sin(t * 1.4 + c.y) * 10, c.y + Math.cos(t * 1.7 + c.x) * 9, 0, c.r * 0.55, 0.3 * q).setTint(0xd8ff6a); }
      if (sim.ship === 'kumo' && sim.state !== 'over') for (const q of sim.st.xBrood ? [-1, 1, -1.8, 1.8] : [-1, 1]) L.drone.get('drone', sim.p.x + q * 34, sim.p.y + 4 + Math.sin(t * 5 + q) * 3);
      const me = sim.dragons.some(d => d.me); if (sim.ship === 'hoshi' && !me && sim.state !== 'over') for (let i = sim.scales.length - 1; i >= 0; i--) { const c = sim.scales[i], n = Math.min(7, 3 + Math.floor(i * 5 / sim.scales.length)), live = c.cd <= 0; if (live) L.aura.get(undefined, c.x, c.y, 0, 15, 0.4).setTint(0x9cc4ff); this.pose('star', 's' + n, 'seg', c.x, c.y, c.a, 0.95, live ? 1 : 0.22); }
      const p = sim.p, on = (sim.state !== 'over' || sim.why) && !me, blink = !me && p.inv > 0 && Math.sin(t * 45) > 0.2, lean = Math.max(-1, Math.min(1, (p.tx - p.x + (p.x - p.px) * 8) * 0.03));
      const wear = this.wears?.(sim.ship) || '', look = sim.ship + wear; if (this.shipK !== look) { this.shipK = look; wear ? this.ship.setTexture(this.coat(sim.ship, wear)) : this.ship.setTexture('a', sim.ship); }
      this.ship.setVisible(on).setPosition(p.x, p.y).setAlpha(blink ? 0.35 : 1).setScale(PX * (1 - Math.abs(lean) * 0.16), PX); this.core.setVisible(on || me).setPosition(p.x, p.y); const fl = 0.75 + Math.sin(t * 60) * 0.2; this.flame.setVisible(on).setPosition(p.x, p.y + 31).setScale(0.42 * fl, 0.95 * fl).setTint(sg).setAlpha(0.95);
      this.ghost.setVisible(on && sim.ship === 'kage').setPosition(W - p.x, p.y).setAlpha(sim.st.xVeil && sim.veil <= 0 ? 0.62 : 0.35 + Math.sin(t * 7) * 0.1); if (on && sim.st.xMerge && Math.abs(p.x - W / 2) < 44) L.aura.get(undefined, p.x, p.y, 0, 44, 0.6).setTint(0xa99bf6);
      const guard = (sim.st.phaseCd && p.phase <= 0) || sim.armor; this.shell.setVisible(on && !!guard).setPosition(p.x, p.y).setAlpha(0.6 + Math.sin(t * 4) * 0.2).setTint(sim.armor ? 0xd8ff8a : 0xffffff);
      if (on && sim.ship === 'kabuto' && sim.ram <= 0) L.aura.get(undefined, p.x, p.y - 24, 0, 13 + Math.sin(t * 9) * 3, 0.8).setTint(0xffd24a);
      if (on && sim.fever > 0.2) L.aura.get(undefined, p.x, p.y, 0, 40, Math.min(0.6, sim.fever * 0.5)).setTint(0x66bdf0);
      if (on) for (let o = 0; o < sim.st.orbs; o++) { const q = p.orbA + o * Math.PI; L.orb.get('orb', p.x + Math.cos(q) * 34, p.y + Math.sin(q) * 34, 0, 1, p.orbCd[o] > 0 ? 0.3 : 1); }
      for (const z of this.zaps) { z.t -= dt; for (const [w, c, al] of z.web ? [[1.5, 0xffffff, 0.9]] : [[5, 0x7660d6, 0.5], [2, 0xe8fbff, 1]]) { g.lineStyle(w, c, al * Math.max(0, z.t / 0.14)); g.beginPath(); z.pts.forEach(([x, y], i) => { if (!i) return g.moveTo(x, y); const [u, v] = z.pts[i - 1]; for (const f of [0.25, 0.5, 0.75]) g.lineTo(u + (x - u) * f + (Math.random() - 0.5) * 20, v + (y - v) * f + (Math.random() - 0.5) * 20); g.lineTo(x, y); }); g.strokePath(); } } this.zaps = this.zaps.filter(z => z.t > 0);
      this.effects(dt); this.end();
    }
    facing(sim, t, g) {                              // the other pilot, turned towards you, and what is about to come from the sides
      const L = this.L, r = sim.rival, p = sim.p, H = this.H, mono = this.mono, up = sim.phase !== 'end' || sim.lastWin !== true;
      for (let i = 0; i < 18; i++) { g.fillStyle(0xffffff, 0.1); g.fillRect(i * 20 + (t * 14) % 20 - 10, H / 2 - 0.75, 9, 1.5); }
      for (const w of sim.warns) if (w.t < 0.75) for (const [s, y, al] of [[w.s, w.y, 1], [-w.s, H - w.y, 0.35]]) { const x = s > 0 ? 3 : W - 3, q = (Math.sin(t * 34) > 0 ? 1 : 0.45) * al; g.fillStyle(INKS[mono ? 0 : 3], q); for (let i = 0; i < 4; i++) g.fillRect(x + s * i * 2 - 1, y - 6 + i * 1.5, 2, 12 - i * 3); }
      const pip = (x, y, hp, mx, c) => { const n = Math.min(12, mx), w = 6, X = x - (n * w - 1.5) / 2; for (let i = 0; i < n; i++) { g.fillStyle(0x0a0610, 0.8); g.fillRect(X + i * w - 1, y - 1, 6.5, 5); g.fillStyle(i < hp ? c : 0x4b2a3a, 1); g.fillRect(X + i * w, y, 4.5, 3); } };
      if (r.hp > 0) {
        const ok = sim.aimed, k = 31 + Math.sin(t * 6); g.fillStyle(ok ? 0xffd24a : 0x9a8aa8, ok ? 0.95 : 0.3); if (sim.phase === 'fight') for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillRect(r.x + a * k - (a > 0 ? 7 : 0), r.y + b * k - 1, 7, 2); g.fillRect(r.x + a * k - 1, r.y + b * k - (b > 0 ? 7 : 0), 2, 7); }      // gold corners: my guns reach him from here
        L.shotG.get(undefined, r.x, r.y - 26, 0, 16, 0.5 + Math.sin(t * 60) * 0.1).setTint(GLOW[r.ship]); L.lure.get(r.ship, r.x, r.y, Math.PI, 1, r.hit > 0 && Math.sin(t * 60) > 0 ? 0.35 : 1).setFlipX(false).setTint(0xffffff); if (r.ship === 'kage') L.lure.get(r.ship, W - r.x, r.y, Math.PI, 1, 0.35).setFlipX(false).setTint(0xffffff);
        for (let o = 0; o < (r.up.orbs || 0); o++) { const q = -t * 3 + o * Math.PI; L.orb.get('orb', r.x + Math.cos(q) * 34, r.y + Math.sin(q) * 34); } pip(r.x, r.y - 40, r.hp, r.mx, 0xff6a4a);
      }
      if (sim.hp > 0) pip(p.x, p.y + 36, sim.hp, sim.maxHp, sim.hp <= 1 && Math.sin(t * 14) > 0 ? 0xffffff : 0xffc83d);
      for (const d of sim.wyrms) if (d.t < 0) { const q = Math.sin(t * 36) > 0 ? 0.85 : 0.35; g.fillStyle(0xff4a3a, q); for (let i = 0; i < 6; i++) g.fillRect(d.x - 12 + i * 2, 64 + i * 2, 24 - i * 4, 2); L.fxG.get(undefined, d.x, 40, 0, 40, 0.5 * q).setTint(0xff4a3a); } else this.body(d.kind || KINDOF[r.ship], d.trail, 16, d.gap || 1, 0.95);
    }
    cradle(sim, t, g) {                              // the line to hold, and what sleeps behind it
      const f = sim.wall / sim.wallMax, y = sim.line, c = f > 0.6 ? 0x6ef5dc : f > 0.3 ? 0xffb233 : 0xff4a3a, hit = this.wallHit = Math.max(0, (this.wallHit || 0) - 0.03), n = 24;
      if (f > 0) { for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * W, on = i / n < f, a = on ? 0.55 + 0.25 * Math.sin(t * 5 - i * 0.6) + hit * 0.4 : 0.12; g.fillStyle(c, a); g.fillRect(x - 6.5, y - 1.5, 13, 3); if (on) { g.fillStyle(c, a * 0.22); g.fillRect(x - 6.5, y - 9, 13, 7.5); } } g.fillStyle(c, 0.04 + hit * 0.14); g.fillRect(0, y, W, this.H - y); }
      const L = this.L, ey = this.H - 46, b = 1 + Math.max(0, Math.sin(t * 2.6)) ** 6 * 0.04; L.halo.get(undefined, W / 2, ey, 0, 58, 0.3 + Math.max(0, Math.sin(t * 2.6)) ** 6 * 0.25).setTint(0xffc83d); L.inn.get('egg', W / 2, ey, sim.why ? Math.sin(t * 30) * 0.08 : 0, b);
    }
    beams(sim, t) {                                  // a thin line while it aims, then the ray itself, in the colour of danger
      const r = this.rays; r.clear();
      for (const b of sim.beams) {
        const ink = INKS[this.mono ? 0 : b.c || 0], pale = PALE[this.mono ? 0 : b.c || 0];
        const c = Math.cos(b.a), s = Math.sin(b.a), X = b.x + c * b.len, Y = b.y + s * b.len;
        if (b.t < 0) {
          const near = 1 + b.t / b.tele; if (b.a1 !== undefined) { r.lineStyle(PX, ink, 0.35 + 0.4 * near); for (let u = 30; u < 900; u += 26) r.lineBetween(b.x + Math.cos(b.a1) * u, b.y + Math.sin(b.a1) * u, b.x + Math.cos(b.a1) * (u + 12), b.y + Math.sin(b.a1) * (u + 12)); }
          if (b.w > 20) { r.fillStyle(ink, (0.1 + 0.2 * near) * (Math.sin(t * 40) > 0 ? 1 : 0.55)).fillRect(b.x - b.w / 2, 0, b.w, this.H); r.lineStyle(PX, ink, 0.7); r.lineBetween(b.x - b.w / 2, 0, b.x - b.w / 2, this.H); r.lineBetween(b.x + b.w / 2, 0, b.x + b.w / 2, this.H); continue; }
          r.lineStyle(b.t > -0.58 ? 3 : PX, ink, b.t > -0.58 ? (Math.sin(t * 60) > 0 ? 0.9 : 0.35) : 0.3 + near * 0.4); r.lineBetween(b.x, b.y, X, Y);
        } else { const f = Math.min(1, b.t * 14, (b.dur - b.t) * 10), w = b.w * f; for (const [m, col, al] of b.w > 20 ? [[1.25, ink, 0.22], [1, ink, 0.72], [0.34, pale, 0.9]] : [[2.6, ink, 0.22], [1.5, ink, 1], [0.7, 0xffffff, 1]]) { r.lineStyle(Math.max(0.5, w * m * (1 + Math.sin(t * 70) * 0.08)), col, al); r.lineBetween(b.x, b.y, X, Y); } this.L.fxG.get(undefined, X, Y, 0, b.len < 1100 ? 30 : 1, 0.8 * f).setTint(ink); this.L.fxG.get(undefined, b.x, b.y, 0, 24, 0.9 * f).setTint(pale); }
      }
    }
    train(e, x, y, t, dt, g, paint, sim) {           // locomotive, wagons behind it, two escorts beside it
      const L = this.L, R = e.rush, A = e.alt ? '_alt' : '', lamp = e.alt ? 0x6effd8 : 0xffe2a0;
      if (R && e.tele) { const w = 92; g.fillStyle(0xffd24a, (0.1 + e.tele * 0.16) * (Math.sin(t * 34) > 0 ? 1 : 0.5)).fillRect(R.x - w / 2, y + 60, w, this.H); g.fillStyle(0xffd24a, 0.75); for (let q = (t * 260) % 54; q < this.H; q += 54) if (y + 70 + q < this.H) for (let i = 0; i < 9; i++) g.fillRect(R.x - 27 + i * 6, y + 70 + q + (4 - Math.abs(i - 4)) * 6, 6, 11); }
      L.halo.get(undefined, x, y + 10, 0, 130, 0.35 + (e.warn || 0) * 0.35).setTint(e.alt ? 0xa060ff : 0xff6a2a); L.halo.get(undefined, x - 20, y + 110, 0, 46, 0.5).setTint(lamp); L.halo.get(undefined, x + 20, y + 110, 0, 46, 0.5).setTint(lamp);
      const shake = R?.v ? (Math.random() - 0.5) * 3 : 0; for (let i = 2; i > 0; i--) L.foe.get('voiture' + A, x + shake, y - 20 - i * 145, 0, 1).setFlipX(false).setTintMode(P.TintModes.MULTIPLY).setTint(0xffffff);
      const out = Math.min(900, (e.esc || 0) ** 2 * 260); if (out < 700 && !(R?.v)) for (const q of [0, 1]) L.foe.get('escorte' + A, W / 2 + (q ? 120 : -120), y + Math.sin(e.t * 0.8 + q * 2.4) * 34 - out, 0, 1).setFlipX(false).setTintMode(P.TintModes.MULTIPLY).setTint(0xffffff);
      L.foe2.get('loco' + e.phase + A, x + shake, y, 0, 1).setFlipX(false).setTintMode(P.TintModes.MULTIPLY).setTint(e.ice > 0 ? 0x86d8ff : e.venom > 0.8 ? 0xc6ff86 : e.shield ? 0xb0a8a8 : 0xffffff); if (e.flash > 0) L.fxG.get(undefined, x, y, 0, 30, 0.9).setTint(0xffe2b0);
      if (e.shield) this.circle(x, y, 0, 72 + Math.sin(t * 5) * 3, 0.5).setTint(0x66bdf0); if (e.phase && dt > 0 && Math.random() < dt * 9) this.boom('bs' + (Math.random() < 0.5 ? 0 : 1), x + (Math.random() - 0.5) * 90, y + (Math.random() - 0.5) * 170, 0.4);
      if (dt > 0 && Math.random() < dt * 26) { const q = Math.random() < 0.5 ? -1 : 1; this.bits.push({ x: x + q * 40, y: y + (Math.random() - 0.5) * 160, vx: q * (30 + Math.random() * 60), vy: -160 - Math.random() * 240, t: 0, d: 0.3 + Math.random() * 0.3, tint: e.alt ? 0x8affe0 : 0xffc060 }); }
      if (e.warn > 0) L.fxG.get(undefined, x, y + 4, 0, 20 + e.warn * 40, e.warn * 0.85).setTint(0xffd9a0);
    }
  };
}
export const INKS = [0xff2e88, 0x7dff2a, 0xff7414, 0xb06cff], PALE = [0xffc0d8, 0xe2ffc8, 0xffe0b8, 0xe6d4ff];
const X2 = (s, i, a) => s.px[i] + (s.x[i] - s.px[i]) * a, Y2 = (s, i, a) => s.py[i] + (s.y[i] - s.py[i]) * a;
