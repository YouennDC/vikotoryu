// sim.js: all the rules of the game, with no engine and no page. Bots play it in Node, render.js draws it.
import { Bullets } from './bullets.js';
import { patterns, Emitter, layersFor, EVO } from './patterns.js';
import { heatOf } from './pact.js';
import { Rank } from './rank.js';
import { stats, drawCards, drawRares, BONUS } from './upgrades.js';
import { lessonOf, open as openStep, train } from './drill.js';
import { SHIPS } from './ships.js';
import { ALT } from './variants.js';
import { calendar, plan as surprise, run as runSurprise, ACE } from './surprises.js';
import { missionOf, SIEGE, lend } from './modes.js';

export const W = 360;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// min..max bound the hidden rank; the floor climbs by `climb` in every room, so playing badly never makes the end easy
export const LEVELS = {
  facile: { min: 0, climb: 0.02, max: 0.5, targetGap: 45, perHit: 0.06, hp: 2 },
  normal: { min: 0.18, climb: 0.058, max: 1.1, targetGap: 28, perHit: 0.05, hp: 0 },
  difficile: { min: 0.36, climb: 0.075, max: 1.25, targetGap: 20, perHit: 0.05, hp: 0 },
};
// flags: small = a swarm, not a target that holds the wave back; cover = drifts, blocks every shot; ground = fixed to the terrain
export const KINDS = {
  dart: { hp: 2.4, r: 12, score: 50, small: 1, swarm: 1, gems: 1 },
  saucer: { hp: 17, r: 24, score: 250, fire: 'fan', hover: [110, 220], gems: 5 },
  spinner: { hp: 22, r: 22, score: 300, fire: 'spiral', hover: [120, 210], gems: 5 },
  pulsar: { hp: 25, r: 23, score: 300, fire: 'ring', hover: [110, 230], gems: 5 },
  herse: { hp: 38, r: 34, score: 450, fire: 'curtain', hover: [70, 85], gems: 7 },
  comet: { hp: 11, r: 17, score: 200, gems: 4 },
  rock3: { hp: 20, r: 31, score: 60, cover: 1, gems: 2 }, rock2: { hp: 8, r: 19, score: 40, cover: 1, gems: 1 }, rock1: { hp: 3, r: 11, score: 20, cover: 1, gems: 1 },
  pod: { hp: 40, r: 24, score: 600, pod: 1, gems: 8 },
  boss: { hp: 760, r: 60, score: 10000, boss: 1, gems: 30 },
  chute: { hp: 7, r: 16, score: 40, cover: 1, gems: 1 }, cargo: { hp: 25, r: 33, score: 800, gems: 10 }, ace: { hp: 62, r: 19, score: 2000, fire: 'fan', gems: 14 },
  rapt: { hp: 7.5, r: 20, score: 350, small: 1, gems: 4 },
  wasp: { hp: 2.6, r: 12, score: 60, small: 1, swarm: 1, gems: 1 },
  beetle: { hp: 24, r: 27, score: 350, fire: 'scatter', hover: [110, 200], gems: 6 },
  moth: { hp: 16, r: 24, score: 300, fire: 'spores', hover: [100, 230], gems: 5 },
  mantis: { hp: 24, r: 26, score: 400, fire: 'sickle', hover: [100, 180], gems: 6 },
  spitter: { hp: 18, r: 24, score: 300, fire: 'bloom', ground: 1, gems: 5 },
  centi: { hp: 6, r: 14, score: 80, small: 1, gems: 1 }, centih: { hp: 14, r: 17, score: 300, small: 1, gems: 5 },
  thorn: { hp: 7, r: 15, score: 30, cover: 1, gems: 1 },
  puff: { hp: 6, r: 23, score: 120, small: 1, gems: 2 },
  snapper: { hp: 44, r: 25, score: 700, pod: 1, gems: 8 },
  queen: { hp: 760, r: 58, score: 15000, boss: 1, gems: 35 },
  twin: { hp: 64, r: 26, score: 1500, mini: 1, gems: 9, list: ['fan', 'ring', 'lances', 'scatter'] },
  toad: { hp: 165, r: 36, score: 3000, mini: 1, gems: 18, list: ['scatter', 'spores', 'bloom'] },
  kasa: { hp: 78, r: 42, score: 3000, mini: 1, gems: 18, list: ['spiral', 'croix', 'rose'] },
  rodeur: { hp: 13, r: 21, score: 450, fire: 'fan', gems: 6, fresh: 1 },
  totem: { hp: 19, r: 27, score: 600, fire: 'spores', hover: [120, 210], gems: 7, fresh: 1 },
  spectre: { hp: 11, r: 21, score: 550, gems: 7, fresh: 1 },
  moto: { hp: 2.8, r: 12, score: 70, small: 1, swarm: 1, gems: 1 },
  auto: { hp: 8, r: 24, score: 40, cover: 1, gems: 1 },
  vigie: { hp: 15, r: 22, score: 300, fire: 'verrou', hover: [110, 220], gems: 5 },
  rotor: { hp: 23, r: 26, score: 400, fire: 'helice', hover: [110, 210], gems: 6 },
  toit: { hp: 17, r: 25, score: 350, fire: 'rayon', ground: 1, gems: 5 },
  brouil: { hp: 13, r: 21, score: 400, jam: 1, hover: [130, 220], gems: 6 },
  fourgon: { hp: 38, r: 34, score: 500, fire: 'grille', hover: [80, 100], gems: 8 },
  oni: { hp: 26, r: 28, score: 500, fire: 'croix', hover: [110, 190], gems: 7 },
  wagon: { hp: 8, r: 21, score: 120, small: 1, gems: 2 },
  affut: { hp: 42, r: 23, score: 700, pod: 1, gems: 8 },
  express: { hp: 800, r: 50, score: 20000, boss: 1, gems: 40 },
};
// the colour of a shot says who fired it: 0 machines, 1 living things, 2 heavy engines, 3 pure energy
export const INK = { chute: 0, wasp: 1, beetle: 1, moth: 1, mantis: 1, spitter: 1, centi: 1, centih: 1, puff: 1, snapper: 1, queen: 1, toad: 1, totem: 1, herse: 2, fourgon: 2, oni: 2, wagon: 2, affut: 2, express: 2, kasa: 2, spinner: 3, pulsar: 3, rotor: 3, toit: 3, spectre: 3, twin: 3, brouil: 3 };
const SOLO = ['machoire', 'voies', 'volets', 'fourche'];             // laser attacks fill the screen: nothing else runs with them
export const SCROLL = 40;                             // the jungle floor moves this many units a second
const GROUP = { dart5: 1, dart8: 1, wasp6: 1, wasp9: 1, centi: 1, vineL: 1, vineR: 1, moto6: 1, moto9: 1, convoi: 1 };
export const RAILS = [60, 120, 180, 240, 300], TELE = 1.25;          // the express picks one of these tracks, and says so first
// a path between rooms: one is safe, the other pays better
export const MODS = {
  libre: { name: 'Voie libre', text: 'Rien à signaler.' },
  abri: { name: 'Raccourci', text: 'Salle courte et un point réparé, mais pas de carte.' },
  traque: { name: 'Traque', risk: 1, text: 'Un élite de plus. Une carte de plus.' },
  filon: { name: 'Filon', risk: 1, text: 'Plus d’essaims. Éclats doublés.' },
  orage: { name: 'Orage', risk: 1, text: 'Tirs plus rapides. Le dragon se charge deux fois plus vite.' },
};
// one entry per universe: seven rooms, the first and the last are fixed, the five others are drawn from the pool
export const WORLDS = [
  {
    id: 'espace', name: 'L’espace', boss: 'boss', pods: 'pod', bossName: 'Station Kuroboshi', mini: ['twin', 'twin'], miniName: 'Les jumeaux Kagami', first: 'approche', swarm: 'dart8',
    rooms: {
      approche: { name: 'L’approche', waves: ['dart5', 'saucer dart5', 'rock3 rock3 dart5', 'saucer saucer', 'pulsar dart5', 'saucer dart8'] },
      ceinture: { name: 'La ceinture', waves: ['rock3 rock3 rock3', 'rock3 rock3 dart8', 'rock3 rock3 comet', 'rock3 rock3 saucer', 'rock3 rock3 rock3 dart5', 'rock3 saucer comet'] },
      patrouille: { name: 'La patrouille', waves: ['saucer dart5', 'saucer saucer', 'dart5 dart8', 'saucer pulsar', 'saucer saucer comet', 'saucer spinner dart5'] },
      pulsars: { name: 'Les pulsars', waves: ['pulsar dart5', 'pulsar rock3 rock3', 'pulsar pulsar', 'pulsar dart5 dart5', 'pulsar spinner', 'pulsar comet comet'] },
      cometes: { name: 'Les comètes', waves: ['comet comet', 'comet comet dart5', 'comet comet saucer', 'comet comet comet', 'comet comet spinner', 'comet comet pulsar'] },
      nebuleuse: { name: 'La nébuleuse', waves: ['spinner dart5', 'spinner dart8', 'spinner spinner', 'spinner saucer', 'spinner pulsar rock3', 'spinner dart5 comet'] },
      blocus: { name: 'Le blocus', waves: ['herse', 'saucer dart8', 'herse rock3', 'pulsar comet', 'herse dart5', 'saucer saucer'] },
    },
    extra: ['saucer pulsar dart5', 'spinner comet comet', 'pulsar rock3 rock3', 'saucer spinner', 'comet comet dart8', 'saucer saucer dart5'],
    sky: { approche: 0, ceinture: 1, pulsars: 2, cometes: 3, patrouille: 4, nebuleuse: 4, blocus: 5, boss: 6 },
    script: [['fan', 'ring', 'lances'], ['curtain', 'spiral', 'ring', 'lances'], ['rose', 'fan', 'curtain', 'lances']],
  },
  {
    id: 'jungle', name: 'La jungle', boss: 'queen', pods: 'snapper', bossName: 'Reine Dokubana', mini: ['toad'], miniName: 'Kaeru, le crapaud', first: 'canopee', swarm: 'wasp9',
    rooms: {
      canopee: { name: 'La canopée', waves: ['wasp6', 'moth wasp6', 'beetle', 'vineL moth', 'wasp9 beetle', 'spitter moth'] },
      fleuve: { name: 'Le fleuve', waves: ['centi', 'spitter wasp6', 'centi moth', 'spitter spitter', 'centi beetle', 'moth moth'] },
      ruines: { name: 'Les ruines', waves: ['spitter spitter', 'mantis', 'spitter wasp9', 'mantis vineR', 'spitter spitter beetle', 'mantis wasp6'] },
      marais: { name: 'Le marais', waves: ['puff puff puff', 'puff puff moth', 'vineL beetle', 'puff puff centi', 'vineR vineL moth', 'puff puff mantis'] },
      champignons: { name: 'Les spores', waves: ['moth', 'moth puff puff', 'moth moth', 'moth wasp9', 'moth spitter puff', 'moth mantis'] },
      gorge: { name: 'La gorge', waves: ['vineL wasp6', 'vineR beetle', 'vineL vineR', 'mantis wasp9', 'vineL spitter', 'beetle beetle'] },
      nid: { name: 'Le nid', waves: ['wasp6 wasp6', 'centi wasp6', 'beetle moth', 'wasp9 wasp9', 'centi centi', 'mantis beetle'] },
    },
    extra: ['mantis moth', 'beetle spitter wasp6', 'centi puff puff', 'moth beetle', 'vineL vineR wasp9', 'mantis spitter'],
    script: [['bloom', 'spores', 'scatter'], ['petals', 'sickle', 'spores', 'curtain'], ['petals', 'rose', 'sickle', 'scatter']],
    sky: { canopee: 7, fleuve: 8, ruines: 9, marais: 10, champignons: 11, gorge: 12, nid: 7, boss: 13 },
  },
  {
    id: 'ville', name: 'La ville', boss: 'express', pods: 'affut', bossName: 'Express Tetsuja', mini: ['kasa'], miniName: 'Karakasa, l’ombrelle', first: 'toits', swarm: 'moto9',
    rooms: {
      toits: { name: 'Les toits', waves: ['moto6', 'vigie moto6', 'rotor', 'auto auto vigie', 'toit moto6', 'rotor vigie'] },
      avenue: { name: 'L’avenue', waves: ['auto auto auto', 'auto auto moto9', 'convoi', 'auto auto rotor', 'convoi auto auto', 'auto vigie vigie'] },
      marche: { name: 'Le marché de nuit', waves: ['moto9', 'vigie vigie', 'moto6 oni', 'brouil vigie vigie', 'moto9 rotor', 'oni moto6'] },
      canaux: { name: 'Les canaux', waves: ['convoi', 'rotor rotor', 'toit convoi', 'brouil rotor', 'toit toit', 'rotor convoi'] },
      fonderies: { name: 'Les fonderies', waves: ['fourgon', 'oni', 'auto auto oni', 'fourgon moto6', 'brouil oni', 'fourgon toit'] },
      gare: { name: 'La gare de verre', waves: ['convoi moto6', 'toit toit', 'convoi vigie', 'fourgon', 'toit brouil vigie', 'convoi oni'] },
      tour: { name: 'La tour relais', waves: ['toit toit', 'brouil toit toit', 'vigie toit', 'rotor toit', 'brouil fourgon', 'toit auto oni'] },
    },
    extra: ['oni vigie', 'rotor auto auto', 'brouil rotor vigie', 'toit convoi', 'fourgon moto6', 'oni toit'],
    script: [['verrou', 'croix', 'grille'], ['machoire', 'helice', 'voies', 'croix', 'volets', 'verrou'], ['machoire', 'rose', 'voies', 'helice', 'volets', 'croix']],
    sky: { toits: 14, avenue: 15, marche: 16, canaux: 17, fonderies: 18, gare: 19, tour: 21, boss: 20 },
  },
];
export const ROOMS_PER_WORLD = 7, FINAL = WORLDS.length * 7 - 1;

export function rngOf(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export class Sim {
  constructor({ H = 780, seed = 1, level = 'normal', adaptive = true, rank = 0.25, help = 0, ship = 'hayabusa', world = 0, save = null, daily = null, pact = {}, guide = 0, mode = null, ch = 0, kit = {}, drill = false, remix = 0 } = {}) {
    const L = LEVELS[level], q = this.q = mode ? missionOf(mode, ch) : null; if (q) { seed = q.seed || seed; world = Math.floor(q.course(0).r / 7); }
    if (save) ship = save.ship;
    Object.assign(this, { L, ship, H, seed, level, adaptive, t: 0, ev: [], state: 'room', cards: null, daily, pact, grave: [], guide, moved: 0, mod: 'libre', left: [], extra: 0, dealt: 0, beams: [], lure: null, lureCd: 2, mini: null, rare: false, remix, kit, rolls: kit.relance || 0, drill: null });
    this.rng = rngOf(seed);
    this.rank = new Rank({ ...L, start: clamp(rank, L.min, L.max) });
    this.up = {}; this.score = 0; this.combo = 0; this.comboT = 0; this.kills = 0; this.grazes = 0; this.ultis = 0; this.hits = [];
    this.room = q ? q.course(0).r : world * 7; this.from = world; this.at = 0; this.saved = this.lost = 0; this.inn = []; this.due = 0; this.goal = ''; this.wall = this.wallMax = q?.wall || 0; if (q) for (const c of lend(q.gear)) { this.up[c] = (this.up[c] || 0) + 1; if (c === 'hull') { this.maxHp++; this.hp++; } } this.gems = 0; this.maxHp = SHIPS[ship].hp + L.hp + help + (kit.rivets ? 1 : 0); this.hp = this.maxHp;
    this.charge = Math.max(0.35, this.ember); this.met = []; this.sup = null; this.party = calendar(rngOf(seed * 7 + 501));
    this.plan = []; WORLDS.forEach((w, n) => {
      const names = Object.keys(w.rooms).slice(1), r = rngOf(seed + 99 + n * 1000), p = [w.first];
      while (p.length < 6) p.push(names.splice(Math.floor(r() * names.length), 1)[0]);
      this.plan.push(...p, 'boss'); this.left[n] = names[0];
    });
    if (save) for (const k of ['up', 'score', 'room', 'hp', 'maxHp', 'charge', 't', 'kills', 'grazes', 'ultis', 'hits', 'gems', 'from', 'plan', 'left', 'mod', 'daily', 'alch', 'pact', 'reborn', 'dealt', 'met', 'kit', 'rolls', 'remix']) if (save[k] !== undefined) this[k] = save[k];
    if (save) this.rank.value = save.rank;
    this.shots = new Bullets(500, ['d', 'pc', 'last', 'life', 'w']); this.foe = new Bullets(1200, ['gz', 'k', 'age', 'a0', 'rg', 'sd', 'c']); this.foe.beam = o => this.addBeam(o);
    this.p = { x: W / 2, y: H * 0.78, px: W / 2, py: H * 0.78, tx: W / 2, ty: H * 0.78, inv: 1.5, fire: 0, mis: 0, phase: 0, orbA: 0, orbCd: [0, 0] };
    this.enemies = []; this.shards = []; this.missiles = []; this.dragons = [];
    this.stasis = 0; this.scales = []; this.hitN = 0; this.fragN = 0; this.swiftN = 0; this.veil = 0; this.calmT = 0; this.starN = 0; this.alch ??= 0;
    this.fever = 0; this.clouds = []; this.ram = 0; this.webCd = 0; this.restat();
    this.picks = save ? 0 : (ship === 'hayabusa' ? 1 : 0) + (q ? q.picks : [0, 5, 8][world]);             // cards to choose before take-off
    if (drill) { this.drill = { steps: lessonOf(ship) }; this.picks = 0; this.startRoom(); this.waves = []; this.sup = null; this.ev.length = 0; openStep(this, 0); return; }
    if (this.picks) this.deal(); else this.startRoom();
  }
  get ember() { return [0, 0.6, 0.8, 1][this.kit.braise || 0]; }
  get world() { return Math.floor(this.room / 7); }
  get W() { return WORLDS[this.world]; }
  get step7() { return this.room % 7; }
  get sky() { return this.W.sky?.[this.plan[this.room]] ?? this.room; }
  get depth() { return this.q?.endless ? this.at * 1.6 : this.room; }
  get alt() { return this.q ? this.q.id === 'histoire' || (this.q.endless && this.at > 8) || (this.q.forever && this.at > 5) : !!this.remix && rngOf(this.seed * 3 + this.world * 71)() < 0.5; }      // the repainted machines
  get bossName() { return this.alt ? ALT[this.W.boss].name : this.W.bossName; }
  get miniName() { return this.alt ? ALT[this.W.mini[0]].name : this.W.miniName; }
  get fury() { return !this.q?.forever || this.at < 6 ? 0 : this.at < 12 ? 1 : 2 + Math.floor((this.at - 12) / 4); }      // laps of the arena: worse attacks, never more hull
  law(id) { const f = this.fury; return Math.max(this.pact[id] || 0, f ? { boss: 3, speed: Math.min(9, f * 3), arms: Math.min(2, f), revenge: f > 1 ? 1 : 0, heal: 2 }[id] || 0 : 0); }
  // in later laps a hull is worth a fixed time, whatever the pilot has collected: measured on the fights just won
  pace() { const L = this.lap ??= { t: 0, hp: 0, rate: [0, 0] }, i = this.at % 2; if (L.t > 1 && L.hp) { const r = L.hp / L.t, j = 1 - i; L.rate[j] = L.rate[j] ? L.rate[j] * 0.4 + r * 0.6 : r; } L.t = L.hp = 0; const n = i ? 1 : this.W.mini.length, base = KINDS[i ? this.W.boss : this.W.mini[0]].hp * n * this.q.grow(this.at); this.thick = this.fury && L.rate[i] ? clamp(L.rate[i] * (i ? 55 : 28) / base, 0.7, 60) : 1; }
  aid(dt) {                                                     // a boss that is losing calls for help: it never stands there alone
    const f = this.fury || (this.level === 'difficile' && this.boss?.phase ? 0.5 : 0), lead = this.boss && !this.boss.dead ? this.boss : this.miniHp > 0 ? this.mini.find(e => !e.dead) : null; if (this.q?.forever && lead) { const L = this.lap; L.t += dt; L.hp = this.boss ? this.boss.max : this.mini.reduce((a, e) => a + e.max, 0); } if (!f || !lead || lead.t < 6 || lead.rush) return;
    if ((this.aidT = (this.aidT ?? 5) - dt) > 0 || this.enemies.filter(e => !e.main && !KINDS[e.kind].pod && !KINDS[e.kind].mini).length > 3 + f) return; this.aidT = f < 1 ? 13 : Math.max(4.5, 10 - f * 1.5); const k = this.aidN = (this.aidN || 0) + 1, g = this.rng;
    if (f < 1 || k % 3 === 1) this.group(this.W.swarm); else if (k % 3 === 2) { for (const w of this.W.extra[Math.floor(g() * this.W.extra.length)].split(' ')) if (!GROUP[w] && !KINDS[w].cover) this.add(w, 50 + g() * (W - 100), -40); } else for (let i = 0; i < 1 + f; i++) this.add(i % 2 ? 'spectre' : 'comet', 60 + g() * (W - 120), i % 2 ? 150 : -40 - i * 30);
    this.emit('aid', { x: lead.x, y: lead.y });
  }
  get danger() { return heatOf(this.pact); }
  get extreme() { return this.law('boss') > this.world; }
  get mend() { return this.law('heal') ? 1 : 2; }
  get aim() { return this.lure || this.p; }                     // enemies shoot at the fox's decoy while it stands
  get luck() { return 0.4 + (this.kit.esprit ? 0.1 * this.kit.esprit : 0); }
  reroll() { if (this.state !== 'choice' || !(this.rolls > 0)) return false; this.rolls--; this.deal(); return true; }
  deal() { const g = rngOf(this.seed * 13 + this.room * 977 + this.dealt++ * 31); this.cards = this.rare ? drawRares(this.up, g, this.ship, this.luck) : drawCards(this.up, g, this.law('cards'), this.ship, this.luck); this.cards = this.cards.filter((id, i, l) => id && l.indexOf(id) === i); for (const b of BONUS) if (this.cards.length < 3 - (this.law('cards') ? 1 : 0)) this.cards.push(b.id); this.state = 'choice'; this.emit('choice'); }      // same seed, same cards: a daily run is the same for everyone
  advance() {                                                   // three times per universe, two ways lead on
    if (this.q) { this.at++; this.mod = 'libre'; this.room = this.q.course(this.at).r; this.restat(); return this.startRoom(); }
    this.room++; this.mod = 'libre'; const n = this.step7; this.restat(); if (n !== 1 && n !== 3 && n !== 5) return this.startRoom();
    const g = rngOf(this.seed * 17 + this.room * 311), risky = ['traque', 'filon', 'orage'];
    this.routes = [{ id: this.plan[this.room], mod: g() < 0.45 && n !== 3 ? 'abri' : 'libre' }, { id: this.left[this.world], mod: risky[Math.floor(g() * 3)] }]; this.state = 'route'; this.emit('route');
  }
  takeRoute(i) { const r = this.routes[i]; if (i) { this.left[this.world] = this.plan[this.room]; this.plan[this.room] = r.id; } this.mod = r.mod; this.startRoom(); }
  restat() { this.st = stats(this.up, this.hp, this.ship, this.kit); }
  emit(t, o = {}) { if (this.drill?.c) this.drill.c[t] = (this.drill.c[t] || 0) + 1; if (this.ev.length < 400) this.ev.push({ t, ...o }); }
  snapshot() {
    const o = { v: 2, ship: this.ship, seed: this.seed, level: this.level, adaptive: this.adaptive, rank: this.rank.value };
    for (const k of ['up', 'score', 'room', 'hp', 'maxHp', 'charge', 't', 'kills', 'grazes', 'ultis', 'hits', 'gems', 'from', 'plan', 'left', 'mod', 'daily', 'alch', 'pact', 'reborn', 'dealt', 'met', 'kit', 'rolls', 'remix']) o[k] = structuredClone(this[k]);
    return o;
  }

  // ---------- rooms ----------
  startRoom() {
    this.sup = null; if (this.q?.forever) this.pace();
    const q = this.q, c = q?.course(this.at); this.rng = rngOf(this.seed * 31 + this.room * 7919 + this.at * 131);        // each room has its own seed: a resumed run is the same
    const id = this.plan[this.room], n = this.step7, w = this.W;
    this.rank.min = Math.min(this.rank.max, this.L.min + this.L.climb * n + [0, 0.06, 0.19][this.world]); if (q) this.rank.min = Math.min(this.rank.max, this.L.min + q.floor(this.at)); this.rank.add(0); this.goal = c?.goal || ''; this.inn = []; this.due = 0; this.soulT = 1; this.souls0 = 0;
    this.armor = this.ship === 'genbu' || !!this.up.rShell; this.mini = null; this.rare = false; if (this.up.rHaste) this.charge = Math.max(this.charge, 0.5); this.healed = false; this.roomHits = 0; this.clouds = []; this.vineT = 6; this.beams = []; this.lure = null; this.rushT = 5;
    this.state = 'room'; this.wave = 0; this.waveT = 1.6; this.gap = 1; this.clearT = 0; this.boss = null;
    if (n === 0 || q) this.emit('world', { world: this.world, name: w.name, quiet: q && this.at && Math.floor(q.course(this.at - 1).r / 7) === this.world }); if (this.room === 7) this.emit('feat', { id: 'jungle' }); if (this.room === 14) this.emit('feat', { id: 'city' });
    if (id === 'boss') { this.emit('feat', { id: ['reach', 'reach2', 'reach3'][this.world] }); this.waves = []; this.bossT = 3.2; this.emit('bossWarn'); this.emit('room', { name: this.bossName, boss: true }); return; }
    const R = w.rooms[id];
    this.waves = R.waves.map(v => v.split(' '));
    if (q) return this.missionRoom(q, c, R);
    for (let i = 0; i < (n >= 4 ? 4 : n >= 2 ? 3 : n >= 1 ? 2 : 1); i++) this.waves.push(w.extra[Math.floor(this.rng() * w.extra.length)].split(' '));
    if (this.mod === 'abri') this.waves.length = 5;
    const fresh = this.law('blood'), all = ['rodeur', 'totem', 'spectre']; this.grave = []; if (fresh && n) for (const i of fresh > 1 ? [1, 2, 4, 6] : [1, 4]) this.waves[i]?.push(fresh > 1 && this.rng() < 0.5 ? all[Math.floor(this.rng() * 3)] : all[this.world]);
    if (n === 3) { this.waves.length = 5; this.waves.push(['@']); }      // the fourth room ends with a duel
    this.sup = surprise(this);
    this.emit('room', { name: R.name });
  }
  missionRoom(q, c, R) {
    const g = this.rng; if (c.only) { this.waves = [['@']]; this.waveT = 1.2; return this.emit('room', { name: this.miniName, fight: 1 }); }
    if (c.goal === 'garder') { const L = SIEGE[this.world], n = c.duel ? 3 : q.size(this.at), hard = Math.min(L.length - 6, Math.floor(this.at * 0.8)); let last = -1; this.waves = Array.from({ length: n }, () => { let i; do i = Math.floor(g() * (6 + hard)); while (i === last); last = i; return L[i].split(' '); }); this.creep = q.creep(this.at); }
    else if (c.goal === 'sauver') { this.waves = this.waves.slice(0, 6); if (q.ch >= 0) this.waves.push(this.W.extra[Math.floor(g() * this.W.extra.length)].split(' ')); this.souls0 = q.souls(this.at); }
    else { this.waves.length = Math.min(this.waves.length, c.duel ? 4 : 8); while (!c.duel && this.waves.length < 8) this.waves.push(this.W.extra[Math.floor(g() * this.W.extra.length)].split(' ')); }
    if (c.duel) this.waves.push(['@']);
    this.emit('room', { name: R.name, goal: c.goal });
  }
  spawnWave(list) {
    if (this.goal === 'sauver') { const n = this.waves.length, w = this.wave; this.due += Math.floor(this.souls0 * w / n) - Math.floor(this.souls0 * (w - 1) / n); if (w > 1) for (let i = 0; i < (this.at > 1 && w % 2 ? 2 : 1); i++) this.add('rapt', 60 + this.rng() * (W - 120), -40 - i * 60); }
    if (list[0] === '@') return this.duel();
    let slot = 0; const big = list.filter(k => !GROUP[k]).length, elite = this.step7 >= 2 && this.wave === this.waves.length || (this.mod === 'traque' && this.wave === this.waves.length >> 1) || (this.law('pack') && this.wave === 3) || (this.law('pack') > 1 && this.wave === 2);
    for (const k of list) {
      if (GROUP[k]) { this.group(k); continue; }
      const x = W * ((slot + 0.5 + (this.rng() - 0.5) * 0.5) / big), K = KINDS[k];
      this.add(k, x, -40 - slot * 26, { elite: elite && slot === 0 && !K.cover && !K.small }); slot++;
    }
    if (((this.step7 >= 3 && this.wave % 3 === 1) || (this.mod === 'filon' && this.wave % 2)) && !list.some(k => GROUP[k])) this.group(this.W.swarm);        // later rooms never leave the sky empty
  }
  duel() {                                                      // half a boss, in the middle of a universe
    const w = this.W, n = w.mini.length; this.mini = w.mini.map((k, i) => this.add(k, n > 1 ? W * (0.25 + i * 0.5) : W / 2, -70, { alt: this.alt, slot: i, seq: i * 2, wait: 1.6 + i * 1.3, act: 0, open: 0 })); this.rare = true; this.emit('mini', { name: this.miniName }); this.say(w.mini[0], 'in');
  }
  group(k) {
    const g = this.rng, side = g() < 0.5 ? -1 : 1;
    if (k.startsWith('dart')) { const x0 = W / 2 + side * (30 + g() * 90), amp = 60 + g() * 60; for (let i = 0; i < (k === 'dart8' ? 9 : 6); i++) this.add('dart', x0, -20, { path: { x0, amp, dir: side, d: i * 0.17, sp: 150 + g() * 5 } }); }
    else if (k.startsWith('wasp')) { const y0 = 90 + g() * 120; for (let i = 0; i < (k === 'wasp9' ? 9 : 6); i++) this.add('wasp', side < 0 ? -30 : W + 30, y0, { path: { y0, dir: -side, d: i * 0.2, loop: 46 + g() * 6 } }); }
    else if (k === 'centi') { const n = 9 + Math.min(4, this.step7), x0 = W / 2, ph = g() * TAU; for (let i = 0; i < n; i++) this.add(i ? 'centi' : 'centih', x0, -30, { path: { ph, d: i * 0.17, amp: 118 + g() * 4 } }); }
    else if (k.startsWith('moto')) {                            // bikes follow the streets: straight lines and right angles
      const twin = k === 'moto9', y1 = 110 + g() * 70, y2 = y1 + 90 + g() * 50, x0 = W / 2 + side * (twin ? 130 : 60 + g() * 80), x1 = W / 2 - side * (twin ? 40 : 60 + g() * 80);
      for (const m of twin ? [1, -1] : [1]) { const X = v => W / 2 + (v - W / 2) * m, pts = [[X(x0), -30], [X(x0), y1], [X(x1), y1], [X(x1), y2], [X(x0), y2], [X(x0), this.H + 60]]; for (let i = 0; i < (twin ? 5 : 6); i++) this.add('moto', X(x0), -30, { path: { pts, d: i * 0.17, sp: 205 + g() * 4 } }); }
    } else if (k === 'convoi') { const y0 = 100 + g() * 80; for (let i = 0; i < 5; i++) this.add('wagon', side < 0 ? -40 : W + 40, y0, { lead: i === 0, path: { y0, dir: -side, d: i * 0.66 }, drop: 0.9 + i * 0.35 }); }
    else this.vine(k === 'vineL' ? 0 : 1, -30, 6 + Math.floor(g() * 3));
  }
  vine(right, y, n) { for (let i = 0; i < n; i++) this.add('thorn', right ? W - 6 - i * 25 : 6 + i * 25, y, { grow: 0.35 + i * 0.13, vx: 0, vy: 58, by: y, wob: i * 0.6 }); }
  add(kind, x, y, o = {}) {
    const K = KINDS[kind], fat = this.thick > 1 ? K.boss || K.pod || K.mini ? this.thick : Math.sqrt(this.thick) : this.thick || 1, grow = this.q ? this.q.grow(this.at) * fat : 1 + this.step7 * 0.18 + [0, 1.25, 3.2][this.world];
    const e = {
      kind, x, y, px: x, py: y, r: K.r, t: 0, rot: this.rng() * TAU, flash: 0, em: null, src: null,
      cd: 0.5 + this.rng() * 1.2, ph: this.rng() * TAU, hp: K.hp * grow * (o.elite ? 2 : 1), vx: 0, vy: 0, tele: 0, ...o,
    };
    e.max = e.hp;
    if (K.hover) { e.hy = K.hover[0] + this.rng() * (K.hover[1] - K.hover[0]); e.hx = clamp(x, 40, W - 40); }
    if (kind.startsWith('rock') && !o.vx) { e.vx = (this.rng() - 0.5) * 50; e.vy = 42 + this.rng() * 34; }
    if (kind === 'rodeur') { e.y = e.py = this.H + 50; e.x = e.px = this.p.x; e.act = 0; e.cd = 0.4; }
    if (kind === 'spectre') { e.y = e.py = 150; e.ghost = 1; e.act = 0.4 + this.rng() * 0.8; }
    if (kind === 'auto') { e.v = Math.floor(this.rng() * 3); e.vy = 92 + this.rng() * 70; e.x = e.px = clamp(x, 28, W - 28); }
    this.enemies.push(e); return e;
  }
  startBoss() {
    const w = this.W, b = this.boss = this.add(w.boss, W / 2, -90, { alt: this.alt, phase: 0, seq: 0, live: [], wait: 2.2, main: true }); this.say(w.boss, 'in');
    for (let i = 0; i < 4; i++) this.add(w.pods, W / 2, -90, { alt: this.alt, boss: b, slot: i, ext: 0, lunge: 0 });
  }
  nextWorld() { this.boss = null; this.beams = []; this.enemies = []; this.dragons = []; this.missiles = []; this.shots.n = 0; this.foe.n = 0; this.shards = []; this.hp = this.law('heal') > 2 ? Math.min(this.maxHp, this.hp + 2) : this.maxHp; this.restat(); this.charge = Math.max(this.charge, this.ember); this.rare = true; this.mini = null; this.deal(); }
  nextFight() { this.worn = this.at > 10 && (this.at + 1) % 4 === 0; if (this.worn) { this.maxHp = Math.max(1, this.maxHp - 1); this.hp = Math.min(this.hp, this.maxHp); } this.boss = null; this.beams = []; this.enemies = []; this.dragons = []; this.missiles = []; this.shots.n = 0; this.foe.n = 0; this.shards = []; this.mini = null; this.rare = true; this.extra = 1; this.restat(); this.deal(); }      // the arena
  strike(k) {                                                   // in 1 vs 1, the other pilot's dragon sends something over
    if (this.state !== 'room' || this.clearT || this.sup?.ask && this.sup.st === 'on') return false;
    if (k === 0) for (let i = 0; i < 3; i++) this.add('comet', 70 + i * 110, -40 - i * 36); else if (k === 1) { this.group(this.W.swarm); this.group(this.W.swarm); } else for (const x of [100, 260]) this.add('spectre', x, 150);
    return true;
  }
  choose(id) {                                                  // a card, or 'repair' in place of a card
    if (id !== 'repair' && !this.cards?.includes(id)) return;
    if (id === 'bGems') this.gems += 80; else if (id === 'bDragon') this.charge = Math.max(this.charge, this.st.uStock); else if (id === 'bScore') this.score += 10000;
    else if (id === 'repair') { this.hp = Math.min(this.maxHp, this.hp + this.mend); if (this.q) this.wall = Math.min(this.wallMax, this.wall + Math.round(this.wallMax * 0.3)); }
    else { this.up[id] = (this.up[id] || 0) + 1; if (id === 'hull') { this.maxHp++; this.hp++; } if (id === 'rGlass') { this.maxHp = Math.max(1, this.maxHp - 1); this.hp = Math.min(this.hp, this.maxHp); } }
    this.rare = false;
    this.cards = null; this.restat();
    if (this.picks) { if (--this.picks) return this.deal(); return this.startRoom(); }
    if (this.extra > 0) { this.extra--; return this.deal(); }
    this.advance();
  }

  // ---------- one fixed step ----------
  step(dt) {
    if (this.state !== 'room') return;
    this.t += dt;
    const slow = this.stasis > 0 ? 0.35 : 1; this.stasis -= dt; this.fever = Math.max(0, this.fever - dt * (this.st.xGust ? 0.4 : 0.8)); if (this.ship === 'hoshi') this.tail(dt); this.habits(dt); this.webCd -= dt;
    this.player(dt); this.shoot(dt); const hot = slow * (1 + this.law('speed') * 0.06); this.moveEnemies(dt * hot); if (this.goal === 'garder') this.guard(dt * hot); this.fireControl(dt * hot);
    const fast = slow * (this.mod === 'orage' ? 1.16 : 1) * (1 + this.law('speed') * 0.06); this.steer(dt * fast); this.foe.step(dt * fast, W, this.H); this.moveBeams(dt * slow); this.steerShots(dt); this.shots.step(dt, W, this.H, 20);
    this.collide(dt); this.dragon(dt); this.pickups(dt); this.guided(dt); if (this.inn.length || this.due) this.souls(dt); this.flow(dt);
    this.comboT -= dt; if (this.comboT < 0 && this.combo > 0) { this.combo = Math.max(0, this.combo - dt * 14); }
    if (this.adaptive) this.rank.tick(dt, this.foe.n > 0);
  }
  // ---------- hold the line ----------
  get line() { return this.H - 104; }
  guard(dt) {
    for (const e of this.enemies) {
      const K = KINDS[e.kind]; if (e.dead || e.gone) continue; if (K.hover && !this.clearT) e.hy += this.creep * dt * (K.fire === 'curtain' || e.kind === 'fourgon' ? 0.7 : 1);
      if (e.y < this.line || e.py >= this.line && e.kind === 'kasa') continue; if (K.cover || (K.mini && e.kind !== 'kasa') || e.kind === 'rodeur') continue;
      const d = K.small ? 1 : 4; if (e.kind !== 'kasa') { e.dead = true; this.sweep(e.x, e.y, 80); this.emit('boom', { x: e.x, y: e.y, r: e.r, k: e.kind, rot: e.rot, pts: 0, vx: 0, vy: -60 }); }
      this.wall = Math.max(0, this.wall - d); this.emit('breach', { x: e.x, y: this.line, d }); if (!this.wall) return this.fail('garder');
    }
  }
  fail(why) { if (this.state !== 'room') return; this.why = why; this.state = 'over'; if (this.adaptive) this.rank.death(); this.emit('fall', { x: W / 2, y: this.H - 50, why }); }
  win() { this.state = 'dying'; this.emit('won'); }
  // ---------- the innocents: free, held by a claw, hanging on behind the ship, or on their way home ----------
  get safe0() { return Math.max(4, 5.5 - (this.at || 0) * 0.19); }      // how long a claw must leave a newcomer alone
  soul(x, y, o) { const s = { x, y, px: x, py: y, vx: 0, vy: 40, t: 0, ph: this.rng() * TAU, st: 'free', safe: this.safe0, ...o }; this.inn.push(s); return s; }
  souls(dt) {
    const p = this.p, clear = this.clearT > 0, reach = 30 + (this.up.magnet ? 26 : 0);
    if (this.due > 0 && !clear && (this.soulT -= dt) <= 0) { this.due--; this.soulT = 1.5 + this.rng(); this.soul(40 + this.rng() * (W - 80), -16); }
    let lead = p, n = 0;
    for (const s of this.inn) {
      s.px = s.x; s.py = s.y; s.t += dt;
      if (s.st === 'free') { if (s.y > 0 && s.safe > 0) s.safe -= dt;      // his bubble: no claw may even look at him while it lasts
        const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy) || 1;
        if (clear) { s.x += dx / d * 420 * dt; s.y += dy / d * 420 * dt; } else { s.vx *= 1 - 1.4 * dt; s.vy += (31 - s.vy) * dt * 1.5; s.x = clamp(s.x + (s.vx + Math.sin(s.t * 1.3 + s.ph) * 15) * dt, 16, W - 16); s.y += s.vy * dt; }
        if (d < reach && s.t > 0.5 && this.state === 'room') { s.st = 'tail'; s.no = this.catchN = (this.catchN || 0) + 1; this.score += 100 * this.mult; this.emit('catch', { x: s.x, y: s.y, n: this.inn.filter(o => o.st === 'tail').length }); }
        else if (s.y > this.H + 14) this.gone(s);
      } else if (s.st === 'held') { const e = s.by; if (e.dead) { s.st = 'free'; s.t = 0; s.safe = this.safe0 * 0.7; s.vy = -30; s.vx = 0; this.emit('drop', { x: s.x, y: s.y }); } else { s.x = e.x; s.y = e.y + 24; if (s.y < -14) { e.gone = true; this.gone(s); } } }
      else if (s.st === 'home') { if ((s.wait -= dt) <= 0) { if (!s.up) { s.up = 60; this.saved++; this.gems += 2; this.score += 500 * this.mult; this.emit('home', { x: s.x, y: s.y, n: this.saved }); } s.up += 1300 * dt; s.y -= s.up * dt; if (s.y < -30) s.out = true; } }
    }
    for (const s of this.inn.filter(o => o.st === 'tail').sort((a, b) => a.no - b.no)) {      // a chain hanging from the ship
      n++; const gap = lead === p ? 30 : 19, dx = s.x - lead.x, dy = s.y + 26 * dt * 6 - lead.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, dt * 16);
      if (d > gap) { s.x += (lead.x + dx / d * gap - s.x) * k; s.y += (lead.y + dy / d * gap - s.y) * k; } else s.y += 40 * dt; s.x = clamp(s.x, 12, W - 12); s.y = Math.min(s.y, this.H - 14); lead = s;
    }
    if (n && !clear) this.gain(n * 0.11 * dt);                   // they cheer: the dragon hears them
    if (clear && this.clearT > 0.5) { let i = 0; for (const s of this.inn) if (s.st === 'tail') { s.st = 'home'; s.wait = i++ * 0.09; } }
    this.inn = this.inn.filter(s => !s.out);
  }
  gone(s) { s.out = true; this.lost++; this.emit('lost', { x: clamp(s.x, 20, W - 20), y: clamp(s.y, 20, this.H - 20), n: this.lost }); if (this.lost >= this.q.lim) this.fail('sauver'); }
  scatter() { const t = this.inn.filter(o => o.st === 'tail').sort((a, b) => b.no - a.no).slice(0, 2); t.forEach((s, i) => { s.st = 'free'; s.t = 0; s.safe = this.safe0 * 0.7; s.vx = (i ? 1 : -1) * 190; s.vy = -230; }); if (t.length) this.emit('drop', { x: t[0].x, y: t[0].y }); }
  steer(dt) {                                                   // spores sway, sickles come back
    const b = this.foe;
    for (let i = 0; i < b.n; i++) {
      if (b.k[i]) {
        b.age[i] += dt;
        if (b.k[i] === 4) { if (b.age[i] < 1.3) { const c = Math.cos(b.sd[i] * dt), q = Math.sin(b.sd[i] * dt), u = b.vx[i]; b.vx[i] = u * c - b.vy[i] * q; b.vy[i] = u * q + b.vy[i] * c; } else b.k[i] = 0; }
        else if (b.k[i] === 5) { const t = b.age[i]; if (t < 0.75) { const f = Math.max(0, 1 - 4.2 * dt * (0.35 + t)); b.vx[i] *= f; b.vy[i] *= f; } else if (t > 1.15 + b.sd[i]) { const a = Math.atan2(this.aim.y - b.y[i], this.aim.x - b.x[i]); b.vx[i] = Math.cos(a) * b.rg[i]; b.vy[i] = Math.sin(a) * b.rg[i]; b.k[i] = 0; } }
        else if (b.k[i] === 3) { const v = Math.hypot(b.vx[i], b.vy[i]) || 1, q = Math.cos(b.age[i] * 5.2 + b.a0[i]) * 128 * dt / v; b.x[i] -= b.vy[i] * q; b.y[i] += b.vx[i] * q; }      // two strands of a helix
        else if (b.k[i] === 1) b.x[i] += Math.cos(b.age[i] * 2.6 + b.a0[i] * 5) * 34 * dt;
        else {                                                  // a boomerang: it flies past the player, turns behind, and comes back
          const T = Math.abs(b.sd[i]) || 2, t = b.age[i], c = Math.cos(b.a0[i]), q = Math.sin(b.a0[i]), w = t < T ? 2 * b.rg[i] / T * (1 - t / T) : -Math.min(250, (t - T) * 230), l = Math.sign(b.sd[i]) * 62 * Math.sin(Math.min(Math.PI * 1.5, Math.PI * t / T));
          b.vx[i] = c * w - q * l; b.vy[i] = q * w + c * l; if (t > T * 3.2) b.k[i] = 0;
        }
      }
    }
  }
  steerShots(dt) {
    const s = this.shots; if (!['hebi', 'kabuto', 'karasu'].includes(this.ship)) return;
    for (let i = s.n - 1; i >= 0; i--) { s.life[i] -= dt; if (s.life[i] <= 0) { s.remove(i); continue; } if (this.ship === 'hebi') s.vx[i] = Math.cos(s.life[i] * 15 + s.w[i]) * 190; else if (this.ship === 'karasu') { const flock = this.st.xFlock, e = this.nearest(s.x[i], s.y[i], flock && s.last[i] >= 0 ? this.enemies[s.last[i]] : undefined); if (e && (s.last[i] < 0 || flock)) { const a = Math.atan2(s.vy[i], s.vx[i]), da = ((Math.atan2(e.y - s.y[i], e.x - s.x[i]) - a + Math.PI) % TAU + TAU) % TAU - Math.PI, n = a + clamp(da, -4.6 * dt, 4.6 * dt); s.vx[i] = Math.cos(n) * 640; s.vy[i] = Math.sin(n) * 640; } } }
  }
  get miniHp() { if (!this.mini) return 0; let a = 0, b = 0; for (const e of this.mini) { a += e.dead ? 0 : Math.max(0, e.hp); b += e.max; } return a / b; }
  get dark() { return this.sup?.k === 'nuit' && this.sup.st === 'on'; }
  get bonus() { return (1 + this.danger * 0.08) * (this.dark ? 2 : 1); }
  get mult() { return Math.min(8, 1 + Math.floor(this.combo / 12)); }
  player(dt) {
    const p = this.p; p.px = p.x; p.py = p.y; p.inv -= dt;
    p.tx = clamp(p.tx, 12, W - 12); p.ty = clamp(p.ty, 70, this.H - 22);
    const dx = p.tx - p.x, dy = p.ty - p.y, l = Math.hypot(dx, dy), m = Math.min(l, this.st.speed * dt);
    if (l > 0.01) { p.x += dx / l * m; p.y += dy / l * m; }
    p.orbA += dt * 3; p.orbCd[0] -= dt; p.orbCd[1] -= dt;
    if (this.lure && (this.lure.t -= dt) <= 0) { if (this.st.xFlame) for (let i = 0; i < 6; i++) this.missile(this.lure.x, this.lure.y, -Math.PI / 2 + (i - 2.5) * 0.45, 2.4 * this.st.dmgN); this.lure = null; }
    if (this.ship === 'kitsune' && (this.lureCd -= dt) <= 0 && this.enemies.length) { this.lureCd = 6.5; this.lure = { x: p.x, y: p.y, t: 2.8 }; this.emit('lure', { x: p.x, y: p.y }); }
    if (this.st.phaseCd && p.phase > 0) { p.phase -= dt; if (p.phase <= 0) this.emit('phaseUp'); }
  }
  shoot(dt) {
    const p = this.p, s = this.st; p.fire -= dt; p.mis -= dt; if (this.ram > 0) { this.ram -= dt; if (this.ram <= 0) this.emit('phaseUp'); }
    if (!this.enemies.length) return;
    if (p.fire <= 0) {
      p.fire += 1 / (s.rate * (1 + 0.6 * Math.min(1, this.fever))); if (p.fire < 0) p.fire = 0;
      if (this.ship === 'kabuto') {                             // a short, wide blast
        const n = 3 + s.cols; for (let i = 0; i < n; i++) { const j = this.shots.spawn(p.x, p.y - 16, -Math.PI / 2 + (i - (n - 1) / 2) * 0.17, 700, 5); if (j >= 0) { this.shots.d[j] = s.dmg; this.shots.pc[j] = s.pierce; this.shots.last[j] = -1; this.shots.life[j] = s.xLong ? 0.82 : 0.54; } }
      } else if (this.ship === 'kuma') {                        // slow shells that burst on impact
        const n = s.cols - 1; for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2, j = this.shots.spawn(p.x + o * 13, p.y - 22, -Math.PI / 2 + o * 0.07, 560, 9); if (j >= 0) { this.shots.d[j] = s.dmg * s.cols / 2 / n; this.shots.pc[j] = s.pierce; this.shots.last[j] = -1; this.shots.life[j] = 9; } }
      } else for (const gx of this.ship === 'kage' ? [p.x, W - p.x] : [p.x]) for (let i = 0; i < s.cols; i++) {
        const o = i - (s.cols - 1) / 2, j = this.shots.spawn(gx + o * 9, p.y - 14 + Math.abs(o) * 4, -Math.PI / 2 + (Math.abs(o) > 0.9 ? o * 0.055 : 0), 780, 5);
        if (j >= 0) { this.shots.d[j] = s.dmg * (s.xMerge && Math.abs(p.x - W / 2) < 44 ? 1.6 : 1); this.shots.pc[j] = s.pierce + s.xFlock + (s.xGust && this.fever > 0.1 ? 1 : 0); this.shots.last[j] = -1; this.shots.life[j] = this.ship === 'karasu' ? (s.xFlock ? 2.4 : 1.5) : 9; this.shots.w[j] = i * Math.PI; }
      }
      if (s.xWings) for (const q of [-1, 1]) { const j = this.shots.spawn(p.x + q * 12, p.y - 8, -Math.PI / 2 + q * 0.3, 780, 5); if (j >= 0) { this.shots.d[j] = s.dmg; this.shots.pc[j] = s.pierce; this.shots.last[j] = -1; this.shots.life[j] = 9; } }
      if (this.ship === 'kumo') for (const q of s.xBrood ? [-1, 1, -1.8, 1.8] : [-1, 1]) {        // two drones aim by themselves
        const x = p.x + q * 34, y = p.y + 4, e = this.nearest(x, y); if (!e) continue;
        const j = this.shots.spawn(x, y, Math.atan2(e.y - y, e.x - x), 620, 5); if (j >= 0) { this.shots.d[j] = s.dmg * 0.8; this.shots.pc[j] = s.pierce; this.shots.last[j] = -1; this.shots.life[j] = 9; }
      }
      if (s.fStar && ++this.starN % 3 === 0) for (let o = 0; o < s.orbs; o++) { const a = p.orbA + o * Math.PI, x = p.x + Math.cos(a) * 34, y = p.y + Math.sin(a) * 34, e = this.nearest(x, y); if (e) { const j = this.shots.spawn(x, y, Math.atan2(e.y - y, e.x - x), 640, 5); if (j >= 0) { this.shots.d[j] = s.dmg * 1.5 * 8.5 / Math.max(3, s.rate); this.shots.last[j] = -1; this.shots.life[j] = 9; } } }
      this.emit('shot');
    }
    if (s.missiles && p.mis <= 0) {
      p.mis = 1.15;
      for (let i = 0; i < s.missiles * 2; i++) this.missile(p.x, p.y, -Math.PI / 2 + (i % 2 ? 1 : -1) * (0.7 + 0.3 * (i >> 1)), 2.2 * s.dmgN);
    }
  }
  habits(dt) {                                                  // what a ship's own cards do on their own
    const s = this.st, p = this.p, b = this.foe; this.calmT += dt; this.veil -= dt;
    if (s.xScale && !this.armor && this.calmT > 15) { this.armor = true; this.calmT = 0; this.emit('phaseUp'); }
    if (s.xVeil && this.veil <= 0) { const x = W - p.x; for (let i = b.n - 1; i >= 0; i--) if ((b.x[i] - x) ** 2 + (b.y[i] - p.y) ** 2 < 420) { this.emit('pop', { x: b.x[i], y: b.y[i] }); b.remove(i); this.veil = 1; break; } }
    if (s.xTails && this.lure) { const q = this.lure; for (let i = b.n - 1; i >= 0; i--) if ((b.x[i] - q.x) ** 2 + (b.y[i] - q.y) ** 2 < 900) { this.emit('pop', { x: b.x[i], y: b.y[i] }); b.remove(i); } }
  }
  tail(dt) {                                                    // Hoshi's train: scales in a chain, each stops one shot and grows back
    const p = this.p, n = this.st.xTail ? 9 : 5, b = this.foe, T = this.scales; while (T.length < n) T.push({ x: p.x, y: p.y + 20 + T.length * 11, a: -Math.PI / 2, cd: 0 });
    let lead = { x: p.x, y: p.y + 12 };
    for (const s of T) {
      s.cd -= dt; s.y += 95 * dt; const dx = s.x - lead.x, dy = s.y - lead.y, d = Math.hypot(dx, dy) || 1; if (d > 11) { s.x = lead.x + dx / d * 11; s.y = lead.y + dy / d * 11; } s.a = Math.atan2(lead.y - s.y, lead.x - s.x); lead = s;
      if (s.cd <= 0) for (let i = b.n - 1; i >= 0; i--) if ((b.x[i] - s.x) ** 2 + (b.y[i] - s.y) ** 2 < 130) { this.emit('pop', { x: b.x[i], y: b.y[i] }); b.remove(i); s.cd = this.st.xTail ? 3.5 : 6; if (this.drill) this.drill.c.scale = (this.drill.c.scale || 0) + 1; this.gain(0.5); if (this.st.xStars) for (const q of [-0.5, 0.5]) this.missile(s.x, s.y, -Math.PI / 2 + q, 4.5 * this.st.dmgN); break; }
    }
  }
  missile(x, y, a, d) { if (this.missiles.length < 60) this.missiles.push({ x, y, px: x, py: y, a, d, t: 0 }); }
  nearest(x, y, skip) {
    let best = null, bd = 1e9;
    for (const e of this.enemies) { if (e === skip || e.ghost || e.y < -10 || e.dead || (e.main && e.shield) || (e.kind === 'beetle' && !e.open) || e.high > 0.25) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }
    return best;
  }
  moveEnemies(dt) {
    const p = this.aim;
    const hurry = this.wave >= this.waves.length && !this.boss && this.waveT < -5 && !this.enemies.some(e => KINDS[e.kind].hover || e.kind === 'comet') ? 2.2 : 1;      // stragglers do not linger
    for (const e of this.enemies) {
      e.px = e.x; e.py = e.y; e.flash -= dt;
      if (e.burn > 0) { e.burn -= dt; e.hp -= 5 * dt * (1 + this.depth * 0.1); if (e.hp <= 0) { this.kill(e); continue; } }
      if (e.venom > 0) { e.vt -= dt; e.hp -= e.venom * 0.68 * this.st.dmg * dt; if (e.vt <= 0) e.venom = 0; if (e.hp <= 0) { this.kill(e); continue; } }
      if (e.jam > 0) e.jam -= dt;
      if (e.ice > 0) { e.ice -= dt; if (!e.main) continue; }
      e.t += dt;
      const k = e.kind; this.foe.ink = INK[k];
      if (k === 'dart') {
        const q = e.t - e.path.d; if (q < 0) { e.y = -30; continue; }
        e.y = -20 + q * e.path.sp; e.x = clamp(e.path.x0 + Math.sin(q * 1.9) * e.path.amp * -e.path.dir, 10, W - 10);
        e.rot = Math.atan2(e.y - e.py, e.x - e.px);
        if (e.y > this.H + 30) e.gone = true;
      } else if (k.startsWith('rock')) {
        e.x += e.vx * dt; e.y += e.vy * dt; e.rot += dt * (0.4 + e.vx * 0.01);
        if (e.x < e.r && e.vx < 0 || e.x > W - e.r && e.vx > 0) e.vx *= -1;
        if (e.y > this.H + 40) e.gone = true;
      } else if (k === 'rapt') {                               // a claw: it looks for someone adrift, grabs, and climbs away
        if (e.hold) { e.grip = (e.grip || 0) + dt; e.y -= (e.grip < 0.9 ? 0 : 36 + this.rank.value * 20) * dt; e.x = clamp(e.x + Math.sin(e.t * 2.4 + e.ph) * 26 * dt, 24, W - 24); }
        else {
          if (e.prey && (e.prey.st !== 'free' || e.prey.out)) { e.prey.claim = null; e.prey = null; }
          if (!e.prey) { let bd = 1e9; for (const s of this.inn) if (s.st === 'free' && !(s.safe > 0) && s.y > 30 && s.y < this.H - 90 && (!s.claim || s.claim.dead)) { const d = Math.hypot(s.x - e.x, s.y - e.y); if (d < bd) { bd = d; e.prey = s; } } if (e.prey) { e.prey.claim = e; e.idle = 0; } }
          const tx = e.prey ? e.prey.x : W / 2 + Math.sin(e.t * 0.7 + e.ph) * 120, ty = e.prey ? e.prey.y - 24 : (e.idle = (e.idle || 0) + dt) > 9 && !this.due ? -80 : 120 + Math.sin(e.t * 1.4 + e.ph) * 24, dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d * 4, 82 + this.rank.value * 55);
          e.x += dx / d * v * dt; e.y += dy / d * v * dt; if (e.prey && d < 9) { e.hold = e.prey; e.prey.st = 'held'; e.prey.by = e; this.emit('grab', { x: e.x, y: e.y }); } if (e.y < -60 && e.idle > 9) e.gone = true;
        } e.rot = 0;
      } else if (k === 'chute') {                              // the lane lights up, then it falls
        if (e.t < e.wt) { e.tele = e.t / e.wt; e.y = -22; } else { e.tele = 0; e.y += e.vy * dt; e.rot += dt * 3; if (e.y > this.H + 40) e.gone = true; }
      } else if (k === 'cargo') {
        e.x += e.dir * (28 + this.rank.value * 8) * (e.hp < e.max * 0.5 ? 1.3 : 1) * dt; e.y += Math.sin(e.t * 1.4 + e.ph) * 7 * dt; e.rot = 0; if (e.dir > 0 ? e.x > W + 60 : e.x < -60) e.gone = true;
      } else if (k === 'ace') {                                // Ginga: keeps you in his sights, slips aside, never stays long
        e.rot = 0; if (e.t > 21) { e.em = null; e.warn = 0; e.y -= 250 * dt; if (e.y < -50) e.gone = true; }
        else {
          e.dash -= dt; if (e.dash <= 0) { e.dash = 2.7 - this.rank.value; e.go = 0.26; e.gd = p.x > e.x ? 1 : -1; if (Math.abs(p.x - e.x) < 40) e.gd *= -1; this.emit('dash', { x: e.x, y: e.y }); }
          let v = clamp((p.x + Math.sin(e.t * 1.3 + e.ph) * 84 - e.x) * 2.2, -120, 120); if ((e.go = (e.go || 0) - dt) > 0) v = e.gd * 430;
          e.x = clamp(e.x + v * dt, 30, W - 30); e.y += (138 + Math.sin(e.t * 1.1) * 34 - e.y) * Math.min(1, dt * 2.4); e.lean = v / 430;
        }
      } else if (k === 'comet') {
        if (e.t < 0.7) { e.y += (56 - e.y) * dt * 6; }
        else if (e.t < 1.9) { e.tele = (e.t - 0.7) / 1.2; if (e.t < 1.55) e.x += (p.x - e.x) * dt * 4; }
        else { if (e.tele) { e.tele = 0; this.emit('dash', { x: e.x, y: e.y }); } e.vy = Math.min(660, (e.vy || 120) + 1500 * dt); e.y += e.vy * dt; if (e.y > this.H + 40) { e.y = e.py = -40; e.t = 0; e.vy = 0; e.passes = (e.passes || 0) + 1; if (e.passes > 1) e.gone = true; } }
      } else if (k === 'wasp') {                               // crosses the screen, looping once in the middle
        const q = e.t - e.path.d, D = e.path.dir, T1 = 1.15, L = 0.95; if (q < 0) { e.x = D > 0 ? -30 : W + 30; continue; }
        if (q < T1) { e.x = (D > 0 ? -20 : W + 20) + D * q * 174; e.y = e.path.y0 + Math.sin(q * 4) * 8; }
        else if (q < T1 + L) { const a = (q - T1) / L * TAU; e.x = W / 2 + D * Math.sin(a) * e.path.loop; e.y = e.path.y0 + (1 - Math.cos(a)) * e.path.loop; }
        else { const u = q - T1 - L; e.x = W / 2 + D * u * 120; e.y = e.path.y0 + u * u * 210; }
        e.rot = Math.atan2(e.y - e.py, e.x - e.px); if (e.x < -40 || e.x > W + 40 || e.y > this.H + 30) e.gone = true;
      } else if (k === 'centi' || k === 'centih') {
        const q = e.t - e.path.d; if (q < 0) { e.y = -30; continue; }
        e.x = W / 2 + Math.sin(q * 1.35 + e.path.ph) * e.path.amp; e.y = -24 + q * 62 + Math.sin(q * 2.7) * 16; e.rot = Math.atan2(e.y - e.py, e.x - e.px); if (e.y > this.H + 30) e.gone = true;
      } else if (k === 'thorn') {
        e.by += e.vy * dt; const g = clamp((e.t - e.grow) / 0.25, 0, 1); e.size = g; e.y = g > 0 ? e.by + Math.sin(e.by * 0.02 + e.wob) * 9 : -60; if (e.by > this.H + 30) e.gone = true;
      } else if (k === 'puff') {
        e.y += (30 + Math.sin(e.t * 2) * 8) * dt * hurry; e.x = clamp(e.x + Math.sin(e.t * 1.1 + e.ph) * 26 * dt, 24, W - 24); if (e.y > this.H + 40) e.gone = true;
      } else if (k === 'spitter' || k === 'toit') {
        if (k === 'toit') { const B = this.beams.find(b => b.src === e), want = B ? B.a : Math.atan2(p.y - e.y, p.x - e.x); e.ga ??= want; e.ga += (((want - e.ga + Math.PI) % TAU + TAU) % TAU - Math.PI) * Math.min(1, dt * (B ? 14 : 3)); }
        e.y += SCROLL * dt * hurry; if (e.y > this.H + 40) e.gone = true;
      } else if (k === 'rodeur') {                             // it comes from behind: the lane lights up, then it climbs
        e.act += dt; const T = 1.05; if (e.leg === 1) { e.y += ((150 + (e.ph % 1) * 60) - e.y) * Math.min(1, dt * 2.5); e.rot = Math.PI; if (e.act > 4.6) { e.leg = 2; } } else if (e.leg === 2) { e.y -= 260 * dt; if (e.y < -50) { e.leg = 0; e.act = 0; e.em = null; e.y = e.py = this.H + 50; } }
        else if (e.act < T) { if (e.act < T - 0.5) e.x += (this.p.x - e.x) * Math.min(1, dt * 7); e.x = clamp(e.x, 26, W - 26); e.px = e.x; e.tele = e.act / T; }
        else { if (e.tele) { e.tele = 0; e.trail = 0; this.emit('dash', { x: e.x, y: this.H - 10 }); } e.rot = 0; e.y -= 430 * dt; if ((e.trail -= dt) <= 0 && e.y < this.H - 20) { e.trail = 0.3 - this.rank.value * 0.08; for (const q of [0, Math.PI]) this.foe.spawn(e.x + (q ? -12 : 12), e.y + 14, q, 58); } if (e.y < 170) { e.leg = 1; e.act = 0; } }
      } else if (k === 'spectre') {                            // a hologram: there, a cross of light, gone
        e.act -= dt; if (e.act <= 0) { if (e.ghost) { e.ghost = 0; e.act = 2.6; const a = Math.atan2(p.y - e.y, p.x - e.x), off = this.rng() < 0.5 ? 0 : Math.PI / 4; for (let i = 0; i < 4; i++) this.addBeam({ src: e, a: a + off + i * Math.PI / 2, tele: 0.95, dur: 0.5, w: 10 }); this.emit('lure', { x: e.x, y: e.y }); } else { e.ghost = 1; e.act = 1 - this.rank.value * 0.3; this.emit('lure', { x: e.x, y: e.y }); e.nx = 45 + this.rng() * (W - 90); e.ny = 110 + this.rng() * this.H * 0.36; } }
        if (e.ghost && e.nx) { e.x += (e.nx - e.x) * Math.min(1, dt * 6); e.y += (e.ny - e.y) * Math.min(1, dt * 6); } e.rot += dt * (e.ghost ? 6 : 0.6);
      } else if (k === 'twin') {                               // two halves of one mirror; the survivor loses its temper
        const q = e.slot ? 1 : -1, mate = this.enemies.find(o => o !== e && o.kind === 'twin' && !o.dead), T = e.t * (mate ? 0.9 : 1.5); if (!mate && !e.rage) this.say('twin', 'rage'); e.rage = !mate;
        e.x += ((mate ? W / 2 + q * (92 + Math.sin(T) * 30) : W / 2 + Math.sin(T) * 118) - e.x) * Math.min(1, dt * 3); 
        if (e.alt && (e.dv = (e.dv ?? (e.slot ? 8 : 4.5)) - dt) <= 0) {          // the scarlet ones take turns to dive
          const f = -e.dv; if (f < 1.1) { e.y += (150 - e.y) * Math.min(1, dt * 4); e.x = clamp(e.px + (p.x - e.px) * Math.min(1, dt * 5) * (f < 0.75 ? 1 : 0), 24, W - 24); e.tele = f / 1.1; }
          else { if (e.tele) { e.tele = 0; e.vy = 130; e.lane = e.px; this.emit('dash', { x: e.x, y: e.y }); } e.x = e.lane; e.vy = Math.min(620, e.vy + 1300 * dt); e.y += e.vy * dt; if (e.y > this.H + 50) { e.y = e.py = -50; e.vy = 0; e.dv = mate ? 7 : 4.6; } }
        } else e.y += (178 + Math.sin(T * 1.6 + e.slot * Math.PI) * 40 - e.y) * Math.min(1, dt * 3);
      } else if (k === 'toad') {                               // it sits, looks at a landing spot, then jumps: the splash is a ring
        e.act -= dt; if (!e.jump && e.t > 1.2 && e.act <= 0 && !e.em) { e.jump = 0.001; e.croak = 0; e.x0 = e.x; e.y0 = e.y; const n = (e.hop || 0) % 4; e.low = n !== 3; if (n === 1) { e.x1 = this.p.x; e.y1 = this.p.y; } else { e.x1 = 50 + this.rng() * (W - 100); e.y1 = e.low ? 210 + this.rng() * (this.H - 330) : 165; } e.x1 = clamp(e.x1, 50, W - 50); e.y1 = clamp(e.y1, 160, this.goal === 'garder' ? this.line - 50 : this.H - 70); }
        if (e.jump) { e.jump += dt; if (e.jump > 0.62 && !e.croak) { e.croak = 1; this.say('toad', 'up'); } const f = clamp((e.jump - 0.65) / 0.55, 0, 1); e.x = e.x0 + (e.x1 - e.x0) * f; e.y = e.y0 + (e.y1 - e.y0) * f; e.high = Math.sin(f * Math.PI); if (f >= 1) { e.jump = 0; e.high = 0; e.hop = (e.hop || 0) + 1; e.act = e.hop % 4 ? 0.3 : 2.6; const n = 12 + Math.round(this.rank.value * 8), near = Math.hypot(p.x - e.x, p.y - e.y) < 95, to = Math.atan2(p.y - e.y, p.x - e.x); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, da = Math.abs(((a - to + Math.PI) % TAU + TAU) % TAU - Math.PI); if (!near || da > 0.7) { const j = this.foe.spawn(e.x, e.y, a, e.alt ? 178 : 92 + this.rank.value * 40); if (e.alt && j >= 0) { this.foe.k[j] = 5; this.foe.rg[j] = 108 + this.rank.value * 45; this.foe.sd[j] = i * 0.045; } } } this.emit('land', { x: e.x, y: e.y }); } }
        else if (e.y < 172) e.y += (172 - e.y) * Math.min(1, dt * 3);
      } else if (k === 'kasa') {                               // open, it spins and nothing gets through; folded, it dives and can be hurt
        e.act -= dt; if (e.act <= 0 && (e.open || e.y < 230 && e.dive < 1)) { e.open = e.open ? 0 : 1; e.act = e.open ? 4.2 : 7; e.dive = 0; e.em = null; e.tele = 0; e.vy = 0; this.emit('fold', { x: e.x, y: e.y }); }
        if (e.open) { if ((e.whirl = (e.whirl || 0) - dt) <= 0) { e.whirl = 0.42; this.say('kasa', 'whirl'); } e.rot += dt * 2.6; e.r = 42; e.x += (W / 2 + Math.sin(e.t * 0.7) * 70 - e.x) * Math.min(1, dt * 2.4); e.y += (190 - e.y) * Math.min(1, dt * 2.4); }
        else { e.r = 24; e.dive += dt; if (e.dive < 1.7) { e.y += (170 - e.y) * Math.min(1, dt * 5); if (e.dive < 1.25) e.x += (p.x - e.x) * Math.min(1, dt * 4.5); e.tele = Math.max(0, (e.dive - 0.7) / 1.0); } else { if (e.tele) { e.tele = 0; e.vy = 120; this.emit('dash', { x: e.x, y: e.y }); this.say('kasa', 'dive'); } e.vy = Math.min(680, e.vy + 1500 * dt); e.y += e.vy * dt; if (e.alt && (e.ice2 = (e.ice2 || 0) - dt) <= 0 && e.y > 60) { e.ice2 = 0.13; for (const q of [0, Math.PI]) this.foe.spawn(e.x + (q ? -14 : 14), e.y, q, 62); } if (e.y > this.H + 60) { e.y = e.py = -60; e.dive = 0; e.vy = 0; } } }
      } else if (k === 'moto') {
        let q = (e.t - e.path.d) * e.path.sp; if (q < 0) { e.y = -30; continue; } const P = e.path.pts; let i = 0, l = 0;
        for (; i < P.length - 1; i++) { l = Math.abs(P[i + 1][0] - P[i][0]) + Math.abs(P[i + 1][1] - P[i][1]); if (q < l) break; q -= l; }
        if (i >= P.length - 1) { e.gone = true; continue; } const f = q / l; e.x = P[i][0] + (P[i + 1][0] - P[i][0]) * f; e.y = P[i][1] + (P[i + 1][1] - P[i][1]) * f; e.rot = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]);
      } else if (k === 'auto') {
        e.y += e.vy * dt; if (e.y > this.H + 50) e.gone = true;
      } else if (k === 'wagon') {
        const q = e.t - e.path.d; if (q < 0) { e.x = e.path.dir > 0 ? -40 : W + 40; continue; } e.x = (e.path.dir > 0 ? -40 : W + 40) + e.path.dir * q * 96; if (e.x < -50 || e.x > W + 50) e.gone = true;
        if ((e.drop -= dt) <= 0 && e.x > 14 && e.x < W - 14) { e.drop = 2.3 - this.rank.value; e.kick = 1; this.foe.spawn(e.x, e.y + 14, Math.PI / 2, 95 + this.rank.value * 70); }
      } else if (k === 'affut') {                               // four guns on two escort wagons
        const B = e.boss; e.x = W / 2 + (e.slot % 2 ? 120 : -120); e.y = B.y + (e.slot > 1 ? 52 : -52) + Math.sin(B.t * 0.8 + (e.slot % 2) * 2.4) * 34; const want = Math.atan2(p.y - e.y, p.x - e.x); e.ga ??= want; e.ga += (((want - e.ga + Math.PI) % TAU + TAU) % TAU - Math.PI) * Math.min(1, dt * 4);
        e.next = (e.next ?? 3.4 + e.slot * 0.8) - dt; e.warn = e.next < 0.5 ? clamp(1 - e.next / 0.5, 0, 1) : 0; if (e.next <= 0) { e.salvo = (e.salvo || 0) + 1; e.next = e.salvo % 3 ? 0.16 : 3.4 - this.rank.value * 1.2; e.kick = 1; e.warn = 0; this.say('affut', 'gun'); this.foe.spawn(e.x + Math.cos(e.ga) * 24, e.y + Math.sin(e.ga) * 24, e.ga, 130 + this.rank.value * 70); }
      } else if (k === 'express') {
        e.shield = this.enemies.some(o => KINDS[o.kind].pod && !o.dead); if (!e.shield) e.esc = (e.esc || 0) + dt; if ((e.clack = (e.clack || 0) - dt) <= 0) { e.clack = e.rush?.v ? 0.16 : 0.62; this.say('express', e.rush?.v ? 'rush' : 'clack'); }
        const R = e.rush;
        if (R) {                                                // it picks a track, lights it, then runs the whole street
          R.t += dt; if (R.t < R.tele) { e.x += (R.x - e.x) * Math.min(1, dt * 5); e.y += (105 - e.y) * Math.min(1, dt * 3); e.tele = R.t / R.tele; }
          else { if (e.tele) { e.tele = 0; this.emit('horn', { x: e.x, y: e.y }); } R.v = Math.min(760, (R.v || 150) + 1300 * dt); e.x = R.x; e.y += R.v * dt; if (e.alt && (e.spk = (e.spk || 0) - dt) <= 0 && e.y > 40 && e.y < this.H) { e.spk = 0.17; for (const q of [0, Math.PI]) this.foe.spawn(e.x + (q ? -48 : 48), e.y, q + (q ? 0.35 : -0.35), 74); } if (e.y > this.H + 420) { e.y = e.py = -190; if (R.n > 1) e.rush = { t: 0, tele: 0.95, n: R.n - 1, x: this.track() }; else { e.rush = null; e.wait = Math.max(e.wait, 0.8); this.rushT = e.phase > 1 ? 9 : 11; } } }
        } else {
          e.y += (150 - e.y) * dt * 1.6; e.x += (W / 2 + Math.sin(e.t * 0.55) * (e.phase ? 60 : 12) - e.x) * Math.min(1, dt * 2);
          if (e.phase && (this.rushT -= dt) <= 0 && !this.beams.length) { e.live = []; e.warn = 0; e.rush = { t: 0, tele: TELE, n: e.phase + (this.extreme ? 1 : 0), x: this.track() }; this.emit('charge', { x: e.x, y: e.y }); }
        }
      } else if (k === 'snapper') {                            // waits beside the queen, then bites
        const a = 0.42 + e.slot * 0.767, B = e.boss; e.next = (e.next ?? 3 + e.slot * 1.6) - dt;
        if (e.next <= 0 && B.t > 4 && !this.enemies.some(o => o !== e && o.lunge > 0)) { e.next = 6.5 + this.rng() * 2; e.lunge = 1.7; e.la = Math.atan2(p.y - e.y, p.x - e.x); e.tele = 0.01; }
        let ox = 0, oy = 0; if (e.lunge > 0) { e.lunge -= dt; const q = 1.7 - e.lunge; if (q < 0.75) e.tele = q / 0.75; else { if (e.tele) { e.tele = 0; this.say('snapper', 'bite'); this.emit('dash', { x: e.x, y: e.y }); } const f = q < 1.05 ? (q - 0.75) / 0.3 : 1 - (q - 1.05) / 0.65; ox = Math.cos(e.la) * 270 * f; oy = Math.sin(e.la) * 270 * f; } }
        e.x = clamp(B.x - Math.cos(a) * 138 + Math.sin(e.t * 1.7 + e.slot) * 8 + ox, 14, W - 14); e.y = B.y + Math.sin(a) * 104 + Math.cos(e.t * 1.3 + e.slot * 2) * 7 + oy; e.rot = Math.atan2(p.y - e.y, p.x - e.x); if (e.alt && e.lunge > 0 && e.lunge < 0.65 && !e.spat) { e.spat = 1; const a = Math.atan2(p.y - e.y, p.x - e.x); if (Math.hypot(p.x - e.x, p.y - e.y) > 90) for (const o of [-0.5, -0.25, 0, 0.25, 0.5]) this.foe.spawn(e.x, e.y, a + o, 105 + this.rank.value * 40); } if (!(e.lunge > 0)) e.spat = 0;
      } else if (e.main) {
        e.y += (182 - e.y) * dt * 1.4; e.x = W / 2 + Math.sin(e.t * 0.5) * (e.phase ? 62 : 16) * Math.min(1, e.t / 4); e.rot += dt * (0.25 + e.phase * 0.25);
        e.shield = this.enemies.some(o => KINDS[o.kind].pod && !o.dead);
        if (k === 'boss' && this.extreme && e.t > 6 && (this.vineT -= dt) <= 0) { this.vineT = 5.5; this.add('rock3', 50 + this.rng() * (W - 100), -40); }
        if (k === 'queen' && e.phase && (this.vineT -= dt) <= 0) { this.vineT = e.phase > 1 ? 6 : 8; this.vine(this.rng() < 0.5 ? 0 : 1, -20, 5 + e.phase); if (e.phase > 1) this.add('puff', 60 + this.rng() * 240, -30, { ph: this.rng() * 6 }); }
      } else if (k === 'pod') {
        const a = e.boss.t * 0.7 + e.slot * TAU / 4; e.x = e.boss.x + Math.cos(a) * 126; e.y = e.boss.y + Math.sin(a) * 96; e.rot = a; if (e.alt && e.boss.t > 3) { e.next = (e.next ?? 1.5 + e.slot) - dt; e.warn = e.next < 0.45 ? clamp(1 - e.next / 0.45, 0, 1) : 0; if (e.next <= 0) { e.next = 4 - this.rank.value; e.warn = 0; const u = Math.atan2(p.y - e.y, p.x - e.x); for (const o of [-0.11, 0.11]) this.foe.spawn(e.x, e.y, u + o, 135 + this.rank.value * 50); } }
      } else {
        if (k === 'totem' && (e.rise = (e.rise ?? 2.6) - dt) <= 0) { e.rise = 3.4; const g = this.grave.shift(); if (g && (e.raised = (e.raised || 0) + 1) <= 3) { const o = this.add(g.k, g.x, g.y, { hy: g.y }); o.hx = clamp(g.x, 40, W - 40); o.hp = o.max * 0.6; o.again = 1; o.cd = 1.2; this.emit('raise', { x: g.x, y: g.y, x0: e.x, y0: e.y }); } }
        if (k === 'brouil') for (const o of this.enemies) if (o !== e && !o.dead && !KINDS[o.kind].cover && !KINDS[o.kind].jam && Math.hypot(o.x - e.x, o.y - e.y) < 170) { o.jam = 0.1; o.jammer = e; }
        e.y += (e.hy - e.y) * dt * 2.2; e.x = clamp(e.hx + Math.sin(e.t * 0.8 + e.ph) * (k === 'herse' || k === 'fourgon' ? 60 : 34), 24, W - 24); e.rot += dt * (k === 'spinner' ? 3 : 0.8);
      }
    }
  }
  say(k, a, o) { this.emit('voice', { k, a, ...o }); }
  track() { return RAILS.reduce((a, b) => Math.abs(b - this.p.x) < Math.abs(a - this.p.x) ? b : a); }
  // ---------- beams: a thin line first, then the ray. Cars stop them, and so does the death of the shooter ----------
  addBeam(o) { const a = o.a0 ?? o.a; this.beams.push({ w: 10, close: 1, c: INK[o.src.kind] || 0, ...o, a, a0: a, x: o.src.x, y: o.src.y, t: -o.tele, len: 1200 }); this.emit('aim', { x: o.src.x, y: o.src.y }); }
  moveBeams(dt) {
    if (!this.beams.length) return; const q = this.aim;
    for (const b of this.beams) {
      const e = b.src; if (e.dead || e.gone || (e.ice > 0 && !e.main)) { b.gone = true; continue; }
      if (b.fx !== undefined) { b.x = b.fx; b.y = -20; } else { b.x = e.x; b.y = e.y + (e.main ? 40 : 0); } const was = b.t; b.t += dt; if (b.t > b.dur) { b.gone = true; continue; } if (was < 0 && b.t >= 0) this.emit('beam', { x: b.x, y: b.y });
      if (b.track && b.t < -0.58) { const da = ((Math.atan2(q.y - b.y, q.x - b.x) - b.a + Math.PI) % TAU + TAU) % TAU - Math.PI; b.a += clamp(da, -2.6 * dt, 2.6 * dt); }
      if (b.a1 !== undefined && b.t > 0) { const f = Math.min(1, b.t / b.close); b.a = b.a0 + (b.a1 - b.a0) * f * f * (3 - 2 * f); if (b.sway && b.t > b.close) { const g = (b.t - b.close) / (b.dur - b.close); b.a += b.sway * Math.sin(g * Math.PI * 1.5); } }      // the corridor closes, then slides
      const c = Math.cos(b.a), s = Math.sin(b.a); b.len = 1200;
      for (const o of this.enemies) if (KINDS[o.kind].cover && !o.dead && o.size !== 0) { const u = (o.x - b.x) * c + (o.y - b.y) * s, v = Math.abs((o.y - b.y) * c - (o.x - b.x) * s); if (u > 0 && v < o.r * 0.9 && u < b.len) b.len = u; }
    }
    this.beams = this.beams.filter(b => !b.gone);
  }
  burned() { const p = this.p; for (const b of this.beams) if (b.t > 0.04) { const c = Math.cos(b.a), s = Math.sin(b.a), u = (p.x - b.x) * c + (p.y - b.y) * s, v = Math.abs((p.y - b.y) * c - (p.x - b.x) * s); if (u > 0 && u < b.len && v < b.w / 2 + this.st.hitR - 1) return true; } return false; }
  fireControl(dt) {
    this.gap -= dt; let live = 0; const used = new Set(), rank = this.rank.value;
    for (const e of this.enemies) {
      if (e.main) { this.bossFire(e, e.ice > 0 ? dt * 0.35 : this.st.xBlack && e.venom > 3 ? dt * 0.8 : dt); live += e.live.length; continue; }
      if (!e.em || e.ice > 0) continue;
      e.src.ex = e.x; e.src.ey = e.y; e.src.px = this.aim.x; e.src.py = this.aim.y;
      const before = e.em.k; this.foe.ink = INK[e.kind];
      if (e.em.step(this.st.xBlack && e.venom > 3 ? dt * 0.65 : dt, e.src, this.foe)) { e.em = null; e.cd = e.kind === 'ace' ? 0.5 : e.elite && this.law('pack') > 1 ? 0.25 : 1.4 + this.rng(); e.open = 0; } else { live++; used.add(e.kind); }
      if (e.em ? e.em.k > before : true) e.kick = 1;
      e.warn = e.em ? clamp(1 + e.em.t / e.em.p.telegraph, 0, 1) * (e.em.t < 0 ? 1 : 0) : 0;
    }
    if (this.boss && !this.fury) return;
    if (this.mini) for (const e of this.mini) if (!e.dead && !e.em && e.t > 1.4 && (e.wait -= dt) <= 0 && !(e.ice > 0) && !e.jump && (e.kind !== 'kasa' || e.open) && (e.kind !== 'toad' || e.act > 1)) {
      if (e.alt && e.dv <= 0.6) continue; const V = e.alt && ALT[e.kind], list = e.rage ? V?.rage || ['spiral', 'lances', 'ring'] : V ? V.list : this.law('arms') ? [...KINDS[e.kind].list, 'ressac', 'tenaille'] : KINDS[e.kind].list; e.src = { src: e, ex: e.x, ey: e.y, px: this.aim.x, py: this.aim.y, w: W, rng: this.rng }; e.em = new Emitter(patterns[list[e.seq++ % list.length]], Math.min(1.1, rank)); if (e.kind === 'toad') e.em.p.count = Math.min(3, e.em.p.count); e.wait = e.rage ? 0.7 : 1.5; this.say(e.kind, 'charge'); this.emit('charge', { x: e.x, y: e.y, mute: 1 });
    }
    for (const e of this.enemies) {
      e.cd -= dt;
      const f = (e.kind === 'ace' ? e.t < 20 && ACE[e.seq % 4] : KINDS[e.kind].fire) || (KINDS[e.kind].swarm && rank > 0.45 && !e.shot && Math.abs(e.path.d - 0.37) < 0.05 ? 'single' : e.kind === 'centih' ? 'fan' : null);
      if (!f || e.em || e.ice > 0 || e.cd > 0 || e.y < 40 || e.y > this.H * 0.55) continue;
      if (this.gap > 0 || live >= layersFor(rank) + (this.world > 1 ? 1 : 0) + this.fury || (used.has(e.kind) && rank < 0.6)) continue;
      e.shot = true; if (e.kind === 'ace') e.seq++; if (e.kind === 'beetle') e.open = 1; e.src = { src: e, ex: e.x, ey: e.y, px: this.aim.x, py: this.aim.y, w: W, rng: this.rng };
      const wise = this.law('arms') > 1 || (e.elite && this.law('pack') > 1) || (this.law('arms') && (e.wise ??= this.rng() < 0.5)); e.em = new Emitter(patterns[wise && f !== 'single' ? EVO[f] || f : f], rank); this.gap = [0.8, 0.7, 0.45][this.world]; live++; used.add(e.kind); this.emit('charge', { x: e.x, y: e.y });
    }
  }
  bossFire(e, dt) {
    if (this.state !== 'room' || e.t < 2 || e.rush) return;
    e.wait -= dt; this.foe.ink = INK[e.kind];
    e.live = e.live.filter(l => { Object.assign(l.s, { src: e, ex: e.x, ey: e.y, px: this.aim.x, py: this.aim.y }); return !l.em.step(dt, l.s, this.foe); });
    e.warn = 0; for (const l of e.live) if (l.em.t < 0) e.warn = 1 + l.em.t / l.em.p.telegraph;
    const room = (this.rank.value > 0.75 && e.phase ? 3 : this.rank.value > 0.3 ? 2 : 1) + Math.min(1, this.fury);
    if (e.wait <= 0 && e.live.length < room && !e.live.some(l => SOLO.includes(l.name)) && !this.beams.length) {
      if (!e.bag?.length || e.bagP !== e.phase) {              // every attack once, in a new order each time, never the same twice in a row
        const l = [...(e.alt ? ALT[e.kind].script : this.W.script)[e.phase], ...(this.extreme && e.phase ? [['volets', 'ressac'], ['ressac', 'tenaille'], ['fourche', 'ressac']][this.world] : [])]; e.bagP = e.phase; e.bag = []; while (l.length) e.bag.push(l.splice(Math.floor(this.rng() * l.length), 1)[0]); if (e.bag[0] === e.lastA && e.bag.length > 1) e.bag.push(e.bag.shift());
      }
      const name = e.bag[0];
      if (e.live.some(l => l.name === name)) { e.bag.push(e.bag.shift()); return; } if (SOLO.includes(name) && e.live.length) { e.wait = 0.25; return; }
      e.lastA = e.bag.shift();
      e.live.push({ name, s: { w: W, rng: this.rng }, em: new Emitter(patterns[name], Math.min(1, this.rank.value + e.phase * 0.06) + Math.min(0.75, this.fury * 0.15)) });
      e.wait = [1.7, 1.6, 1.15][this.world] * 0.82 ** Math.min(4, this.fury); this.say(e.kind, 'charge'); this.emit('charge', { x: e.x, y: e.y, mute: 1 });
    }
  }

  // ---------- hits ----------
  hurt(e, d, quiet, hard) {                                     // hard: dragons ignore a closed shell
    if (e.ghost || e.dead || e.y < -12) return;
    if (this.st.xEye && (e.main || e.elite || KINDS[e.kind].mini)) d *= 1.35; if (e.main && e.shield) d *= 0.06; if (e.ice > 0) d *= 1.3; if (e.jam > 0 && !hard) d *= 0.25;
    if (e.high > 0.25 && !hard) return; if (e.kind === 'kasa' && e.open) { d *= hard ? 0.5 : 0.15; if (!quiet) { this.emit('tink', { x: e.x, y: e.y + 38 }); quiet = true; } }
    if (e.kind === 'beetle' && !e.open && !hard) { d *= 0.12; if (!quiet) { this.emit('tink', { x: e.x, y: e.y + 16 }); quiet = true; } }
    e.hp -= d; if (e.flash < -0.2) e.flash = 0.05; if (!quiet) this.emit('spark', { x: e.x, y: e.y + e.r * 0.6, k: e.kind });
    if (e.main) {
      const next = e.phase === 0 ? 0.68 : e.phase === 1 ? 0.34 : -1;
      if (e.hp / e.max <= next) { e.phase++; e.live = []; e.seq = 0; e.wait = 2; this.beams = []; this.sweep(); this.emit('phase', { x: e.x, y: e.y }); this.say(e.kind, 'phase');
        if (this.extreme && (e.kind === 'queen' || (e.kind === 'express' && e.phase === 2))) { e.esc = 0; e.rush = null; for (const i of e.kind === 'queen' ? [1, 2] : [0, 1]) { const o = this.add(this.W.pods, e.x, -90, { boss: e, slot: i, ext: 0, lunge: 0 }); o.hp *= 0.6; o.max = o.hp; } } }
    }
    if (e.kind === 'cargo') while (e.hp > 0 && 1 - e.hp / e.max > (e.sp + 1) * 0.2) { e.sp++; this.shard(e.x, e.y); this.shard(e.x, e.y); }
    if (e.hp <= 0) this.kill(e);
  }
  kill(e) {
    e.dead = true; this.kills++; if (e.kind === 'cargo' && this.sup) this.sup.got++; const K = KINDS[e.kind]; this.foe.ink = INK[e.kind];
    this.combo += K.small || K.cover ? 1 : 3; this.comboT = 3.5; this.score += K.score * this.mult * this.bonus;
    this.emit('boom', { x: e.x, y: e.y, r: e.r, k: e.kind, alt: e.alt, elite: e.elite, rot: e.rot, pts: K.score * this.mult, vx: (e.x - e.px) * 120, vy: (e.y - e.py) * 120 });
    for (let i = 0; i < K.gems * (this.mod === 'filon' ? 2 : 1); i++) this.shard(e.x, e.y);
    if (e.elite && (this.up.rHunter || (this.law('heal') < 2 && this.rng() < 0.6))) this.shards.push({ heart: true, x: e.x, y: e.y, px: e.x, py: e.y, vx: 0, vy: -40, t: 0 });
    if (K.fire || K.pod || K.mini) this.sweep(e.x, e.y, K.mini ? 170 : 74); if (K.mini) { this.emit('phase0', { x: e.x, y: e.y }); this.say(e.kind, 'dead'); }     // killing the shooter turns its nearest shots into shards
    if (e.kind === 'rock3' || e.kind === 'rock2') {
      const k = e.kind === 'rock3' ? 'rock2' : 'rock1';
      for (const s of [-1, 1]) this.add(k, e.x + s * e.r * 0.4, e.y, { vx: s * (35 + this.rng() * 45), vy: 40 + this.rng() * 50 });
    }
    if (e.kind === 'puff' && this.state === 'room') { const n = 6 + Math.round(this.rank.value * 5); for (let i = 0; i < n; i++) { const j = this.foe.spawn(e.x, e.y, i / n * TAU, 58, 5); if (j >= 0) { this.foe.k[j] = 1; this.foe.a0[j] = i; } } }
    if (this.law('revenge') && this.state === 'room' && !this.guide && e.y > 0 && e.y < this.p.y - 90 && (K.fire || K.fresh || (this.law('revenge') > 1 && K.small))) {      // one last shot, aimed where you are
      const n = K.small ? 1 : 3 + Math.round(this.rank.value * 2), a = Math.atan2(this.aim.y - e.y, this.aim.x - e.x); for (let i = 0; i < n; i++) this.foe.spawn(e.x, e.y, a + (i - (n - 1) / 2) * 0.24, 112 + this.rank.value * 40);
    }
    if (K.hover && !e.again && !e.elite && e.kind !== 'totem') { this.grave.push({ k: e.kind, x: e.x, y: Math.max(80, e.y) }); if (this.grave.length > 4) this.grave.shift(); }
    if (this.st.xNest && e.venom > 0.5 && (!K.small || this.rng() < 0.3) && this.clouds.length < 14) this.clouds.push({ x: e.x, y: e.y, r: 54, t: 4 });
    if (e.venom > 0) for (const o of this.enemies) if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) < 120 + o.r) { o.venom = Math.min(this.st.xBlack ? 15 : 8, (o.venom || 0) + e.venom * 0.8); o.vt = 3; this.emit('venom', { x: o.x, y: o.y }); }
    if (e.main) { this.sweep(); for (const o of this.enemies) o.dead = true; this.state = 'dying'; this.beams = []; this.emit('feat', { id: ['boss', 'queen', 'express'][this.world] }); this.emit('bossDead', { x: e.x, y: e.y, last: this.room >= FINAL }); this.say(e.kind, 'dead'); }
  }
  shard(x, y) {
    if (this.shards.length > 140) return;
    const a = this.rng() * TAU, v = 30 + this.rng() * 90; this.shards.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0 });
  }
  sweep(x, y, r) {                                              // no argument: the whole screen
    const b = this.foe;
    for (let i = b.n - 1; i >= 0; i--) if (r === undefined || (b.x[i] - x) ** 2 + (b.y[i] - y) ** 2 < r * r) { if (i % 2 === 0) this.shard(b.x[i], b.y[i]); this.emit('pop', { x: b.x[i], y: b.y[i] }); b.remove(i); }
  }
  collide(dt) {
    const p = this.p, s = this.shots, st = this.st;
    for (let i = s.n - 1; i >= 0; i--) {
      for (let j = 0; j < this.enemies.length; j++) {
        const e = this.enemies[j]; if (e.dead || e.ghost || s.last[i] === j) continue;
        const rr = e.r + 5, dx = s.x[i] - e.x, dy = s.y[i] - e.y;
        if (dx * dx + dy * dy < rr * rr) {
          this.hurt(e, s.d[i]); if (this.ship === 'hebi') { e.venom = Math.min(st.xBlack ? 15 : 8, (e.venom || 0) + (st.xBlack ? 0.45 : 0.3)); e.vt = 3; }
          if (this.ship === 'kuma') { this.emit('blast', { x: s.x[i], y: s.y[i] }); if (st.xBlast && this.t > (this.gustT || 0) && this.foe.n) { const X = s.x[i], Y = s.y[i], B = this.foe; for (let q = B.n - 1; q >= 0; q--) if ((B.x[q] - X) ** 2 + (B.y[q] - Y) ** 2 < 3600) { if (this.gustT !== this.t + 2.5) { this.gustT = this.t + 2.5; this.emit('gust', { x: X, y: Y }); } this.emit('pop', { x: B.x[q], y: B.y[q] }); B.remove(q); } } if (st.xShard && ++this.fragN % 2 === 0) this.missile(s.x[i], s.y[i], -Math.PI / 2 + (this.rng() - 0.5) * 2, 3 * st.dmgN); for (const o of this.enemies) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 58 + o.r) this.hurt(o, s.d[i] * 0.6, true); }
          if (st.chain && ++this.hitN % (st.chain === 2 ? 7 : 12) === 0) st.fStorm ? this.zap(e, 4, 10 * st.dmgN) : this.zap(e);
          if (s.pc[i] > 0) { s.pc[i]--; s.last[i] = j; } else s.remove(i);
          break;
        }
      }
    }
    const b = this.foe;
    for (const e of this.enemies) if (!e.dead && KINDS[e.kind].cover && e.size !== 0) {        // rocks and thorns are cover, for both sides
      for (let i = b.n - 1; i >= 0; i--) { const dx = b.x[i] - e.x, dy = b.y[i] - e.y; if (dx * dx + dy * dy < e.r * e.r * 0.85) { this.emit('pop', { x: b.x[i], y: b.y[i] }); b.remove(i); } }
    }
    const gr = st.grazeR;
    for (let i = b.n - 1; i >= 0; i--) {
      const dx = b.x[i] - p.x, dy = b.y[i] - p.y, d2 = dx * dx + dy * dy;
      if (!b.gz[i] && d2 < gr * gr && p.inv <= 0) { b.gz[i] = 1; this.grazes++; this.gain(st.grazeGain); this.score += 10 * this.mult; if (this.ship === 'tsubame' || st.fTrance) this.fever = Math.min(st.xGust ? 2.2 : 1.6, this.fever + (st.xGust ? 0.6 : 0.35)); if (st.xSwift && ++this.swiftN % 2 === 0) this.missile(p.x, p.y, -Math.PI / 2 + (this.swiftN % 4 ? 0.8 : -0.8), 3 * st.dmgN); this.combo += 0.25; this.comboT = Math.max(this.comboT, 1.5); this.emit('graze', { x: (b.x[i] + p.x) / 2, y: (b.y[i] + p.y) / 2 }); if (this.ship === 'kumo' && this.webCd <= 0) { this.webCd = st.xWeb ? 1.5 : 2.2; this.emit('web', { x: b.x[i], y: b.y[i] }); if (st.xWeb) { this.sweep(b.x[i], b.y[i], 62); break; } this.shard(b.x[i], b.y[i]); b.remove(i); continue; } }
      for (let o = 0; o < st.orbs; o++) if (p.orbCd[o] <= 0) {
        const a = p.orbA + o * Math.PI, ox = p.x + Math.cos(a) * 30, oy = p.y + Math.sin(a) * 30;
        if ((b.x[i] - ox) ** 2 + (b.y[i] - oy) ** 2 < 150) { this.emit('pop', { x: ox, y: oy }); p.orbCd[o] = 1.1; b.remove(i); break; }
      }
    }
    if (p.inv > 0) return;
    let i = b.hit(p.px, p.py, p.x, p.y, st.hitR), body = null; const burnt = i < 0 && this.beams.length && this.burned();
    if (i < 0) for (const e of this.enemies) if (!e.dead && !e.ghost && e.size !== 0 && !(e.high > 0.25) && Math.hypot(e.x - p.x, e.y - p.y) < e.r * 0.8 + 4) { body = e; break; }
    if (i < 0 && !body && this.boss?.kind === 'express' && !this.boss.dead && this.boss.rush?.v && Math.abs(p.x - this.boss.x) < 46 && p.y < this.boss.y + 70 && p.y > this.boss.y - 390) body = this.boss;      // the whole train, not only its nose
    if (i < 0 && !body && !burnt) return;
    if (body && this.ship === 'kabuto' && this.ram <= 0 && !body.main) { this.ram = st.xHorn ? 1.7 : 3.5; if (st.xHorn) this.zap(body, 3, 12 * st.dmgN); p.inv = Math.max(p.inv, 0.6); this.hurt(body, 30 * st.dmg, false, true); this.emit('ram', { x: body.x, y: body.y }); return; }
    if (i >= 0) b.remove(i); if (body && !body.main) this.hurt(body, 12, false, true);
    this.sweep(p.x, p.y, 90); if (st.fRiposte) { this.sweep(); this.beams = []; this.emit('implode', { x: p.x, y: p.y }); for (const e of [...this.enemies]) if (e.y > 0) this.hurt(e, 26 * st.dmgN * (1 + this.depth * 0.05), true, true); if (this.state !== 'room') return; }
    if (st.phaseCd && p.phase <= 0) { p.phase = st.phaseCd; p.inv = 1; this.emit('phaseHit'); return; }
    if (this.guide || (this.drill && !this.armor && !(st.xPhoenix && !this.reborn))) { p.inv = 1.2; this.emit('phaseHit'); return; }        // the first lesson costs nothing
    this.calmT = 0; if (this.armor) { this.armor = false; p.inv = 1.2; this.emit('phaseHit'); if (st.xEcho) { this.sweep(); this.emit('implode', { x: p.x, y: p.y }); for (const e of [...this.enemies]) if (e.y > 0) this.hurt(e, 22 * st.dmgN * (1 + this.depth * 0.05), true, true); } return; }
    this.roomHits++; this.hp--; p.inv = (this.up.rSmoke ? 4 : 1.5) + 0.4 * (this.kit.reflexes || 0); this.hits.push([Math.round(this.t), +this.rank.value.toFixed(2), body ? body.kind : burnt ? 'rayon' : 'tir']);
    this.combo = Math.floor(this.combo / 2); if (this.adaptive) this.rank.hit(); this.restat(); if (this.inn.length) this.scatter();
    this.emit('hurt', { x: p.x, y: p.y });
    if (this.hp <= 0 && st.xPhoenix && !this.reborn) { this.reborn = 1; this.hp = Math.min(2, this.maxHp); this.restat(); this.charge = Math.max(1, this.charge); this.ulti(); this.emit('reborn', { x: p.x, y: p.y }); return; }
    if (this.hp <= 0) { this.state = 'over'; if (this.adaptive) this.rank.death(); this.emit('over', { x: p.x, y: p.y }); }
  }
  zap(from, n = 2, dmg = 5 * this.st.dmgN) {
    const pts = [[from.x, from.y]]; let e = from;
    for (let i = 0; i < n; i++) { const o = this.nearest(e.x, e.y, e); if (!o || o === from || Math.hypot(o.x - e.x, o.y - e.y) > 190) break; pts.push([o.x, o.y]); this.hurt(o, dmg, true); e = o; }
    if (pts.length > 1) this.emit('zap', { pts });
  }

  // ---------- the dragon ----------
  gain(v) { const was = this.charge; this.charge = Math.min(this.st.uStock, this.charge + v * this.st.uGain * (this.mod === 'orage' ? 2 : 1) * [1, 0.7, 0.5, 0.4][Math.min(3, this.fury)] / 100); if (Math.floor(this.charge) > Math.floor(was)) this.emit('ready'); }
  ulti() {
    if (this.state !== 'room' || this.charge < 1 || this.dragons.length) return false;
    const p = this.p, s = this.st; this.charge -= 1; this.ultis++; p.inv = Math.max(p.inv, 1.3); this.stasis = s.uStasis;
    if (s.uHeal && !this.healed) { this.healed = true; this.hp = Math.min(this.maxHp, this.hp + 1); }
    this.sweep(p.x, p.y, 110); this.beams = []; if (s.kind === 'stone') this.armor = true; if (this.ultis === 5) this.emit('feat', { id: 'five' });
    const nD = s.uTwin * (s.kind === 'mirage' ? 3 : 1); for (let i = 0; i < nD; i++) this.dragons.push({ x: p.x, y: p.y, a: -Math.PI / 2 + (nD > 1 ? (i / (nD - 1) - 0.5) * 1.8 : 0), t: 0, i, trail: [], tick: 0, seen: new Map(), ...(s.kind === 'star' && !i ? { me: 1, a: -Math.PI / 2 } : {}) }); if (s.kind === 'star') { p.inv = Math.max(p.inv, s.uTime + 0.5); for (const c of this.scales) c.cd = 0; }
    this.restat(); this.emit('ulti', { x: p.x, y: p.y }); return true;
  }
  dragon(dt) {                                                  // one body, four tempers
    const s = this.st, b = this.foe, K = s.kind, v = { fire: 560, ice: 430, bolt: 880, dark: 420, stone: 420, venom: 480, wind: 700, mirage: 620, light: 340, iron: 520, star: 620 }[K], turn = { fire: 8.5, ice: 6.5, bolt: 15, dark: 11, stone: 7.5, venom: 8, wind: 12, mirage: 9, light: 6.5, iron: 15, star: 9 }[K];
    for (const d of this.dragons) {
      d.t += dt; d.tick -= dt;
      const out = d.t > s.uTime, hx = K === 'iron' ? this.p.x : W / 2 + (s.uTwin > 1 ? [-78, 78, 0][d.i % 3] : 0), hy = K === 'iron' ? this.p.y : this.H * 0.36, coil = K === 'dark' || K === 'iron', rad = K === 'iron' ? 66 : 58;
      let tgt = null, bd = 1e9;
      if (!out && !coil) for (const e of this.enemies) { if (e.dead || e.y < -5) continue; const seen = d.seen.get(e) || 0, q = Math.hypot(e.x - d.x, e.y - d.y) + (seen && d.t - seen < (K === 'ice' ? 1.6 : 0.45) ? 260 : 0) + (KINDS[e.kind].cover ? 160 : 0); if (q < bd) { bd = q; tgt = e; } }
      let want;
      if (out) want = -Math.PI / 2;
      else if (coil) { const q = Math.atan2(d.y - hy, d.x - hx) + 0.75; want = Math.atan2(hy + Math.sin(q) * rad - d.y, hx + Math.cos(q) * rad - d.x); }
      else want = tgt ? Math.atan2(tgt.y - d.y, tgt.x - d.x) : Math.atan2(this.H * 0.32 - d.y + Math.sin(d.t * 3 + d.i * 3) * 120, W / 2 + Math.cos(d.t * 2.4 + d.i * 3) * 130 - d.x);
      const da = ((want - d.a + Math.PI) % TAU + TAU) % TAU - Math.PI;
      d.a += clamp(da, -turn * dt, turn * dt) + (coil || K === 'light' ? 0 : Math.sin(d.t * 13) * 1.6 * dt);
      if (d.me) {                                               // the ship itself: the body hangs from it like a kite's tail
        const p = this.p, vx = p.x - p.px, vy = p.y - p.py, w = Math.hypot(vx, vy) > 0.4 ? Math.atan2(vy, vx) : -Math.PI / 2, dq = ((w - d.a + Math.PI) % TAU + TAU) % TAU - Math.PI; d.a += clamp(dq, -9 * dt, 9 * dt); d.x = p.x; d.y = p.y; d.len = s.uLen; d.gap = 1;
        while (d.trail.length < Math.min(s.uLen, 2 + d.t * 70)) { const l = d.trail[d.trail.length - 1] || p; d.trail.push({ x: l.x, y: l.y + 9, a: -Math.PI / 2 }); } d.trail[0].x = p.x; d.trail[0].y = p.y; d.trail[0].a = d.a;
        for (let i = 1; i < d.trail.length; i++) { const l = d.trail[i - 1], c = d.trail[i]; c.y += 110 * dt; c.x += Math.sin(this.t * 7 + i * 0.5) * 16 * dt; const dx = c.x - l.x, dy = c.y - l.y, q = Math.hypot(dx, dy) || 1; if (q > 9) { c.x = l.x + dx / q * 9; c.y = l.y + dy / q * 9; } c.a = Math.atan2(l.y - c.y, l.x - c.x); }
        if (out) { if (!d.gone) { this.sweep(p.x, p.y, 130); p.inv = Math.max(p.inv, 0.8); this.emit('unform', { x: p.x, y: p.y }); } d.gone = true; }
      } else { d.x += Math.cos(d.a) * v * dt; d.y += Math.sin(d.a) * v * dt; d.trail.unshift({ x: d.x, y: d.y, a: d.a }); d.len = s.uLen; d.gap = 9 / (v * dt); }
      if (d.me) d.gap = 1; else { const keep = Math.ceil(s.uLen * d.gap) + 2; if (d.trail.length > keep) d.trail.length = keep; }
      if (out && (d.y < -300 || d.t > s.uTime + 1.8)) d.gone = true;
      if (out && s.fRoar && !d.roar) { d.roar = true; if (!d.i) { this.emit('roar', { x: d.x, y: d.y }); this.sweep(); this.beams = []; for (const e of [...this.enemies]) if (e.y > 0) this.hurt(e, 30 * s.uDmg * (1 + this.depth * 0.08), true, true); } }
      d.ray = K === 'light' && !out && d.t > 0.25;
      if (K === 'dark' && !out && d.t > 0.3) {                  // everything falls toward the middle of the coil
        for (let i = b.n - 1; i >= 0; i--) { const dx = hx - b.x[i], dy = hy - b.y[i], q = Math.hypot(dx, dy) || 1; if (q < 14) { this.emit('pop', { x: b.x[i], y: b.y[i] }); d.eaten = (d.eaten || 0) + 1; if (s.uHarvest) this.missile(b.x[i], b.y[i], -Math.PI / 2, 2); b.remove(i); } else if (q < 230 + s.uR * 2) { const f = 900 * dt; b.vx[i] += dx / q * f; b.vy[i] += dy / q * f; b.vx[i] *= 1 - 1.5 * dt; b.vy[i] *= 1 - 1.5 * dt; } }
      }
      if (K === 'dark' && out && !d.burst) { d.burst = true; this.emit('implode', { x: hx, y: hy }); this.sweep(hx, hy, 150); for (const e of [...this.enemies]) if (Math.hypot(e.x - hx, e.y - hy) < 190 + e.r) this.hurt(e, (46 + Math.min(60, (d.eaten || 0) * 1.3)) * s.uDmg * (1 + this.depth * 0.08)); }
      if (d.tick <= 0) {
        d.tick = 0.08; const base = { fire: 6.5, ice: 5, bolt: 6.5, dark: 5, stone: 10.5, venom: 4.5, wind: 6, mirage: 2.9, light: 3.2, iron: 8.5, star: 6.5 }[K] * (d.me ? 1.7 : 1) * s.uDmg * (1 + this.depth * 0.1);
        if (K === 'venom' && !out && this.clouds.length < 60) this.clouds.push({ x: d.x, y: d.y, r: 30 + s.uR * 0.5, t: 4 });
        if (K === 'iron' && !out) { d.forge = (d.forge || 0) + 1; if (d.forge % 2 === 0) this.missile(d.x, d.y, d.a, 2.4 * s.uDmg * (1 + this.depth * 0.05)); }
        if (d.ray) {                                            // a ray from its jaws: it goes through everything
          const c = Math.cos(d.a), q = Math.sin(d.a), wide = 12 + s.uR * 0.4; for (const e of [...this.enemies]) { if (e.dead) continue; const u = (e.x - d.x) * c + (e.y - d.y) * q; if (u > 0 && Math.abs((e.y - d.y) * c - (e.x - d.x) * q) < wide + e.r) this.hurt(e, base, true, true); }
          for (let i = b.n - 1; i >= 0; i--) { const u = (b.x[i] - d.x) * c + (b.y[i] - d.y) * q; if (u > 0 && Math.abs((b.y[i] - d.y) * c - (b.x[i] - d.x) * q) < wide) { this.emit('pop', { x: b.x[i], y: b.y[i] }); if (s.uHarvest) this.missile(b.x[i], b.y[i], -Math.PI / 2, 2); b.remove(i); } }
        }
        for (const e of [...this.enemies]) { if (e.dead) continue; let q = Math.hypot(e.x - d.x, e.y - d.y); if (d.me && q >= e.r + s.uR) for (let j = 3; j < d.trail.length; j += 3) if (Math.hypot(e.x - d.trail[j].x, e.y - d.trail[j].y) < e.r + 10) { q = 0; break; } if (q < e.r + s.uR) {
          if (K === 'bolt' && d.t - (d.seen.get(e) || -1) > 0.3) this.zap(e, 3, 9 * s.uDmg);
          d.seen.set(e, d.t); if (K === 'fire') e.burn = 2.4; if (K === 'ice') { e.ice = e.main ? 2.2 : 3; e.em = null; e.warn = 0; } if (K === 'stone' && d.t - (d.boomT || 0) > 0.25) { d.boomT = d.t; this.emit('quake', { x: d.x, y: d.y }); }
          if (K === 'mirage' && !e.main) { e.em = null; e.warn = 0; e.cd = 2.2; }
          if (K === 'venom') { e.venom = 6; e.vt = 4; } this.hurt(e, base, false, true);
        } }
        const jump = d.me ? 2 : Math.max(1, Math.round(18 / (v * dt))), R = s.uR * (K === 'ice' ? 1.5 : K === 'wind' ? 1.5 : 1);
        for (let i = b.n - 1; i >= 0; i--) for (let j = 0; j < d.trail.length; j += jump) if ((b.x[i] - d.trail[j].x) ** 2 + (b.y[i] - d.trail[j].y) ** 2 < R * R) {
          this.emit('pop', { x: b.x[i], y: b.y[i] }); if (K === 'wind') this.missile(b.x[i], b.y[i], Math.atan2(-b.vy[i], -b.vx[i]), (s.uHarvest ? 3.4 : 2) * s.uDmg); else if (s.uHarvest) this.missile(b.x[i], b.y[i], -Math.PI / 2, 2); else if (i % 3 === 0) this.shard(b.x[i], b.y[i]); b.remove(i); break;
        }
      }
    }
    this.dragons = this.dragons.filter(d => !d.gone);
    for (const c of this.clouds) { c.t -= dt; c.y += 14 * dt; for (let i = b.n - 1; i >= 0; i--) if ((b.x[i] - c.x) ** 2 + (b.y[i] - c.y) ** 2 < c.r * c.r) { this.emit('pop', { x: b.x[i], y: b.y[i] }); b.remove(i); } }
    if (this.clouds.length) { this.clouds = this.clouds.filter(c => c.t > 0); for (const e of this.enemies) if (!e.dead && this.clouds.some(c => (e.x - c.x) ** 2 + (e.y - c.y) ** 2 < (c.r + e.r * 0.6) ** 2)) { e.venom = Math.max(e.venom || 0, 5); e.vt = 2; } }
  }
  guided(dt) {
    for (const m of this.missiles) {
      m.px = m.x; m.py = m.y; m.t += dt; const e = m.t > 0.18 && this.nearest(m.x, m.y);
      if (e) { const da = ((Math.atan2(e.y - m.y, e.x - m.x) - m.a + Math.PI) % TAU + TAU) % TAU - Math.PI; m.a += clamp(da, -7 * dt, 7 * dt); }
      m.x += Math.cos(m.a) * 430 * dt; m.y += Math.sin(m.a) * 430 * dt;
      if (e && Math.hypot(e.x - m.x, e.y - m.y) < e.r + 5) { this.hurt(e, m.d); m.gone = true; if (this.st.fHead) { this.emit('blast', { x: m.x, y: m.y }); for (const o of this.enemies) if (o !== e && !o.dead && Math.hypot(o.x - m.x, o.y - m.y) < 62 + o.r) this.hurt(o, m.d * 0.9, true); } }
      if (m.t > 3 || m.y < -30 || m.y > this.H + 30 || m.x < -30 || m.x > W + 30) m.gone = true;
    }
    this.missiles = this.missiles.filter(m => !m.gone);
  }
  pickups(dt) {
    const p = this.p, all = this.clearT > 0;
    for (const s of this.shards) {
      s.px = s.x; s.py = s.y; s.t += dt; const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy) || 1;
      if (all || (s.t > 0.35 && d < this.st.magnet)) { const v = 260 + s.t * 220; s.vx = dx / d * v; s.vy = dy / d * v; } else { s.vx *= 1 - 2.2 * dt; s.vy += (62 - s.vy) * dt * 2; }
      s.x = clamp(s.x + s.vx * dt, 4, W - 4); s.y += s.vy * dt;
      if (d < 16) { s.gone = true; if (s.heart) { this.hp = Math.min(this.maxHp, this.hp + 1); this.restat(); this.emit('heal'); } else { this.gems++; if (this.st.fAlch && ++this.alch >= 60) { this.alch = 0; if (this.hp < this.maxHp) { this.hp++; this.restat(); this.emit('heal'); } } this.gain(1.15); this.score += 5 * this.mult; this.emit('gem'); } }
      if (s.y > this.H + 20) s.gone = true;
    }
    this.shards = this.shards.filter(s => !s.gone);
  }
  // the very first run: move, graze, free the dragon. Each step waits for the player.
  teach(dt) {
    const p = this.p; this.tipT = (this.tipT || 0) - dt; this.foe.ink = 0;
    if (this.guide === 1) { this.moved += Math.hypot(p.x - p.px, p.y - p.py); if (this.moved > 260) { this.guide = 2; this.tipT = 0.8; this.seenG = this.grazes; this.emit('lesson'); } }
    else if (this.guide === 2) {
      if (this.tipT <= 0) { this.tipT = 1.15; this.side = -(this.side || 1); const x = p.x + (p.x < 40 ? 17 : p.x > W - 40 ? -17 : this.side * 17); this.foe.spawn(x, Math.max(-10, p.y - 420), Math.PI / 2, 175); }
      if (this.grazes - this.seenG >= 3) { this.guide = 3; this.charge = 1; this.foe.n = 0; this.tipT = 0; this.seenU = this.ultis; this.emit('lesson'); this.emit('ready'); }
    } else {
      if (this.ultis > this.seenU) { if (!this.dragons.length && !this.enemies.length) { this.guide = 0; this.waveT = 1; this.emit('lesson'); } return; }
      if (this.enemies.length < 3 && this.tipT <= 0) { this.tipT = 2.5; for (let i = 0; i < 3; i++) { const e = this.add('saucer', W * (0.22 + i * 0.28), -40 - i * 20); e.cd = 99; } }
    }
  }
  flow(dt) {
    for (const e of this.enemies) if (e.gone || !Number.isFinite(e.x + e.y)) e.dead = true;        // nothing invisible may hold a room open
    if (this.enemies.some(e => e.dead)) this.enemies = this.enemies.filter(e => !e.dead);
    if (this.state !== 'room') return;
    if (this.boss || this.mini) this.aid(dt);
    if (this.plan[this.room] === 'boss') { if (!this.boss && (this.bossT -= dt) <= 0) this.startBoss(); return; }
    if (this.drill) return train(this, dt);
    if (this.guide) return this.teach(dt);
    if (this.sup && runSurprise(this, dt)) return;
    this.waveT -= dt;
    const threat = this.enemies.filter(e => !KINDS[e.kind].small && !KINDS[e.kind].cover).length, spare = this.step7 >= 2 ? 1 : 0;   // from the third room, waves overlap
    if (this.wave < this.waves.length) {
      if (this.waves[this.wave][0] === '@') { if (!this.enemies.length && this.waveT <= 0.6) { this.spawnWave(this.waves[this.wave++]); this.waveT = 1.6; } }
      else if (this.waveT <= 0 && ((threat <= spare && this.enemies.length <= 4 + spare * 2) || (this.waveT < (this.goal === 'garder' ? -7 : -11) && this.enemies.length < 12))) { this.spawnWave(this.waves[this.wave++]); this.waveT = 1.6; }
    } else if (this.waveT < -3.5 && this.enemies.length && this.enemies.every(e => KINDS[e.kind].cover)) {      // only scenery left: it bursts, and the room is won
      for (const e of this.enemies) { if (e.size !== 0) { this.emit('boom', { x: e.x, y: e.y, r: e.r, k: e.kind, rot: e.rot, pts: 0, vx: 0, vy: 0 }); for (let i = 0; i < KINDS[e.kind].gems; i++) this.shard(e.x, e.y); } e.dead = true; }
    } else if (!this.enemies.length && !(this.due > 0)) {
      if (!this.clearT) { this.clearT = 0.001; this.sweep(); this.emit('clear'); }
      this.clearT += dt;
      if (this.clearT > (this.goal === 'sauver' ? 2.6 : 1.7)) { if (this.q) { if (this.q.forever) return this.nextFight(); if (!this.q.course(this.at + 1)) return this.win(); this.restat(); return this.deal(); } if (this.step7 >= 2 && !this.roomHits) this.emit('feat', { id: 'flawless' }); this.restat(); if (this.mod === 'abri') { this.hp = Math.min(this.maxHp, this.hp + 1); return this.advance(); } if (this.mod === 'traque') this.extra = 1; this.deal(); }
    }
  }
}
