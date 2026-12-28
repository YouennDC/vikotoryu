// carnet.js: long-term goals. test(p, s, r): p the save, s the run that just ended (or null), r how it ended { win, q, live, beat }.
const n = o => Object.keys(o || {}).length, runs = s => s && !s.drill, main = (s, r) => runs(s) && !s.q && !s.vs, cards = (s, k) => Object.keys(s.up).filter(c => k.test(c)).length;
const calm = s => { let last = 0, best = 0; for (const h of s.hits) { best = Math.max(best, h[0] - last); last = h[0]; } return Math.max(best, s.t - last); };
export const GOALS = [
  { id: 'vol', name: 'Baptême de l’air', text: 'Atteindre la quatrième salle d’un univers.', gain: 100, test: (p, s) => runs(s) && !s.q && s.step7 >= 3 },
  { id: 'danse', name: 'Danseur', text: 'Frôler 80 tirs en une partie.', gain: 200, test: (p, s) => runs(s) && s.grazes >= 80 },
  { id: 'dompte', name: 'Dompteur', text: 'Libérer 10 dragons en une partie.', gain: 200, test: (p, s) => runs(s) && s.ultis >= 10 },
  { id: 'calme', name: 'Intouchable', text: 'Tenir 3 minutes de suite sans être touché.', gain: 300, test: (p, s) => runs(s) && calm(s) >= 180 },
  { id: 'fusion', name: 'Alliage', text: 'Obtenir une fusion.', gain: 200, test: (p, s) => runs(s) && cards(s, /^f[A-Z]/) > 0 },
  { id: 'fusion2', name: 'Alchimiste', text: 'Obtenir deux fusions en une partie.', gain: 400, test: (p, s) => runs(s) && cards(s, /^f[A-Z]/) > 1 },
  { id: 'rares', name: 'Chasseur de trophées', text: 'Réunir trois cartes rares en une partie.', gain: 300, test: (p, s) => runs(s) && cards(s, /^r[A-Z]/) > 2 },
  { id: 'propre', name: 'Les deux cartes', text: 'Avoir les deux cartes propres à ton vaisseau.', gain: 300, test: (p, s) => runs(s) && cards(s, /^x[A-Z]/) > 1 },
  { id: 'pirate', name: 'Pirate', text: 'Piller les trois cargos d’un convoi.', gain: 250, test: (p, s) => runs(s) && s.met.includes('convoi 3/3') },
  { id: 'as', name: 'As contre as', text: 'Battre Ginga, l’as de Kuroda.', gain: 250, test: (p, s) => runs(s) && s.met.includes('rival battu') },
  { id: 's100', name: 'Six chiffres', text: 'Dépasser 100 000 points.', gain: 200, test: (p, s) => p.last >= 1e5 },
  { id: 's300', name: 'Pilote d’élite', text: 'Dépasser 300 000 points.', gain: 500, test: (p, s) => p.last >= 3e5 },
  { id: 's600', name: 'Légende', text: 'Dépasser 600 000 points.', gain: 1200, test: (p, s) => p.last >= 6e5 },
  { id: 'champ', name: 'Grand voyage', text: 'Traverser les trois univers d’une seule traite.', gain: 500, test: p => n(p.crown) > 0, now: p => n(p.crown), of: 1 },
  { id: 'champ3', name: 'Trois couronnes', text: 'Traverser les trois univers avec trois vaisseaux.', gain: 1000, test: p => n(p.crown) > 2, now: p => n(p.crown), of: 3 },
  { id: 'champ10', name: 'Maître du hangar', text: 'Traverser les trois univers avec dix vaisseaux.', gain: 3000, test: p => n(p.crown) > 9, now: p => n(p.crown), of: 10 },
  { id: 'dur', name: 'Sans filet', text: 'Traverser les trois univers en difficile.', gain: 1500, test: (p, s, r) => main(s) && r.win && !s.from && !s.daily && s.level === 'difficile' },
  { id: 'danger', name: 'Dix sur l’échelle', text: 'Vaincre un boss à danger 10 ou plus.', gain: 800, test: (p, s) => main(s) && s.danger >= 10 && s.room > s.from * 7 + 6 },
  { id: 'coeur', name: 'Grand cœur', text: 'Sauver 40 innocents en une mission.', gain: 400, test: p => (p.best.sauver?.n || 0) >= 40, now: p => p.best.sauver?.n || 0, of: 40 },
  { id: 'mur', name: 'Rempart', text: 'Atteindre l’assaut 10 en défense.', gain: 500, test: p => (p.best.garder?.n || 0) >= 10, now: p => p.best.garder?.n || 0, of: 10 },
  { id: 'arene', name: 'Tour de l’arène', text: 'Gagner 6 combats d’arène d’affilée.', gain: 600, test: p => (p.best.arene?.n || 0) >= 6, now: p => p.best.arene?.n || 0, of: 6 },
  { id: 'arene2', name: 'Roi de l’arène', text: 'Gagner 12 combats d’arène d’affilée.', gain: 2000, test: p => (p.best.arene?.n || 0) >= 12, now: p => p.best.arene?.n || 0, of: 12 },
  { id: 'conte', name: 'Fin de l’histoire', text: 'Gagner les 27 étoiles de l’histoire.', gain: 2000, test: p => stars(p) >= 27, now: p => stars(p), of: 27 },
  { id: 'duel', name: 'Premier sang', text: 'Gagner un match en 1 vs 1.', gain: 200, test: p => (p.duels || 0) > 0 },
  { id: 'duel10', name: 'Champion de la maison', text: 'Gagner dix matchs en 1 vs 1.', gain: 1000, test: p => (p.duels || 0) > 9, now: p => p.duels || 0, of: 10 },
  { id: 'ecole', name: 'Bon élève', text: 'Finir la démonstration de cinq vaisseaux.', gain: 200, test: p => n(p.known) > 4, now: p => n(p.known), of: 5 },
  { id: 'meca', name: 'Mécano', text: 'Monter un module au niveau 3.', gain: 500, test: p => Object.values(p.mods || {}).some(l => l > 2) },
  { id: 'flotte', name: 'Toute la flotte', text: 'Posséder les onze vaisseaux.', gain: 1000, test: p => p.owned.length > 10, now: p => p.owned.length, of: 11 },
];
const stars = p => p.story.stars.reduce((a, m) => a + [1, 2, 4].filter(b => m & b).length, 0);
export function check(p, s = null, r = {}) {         // writes down what is newly done, and returns it. 1: done, 2: reward taken
  const out = []; for (const g of GOALS) if (!p.log[g.id]) { let ok = false; try { ok = g.test(p, s, r); } catch { } if (ok) { p.log[g.id] = 1; out.push(g); } } return out;
}
