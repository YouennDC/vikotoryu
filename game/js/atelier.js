// atelier.js: what shards buy once every ship is paid for. Modules change how a run plays, liveries change how a ship looks.
export const MODULES = [
  { id: 'relance', name: 'Seconde donne', icon: 'luck', text: ['Relance les cartes proposées, 1 fois par partie.', 'Relance les cartes, 2 fois par partie.', 'Relance les cartes, 3 fois par partie.'] },
  { id: 'braise', name: 'Braise', icon: 'haste', text: ['Le dragon commence chaque univers chargé à 60 %.', 'Le dragon commence chaque univers chargé à 80 %.', 'Le dragon commence chaque univers prêt à partir.'] },
  { id: 'esprit', name: 'Esprit du vaisseau', icon: 'hunter', text: ['Les cartes propres au vaisseau sortent 1 fois sur 2.', 'Les cartes propres au vaisseau sortent 6 fois sur 10.', 'Les cartes propres au vaisseau sortent 7 fois sur 10.'] },
  { id: 'client', name: 'Bon client', icon: 'magnet', text: ['Le marchand baisse ses prix de 15 %.', 'Le marchand baisse ses prix de 30 %.', 'Le marchand baisse ses prix de 45 %.'] },
  { id: 'soute', name: 'Grande soute', icon: 'shell', text: ['Éclats gagnés en fin de partie : +10 %.', 'Éclats gagnés en fin de partie : +20 %.', 'Éclats gagnés en fin de partie : +30 %.'] },
  { id: 'rivets', name: 'Rivets', icon: 'hull', text: ['Coque +1, mais le dragon se charge 30 % moins vite.', 'Coque +1, mais le dragon se charge 20 % moins vite.', 'Coque +1, mais le dragon se charge 10 % moins vite.'] },
  { id: 'calibre', name: 'Gros calibre', icon: 'power', text: ['Dégâts +6 %, mais le dragon reste 25 % moins longtemps.', 'Dégâts +9 %, mais le dragon reste 25 % moins longtemps.', 'Dégâts +12 %, mais le dragon reste 25 % moins longtemps.'] },
  { id: 'reflexes', name: 'Réflexes', icon: 'smoke', text: ['Après un coup, intouchable 0,4 seconde de plus.', 'Après un coup, intouchable 0,8 seconde de plus.', 'Après un coup, intouchable 1,2 seconde de plus.'] },
];
export const MODULE = Object.fromEntries(MODULES.map(m => [m.id, m]));
export const COST = [600, 1500, 3000], SLOTS = [0, 2500, 6000];      // a level, and a place on board

// liveries: two ramps, dark to light, one for the hull and one for the details. Never pink: that colour belongs to enemy fire.
const ramp = t => t.split(' ').map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
export const PAINTS = [
  { id: 'marine', name: 'Marine', price: 800, a: ramp('#0a1230 #17307a #3f78d8 #cfe8ff'), b: ramp('#4a1c02 #b05208 #ffa91e #fff0b0') },
  { id: 'jade', name: 'Jade', price: 800, a: ramp('#04201e #0b5a4e #2bb58c #d6ffe6'), b: ramp('#2c2418 #8a7850 #e2d2a0 #fffbe8') },
  { id: 'laque', name: 'Laque', price: 800, a: ramp('#26060a #7a1016 #d8352a #ffc9a0'), b: ramp('#3a2404 #9a6a0c #f2c030 #fff6c8') },
  { id: 'givre', name: 'Givre', price: 800, a: ramp('#1c2436 #66789a #b9cbe4 #ffffff'), b: ramp('#04283c #0a7aa0 #3fd6f0 #d8fdff') },
  { id: 'or', name: 'Or', price: 2000, crown: 1, a: ramp('#2c1602 #96590a #f0b428 #fffbd0'), b: ramp('#2a0a30 #7a2a9a #c77cff #f6e4ff') },
];
export const PAINT = Object.fromEntries(PAINTS.map(p => [p.id, p]));

export function repaint(d, P) {                      // d: RGBA bytes of a sprite. The most common colour family is the hull, the other bright ones are details.
  const bin = i => { const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), c = M - m; if (M < 0.2) return -2; if (c / M < 0.36) return -1; const h = M === r ? (g - b) / c % 6 : M === g ? (b - r) / c + 2 : (r - g) / c + 4; return Math.floor(((h * 60 + 360 + 15) % 360) / 40); };
  const n = {}, L = [], lum = i => (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { const k = bin(i); if (k > -2) n[k] = (n[k] || 0) + 1; }
  const main = +Object.entries(n).sort((x, y) => y[1] - x[1])[0][0], hull = k => k === main || (main >= 0 && k >= 0 && Math.min(Math.abs(k - main), 9 - Math.abs(k - main)) === 1);
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && hull(bin(i))) L.push(lum(i)); L.sort((x, y) => x - y); const lo = L[0] || 0, hi = L[Math.floor(L.length * 0.97)] || 1;
  for (let i = 0; i < d.length; i += 4) {
    const k = bin(i); if (d[i + 3] < 1 || k === -2 || (k === -1 && main !== -1)) continue; const h = hull(k), R = h ? P.a : P.b, q = Math.max(0, Math.min(1, h ? 0.1 + 0.9 * (lum(i) - lo) / Math.max(0.1, hi - lo) : lum(i) * 1.15)) * 3, j = Math.min(2, Math.floor(q)), f = q - j;
    for (let c = 0; c < 3; c++) d[i + c] = Math.round(R[j][c] + (R[j + 1][c] - R[j][c]) * f);
  }
  return d;
}
