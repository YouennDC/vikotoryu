// surprises.js: what may turn up in the middle of a room. Two rooms per universe, drawn from the seed, so a match in 1 vs 1 gets the same ones.
import { drawCards, CARD } from './upgrades.js';
const BAG = ['averse', 'convoi', 'nuit', 'rival', 'marchand'], W = 360, lanes = 9, wide = W / lanes;
export const TITLE = {
  averse: { t: ['Météores', 'Fruits géants', 'Conteneurs'], s: 'Suis le passage' }, convoi: { t: 'Convoi', s: 'Pille-le avant qu’il ne file' },
  nuit: { t: ['Éclipse', 'Nuit noire', 'Panne'], s: 'Points doublés' }, rival: { t: 'Ginga', s: 'L’as de Kuroda te défie' }, marchand: { t: 'Le marchand', s: 'Il a peut-être ce qu’il te faut' },
};
export const ACE = ['lances', 'fan', 'verrou', 'tenaille'];
const COST = { coque: [150, 320, 520], dragon: [100, 210, 340], carte: [260, 580, 950], combo: [80, 160, 260] };

export function calendar(rng) {                      // 21 rooms: null, or what waits there. Never in the first room, the duel or the boss.
  const out = Array(21).fill(null); let bag = [];
  for (let w = 0; w < 3; w++) {
    const spots = [1, 2, 4, 5]; while (spots.length > 2) spots.splice(Math.floor(rng() * spots.length), 1);
    for (const n of spots) {
      if (!bag.length) { const src = [...BAG]; while (src.length) bag.push(src.splice(Math.floor(rng() * src.length), 1)[0]); }
      const i = bag.findIndex(k => k !== 'marchand' || n > 1); out[w * 7 + n] = i < 0 ? 'averse' : bag.splice(i, 1)[0];      // a merchant needs customers with money
    }
  }
  return out;
}
export function plan(sim) {                          // called when a room starts
  const k = sim.q || sim.guide || sim.mod === 'abri' ? null : sim.party[sim.room]; if (!k) return null;
  return { k, st: 'wait', w: 0, t: 0, at: k === 'marchand' ? sim.waves.length : Math.max(2, sim.waves.length >> 1) };
}
const start = (sim, S) => {
  const g = sim.rng; S.st = 'on'; S.t = 0; sim.emit('sup', { k: S.k, s: 'in', world: sim.world });
  if (S.k === 'averse') Object.assign(S, { n: 0, next: 1.1, door: Math.floor(sim.p.x / wide) - 1 });
  else if (S.k === 'convoi') { S.got = 0; S.dir = g() < 0.5 ? 1 : -1; S.esc = 2.5; for (let i = 0; i < 3; i++) sim.add('cargo', S.dir > 0 ? -60 - i * 116 : W + 60 + i * 116, 132 + (i % 2) * 38, { dir: S.dir, sp: 0 }); }
  else if (S.k === 'rival') { S.ace = sim.add('ace', W / 2, -50, { seq: Math.floor(g() * 4), dash: 2.4, cd: 1.4 }); }
  else if (S.k === 'marchand') {
    const c = drawCards(sim.up, g, 0, sim.ship).find(id => !CARD[id].ulti), w = sim.world, l = [];
    if (sim.hp < sim.maxHp) l.push({ k: 'coque' }); if (sim.charge < sim.st.uStock - 0.15) l.push({ k: 'dragon' }); if (c) l.push({ k: 'carte', id: c }); if (l.length < 3) l.push({ k: 'combo' });
    S.items = l.map(o => ({ ...o, price: Math.round(COST[o.k][w] * (1 - 0.15 * (sim.kit.client || 0)) / 5) * 5 }));
  }
};
const end = (sim, S, note, win) => { S.st = 'done'; S.t = 0; sim.waveT = Math.max(sim.waveT, 1.1); sim.met.push(note); sim.emit('sup', { k: S.k, s: 'out', win, note }); };
const gift = sim => { if (sim.hp < sim.maxHp) sim.shards.push({ heart: true, x: W / 2, y: 150, px: W / 2, py: 150, vx: 0, vy: -20, t: 0 }); else sim.gain(60 / sim.st.uGain); };

export function run(sim, dt) {                       // true while the waves must wait
  const S = sim.sup, on = k => sim.enemies.some(e => e.kind === k && !e.dead);
  if (S.st === 'done') return false;
  if (S.st === 'wait') {
    if (sim.wave < S.at) return false;
    if (S.k === 'marchand' && sim.enemies.length) return false;
    S.w += dt; if (S.k !== 'nuit' && S.w < 0.8) return true; if (S.k !== 'nuit' && S.k !== 'marchand' && sim.enemies.length && S.w < 8) return true;      // let the sky empty first
    start(sim, S);
  }
  S.t += dt; const rank = sim.rank.value;
  if (S.k === 'averse') {
    if (S.n < 12 && (S.next -= dt) <= 0) {             // rows with one door, never far from the last one
      const size = rank < 0.25 ? 3 : 2; S.door = Math.max(0, Math.min(lanes - size, S.door + Math.floor(sim.rng() * 7) - 3)); S.n++; S.next = 1.08 - rank * 0.25;
      for (let i = 0; i < lanes; i++) if ((i < S.door || i >= S.door + size) && sim.rng() < 0.74 + rank * 0.2) { const e = sim.add('chute', (i + 0.5) * wide, -22, { wt: 0.95 - rank * 0.2, vy: 330 + rank * 130, v: sim.world }); e.hp = e.max = e.max * 0.6; }
    }
    if (S.n >= 12 && !on('chute')) end(sim, S, 'averse', true); return true;
  }
  if (S.k === 'convoi') {
    if ((S.esc -= dt) <= 0 && S.t < 11) { S.esc = 5.5; sim.group(sim.W.swarm); }
    if (!on('cargo') && (sim.enemies.length < 3 || S.t > 24)) { if (S.got === 3) gift(sim); end(sim, S, `convoi ${S.got}/3`, S.got === 3); } return true;
  }
  if (S.k === 'rival') { if (S.ace.dead || S.ace.gone) { const win = S.ace.hp <= 0; if (win) gift(sim); end(sim, S, win ? 'rival battu' : 'rival enfui', win); } return true; }
  if (S.k === 'nuit') { if (S.t > 24 || (sim.wave >= sim.waves.length && !sim.enemies.length)) end(sim, S, 'nuit', true); return false; }
  if (S.k === 'marchand') {
    sim.comboT = Math.max(sim.comboT, 1); const can = S.items.some(o => sim.gems >= o.price);      // he hails you, the game stops, and nothing is bought by accident
    if (!S.ask && S.t > 1.7 && can) { S.ask = S.t; sim.emit('market'); }
    if (S.leave || (S.ask ? S.t > S.ask + 4 : S.t > 3)) { S.poor = !S.ask; end(sim, S, `marchand ${S.sold || 0} achat${S.sold > 1 ? 's' : ''}`, !!S.sold); } return true;
  }
  return false;
}
export function trade(sim, i) {                        // one tap, one purchase
  const S = sim.sup, o = S?.items?.[i]; if (!o || o.sold || S.st !== 'on' || sim.gems < o.price) return false;
  o.sold = 1; sim.gems -= o.price; S.sold = (S.sold || 0) + 1; buy(sim, o); sim.emit('buy', { k: o.k, id: o.id }); return true;
}
function buy(sim, o) {
  if (o.k === 'coque') sim.hp = Math.min(sim.maxHp, sim.hp + 1); else if (o.k === 'dragon') sim.gain(100 / sim.st.uGain); else if (o.k === 'combo') { sim.combo = Math.max(sim.combo, 96); sim.comboT = 12; }
  else { sim.up[o.id] = (sim.up[o.id] || 0) + 1; if (o.id === 'hull') { sim.maxHp++; sim.hp++; } }
  sim.restat();
}
