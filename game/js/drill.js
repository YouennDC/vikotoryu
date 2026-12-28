// drill.js: the training range. For each ship: its talent, its dragon, then its two own cards, against targets made for the purpose. Nothing here can kill.
import { ONLY } from './upgrades.js';
import { SHIPS } from './ships.js';
const W = 360, tick = (D, dt, every, k = 'cd') => { D[k] = (D[k] ?? 0.6) - dt; if (D[k] > 0) return false; D[k] = every; return true; };
const foe = (s, x, y, o = {}) => { const e = s.add('saucer', x, -34, { cd: 99, ...o }); e.hy = y; e.hx = x; e.hp = e.max = 13 * (o.hard || 1) * Math.max(0.8, s.st.dmg / 0.62 * (s.ship === 'kuma' ? 0.35 : 1)); return e; };
const top = s => Math.round(Math.max(s.H * 0.36, s.tipY || 0));      // below the panel that explains
const squad = (s, D, dt, spots, o) => { if (!s.enemies.length && tick(D, dt, 0.5, 'sq')) for (const [x, y] of spots) foe(s, x, top(s) + y, o); };
const aimed = (s, D, dt, every, at = s.aim) => { if (!tick(D, dt, every)) return; const e = s.enemies[Math.floor(s.rng() * s.enemies.length)]; if (!e || e.y < 40) { D.cd = 0.3; return; } e.kick = 1; s.foe.ink = 0; s.foe.spawn(e.x, e.y + 10, Math.atan2(at.y - e.y, at.x - e.x), 190); };
const beside = (s, D, dt, every) => { if (!tick(D, dt, every)) return; const p = s.p; D.side = -(D.side || 1); s.foe.ink = 0; s.foe.spawn(p.x + (p.x < 40 ? 17 : p.x > W - 40 ? -17 : D.side * 17), Math.max(120, p.y - 330), Math.PI / 2, 180); };
const flank = (s, D, dt, every) => { if (!tick(D, dt, every)) return; const p = s.p; D.side = -(D.side || 1); s.foe.ink = 0; s.foe.spawn(D.side > 0 ? -8 : W + 8, p.y + 34 + s.rng() * 16, D.side > 0 ? 0 : Math.PI, 170); };
const TRIO = [[80, 10], [180, -20], [280, 10]], CLUSTER = [[180, 0], [128, 34], [232, 34], [180, 66]], PAIR = [[60, 0], [300, 0], [60, 60], [300, 60]];

const TALENT = {
  hayabusa: { t: 'Prévoyant', p: 'Avant chaque départ, il choisit une carte. Ici, Canon multiple : un rayon de plus par tir.', n: 4, of: 'kills', set: s => { s.up.canon = 1; }, run: (s, D, dt) => squad(s, D, dt, TRIO) },
  genbu: { t: 'Blindage', p: 'Le premier coup de chaque salle ne compte pas. Laisse-toi toucher !', n: 1, of: 'phaseHit', set: s => { s.armor = true; }, run: (s, D, dt) => { squad(s, D, dt, TRIO, { hard: 3 }); aimed(s, D, dt, 1); } },
  tsubame: { t: 'Fièvre', p: 'Frôle les tirs sans les toucher : tes canons s’emballent un instant.', n: 5, of: 'graze', run: (s, D, dt) => { squad(s, D, dt, TRIO, { hard: 2 }); beside(s, D, dt, 0.8); } },
  kage: { t: 'Reflet', p: 'Ton double tire de l’autre côté de l’écran. Reste sur un bord : il s’occupe de l’autre.', n: 6, of: 'kills', run: (s, D, dt) => squad(s, D, dt, PAIR) },
  kabuto: { t: 'Corne', p: 'Fonce dans un ennemi : tu l’embroches sans dommage. La lueur devant toi dit quand elle est prête.', n: 2, of: 'ram', run: (s, D, dt) => squad(s, D, dt, [[90, 40], [180, 20], [270, 40]], { hard: 4 }) },
  hebi: { t: 'Venin', p: 'Acharne-toi sur un seul ennemi du groupe. En mourant, il empoisonne ses voisins.', n: 4, of: 'venom', run: (s, D, dt) => squad(s, D, dt, CLUSTER, { hard: 1.6 }) },
  kumo: { t: 'Toile', p: 'Frôle un tir : ta toile l’attrape et en fait un éclat. Tes deux drones visent tout seuls.', n: 3, of: 'web', run: (s, D, dt) => { squad(s, D, dt, TRIO, { hard: 2 }); beside(s, D, dt, 1); } },
  kitsune: { t: 'Leurre', p: 'Toutes les 6 secondes, un hologramme se pose là où tu es. Éloigne-toi : les ennemis tirent sur lui, plus sur toi.', n: 2, of: 'away', set: s => { s.lureCd = 1.8; }, run: (s, D, dt) => { squad(s, D, dt, TRIO, { hard: 5 }); aimed(s, D, dt, 0.4); const q = s.lure; if (!q) D.told = 0; else if (!D.told && Math.hypot(s.p.x - q.x, s.p.y - q.y) > 85) { D.told = 1; D.c.away = (D.c.away || 0) + 1; } } },
  karasu: { t: 'Tête chercheuse', p: 'Tes tirs se courbent vers l’ennemi. Reste sur un bord, sans viser, et regarde-les tourner.', n: 4, of: 'kills', run: (s, D, dt) => { if (!s.enemies.length && tick(D, dt, 0.5, 'sq')) foe(s, s.p.x < W / 2 ? 270 : 90, top(s)); } },
  kuma: { t: 'Obus', p: 'Chaque impact explose et touche les voisins. Vise le cœur du groupe.', n: 8, of: 'kills', run: (s, D, dt) => squad(s, D, dt, CLUSTER, { hard: 1.5 }) },
  hoshi: { t: 'Traîne', p: 'Cinq écailles te suivent. Chacune arrête un tir, puis repousse en 6 secondes : fais-en un écran.', n: 4, of: 'scale', run: (s, D, dt) => { squad(s, D, dt, TRIO, { hard: 3 }); flank(s, D, dt, 0.8); } },
};
const USE = {                                          // when to let each dragon go
  fire: 'Garde-le pour un groupe serré : le feu continue après son passage.', ice: 'Garde-le pour les gros tireurs : gelés, ils se taisent.', bolt: 'Il va vite et repart tôt : lance-le quand l’écran est plein d’ennemis.', dark: 'Lance-le quand l’écran est plein de tirs : plus il en avale, plus il explose fort.',
  stone: 'Lance-le avant un passage difficile : tu gardes un blindage après lui.', venom: 'Réfugie-toi dans son nuage : aucun tir n’y entre.', wind: 'Lance-le sous un déluge : chaque tir repart vers l’ennemi.', mirage: 'Trois dragons d’un coup : ils coupent la parole à plusieurs ennemis.',
  light: 'Son rayon traverse tout : idéal sur une file, ou sur un boss.', iron: 'Il tourne autour de toi : approche-toi des ennemis pour les broyer.', star: 'C’est toi qui la diriges avec ton pouce : fonce dans les ennemis.',
};
const SCENE = {                                        // what each own card needs to show itself
  xPhoenix: { p: 'Une fois par partie, au lieu de tomber, tu repars. Laisse-toi toucher !', set: s => { s.hp = 1; s.reborn = 0; }, run: (s, D, dt) => { squad(s, D, dt, TRIO, { hard: 3 }); aimed(s, D, dt, 1); } },
  xScale: { set: s => { s.armor = false; s.calmT = 9; } , run: (s, D, dt) => { squad(s, D, dt, TRIO, { hard: 3 }); if (s.armor) aimed(s, D, dt, 1.4); } },
  xEcho: { set: s => { s.armor = true; }, run: (s, D, dt) => { squad(s, D, dt, TRIO, { hard: 4 }); if (s.armor) aimed(s, D, dt, 1); else if (tick(D, dt, 4, 'ar')) { s.armor = true; s.emit('phaseUp'); } } },
  xVeil: { p: 'Ton reflet arrête un tir chaque seconde. Place-le devant les tirs.', run: (s, D, dt) => { squad(s, D, dt, TRIO, { hard: 3 }); aimed(s, D, dt, 0.7, { x: W - s.p.x, y: s.p.y }); } },
  xMerge: { run: (s, D, dt) => squad(s, D, dt, [[180, -10], [120, 30], [240, 30]], { hard: 1.6 }) },
  xHorn: { run: (s, D, dt) => squad(s, D, dt, CLUSTER, { hard: 3 }) }, xEye: { run: (s, D, dt) => squad(s, D, dt, [[110, 0], [250, 0]], { elite: true, hard: 2 }) },
};
for (const k of ['xGust', 'xSwift', 'xWeb']) SCENE[k] = { run: (s, D, dt) => { squad(s, D, dt, TRIO, { hard: 1.6 }); beside(s, D, dt, 0.7); } };
for (const k of ['xFlame', 'xTails']) SCENE[k] = { set: s => { s.lureCd = 1; }, run: (s, D, dt) => { squad(s, D, dt, TRIO, { hard: 3 }); aimed(s, D, dt, 0.35); } };
for (const k of ['xTail', 'xStars']) SCENE[k] = { run: (s, D, dt) => { squad(s, D, dt, TRIO, { hard: 2 }); flank(s, D, dt, 0.5); } };
const plain = { run: (s, D, dt) => { squad(s, D, dt, CLUSTER, { hard: 1.3 }); aimed(s, D, dt, 1.3); } };

export function lessonOf(ship) {
  const S = SHIPS[ship];
  return [TALENT[ship], { t: S.dragon.split(',')[0], p: USE[S.kind], n: 1, of: 'flown', dragon: 1, set: s => { s.charge = 1; }, run: (s, D, dt) => { squad(s, D, dt, CLUSTER, { hard: 2.5 }); aimed(s, D, dt, 0.35); if (!D.u) D.u = { n: s.ultis }; if (s.ultis > D.u.n && !s.dragons.length) D.c.flown = 1; } },
    ...ONLY.filter(c => c.ship === ship).map(c => ({ card: c.id, t: c.name, p: c.text, ...plain, ...SCENE[c.id] }))];
}
export function open(s, i) {                           // go to step i; false when the lesson is over
  const D = s.drill, q = D.steps[i]; if (!q) return false; s.enemies = []; s.foe.n = 0; s.shots.n = 0; s.missiles = []; s.dragons = []; s.clouds = []; s.shards = []; s.lure = null; s.armor = false; s.stasis = 0;
  s.up = q.card ? { [q.card]: 1 } : {}; s.hp = s.maxHp; s.charge = 0; s.ram = 0; s.webCd = 0; D.steps[i] = q; s.drill = { steps: D.steps, i, c: {}, k0: s.kills, end: 0 }; q.set?.(s); s.restat(); s.emit('drill'); return true;
}
export const done = s => { const q = s.drill.steps[s.drill.i]; return q.n ? Math.min(q.n, q.of === 'kills' ? s.kills - s.drill.k0 : s.drill.c[q.of] || 0) : 0; };
export function train(s, dt) {
  const D = s.drill, q = D.steps[D.i]; if (!s.st.xPhoenix || s.reborn) s.hp = Math.max(s.hp, s.st.xPhoenix ? 1 : s.maxHp);
  if (D.end) { if ((D.end -= dt) <= 0) { D.end = 0; s.emit('drilled'); } return; }
  q.run(s, D, dt); s.charge = q.dragon ? Math.max(1, s.charge) : Math.min(s.charge, 0.99);
  if (q.dragon && s.ultis > D.u.n) s.charge = 0; if (q.n && done(s) >= q.n) { D.end = 1.1; s.emit('drillOk'); }
}
