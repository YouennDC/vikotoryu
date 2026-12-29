// modes.js: the three other ways to play. A mission is data: which rooms, which goal in each, how tough, what is lent at the start.
import { LINES } from './story.js';
// waves for the rooms where a line must hold: nothing here drifts by without a purpose
export const SIEGE = [
  ['dart8', 'saucer saucer', 'pulsar dart5', 'comet comet', 'spinner dart8', 'saucer pulsar', 'dart8 dart5', 'herse', 'spinner saucer', 'comet dart8', 'pulsar pulsar', 'herse dart5'],
  ['wasp9', 'moth moth', 'centi', 'beetle wasp6', 'spitter spitter', 'mantis wasp6', 'puff puff puff', 'beetle moth', 'centi centi', 'mantis moth', 'wasp9 spitter', 'puff puff centi'],
  ['moto9', 'vigie vigie', 'rotor moto6', 'toit toit', 'oni moto6', 'fourgon', 'vigie rotor', 'moto9 moto6', 'oni vigie', 'toit rotor', 'brouil vigie vigie', 'fourgon moto6'],
];
const GEAR = ['canon', 'cadence', 'uBody', 'power', 'magnet', 'hull', 'missiles', 'canon', 'uTime', 'cadence', 'power', 'graze'];      // lent to the pilot, in this order
export const MODES = {
  sauver: {
    id: 'sauver', name: 'Sauvetage', goal: 'sauver', lim: 15, picks: 2, gear: 0,
    rules: ['Passe sur les innocents : ils s’accrochent et te suivent jusqu’à la fin de la salle.', 'Si tu es touché, les deux derniers lâchent prise.', 'Une bulle turquoise les protège à leur arrivée. Quand elle éclate, les ravisseurs approchent : abats-les.', 'Neuf salles à traverser. Quinze disparus, et la mission est perdue.'],
    course: at => at < 9 ? { r: [1, 2, 4, 8, 9, 11, 15, 16, 18][at], goal: 'sauver' } : null,
    grow: at => 1 + at * 0.27, floor: at => at * 0.04, souls: at => 8 + Math.floor(at / 2),
  },
  garder: {
    id: 'garder', name: 'Défense', goal: 'garder', wall: 36, picks: 2, gear: 0,
    rules: ['Un œuf de dragon dort en bas de l’écran, derrière une barrière.', 'Les ennemis avancent sans arrêt : chacun de ceux qui la touchent l’abîme.', 'Entre deux assauts, prends une carte ou répare la barrière.', 'Les assauts ne s’arrêtent jamais. Jusqu’où tiendras-tu ?'],
    course: at => { const w = Math.floor(at / 3) % 3, i = at % 3; return { r: w * 7 + [1, 2, 3][i], goal: 'garder', duel: i === 2 }; }, endless: true,
    grow: at => 1 + at * 0.3 + Math.max(0, at - 8) ** 2 * 0.06, floor: at => at * 0.045, size: at => Math.min(9, 5 + Math.floor(at * 0.45)), creep: at => 9 + Math.min(12, at * 0.8),
  },
};
// the arena: nothing but duels and bosses, one after the other. After the sixth fight the repainted machines take over, and it never ends.
MODES.arene = {
  id: 'arene', name: 'Arène', goal: '', picks: 2, gear: 5,
  rules: ['Six combats : les trois duels et les trois boss, sans salle entre eux.', 'Après chaque combat, prends un trophée et une carte. Pendant les six premiers, un boss vaincu répare aussi un point de coque.', 'Dès le septième, les variantes de Kuroda attaquent plus vite, à plusieurs, et appellent des renforts.', 'Au douzième combat, puis tous les quatre, ta coque perd un point pour de bon. Jusqu’où iras-tu ?'],
  course: at => ({ r: Math.floor(at % 6 / 2) * 7 + (at % 2 ? 6 : 3), goal: '', duel: at % 2 === 0, only: 1 }), forever: true,
  grow: at => at > 5 ? (at % 2 ? 3.7 : 3) : (1 + (at % 2 ? 1.08 : 0.54) + [0, 1.25, 2.4][Math.floor(at / 2)]) * 0.95,      // hulls stop growing: the attacks get worse instead
  floor: at => 0.02 + at * 0.06,
};
// ---------- the story: nine chapters. l is how many cards are lent, on top of two of your own ----------
const S = 'sauver', G = 'garder';
export const STORY = [
  { name: 'Le signal', w: 0, l: 0, rooms: [[0], [4], [1, S]] },
  { name: 'L’œuf', w: 0, l: 1, rooms: [[2], [5], [4, G]] },
  { name: 'Kuroboshi', w: 0, l: 3, rooms: [[5], [3], [6]] },
  { name: 'La canopée', w: 1, l: 4, rooms: [[7], [9], [8, S]] },
  { name: 'Le crapaud', w: 1, l: 5, rooms: [[9], [10], [11, G]] },
  { name: 'Dokubana', w: 1, l: 7, rooms: [[11], [12, S], [13]] },
  { name: 'La pluie', w: 2, l: 9, rooms: [[14], [16], [15, S]] },
  { name: 'L’ombrelle', w: 2, l: 10, rooms: [[16], [17], [18, G]] },
  { name: 'Tetsuja', w: 2, l: 12, rooms: [[18], [19, S], [20]] },
].map((c, i) => ({ ...c, id: i, before: LINES[i][0], after: LINES[i][1] }));
export function chapter(i) {
  const c = STORY[i], goals = c.rooms.map(r => r[1]);
  return {
    id: 'histoire', ch: i, name: c.name, goal: goals.find(Boolean) || '', lim: 5, wall: 24, picks: 2, gear: c.l, seed: 4100 + i * 77,
    course: at => at < c.rooms.length ? { r: c.rooms[at][0], goal: c.rooms[at][1], duel: c.rooms[at][0] % 7 === 3 } : null,
    grow: at => { const r = c.rooms[at][0]; return (1 + r % 7 * 0.18 + [0, 1.25, 3.2][c.w]) * 0.95; }, floor: at => i * 0.04 + at * 0.04, souls: () => 9 + Math.floor(i / 3), size: () => 7 + Math.floor(i / 4), creep: () => 9 + i * 0.6,
  };
}
export const missionOf = (id, ch) => id === 'histoire' ? chapter(ch) : MODES[id];
export const lend = n => GEAR.slice(0, n);
// three stars: finish, take few hits, and do the job properly
export const starsOf = s => [true, s.hits.length <= 2, s.q.goal === S ? s.lost === 0 : s.q.goal === G ? s.wall >= s.wallMax * 0.7 : s.ultis >= 3];
export const starText = q => ['Terminer le chapitre', 'Deux coups reçus au plus', q.goal === S ? 'Aucun disparu' : q.goal === G ? 'Barrière à 70 % au moins' : 'Libérer trois dragons'];
