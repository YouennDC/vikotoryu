// upgrades.js: every card is data. Levels live in sim.up, and stats() turns a ship and its levels into numbers.
import { SHIPS } from './ships.js';
export const UPGRADES = [
  { id: 'canon', name: 'Canon multiple', max: 3, icon: 'canon', text: 'Un rayon de plus à chaque tir.' },
  { id: 'cadence', name: 'Cadence', max: 3, icon: 'cadence', text: 'Tire 18 % plus vite.' },
  { id: 'power', name: 'Puissance', max: 3, icon: 'power', text: 'Chaque rayon frappe 25 % plus fort.' },
  { id: 'missiles', name: 'Missiles', max: 2, icon: 'missile', text: 'Des missiles poursuivent les ennemis.' },
  { id: 'orbs', name: 'Orbes gardiennes', max: 2, icon: 'orb', text: 'Une orbe tourne autour de toi et arrête des tirs.' },
  { id: 'pierce', name: 'Perce-coque', max: 1, icon: 'pierce', text: 'Les rayons traversent un ennemi.' },
  { id: 'chain', name: 'Arc électrique', max: 2, icon: 'chain', text: 'Des éclairs sautent d’un ennemi à l’autre.' },
  { id: 'graze', name: 'Frôleur', max: 2, icon: 'graze', text: 'Frôler les tirs charge bien plus le dragon.' },
  { id: 'magnet', name: 'Aimant', max: 1, icon: 'magnet', text: 'Attire les éclats de très loin.' },
  { id: 'hull', name: 'Coque renforcée', max: 2, icon: 'hull', text: 'Un point de coque en plus, livré plein.' },
  { id: 'phase', name: 'Bouclier de phase', max: 2, icon: 'phase', text: 'Absorbe un coup, puis se recharge.' },
  { id: 'rage', name: 'Dos au mur', max: 1, icon: 'rage', text: 'Dégâts +60 % quand il reste deux points de coque ou moins.' },
];
export const ULTI = [
  { id: 'uBody', name: 'Grand dragon', max: 3, text: 'Plus long, plus large et plus féroce.' },
  { id: 'uTime', name: 'Souffle long', max: 2, text: 'Le dragon reste presque une seconde de plus.' },
  { id: 'uTwin', name: 'Dragon jumeau', max: 1, text: 'Un second dragon chasse à ses côtés.' },
  { id: 'uHarvest', name: 'Écailles vives', max: 1, text: 'Les tirs qu’il efface deviennent des missiles.' },
  { id: 'uStasis', name: 'Temps figé', max: 2, text: 'Les ennemis ralentissent pendant l’assaut.' },
  { id: 'uHeal', name: 'Sang du dragon', max: 1, text: 'Le premier dragon de chaque salle répare un point.' },
  { id: 'uGain', name: 'Appétit', max: 2, text: 'Le dragon se charge 25 % plus vite.' },
  { id: 'uStock', name: 'Deux cœurs', max: 1, text: 'Garde deux dragons en réserve.' },
].map(u => ({ ...u, icon: 'dragon', ulti: true }));
// two cards you own can melt into one: rare, golden, and stronger than both
export const FUSIONS = [
  { id: 'fStorm', name: 'Cœur d’orage', need: ['chain', 'pierce'], text: 'Tes éclairs frappent deux fois plus fort et sautent sur quatre ennemis.' },
  { id: 'fHead', name: 'Ogives', need: ['missiles', 'power'], text: 'Tes missiles explosent et touchent tout autour.' },
  { id: 'fStar', name: 'Constellation', need: ['orbs', 'canon'], text: 'Tes orbes tirent, elles aussi.' },
  { id: 'fAlch', name: 'Alchimie', need: ['magnet', 'hull'], text: '60 éclats ramassés réparent un point.' },
  { id: 'fRiposte', name: 'Riposte', need: ['phase', 'rage'], text: 'Chaque coup encaissé libère une onde qui efface tous les tirs.' },
  { id: 'fTrance', name: 'Transe', need: ['graze', 'cadence'], text: 'Frôler des tirs accélère tes canons.' },
  { id: 'fRoar', name: 'Rugissement', need: ['uBody', 'uTime'], text: 'En partant, le dragon efface les tirs et frappe tout l’écran.' },
  { id: 'fHydra', name: 'Hydre', need: ['uTwin', 'uGain'], text: 'Un dragon de plus rejoint la chasse.' },
].map(u => ({ ...u, max: 1, icon: 'fusion', fusion: true }));
// won by beating the duel of the fourth room: they bend a rule, one of each
export const RARES = [
  { id: 'rGlass', name: 'Canon de verre', icon: 'glass', text: 'Dégâts +50 %, mais un point de coque en moins.' },
  { id: 'rShell', name: 'Carapace', icon: 'shell', text: 'Le premier coup de chaque salle ne compte pas.' },
  { id: 'rHunter', name: 'Chasseur', icon: 'hunter', text: 'Chaque élite abattu laisse un point de réparation.' },
  { id: 'rSmoke', name: 'Fumigène', icon: 'smoke', text: 'Après un coup, intouchable pendant 4 secondes.' },
  { id: 'rHaste', name: 'Dragon impatient', icon: 'haste', text: 'Le dragon commence chaque salle à moitié chargé.' },
  { id: 'rLuck', name: 'Main heureuse', icon: 'luck', text: 'Une carte de plus à chaque choix.' },
].map(u => ({ ...u, max: 1, rare: true }));
// two cards per ship that no other ship can draw: they push its own talent further
export const ONLY = [
  { ship: 'hayabusa', id: 'xWings', name: 'Ailes déployées', text: 'Deux rayons de plus partent en diagonale.' },
  { ship: 'hayabusa', id: 'xPhoenix', name: 'Renaissance', text: 'Une fois par partie, au lieu de tomber, tu repars avec deux points de coque et ton dragon.' },
  { ship: 'genbu', id: 'xScale', name: 'Carapace vive', text: 'Ton blindage repousse après 15 secondes sans coup.' },
  { ship: 'genbu', id: 'xEcho', name: 'Choc en retour', text: 'Quand ton blindage cède, tous les tirs s’effacent et les ennemis encaissent.' },
  { ship: 'tsubame', id: 'xGust', name: 'Vent arrière', text: 'La fièvre dure deux fois plus longtemps, et tes rayons traversent alors un ennemi.' },
  { ship: 'tsubame', id: 'xSwift', name: 'Rase-mottes', text: 'Un missile part tous les deux tirs frôlés.' },
  { ship: 'kage', id: 'xVeil', name: 'Ombre gardienne', text: 'Ton reflet arrête un tir chaque seconde.' },
  { ship: 'kage', id: 'xMerge', name: 'Éclipse', text: 'Au centre de l’écran, tu te confonds avec ton reflet : dégâts +60 %.' },
  { ship: 'kabuto', id: 'xHorn', name: 'Corne de foudre', text: 'Ta charge revient deux fois plus vite et foudroie les voisins.' },
  { ship: 'kabuto', id: 'xLong', name: 'Longue portée', text: 'Ta bordée porte moitié plus loin.' },
  { ship: 'hebi', id: 'xNest', name: 'Nid de vipères', text: 'Un ennemi empoisonné laisse en mourant un nuage qui dissout les tirs.' },
  { ship: 'hebi', id: 'xBlack', name: 'Venin noir', text: 'Ton poison monte presque deux fois plus haut, et il ralentit les attaques.' },
  { ship: 'kumo', id: 'xBrood', name: 'Couvée', text: 'Deux drones de plus.' },
  { ship: 'kumo', id: 'xWeb', name: 'Grande toile', text: 'Ta toile emporte tous les tirs proches, et revient plus vite.' },
  { ship: 'kitsune', id: 'xFlame', name: 'Feux follets', text: 'En disparaissant, ton leurre lance six missiles.' },
  { ship: 'kitsune', id: 'xTails', name: 'Neuf queues', text: 'Ton leurre dévore les tirs qui le touchent.' },
  { ship: 'karasu', id: 'xFlock', name: 'Ricochet', text: 'Après un impact, tes tirs repartent vers un autre ennemi.' },
  { ship: 'karasu', id: 'xEye', name: 'Œil du corbeau', text: 'Élites, duels et boss encaissent 35 % de plus.' },
  { ship: 'kuma', id: 'xBlast', name: 'Souffle', text: 'Toutes les 2,5 secondes, une de tes explosions efface les tirs autour d’elle.' },
  { ship: 'kuma', id: 'xShard', name: 'Fragmentation', text: 'Un impact sur deux lance un missile.' },
  { ship: 'hoshi', id: 'xTail', name: 'Longue traîne', text: 'Quatre écailles de plus, et elles repoussent presque deux fois plus vite.' },
  { ship: 'hoshi', id: 'xStars', name: 'Pluie d’étoiles', text: 'Chaque écaille touchée riposte avec deux étoiles filantes.' },
].map(u => ({ ...u, max: 1, only: true }));
// when a pilot owns everything, these fill the empty places: they can be taken again and again
export const BONUS = [
  { id: 'bGems', name: 'Butin', icon: 'shell', bonus: 1, text: '80 éclats de plus, tout de suite.' },
  { id: 'bDragon', name: 'Appel du dragon', icon: 'haste', bonus: 1, text: 'Ton dragon est chargé à fond.' },
  { id: 'bScore', name: 'Prime', icon: 'power', bonus: 1, text: '10 000 points de plus.' },
];
export const CARD = Object.fromEntries([...UPGRADES, ...ULTI, ...FUSIONS, ...RARES, ...ONLY, ...BONUS].map(u => [u.id, u]));

// what a card adds up to at level l, for the summary screen
const s2 = n => n > 1 ? 's' : '';
export const NOW = {
  canon: l => `${2 + l} rayons par tir`, cadence: l => `Cadence +${18 * l} %`, power: l => `Dégâts +${25 * l} %`, missiles: l => `${2 * l} missiles à chaque salve`, orbs: l => `${l} orbe${s2(l)} autour du vaisseau`, pierce: () => 'Les rayons traversent un ennemi',
  chain: l => `Un éclair tous les ${l > 1 ? 7 : 12} impacts`, graze: l => `Charge par frôlement +${80 * l} %`, magnet: () => 'Attire tous les éclats', hull: l => `Coque +${l}`, phase: l => `Absorbe un coup toutes les ${l > 1 ? 15 : 24} s`, rage: () => 'Dégâts +60 % à deux points de coque ou moins',
  uBody: l => `Dégâts +${35 * l} %, corps plus long`, uTime: l => `Dure ${String((0.8 * l).toFixed(1)).replace('.', ',')} s de plus`, uTwin: () => 'Deux dragons à la fois', uHarvest: () => 'Les tirs effacés deviennent des missiles', uStasis: l => `Ennemis ralentis ${l > 1 ? '4' : '2,5'} s`, uHeal: () => 'Répare un point, une fois par salle', uGain: l => `Charge +${25 * l} %`, uStock: () => 'Deux dragons en réserve', ...Object.fromEntries([...FUSIONS, ...RARES, ...ONLY].map(f => [f.id, () => f.text])),
};

export function stats(up, hp, ship = 'hayabusa', kit = {}) {      // kit: modules from the workshop
  const l = id => up[id] || 0, S = SHIPS[ship], boost = (1 + 0.25 * l('power')) * (1 + 0.5 * l('rGlass')) * (l('rage') && hp <= 2 ? 1.6 : 1) * (kit.calibre ? 1.03 + 0.03 * kit.calibre : 1);
  return {
    cols: 2 + l('canon'),
    rate: 8.5 * S.rate * (1 + 0.18 * l('cadence')),
    dmg: 0.62 * S.dmg * boost, dmgN: 0.62 * Math.min(1.2, S.dmg) * boost,           // dmgN: missiles and lightning do not grow with a heavy gun
    ...Object.fromEntries([...FUSIONS, ...ONLY].map(f => [f.id, l(f.id)])),
    pierce: l('pierce'), missiles: l('missiles'), orbs: l('orbs'), chain: l('chain'),
    grazeGain: 0.7 * (1 + 0.8 * l('graze')), grazeR: 20 + 6 * l('graze') + ({ tsubame: 8, kumo: 12 }[ship] || 0), speed: S.speed, hitR: S.hit, kind: S.kind, ship,
    magnet: l('magnet') ? 400 : 75,
    phaseCd: l('phase') ? [0, 24, 15][l('phase')] : 0,
    uLen: 24 + 8 * l('uBody'), uDmg: 1 + 0.35 * l('uBody'), uR: 22 + 4 * l('uBody'),
    uTime: { fire: 2.3, ice: 2.6, bolt: 1.7, dark: 2.6, stone: 2.7, venom: 2.4, wind: 2.2, mirage: 2.4, light: 2.8, iron: 3.6, star: 3.1 }[S.kind] * (kit.calibre ? 0.75 : 1) + 0.8 * l('uTime'), uTwin: 1 + l('uTwin') + l('fHydra'), uHarvest: l('uHarvest'),
    uStasis: [0, 2.5, 4][l('uStasis')], uHeal: l('uHeal'), uGain: (1 + 0.25 * l('uGain')) * (kit.rivets ? 0.6 + 0.1 * kit.rivets : 1), uStock: 1 + l('uStock'),
    uLevel: 1 + ULTI.reduce((s, u) => s + l(u.id), 0),
  };
}

export function drawCards(up, rng, less = 0, name = '', luck = 0.4) {                // two for the ship, one for the dragon, always
  const pick = (pool, n) => {
    const free = pool.filter(u => (up[u.id] || 0) < u.max), out = [];
    while (out.length < n && free.length) out.push(free.splice(Math.floor(rng() * free.length), 1)[0].id);
    return out;
  };
  const ship = pick(UPGRADES, 2), ulti = pick(ULTI, 1), melt = FUSIONS.filter(f => !up[f.id] && f.need.every(n => up[n]));
  if (melt.length) ship[0] = melt[Math.floor(rng() * melt.length)].id;
  const out = ulti.length ? [...ship, ...ulti] : pick(UPGRADES, 3);
  if (up.rLuck) { const more = pick(UPGRADES.filter(u => !out.includes(u.id)), 1); out.splice(1, 0, ...more); }
  if (less) out.splice(1, 1);
  const own = ONLY.filter(u => u.ship === name && !up[u.id]);        // the ship's own card comes on top of the others, about two times in five
  if (own.length && rng() < luck) out.length > 3 ? out.splice(1, 1, own[Math.floor(rng() * own.length)].id) : out.unshift(own[Math.floor(rng() * own.length)].id);
  return out;
}
export function drawRares(up, rng, ship, luck) {
  const free = RARES.filter(u => !up[u.id] && !(u.id === 'rShell' && ship === 'genbu')), out = [];
  while (out.length < 3 && free.length) out.push(free.splice(Math.floor(rng() * free.length), 1)[0].id);
  return out.length === 3 ? out : [...out, ...drawCards(up, rng, 0, ship, luck)].slice(0, 3);
}
