// pact.js: danger, chosen clause by clause. No clause adds hull to an enemy: they change what happens, not how long it lasts.
export const PACT = [
  { id: 'speed', name: 'Cadence infernale', cost: 2, text: ['Tirs et ennemis 6 % plus rapides.', 'Tirs et ennemis 12 % plus rapides.', 'Tirs et ennemis 18 % plus rapides.'] },
  { id: 'arms', name: 'Maîtres d’armes', cost: 2, text: ['Un ennemi sur deux attaque autrement : tirs courbes, tirs qui s’arrêtent puis te visent, rayons doubles.', 'Tous les ennemis ont appris ces attaques.'] },
  { id: 'blood', name: 'Sang neuf', cost: 2, text: ['Un ennemi inédit par univers : le Rôdeur attaque par-derrière, le Totem relève les morts, le Spectre disparaît.', 'Ils viennent plus nombreux, et partout.'] },
  { id: 'revenge', name: 'Vengeance', cost: 1, text: ['Un tireur abattu riposte une dernière fois.', 'Les essaims ripostent aussi.'] },
  { id: 'pack', name: 'Meute', cost: 1, text: ['Un élite de plus par salle.', 'Deux de plus, et ils attaquent sans pause.'] },
  { id: 'heal', name: 'Disette', cost: 1, text: ['Réparer rend un point au lieu de deux.', 'Les élites ne laissent plus de réparation.', 'Vaincre un boss ne répare que deux points.'] },
  { id: 'boss', name: 'Mesures extrêmes', cost: 1, text: ['La station lance des rochers et des éventails de rayons.', 'Et les têtes de la reine repoussent.', 'Et l’express rappelle son escorte, puis charge une fois de plus.'] },
  { id: 'cards', name: 'Choix réduit', cost: 2, text: ['Une carte de moins à chaque choix.'] },
];
export const CELLS = [3, 6, 10, 15, 21];             // win a whole run at this danger to earn the next cell
export const HEAT = PACT.reduce((s, c) => s + c.cost * c.text.length, 0);
export const heatOf = p => PACT.reduce((s, c) => s + c.cost * Math.min(c.text.length, p?.[c.id] || 0), 0);
