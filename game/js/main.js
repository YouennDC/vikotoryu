// main.js: the page around the game. Input, menus, saves, time, and the bridge between rules, drawing and sound.
import { Sim, W, LEVELS, WORLDS, FINAL, MODS } from './sim.js';
import { PACT, CELLS, HEAT, heatOf } from './pact.js';
import { makeClock, STEP } from './bullets.js';
import { CARD, NOW, UPGRADES, ULTI, FUSIONS, RARES, ONLY } from './upgrades.js';
import { makeScene, PX } from './render.js';
import { SHIPS, ORDER, REGULAR } from './ships.js';
import { Pilot } from './pilot.js';
import { Audio } from './audio.js';
import { MODES, STORY, starsOf, starText } from './modes.js';
import { LV, START, WORTH, edge, lift, clean, encode, decode, winner, tally, merge } from './versus.js';
import { GOALS, check } from './carnet.js';
import { Face, FaceBot, GUNS, HULLS, NEED, PERK } from './face.js';
import { TITLE } from './surprises.js';
import { Link, newCode, readCode, canLive } from './live.js';
import { CAST, GIFT } from './story.js';
import { trade } from './surprises.js';
import { MODULES, MODULE, COST, SLOTS, PAINTS } from './atelier.js';
import { open as openStep, done as doneStep } from './drill.js';

const app = window.VikoApp;                            // only in the Android app: share, copy, paste
const $ = id => document.getElementById(id), stage = $('stage'), snd = new Audio();
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('viko.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { v === null ? localStorage.removeItem('viko.' + k) : localStorage.setItem('viko.' + k, JSON.stringify(v)); } catch { } } };
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const opt = { level: 'normal', adaptive: true, help: true, speed: 100, music: 70, sfx: 80, right: false, lift: true, vibe: true, shake: !reduced, crtOn: true, showPerf: false, auto: true, inks: true, ...store.get('opt', {}), ...store.get('opt2', { help: false, crtOn: true }) };
const old = store.get('prog', null), prog = store.get('prog2', null) || {      // first visit since version 2: earlier victories still count
  bank: 0, owned: ['hayabusa'], ship: 'hayabusa', ini: 'AAA', last: 0, runs: 0, wins: 0, fails: 0, rank: {}, taught: old?.taught || 0, feats: old?.wins ? { reach: 1, boss: 1 } : {},
  scores: [['RYU', 60000, 'kage'], ['KAI', 45000, 'genbu'], ['SOL', 30000, 'tsubame'], ['ORB', 20000, 'hayabusa'], ['NEO', 10000, 'hayabusa'], ['CPU', 5000, 'hayabusa']],
};
const keep = () => store.set('prog2', prog);
let scene, sim, screen = 'load', checkpoint = store.get('run', null), credit = 0, idle = 0, pilot = null, shown = 0, news = [], place = -1, H = 780, res = 2;
let stop = 0, stopK = 1, warp = 0, liftK = 1, finale = 0, frames = [], frameT = 0, touch = false;
let clock = makeClock(); if (checkpoint?.v !== 2) checkpoint = null;
if (checkpoint?.room >= 13 || (!prog.moved && prog.feats.jungle && prog.last > 90000)) prog.feats.reach2 = 1; prog.moved = 1;      // whoever met the queen before the city existed may start there
if (prog.feats.express && !prog.dMax) prog.dMax = 1;
let lite = Math.max(0, (store.get('lite', 0) || 0) - 1), slowN = 0, win = [];                       // each launch tries one notch better than last time
function gauge(ms) {                                 // a window of 150 frames; two slow ones in a row, and the drawing gets lighter
  if (!opt.auto || lite > 1 || ms > 250) return; win.push(ms); if (win.length < 150) return; const l = win.sort((a, b) => a - b); win = [];
  if (l[75] > 19.5 || l[127] > 27) { if (++slowN > 1) { slowN = 0; setLite(lite + 1); } } else slowN = 0;
}
function setLite(n) { lite = n; store.set('lite', n); scene.ease(n); layout(); }
prog.pact ??= {}; prog.cells ??= 0; prog.best ??= {}; prog.vs = (prog.vs || []).filter(m => m.a.score && (!m.b || m.b.score)); prog.nick ??= ''; prog.story ??= { stars: [], fails: [] }; prog.story.easy ??= []; outfit(); gift(); const pactOn = () => prog.dMax ? prog.pact : {};
function gift() { if (prog.feats.story || !STORY.every((_, i) => prog.story.stars[i] && !prog.story.easy[i])) return false; prog.feats.story = 1; if (!prog.owned.includes('hoshi')) prog.owned.push('hoshi'); keep(); return true; }      // the whole story, never in easy: Hoshi joins
function outfit() { prog.mods ??= {}; prog.kit ??= []; prog.slots ??= 1; prog.paint ??= {}; prog.paints ??= {}; prog.known ??= {}; prog.log ??= {}; prog.duo ??= { sab: 0, hc: 0 }; prog.duo.hull ??= 1; prog.duo.fc ??= 0; prog.face ??= {}; if (!prog.fix19) { prog.fix19 = 1; if ((prog.nick || '').trim().toLowerCase() === 'youenn' && (prog.best?.arene?.n || 0) < 22) prog.best.arene = { n: 22, score: 717000 }; }      // a run that ran out of cards and could not go on
  prog.duels ??= (prog.vs || []).filter(m => m.live && m.b && winner(m) !== 'draw' && m[winner(m)].n === prog.nick).length; }      // the workshop, also for older saves
const kitOn = () => Object.fromEntries(prog.kit.slice(0, prog.slots).filter(k => MODULE[k] && prog.mods[k]).map(k => [k, prog.mods[k]]));
const gate = w => !w || (w === 1 ? prog.feats.boss : prog.feats.reach2 || prog.feats.queen || prog.feats.city);

// ---------- layout ----------
const typingIn = () => document.activeElement?.matches?.('input[id$=Name], #joCode, textarea');      // the keyboard squeezes the window: keep the page as it is meanwhile
function layout() {
  if (typingIn()) return;
  const vw = innerWidth, vh = innerHeight; let w = vw, h = vh;
  if (h / w < 1.6) w = h / 1.75; if (h / w > 2.28) h = w * 2.28;
  if (w === vw) w += 1; if (h === vh) h += 1;           // screens a fraction of a pixel wider than they say: leave no gap at the edge
  stage.style.width = w + 'px'; stage.style.height = h + 'px'; H = Math.round(W * h / w);
  const dpr = Math.min(devicePixelRatio || 1, 3) * w / W; res = Math.max(2, Math.min(lite > 1 ? 2 : 4, Math.round(dpr * PX))) / PX;      // a whole number of screen dots per drawn pixel
 
  if (scene) { scene.scale.resize(Math.round(W * res), Math.round(H * res)); const c = scene.game.canvas; c.style.width = w + 'px'; c.style.height = h + 'px'; scene.layout(H, res); if (sim) sim.H = H; }
}
addEventListener('resize', layout); addEventListener('focusin', () => { if (typingIn()) stage.style.margin = '0 auto'; }); addEventListener('focusout', () => setTimeout(() => { if (typingIn()) return; stage.style.margin = ''; layout(); }, 350));

// ---------- input: a relative drag, so the thumb never hides the ship ----------
const fingers = new Map(); let lead = null; const keys = new Set();
const unit = () => W / stage.clientWidth;
stage.addEventListener('pointerdown', e => {
  snd.start(); idle = 0; touch = e.pointerType !== 'mouse'; if (screen !== 'play' || e.target.closest('button')) return;
  e.preventDefault(); fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (e.pointerType === 'mouse' && e.button === 2) return dragon();
  if (lead === null) lead = e.pointerId; else dragon();
});
addEventListener('pointermove', e => {
  if (screen !== 'play' || !sim) return; const l = fingers.get(e.pointerId);
  if (!l) { if (e.pointerType === 'mouse') { const r = stage.getBoundingClientRect(); touch = false; sim.p.tx = (e.clientX - r.left) * unit(); sim.p.ty = (e.clientY - r.top) * unit(); } return; }
  if (e.pointerId === lead) { sim.p.tx += (e.clientX - l[0]) * unit() * 1.25; sim.p.ty += (e.clientY - l[1]) * unit() * 1.25; sim.p.tx = Math.max(12, Math.min(W - 12, sim.p.tx)); sim.p.ty = Math.max(70, Math.min(H - 22, sim.p.ty)); }
  l[0] = e.clientX; l[1] = e.clientY;
});
const up = e => { fingers.delete(e.pointerId); if (e.pointerId === lead) lead = null; };
addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.target.matches?.('input,textarea')) return; if (e.code === 'Space' && screen === 'play') { e.preventDefault(); if (!e.repeat) dragon(); } if ((e.code === 'Enter' || e.code === 'Space') && (screen === 'title' || screen === 'demo') && !e.target.closest?.('button')) { snd.start(); return coin(); } idle = 0; if (e.code === 'Escape') screen === 'play' ? pause() : screen === 'pause' && resume(); if (/^(Arrow|Key[WASDZQ])/.test(e.code) && screen === 'play') { keys.add(e.code); touch = false; } if (screen === 'choice' && /^Digit[1234]$/.test(e.code)) $('cards').children[+e.code[5] - 1]?.click(); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
$('ult').addEventListener('pointerdown', e => { e.preventDefault(); snd.start(); dragon(); });
const buzz = p => { if (opt.vibe) try { navigator.vibrate?.(p); } catch { } };
function dragon() { if (sim && screen === 'play' && sim.ulti()) { stop = 0.32; stopK = 0.25; buzz([20, 30, 60]); } }

// ---------- screens ----------
const VIEWS = { title: 'title', scores: 'scores', hangar: 'hangar', choice: 'choice', pause: 'paused', end: 'end', demo: 'demo', pact: 'pact', route: 'route', daily: 'daily', fin: 'fin', quest: 'quest', story: 'story', talk: 'talk', vs: 'vs', vsAsk: 'vsAsk', vsEnd: 'vsEnd', duo: 'duo', join: 'join', room: 'room', count: 'count', market: 'market', atelier: 'atelier', carnet: 'carnet' };
function show(s) { screen = s; $('recap').hidden = true; idle = 0; for (const k in VIEWS) $(VIEWS[k]).hidden = k !== s; $('hud').hidden = !['play', 'choice', 'route', 'market', 'pause', 'demo'].includes(s); $('ult').hidden = s !== 'play' && s !== 'demo'; $('pause').hidden = s === 'demo'; $('hold').hidden = $('tip').hidden = true; fingers.clear(); lead = null; keys.clear(); }
const caps = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/gi, 'oe').toUpperCase();      // arcade capitals carry no accents
const fmt = n => String(Math.round(n)), mmss = t => Math.floor(t / 60) + ' min ' + String(Math.floor(t % 60)).padStart(2, '0'), hiScore = () => prog.scores[0][1];
function home() { sim = pilot = null; snd.world = 0; snd.quiet = false; scene.reset(); { const w = [0, 1, 2].filter(gate), q = w[Math.floor(Math.random() * w.length)]; scene.setSky(q ? q * 7 + Math.floor(Math.random() * 6) : 0); } snd.mode = 'menu'; $('resume').hidden = !checkpoint; $('tLast').textContent = fmt(prog.last); $('tHi').textContent = fmt(hiScore()); $('tBank').textContent = prog.bank; $('credit').textContent = 'CREDIT ' + credit; badge(); show('title'); seek(); }
// ---------- the logbook: long-term goals, each with a reward to collect ----------
const badge = () => { if (check(prog).length) keep(); const n = GOALS.filter(g => prog.log[g.id] === 1).length; $('openLog').textContent = 'CARNET' + (n ? ' : ' + n : ''); $('openLog').className = 'alt' + (n ? ' hot' : ''); };
function log(r) { for (const g of check(prog, sim, r)) news.push('Succès ' + g.name); }
function carnet() {
  sim = pilot = null; snd.quiet = false; scene.reset(); if (check(prog).length) keep(); show('carnet'); const L = [...GOALS].sort((a, b) => [1, 0, 2][prog.log[a.id] || 0] - [1, 0, 2][prog.log[b.id] || 0]), y = $('cnList').scrollTop;
  $('cnSum').textContent = `${GOALS.filter(g => prog.log[g.id]).length} SUCCES SUR ${GOALS.length}`; $('cnList').innerHTML = L.map(g => { const l = prog.log[g.id] || 0, p = g.of && !l ? Math.min(g.of, g.now(prog)) : 0; return `<div class="goalc${l ? ' got' : ''}"><b class="ar">${caps(g.name)}</b><em class="ar">${l === 2 ? 'FAIT' : l ? '' : '+' + g.gain}</em><span>${g.text}</span>${g.of && !l ? `<i class="bar"><i style="width:${p / g.of * 100}%"></i></i><small class="ar">${p}/${g.of}</small>` : ''}${l === 1 ? `<button class="alt" data-g="${g.id}">RECUPERER ${g.gain} ECLATS</button>` : ''}</div>`; }).join('');
  for (const b of $('cnList').querySelectorAll('[data-g]')) b.onclick = () => { const g = GOALS.find(o => o.id === b.dataset.g); if (prog.log[g.id] !== 1) return; prog.log[g.id] = 2; prog.bank += g.gain; keep(); snd.play('buy'); buzz(30); carnet(); }; $('cnList').scrollTop = y;
}
function scores() { sim = pilot = null; snd.quiet = false; scene.reset(); $('table').innerHTML = prog.scores.map(([n, s, sh], i) => `<div class="${i === place ? 'new' : ''}"><span>${i + 1}</span><span></span><span>${fmt(s)}</span><img src="img/${SHIPS[sh] ? sh : 'hayabusa'}.png" alt=""></div>`).join(''); [...$('table').children].forEach((d, i) => { d.children[1].textContent = prog.scores[i][0]; }); show('scores'); }
function demo() {                                    // attract mode: the robot plays a few rooms, silently
  scene.reset(); clock = makeClock(); stop = 0; warp = 0; finale = 0; sim = new Sim({ H, seed: 1 + Math.floor(Math.random() * 1e9), rank: 0.4, ship: REGULAR[Math.floor(Math.random() * 10)], world: Math.floor(Math.random() * 3) }); snd.quiet = true;
  sim.picks = 0; sim.cards = null; sim.room = sim.room + 1 + Math.floor(Math.random() * 4); for (const c of ['canon', 'cadence', 'uBody', 'chain']) sim.up[c] = 1; sim.charge = 0.8; sim.restat(); sim.startRoom(); pilot = new Pilot(sim, 'expert', sim.seed); face(); show('demo'); hud(true);
}
const pic = (id, p = prog.paint[id]) => p && scene ? scene.textures.get(scene.coat(id, p)).getSourceImage().toDataURL() : `img/${id}.png`;      // a ship as its owner painted it
function face() { for (const i of $('ult').querySelectorAll('img')) i.src = `img/head_${sim.st.kind}.png`; }
function hangar(id) { sim = pilot = null; snd.quiet = false; scene.reset(); shown = Math.max(0, ORDER.indexOf(SHIPS[id] ? id : prog.ship)); if (!gate(prog.from)) prog.from = 0; scene.setSky([3, 9, 15][prog.from || 0]); snd.mode = 'menu'; show('hangar'); bay(); }
function bay() {
  const id = ORDER[shown], s = SHIPS[id], own = prog.owned.includes(id), open = own || !s.feat || prog.feats[s.feat], rich = prog.bank >= s.price;
  $('sImg').src = own ? pic(id) : `img/${id}.png`; $('try').disabled = id === 'hoshi' && !own; $('try').className = 'alt' + (own && !prog.known[id] ? ' hot' : ''); $('sImg').alt = s.name; $('sImg').className = open ? '' : 'locked'; $('sName').textContent = s.name; $('sRole').textContent = caps(s.role) + (prog.crown?.[id] ? ' - CHAMPION' + (prog.crown[id] > 1 ? ' DANGER ' + (prog.crown[id] - 1) : '') : '');
  document.querySelectorAll('.bars i').forEach((b, i) => { b.innerHTML = Array.from({ length: 5 }, (_, k) => `<u class="${k < s.bars[i] ? 'on' : ''}"></u>`).join(''); });
  $('from').hidden = !prog.feats.boss; [...$('from').children].slice(0, 3).forEach((b, i) => { b.setAttribute('aria-pressed', i === (prog.from || 0)); b.disabled = !gate(i); });
  const D = heatOf(pactOn()); $('danger').hidden = !prog.dMax; $('danger').innerHTML = 'DANGER<br>' + D; $('danger').className = D ? 'hot' : '';
  $('sTrait').textContent = s.trait; $('dImg').src = `img/head_${s.kind}.png`; $('dName').textContent = s.dragon; $('dText').textContent = s.breath;
  $('lockT').textContent = own ? 'ECLATS : ' + prog.bank + (D ? `, GAINS +${D * 8} %` : '') : !open ? 'EXPLOIT : ' + caps(s.need) : `ECLATS : ${prog.bank} / ${s.price}`; $('launch').textContent = own ? 'DECOLLER' : open ? 'ACHETER : ' + s.price : 'VERROUILLE'; $('launch').disabled = !own && (!open || !rich);
}
// ---------- the pact: danger, clause by clause ----------
function pact() { show('pact'); clauses(); $('pcList').scrollTop = 0; }
function clauses() {
  const D = heatOf(prog.pact), next = CELLS[prog.cells]; $('pcHeat').textContent = D; $('pcGain').textContent = `GAINS +${D * 8} %`; $('pcCells').innerHTML = CELLS.map((c, i) => `<i class="${i < prog.cells ? 'on' : ''}">${c}</i>`).join('');
  $('pcNext').textContent = next === undefined ? 'Tu as gagné les cinq cellules. Il ne reste que l’honneur.' : D >= next ? `Traverse les trois univers ainsi pour gagner ${CELLS.filter(c => D >= c).length - prog.cells > 1 ? `les cellules ${prog.cells + 1} à ${CELLS.filter(c => D >= c).length}` : `la cellule ${prog.cells + 1}`}.` : `Cellule ${prog.cells + 1} : traverse les trois univers à danger ${next}.`;
  $('pcList').innerHTML = PACT.map(c => { const l = prog.pact[c.id] || 0; return `<button class="clause${l ? ' on' : ''}" data-id="${c.id}"><b class="ar">${caps(c.name)}</b><em>${c.text.map((_, i) => `<i class="${i < l ? 'on' : ''}">${c.cost}</i>`).join('')}</em><span>${l ? c.text.slice(0, l).filter((_, i, a) => c.id === 'speed' || c.id === 'arms' ? i === a.length - 1 : true).join(' ') : c.text[0]}</span></button>`; }).join('');
  for (const b of $('pcList').children) b.onclick = () => { const c = PACT.find(k => k.id === b.dataset.id), l = ((prog.pact[c.id] || 0) + 1) % (c.text.length + 1); if (l) prog.pact[c.id] = l; else delete prog.pact[c.id]; keep(); snd.play(l ? 'card' : 'tap'); const y = $('pcList').scrollTop; clauses(); $('pcList').scrollTop = y; };
}
function launch() { const id = ORDER[shown], s = SHIPS[id]; if (prog.owned.includes(id)) { prog.ship = id; keep(); begin(); } else if (prog.bank >= s.price && (!s.feat || prog.feats[s.feat])) { prog.bank -= s.price; prog.owned.push(id); prog.ship = id; keep(); snd.play('win'); buzz([30, 40, 30, 40, 120]); scene.flashOf(0.6, 0xffc83d); bay(); } }
// ---------- the challenge of the day: one ship, one universe, the same waves and cards for everyone ----------
const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function dailyOf(d) { let h = 2166136261; for (const c of 'viko' + d) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h = (h ^ h >>> 15) >>> 0; return { d, seed: h % 1e9 + 1, ship: REGULAR[h % 10], world: (h >>> 8) % 3 }; }
const dayText = d => d.slice(8) + '/' + d.slice(5, 7);
function daily() {
  sim = pilot = null; snd.quiet = false; scene.reset(); const D = dailyOf(day()), S = SHIPS[D.ship], b = prog.daily?.d === D.d ? prog.daily : null; scene.setSky([1, 8, 16][D.world]); show('daily');
  $('dyDate').textContent = 'DEFI DU ' + dayText(D.d); $('dyImg').src = `img/${D.ship}.png`; $('dyName').textContent = S.name; $('dyWorld').textContent = caps(WORLDS[D.world].name); $('dyTrait').textContent = S.trait;
  $('dyBest').innerHTML = b ? `<dt>MEILLEUR SCORE</dt><dd>${fmt(b.best)}</dd><dt>JUSQU’A</dt><dd>${b.win ? 'VICTOIRE' : 'SALLE ' + b.room}</dd><dt>ESSAIS</dt><dd>${b.n}</dd>`.replace('’', "'") : ''; $('dyShare').hidden = !b; $('dyShare').textContent = 'PARTAGER MON SCORE'; $('dyT').hidden = true;
}
async function share() {
  const b = prog.daily, D = dailyOf(b.d), t = `Vikotoryu, défi du ${dayText(b.d)} : ${b.best.toLocaleString('fr-FR')} points avec ${SHIPS[D.ship].name} dans ${WORLDS[D.world].name.toLowerCase()}, ${b.win ? 'victoire' : 'salle ' + b.room + ' sur 7'}. À toi de jouer !`;
  if (app) return app.share(t);
  try { await navigator.share({ text: t }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(t); $('dyShare').textContent = 'TEXTE COPIE'; } catch { const r = $('dyT'); r.value = t; r.hidden = false; r.focus(); r.select(); $('dyShare').textContent = 'TEXTE CI-DESSUS'; }
}
function begin(save, D, M, V) {                          // M: a mission, { mode, ch }
  scene.reset(); D = D || (save?.daily ? dailyOf(save.daily) : null); const lv = V ? V.level : D ? 'normal' : save?.level || opt.level, L = LEVELS[lv]; frames = []; frameT = 0; finale = 0; stop = 0; news = []; place = -1; clock = makeClock(); credit = Math.max(0, credit - 1);
  sim = new Sim({ H, seed: save?.seed || 1 + Math.floor(Math.random() * 1e9), level: lv, ship: prog.ship, world: gate(prog.from) ? prog.from || 0 : 0, adaptive: opt.adaptive, rank: opt.adaptive ? (prog.rank[lv] ?? 0.3) * 0.85 : (L.min + L.max) / 2, help: opt.help ? Math.min(3, prog.fails) : 0, pact: { ...pactOn() }, guide: !save && !D && (prog.tuto === 1 || (!prog.tuto && !prog.runs)) ? 1 : 0, save, kit: save ? save.kit || {} : D || V ? {} : kitOn(), remix: !D && !V && !M && Object.keys(prog.crown || {}).length ? 1 : 0, ...(M ? { ...M, seed: 1 + Math.floor(Math.random() * 1e9), pact: {}, level: opt.level, help: M.mode === 'histoire' ? Math.min(3, Math.floor((prog.story.fails[M.ch] || 0) / 2)) : 0, guide: M.mode === 'histoire' && !M.ch && !prog.runs && !prog.tuto ? 1 : 0 } : {}), ...(D ? { seed: D.seed, ship: D.ship, world: D.world, daily: D.d, adaptive: false, rank: 0.32, help: 0, pact: {} } : {}), ...(V ? { seed: V.seed, ship: V.ship, world: V.world, level: V.level, adaptive: false, rank: START[V.level], help: 0, pact: {}, guide: 0 } : {}) });
  sim.vs = V || null; if (V && !V.live) store.set('vsrun', { V, save: save || null });
  if (!save) { prog.runs++; keep(); } if (sim.guide) { prog.taught = 1; if (prog.runs === 1) prog.tuto = 1; } face(); show('play'); hud(true); mark(); lesson();
}
// ---------- the first lesson ----------
const LESSON = [null, ['GLISSE TON POUCE', 'N’importe où : le vaisseau suit, et tu tires sans rien faire.'], ['FROLE LES TIRS', 'Sans les toucher. Chaque frôlement charge ton dragon.'], ['LIBERE LE DRAGON', '']];
function lesson() {
  if (sim?.drill) {
    const s = sim, D = s.drill, q = D.steps[D.i], n = doneStep(s); $('tip').hidden = screen !== 'play'; $('tipN').textContent = `${caps(SHIPS[s.ship].name)} ${D.i + 1}/${D.steps.length}` + (q.n > 1 ? ` : ${n} SUR ${q.n}` : q.card ? ' : UNE DE SES CARTES' : ''); $('tipT').textContent = caps(q.t); $('tipP').textContent = q.dragon ? (touch ? 'Touche son bouton, ou pose un second doigt. ' : 'Appuie sur Espace. ') + q.p : q.p; $('tipX').textContent = D.i === D.steps.length - 1 ? 'TERMINER' : q.card ? 'SUIVANT' : 'PASSER'; $('tip').classList.toggle('ok', !!D.end); if (screen === 'play') s.tipY = ($('tip').offsetTop + $('tip').offsetHeight) * unit() + 44; return;
  }
  $('tipX').textContent = 'PASSER'; $('tip').classList.remove('ok');
  const g = sim?.guide || 0; $('tip').hidden = !g || screen !== 'play'; if (!g) { if (prog.tuto !== 2 && prog.runs) { prog.tuto = 2; prog.taught = 1; keep(); } return; }
  $('tipN').textContent = `INITIATION ${g}/3`; $('tipT').textContent = LESSON[g][0]; $('tipP').textContent = g === 3 ? (touch ? 'Touche son bouton, ou pose un second doigt.' : 'Appuie sur Espace.') : g === 1 && !touch ? 'Bouge la souris : le vaisseau suit, et tu tires sans rien faire.' : LESSON[g][1];
}
function drill(id) {                                  // the training range: nothing to lose, nothing to win
  scene.reset(); clock = makeClock(); finale = 0; stop = 0; news = []; place = -1; frames = []; sim = new Sim({ H, seed: 1 + Math.floor(Math.random() * 1e9), ship: id, adaptive: false, rank: 0.3, drill: true }); sim.vs = null; scene.setSky(2); snd.world = 0; face(); show('play'); hud(true); lesson();
}
function nextStep() { const s = sim, id = s.ship; if (openStep(s, s.drill.i + 1)) return react(); const first = !prog.known[id] && prog.owned.includes(id); prog.known[id] = 1; if (first) prog.bank += 100; keep(); snd.play('win'); hangar(id); if (first) $('lockT').textContent = 'DEMONSTRATION FINIE : +100 ECLATS'; }
function mark() { if (sim.state !== 'room' || pilot || sim.q || sim.drill) return; if (sim.vs) return sim.vs.live || store.set('vsrun', { V: sim.vs, save: sim.snapshot() }); checkpoint = sim.snapshot(); store.set('run', checkpoint); }
function pause() { if (screen !== 'play' || sim.state !== 'room') return; show('pause'); $('quit').textContent = 'QUITTER'; $('pauseP').textContent = sim.face ? sim.bot ? 'Entraînement en pause.' : 'L’autre t’attend. Quitter te fait perdre le match.' : sim.vs?.live ? 'L’autre joue toujours. Quitter arrête ton match : ton score actuel comptera.' : sim.vs ? 'Quitter arrête le match : ton score actuel comptera.' : sim.drill ? 'Rien à perdre ici : essaie tout ce que tu veux.' : sim.q ? 'Une mission quittée est à recommencer.' : 'La partie est gardée au début de chaque salle.'; $('build').innerHTML = loadout(sim); $('build').scrollTop = 0; snd.mode = 'calm'; }
function resume() { show('play'); lesson(); }
const icon = (c, kind, n) => c.fusion ? `<span class="mix" style="width:${n}px;height:${n}px">${c.need.map(q => icon(CARD[q], kind, Math.round(n * 0.62))).join('')}</span>` : c.only ? `<img src="img/${c.ship}.png" alt="" style="width:${n}px">` : c.ulti ? `<img src="img/head_${kind}.png" alt="" style="width:${n}px">` : `<i class="ic" style="width:${n}px;height:${n}px;background-size:${19 * n}px ${n}px;background-position:${-n * ICONS.indexOf(c.icon)}px 0"></i>`;
const pips = (l, max, next) => `<em>${Array.from({ length: max }, (_, i) => `<i class="${i < l ? 'on' : next && i === l ? 'nx' : ''}"></i>`).join('')}</em>`;
function loadout(s) {                                // everything collected so far, and what it adds up to
  const S = SHIPS[s.ship], list = (cards, title, empty) => { const own = cards.filter(c => s.up[c.id]); return `<h3 class="ar">${title}</h3>` + (own.map(c => `<div class="own">${icon(c, S.kind, 44)}<div><b class="ar">${caps(c.name)}</b><span>${NOW[c.id](s.up[c.id])}</span></div>${pips(s.up[c.id], c.max)}</div>`).join('') || `<p>${empty}</p>`); };
  return `<div class="sum"><img src="${s.daily ? `img/${s.ship}.png` : pic(s.ship)}" alt=""><dl class="ar"><dt>COQUE</dt><dd>${s.hp}/${s.maxHp}</dd><dt>TIRS/S</dt><dd>${s.st.rate.toFixed(1).replace('.', ',')}</dd><dt>DEGATS</dt><dd>${Math.round(s.st.dmg / 0.62 * 100)} %</dd><dt>DRAGON</dt><dd>${s.charge >= 1 ? 'PRET' : Math.floor(s.charge * 100) + ' %'}</dd></dl></div>` + list(UPGRADES, caps(S.name), 'Aucune amélioration pour l’instant.') + list(ULTI, caps(S.dragon) + ', NIVEAU ' + s.st.uLevel, 'Ton dragon n’a pas encore évolué.') + `<p>Il se charge de ${(s.st.grazeGain * s.st.uGain).toFixed(1).replace('.', ',')} % à chaque tir frôlé et de ${(1.15 * s.st.uGain).toFixed(1).replace('.', ',')} % à chaque éclat ramassé.</p>` + (ONLY.some(c => s.up[c.id]) ? list(ONLY, 'CARTES DE ' + caps(S.name), '') : '') + (RARES.some(c => s.up[c.id]) ? list(RARES, 'CARTES RARES', '') : '') + fusions(s) + (Object.keys(s.kit).length ? '<h3 class="ar">MODULES</h3>' + Object.entries(s.kit).map(([k, l]) => `<div class="own">${icon(MODULE[k], '', 44)}<div><b class="ar">${caps(MODULE[k].name)}</b><span>${MODULE[k].text[l - 1]}</span></div>${pips(l, 3)}</div>`).join('') : '');
}
function fusions(s) {                                // what is melted, and what one more card would open
  const own = FUSIONS.filter(f => s.up[f.id]), near = FUSIONS.filter(f => !s.up[f.id] && f.need.some(n => s.up[n])), row = (f, t) => `<div class="own${s.up[f.id] ? '' : ' off'}">${icon(f, s.st.kind, 44)}<div><b class="ar">${caps(f.name)}</b><span>${t}</span></div></div>`;
  return own.length || near.length ? `<h3 class="ar">FUSIONS</h3>` + own.map(f => row(f, f.text)).join('') + near.map(f => { const miss = f.need.filter(n => !s.up[n]); return row(f, miss.length ? `Il te manque : ${CARD[miss[0]].name}.` : 'Prête : elle peut apparaître au prochain choix.'); }).join('') : '';
}
function recap() { $('recapB').innerHTML = loadout(sim); $('recap').hidden = false; $('recapB').scrollTop = 0; }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); snd.pause(true); } else { snd.pause(false); seek(); } });

const ICONS = ['canon', 'cadence', 'power', 'missile', 'orb', 'pierce', 'chain', 'graze', 'magnet', 'hull', 'phase', 'rage', 'repair', 'glass', 'shell', 'hunter', 'smoke', 'haste', 'luck'];
function choice() {
  $('under').hidden = false;
  show('choice'); snd.mode = 'calm'; const s = sim, at = performance.now(), hurt = (s.hp < s.maxHp || s.wall < s.wallMax && s.goal === 'garder') && !s.picks; $('choiceT').textContent = s.rare ? 'Carte rare' : 'Choisis'; $('choiceSub').textContent = s.q?.forever ? (s.picks ? `Encore ${s.picks} carte${s.picks > 1 ? 's' : ''} de départ.` : `Combat ${s.at + 1} gagné. ${s.worn && s.rare ? 'Usure : un point de coque perdu pour de bon. ' : ''}${s.rare ? 'Prends ton trophée' : 'Prends une carte, ou répare'}. Coque : ${s.hp} sur ${s.maxHp}.`) : s.rare && s.step7 < 6 ? `${s.miniName} : vaincu${s.world === 0 ? 's' : s.world === 2 ? 'e' : ''}. Prends ton trophée.` : s.picks ? (s.picks > 1 ? `Encore ${s.picks} cartes de départ.` : 'Ta carte de départ.') : s.step7 === 6 ? `${WORLDS[s.world].bossName} : vaincue. Coque réparée, trophée à prendre. Cap sur ${WORLDS[s.world + 1].name.toLowerCase()} !` : s.q ? legOf(s) + (s.goal === 'garder' ? ` : la barrière tient à ${s.wall} sur ${s.wallMax}.` : s.goal === 'sauver' ? ` : ${s.saved} sauvés, ${s.lost} disparu${s.lost > 1 ? 's' : ''}.` : ' : terminé.') + ` Coque : ${s.hp} sur ${s.maxHp}.` : `Salle ${s.step7 + 1} sur 7 terminée. Coque : ${s.hp} sur ${s.maxHp}.`; $('repair').hidden = !hurt || s.rare; $('cards').className = s.cards.length > 3 ? 'four' : ''; $('repair').children[1].textContent = s.goal === 'garder' ? 'TOUT REPARER' : 'REPARER ' + s.mend;
  $('cards').innerHTML = s.cards.map(id => { const c = CARD[id], l = s.up[id] || 0, opens = !l && FUSIONS.find(f => !s.up[f.id] && f.need.includes(id) && f.need.every(n => n === id || s.up[n])); return `<button class="card tri${c.ulti ? ' dragon' : c.fusion ? ' fusion' : c.only ? ' only' : c.rare ? ' rare' : ''}" data-id="${id}">${icon(c, s.st.kind, 60)}<div><b class="ar">${c.fusion ? 'FUSION : ' : ''}${caps(c.name)}</b>${c.only ? `<small class="ar">CARTE DE ${caps(SHIPS[c.ship].name)}</small>` : ''}<span>${c.text}</span>${opens ? `<span class="opens">Ouvre la fusion ${opens.name}.</span>` : ''}${c.fusion || c.rare || c.only || c.bonus ? '' : pips(l, c.max, true)}</div></button>`; }).join('');
  const take = id => { if (performance.now() - at < 450 || screen !== 'choice') return; snd.play(id === 'repair' ? 'heal' : 'card'); buzz(15); s.choose(id); if (s.state !== 'room') { react(); return; } warp = 1.3; show('play'); mark(); hud(true); lesson(); };
  for (const b of $('cards').children) b.onclick = () => take(b.dataset.id); $('repair').onclick = () => take('repair'); $('reroll').hidden = !(s.rolls > 0); $('reroll').textContent = 'RELANCER : ' + s.rolls; $('reroll').onclick = () => { if (performance.now() - at < 450 || screen !== 'choice') return; snd.play('route'); buzz(15); if (s.reroll()) react(); };
}
function market() {                                  // the merchant: the game waits, and leaving empty-handed is one tap
  const s = sim, S = s.sup, at = performance.now(); show('market'); snd.mode = 'calm'; const paint = () => {
    if (!$('mkImg').src) $('mkImg').src = scene.textures.get(scene.coat('shop', '')).getSourceImage().toDataURL(); $('mkSub').textContent = `Tu as ${s.gems} éclats. Coque : ${s.hp} sur ${s.maxHp}.`; $('mkGo').textContent = S.sold ? 'REPARTIR' : 'NE RIEN ACHETER';
    $('mkList').innerHTML = S.items.map((o, i) => { const c = CARD[o.id], [n, t, p] = o.k === 'coque' ? ['COQUE +1', 'Répare un point de coque.', '<img src="img/heart.png" alt="">'] : o.k === 'dragon' ? ['DRAGON PRET', 'Charge ton dragon à fond.', `<img src="img/head_${s.st.kind}.png" alt="">`] : o.k === 'combo' ? ['SCORE X8', 'Ton multiplicateur monte au maximum.', '<img src="img/gem.png" alt="">'] : [caps(c.name), c.text, icon(c, s.st.kind, 60)], poor = s.gems < o.price;
      return `<button class="card tri ware${o.sold ? ' sold' : poor ? ' poor' : ''}" data-i="${i}"${o.sold || poor ? ' disabled' : ''}>${p}<div><b class="ar">${n}</b><span>${t}</span><u class="ar">${o.sold ? 'ACHETE' : o.price + ' ECLATS' + (poor ? ', TROP CHER' : '')}</u></div></button>`; }).join('');
    for (const b of $('mkList').children) b.onclick = () => { if (performance.now() - at < 600 || screen !== 'market') return; if (trade(s, +b.dataset.i)) { react(); paint(); } };
  }; paint();
  $('mkGo').onclick = () => { if (performance.now() - at < 450 || screen !== 'market') return; snd.play('tap'); leaveMarket(); };
}
function leaveMarket() { sim.sup.leave = 1; show('play'); hud(true); }
// ---------- the workshop: modules and liveries ----------
let atTab = 0, atShip = 0;
function atelier() { sim = pilot = null; snd.quiet = false; scene.reset(); atShip = Math.max(0, mine().indexOf(ORDER[shown])); show('atelier'); bench(); $('atList').scrollTop = 0; }
const pay = n => { if (prog.bank < n) { snd.play('nope'); return false; } prog.bank -= n; return true; };
function bench() {
  const y = $('atList').scrollTop, B = prog.bank; $('atBank').textContent = 'ECLATS : ' + B; [...$('atTabs').children].forEach((b, i) => b.setAttribute('aria-pressed', i === atTab)); const ok = () => { keep(); snd.play('buy'); buzz(30); bench(); };
  if (!atTab) {
    prog.kit = prog.kit.filter(k => prog.mods[k]).slice(0, prog.slots);
    $('atTop').className = 'slots'; $('atTop').innerHTML = SLOTS.map((c, i) => { const m = MODULE[prog.kit[i]]; return i < prog.slots ? `<button class="${m ? 'on' : ''}"${m ? '' : ' disabled'}>${m ? icon(m, '', 40) : ''}<span class="ar">${m ? caps(m.name) : 'LIBRE'}</span></button>` : `<button class="buy"${i > prog.slots || B < c ? ' disabled' : ''}><span class="ar">${i + 1}E PLACE<br><u>${c}</u></span></button>`; }).join('');
    [...$('atTop').children].forEach((b, i) => { b.onclick = () => { if (i < prog.slots) { prog.kit.splice(i, 1); keep(); snd.play('tap'); bench(); } else if (pay(SLOTS[i])) { prog.slots++; ok(); } }; });
    $('atNote').textContent = 'Installe tes modules dans les places libres. Ils comptent en solo, jamais en 1 vs 1 ni au défi du jour.';
    $('atList').innerHTML = MODULES.map(m => { const l = prog.mods[m.id] || 0, on = prog.kit.includes(m.id), c = COST[l]; return `<div class="mod${on ? ' on' : ''}">${icon(m, '', 48)}<div><b class="ar">${caps(m.name)}</b><span>${m.text[Math.max(0, l - 1)]}</span>${l && l < 3 ? `<span class="next">Ensuite : ${m.text[l].charAt(0).toLowerCase() + m.text[l].slice(1)}</span>` : ''}</div>${pips(l, 3)}<p>${l ? `<button class="alt" data-on="${m.id}"${!on && prog.kit.length >= prog.slots ? ' disabled' : ''}>${on ? 'RETIRER' : 'INSTALLER'}</button>` : ''}${l < 3 ? `<button class="alt" data-up="${m.id}"${B < c ? ' disabled' : ''}>${l ? 'NIVEAU ' + (l + 1) : 'ACHETER'} : ${c}</button>` : ''}</p></div>`; }).join('');
    for (const b of $('atList').querySelectorAll('[data-on]')) b.onclick = () => { const k = b.dataset.on, i = prog.kit.indexOf(k); if (i >= 0) prog.kit.splice(i, 1); else if (prog.kit.length < prog.slots) prog.kit.push(k); keep(); snd.play('card'); bench(); };
    for (const b of $('atList').querySelectorAll('[data-up]')) b.onclick = () => { const k = b.dataset.up, l = prog.mods[k] || 0; if (l < 3 && pay(COST[l])) { prog.mods[k] = l + 1; if (!l && prog.kit.length < prog.slots) prog.kit.push(k); ok(); } };
  } else {
    const l = mine(), id = l[atShip = (atShip + l.length) % l.length], own = prog.paints[id] || [], now = prog.paint[id] || '';
    $('atTop').className = 'pickship'; $('atTop').innerHTML = `<button class="arrow" aria-label="Vaisseau précédent"></button><img src="${pic(id)}" alt=""><p><b class="ar">${caps(SHIPS[id].name)}</b><span>${now ? 'Livrée ' + PAINTS.find(p => p.id === now).name : 'Couleurs d’origine'}</span></p><button class="arrow r" aria-label="Vaisseau suivant"></button>`; $('atTop').firstChild.onclick = () => { atShip--; snd.play('tap'); bench(); }; $('atTop').lastChild.onclick = () => { atShip++; snd.play('tap'); bench(); };
    $('atNote').textContent = 'Une livrée ne change que les couleurs. Elle se voit partout, sauf au défi du jour.';
    $('atList').innerHTML = '<div class="coats">' + [{ id: '', name: 'Origine', price: 0 }, ...PAINTS].map(p => { const has = !p.id || own.includes(p.id), shut = p.crown && !prog.crown?.[id] && !has; return `<button class="${now === p.id ? 'on' : ''}" data-p="${p.id}"${!has && (shut || B < p.price) ? ' disabled' : ''}><img src="${pic(id, p.id)}" alt=""><b class="ar">${caps(p.name)}</b><span class="ar">${now === p.id ? 'PORTEE' : has ? 'A TOI' : shut ? 'CHAMPION' : p.price}</span></button>`; }).join('') + '</div>' + (prog.crown?.[id] ? '' : `<p>La livrée Or se mérite : traverse les trois univers d’une seule traite avec ${SHIPS[id].name}.</p>`);
    for (const b of $('atList').querySelectorAll('[data-p]')) b.onclick = () => { const p = PAINTS.find(q => q.id === b.dataset.p); if (p && !own.includes(p.id)) { if (!pay(p.price)) return; (prog.paints[id] ??= []).push(p.id); prog.paint[id] = p.id; return ok(); } if (p) prog.paint[id] = p.id; else delete prog.paint[id]; keep(); snd.play('card'); bench(); };
  }
  $('atList').scrollTop = y;
}
function route() {                                   // two ways to the next room
  show('route'); snd.mode = 'calm'; const s = sim, at = performance.now(), w = s.W; $('routeSub').textContent = `Prochaine étape : salle ${s.step7 + 1} sur 7. Coque : ${s.hp} sur ${s.maxHp}.`;
  $('roads').innerHTML = s.routes.map((r, i) => { const m = MODS[r.mod], k = w.sky[r.id]; return `<button class="road${m.risk ? ' risk' : ''}" data-i="${i}"><i style="background:${k > 6 ? '' : `url(img/planet${k}.png) 80% 35%/auto no-repeat,`}url(img/neb${k}.png) 50% 20%/100% auto"></i><div><b class="ar">${caps(w.rooms[r.id].name)}</b><em class="ar">${caps(m.name)}</em><span>${m.text}</span></div></button>`; }).join('');
  for (const b of $('roads').children) b.onclick = () => { if (performance.now() - at < 450 || screen !== 'route') return; snd.play('card'); buzz(15); s.takeRoute(+b.dataset.i); warp = 1.3; show('play'); mark(); hud(true); };
}
function feat(id) { if (prog.feats[id] || sim?.drill || sim?.face || ((sim?.daily || sim?.q || sim?.vs) && !['five', 'flawless'].includes(id))) return; prog.feats[id] = 1; keep(); const n = ORDER.find(k => SHIPS[k].feat === id); if (n) { news.push(SHIPS[n].name); snd.play('ready'); } }
// ---------- 1 vs 1: the same match on two phones, carried by a message ----------
const N = n => n.toLocaleString('fr-FR').replace(/\u202f/g, ' '), worldOf = w => WORLDS[w].name.toLowerCase();
let ask = null, shownVs = null, vsW = 0, vsL = null;
const words = m => m.b ? `Vikotoryu, 1 vs 1 : ${m.a.n} ${N(m.a.score)}, ${m.b.n} ${N(m.b.score)}. ${winner(m) === 'draw' ? 'Égalité !' : (winner(m) === 'a' ? m.a.n : m.b.n) + ' gagne !'} Copie tout ce message, puis colle-le dans l’écran 1 VS 1. ${encode(m)}` : `Vikotoryu, 1 vs 1 : ${m.a.n} te défie ! ${N(m.a.score)} points avec ${SHIPS[m.ship].name} dans ${worldOf(m.world)}. Copie tout ce message, puis colle-le dans l’écran 1 VS 1. ${encode(m)}`;
function versus(msg) {
  sim = pilot = null; snd.quiet = false; snd.mode = 'menu'; scene.reset(); scene.setSky([4, 11, 18][vsW]); show('vs'); const run = store.get('vsrun', null); if (!gate(vsW)) vsW = 0;
  $('vsName').value = prog.nick; $('vsIn').hidden = true; $('vsIn').value = ''; $('vsMsg').hidden = !msg; $('vsMsg').textContent = msg || ''; $('vsBack').hidden = !run; $('vsNew').hidden = !!run; $('vsPaste').hidden = !!run; pickShip();
  [...$('vsWorld').children].slice(0, 3).forEach((b, i) => { b.disabled = !gate(i); b.setAttribute('aria-pressed', i === vsW); b.onclick = () => { vsW = i; snd.play('tap'); scene.setSky([4, 11, 18][i]); [...$('vsWorld').children].slice(0, 3).forEach((c, j) => c.setAttribute('aria-pressed', j === i)); }; });
  vsL ??= opt.level; $('vsLv').innerHTML = 'NIVEAU<br>' + caps(vsL); $('vsLv').onclick = () => { vsL = LV[(LV.indexOf(vsL) + 1) % 3]; $('vsLv').innerHTML = 'NIVEAU<br>' + caps(vsL); snd.play('tap'); };
  $('vsList').innerHTML = prog.vs.slice(0, 20).map((m, i) => { const w = winner(m), mine = m.b || m.sent; return `<button class="match${m.b ? '' : ' wait'}" data-i="${i}"><b class="ar"><i class="${w === 'a' ? 'w' : ''}">${caps(m.a.n)}<br>${fmt(m.a.score)}</i><i>VS</i><i class="${w === 'b' ? 'w' : ''}">${m.b ? caps(m.b.n) + '<br>' + fmt(m.b.score) : mine ? 'EN<br>ATTENTE' : 'A TOI<br>DE JOUER'}</i></b><span>${SHIPS[m.ship].name}, ${worldOf(m.world)}, ${m.level}</span></button>`; }).join('') || '<p style="text-align:center;margin-top:12px">Lance un défi, puis envoie-le par WhatsApp. Ton adversaire n’a plus qu’à le coller ici.</p>';
  for (const b of $('vsList').querySelectorAll('.match')) b.onclick = () => { const m = prog.vs[+b.dataset.i]; snd.play('tap'); m.b || m.sent ? result(m) : asked(m); }; $('vsList').scrollTop = 0;
}
function named(id) { const n = clean($(id).value), box = $(id).parentNode; $(id).value = n; box.classList.toggle('ask', !n); if (!n) { snd.play('tink'); $(id).focus(); } return n; }
function got(text) {                                 // a pasted message: a challenge to take, or the answer to one of mine
  const m = decode(text); if (m === 'none') return 'Il n’y a pas de défi dans ce texte. Copie le message reçu en entier.'; if (m === 'cut') return 'Le message est incomplet. Copie-le de nouveau, jusqu’au point d’exclamation final.';
  const o = merge(prog.vs, m); keep(); snd.play('coin'); o.b ? result(o) : o.sent ? result(o) : asked(o); return '';
}
function asked(m) {
  ask = m; sim = pilot = null; scene.reset(); scene.setSky(m.world * 7 + 4); show('vsAsk'); const S = SHIPS[m.ship]; $('vaWho').textContent = `${m.a.n} te défie. Un seul essai !`; $('vaImg').src = `img/${m.ship}.png`; $('vaShip').textContent = S.name; $('vaWorld').textContent = `${caps(WORLDS[m.world].name)} - ${caps(m.level)}`; $('vaTrait').textContent = S.trait;
  $('vaBest').innerHTML = `<dt>A BATTRE</dt><dd>${fmt(m.a.score)}</dd><dt>JUSQU'A</dt><dd>${m.a.win ? 'VICTOIRE' : 'SALLE ' + m.a.room}</dd>`; $('vaOld').hidden = m.v === VERSION; $('vaOld').textContent = m.v > VERSION ? 'Ce défi vient d’une version plus récente. Mets ton appli à jour avant de jouer.' : 'Ce défi vient d’une version plus ancienne : le match peut être un peu différent.';
  const other = prog.nick.toLowerCase() === m.a.n.toLowerCase(); $('vaName').value = other ? '' : prog.nick; $('vaName').parentNode.classList.remove('ask');
}
function rival(s) {                                   // where the opponent stood at the end of this room
  const o = s.vs?.a; if (!o) return null; const k = s.step7; return k < o.split.length ? o.split[k] : o.score;
}
function closeVs(win) {
  log({ win, live: !!sim.vs.live }); if (sim.vs.live) return closeLive(win); const s = sim, V = s.vs, me = { n: V.me, score: Math.round(s.score), room: s.step7 + 1, win: !!win, hits: Math.min(99, s.hits.length), t: Math.round(s.t), split: (V.split || []).slice(0, 7) }; store.set('vsrun', null); prog.last = me.score; prog.bank += Math.round(s.gems);
  if (!me.score) { news.length = 0; return versus('Match annulé : tu n’avais encore marqué aucun point.'); }
  let m; if (V.a) { m = prog.vs.find(o => o.seed === V.seed && o.a.n === V.a.n && o.a.score === V.a.score) || merge(prog.vs, { seed: V.seed, ship: V.ship, world: V.world, level: V.level, v: V.v, a: V.a, b: null }); m.b ??= me; } else m = merge(prog.vs, { seed: V.seed, ship: V.ship, world: V.world, level: V.level, v: VERSION, a: me, b: null, sent: 1 }); keep();
  bilan(`1 vs 1, ${m.b ? `${me.n} ${me.score} contre ${m.a.n} ${m.a.score}` : 'défi lancé par ' + me.n} : ${win ? 'victoire' : 'arrêt'} ${WORLDS[s.world].id} salle ${me.room}, ${SHIPS[s.ship].name}`); snd.mode = 'menu'; result(m, V.a ? 'b' : 'a');
}
function result(m, me) {                             // me: which side has just played, if any
  shownVs = m; faceOver = ''; const w = winner(m), W2 = w === 'a' ? m.a : w === 'b' ? m.b : null; if (me) snd.play(!m.b || w === me ? 'win' : 'over'); else if (sim) sim = null; show('vsEnd');
  $('veT').textContent = !m.b ? 'Défi prêt' : w === 'draw' ? 'Égalité' : `${W2.n} gagne`; $('veP').textContent = !m.b ? `${SHIPS[m.ship].name}, ${worldOf(m.world)}. Au tour de ton adversaire !` : w === 'draw' ? 'Au point près. Il faut une revanche !' : `Avec ${N(Math.abs(m.a.score - m.b.score))} points d’avance. ${SHIPS[m.ship].name}, ${worldOf(m.world)}.`;
  $('veDuel').innerHTML = [['a', m.a], ['b', m.b]].filter(q => q[1]).map(([k, r]) => `<div class="${w === k ? 'w' : ''}"><b>${r.n}</b><u class="ar">${fmt(r.score)}</u><span>${r.win ? 'Boss vaincu' : 'Salle ' + r.room + ' sur 7'}<br>${r.hits} coup${r.hits > 1 ? 's' : ''}, ${mmss(r.t)}${r.k > 1 ? `<br>${fmt(r.raw)} ${times(r.k)}` : ''}</span></div>`).join('');
  const n = m.b ? Math.max(m.a.split.length, m.b.split.length) : 0; $('veRooms').innerHTML = Array.from({ length: n }, (_, i) => { const x = m.a.split[i], y = m.b.split[i]; return `<em>SALLE ${i + 1}</em><i class="${(x ?? -1) > (y ?? -1) ? 'w' : ''}">${x ?? '-'}</i><i class="${(y ?? -1) > (x ?? -1) ? 'w' : ''}">${y ?? '-'}</i>`; }).join('');
  const [p, q] = m.b ? tally(prog.vs, m.a.n, m.b.n) : [0, 0]; $('veTally').textContent = m.b ? `MANCHES\n${caps(m.a.n)} ${p} - ${q} ${caps(m.b.n)}` : ''; $('veIn').hidden = true; $('veCopy').hidden = !me; $('veCopy').textContent = 'COPIER LE BILAN';
  $('veSend').hidden = !!m.live && m.b && !duel; $('veHere').hidden = !!m.live && !!m.b; if (m.live) { $('veSend').textContent = 'REVANCHE'; return; }
  $('veSend').textContent = m.b ? 'ENVOYER LE RESULTAT' : 'ENVOYER LE DEFI'; $('veHere').textContent = m.b ? 'REVANCHE' : 'A SON TOUR, SUR CE TELEPHONE';
}
async function send(t, btn, box) {
  if (app) return app.share(t); try { await navigator.share({ text: t }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(t); $(btn).textContent = 'MESSAGE COPIE'; } catch { const r = $(box); r.value = t; r.hidden = false; r.focus(); r.select(); $(btn).textContent = 'MESSAGE CI-DESSUS'; }
}
const fresh1 = o => begin(null, null, null, { seed: 1 + Math.floor(Math.random() * 1e9), v: VERSION, split: [], ...o });
// ---------- 1 vs 1, live: a room, two seats, one countdown ----------
let duel = null;                                     // { link, host, code, m: the match on the table, me, foe: last note heard, heard: when, ... }
const NAMEOF = n => clean(n) || 'L’autre', now = () => performance.now(), quiet = () => now() - duel.heard > (duel.link.slow ? 21000 : 9000), alone = () => !duel?.foe || quiet();
function duo(msg) {
  leave(); sim = pilot = null; snd.quiet = false; snd.mode = 'menu'; scene.reset(); scene.setSky(4); show('duo'); $('duName').value = prog.nick; $('duMsg').hidden = !msg; $('duMsg').textContent = msg || ''; const L = prog.vs.filter(m => m.b);
  $('duList').innerHTML = L.length ? L.slice(0, 20).map((m, i) => { const w = winner(m); return `<button class="match" data-i="${i}"><b class="ar"><i class="${w === 'a' ? 'w' : ''}">${caps(m.a.n)}<br>${fmt(m.a.score)}</i><i>VS</i><i class="${w === 'b' ? 'w' : ''}">${caps(m.b.n)}<br>${fmt(m.b.score)}</i></b><span>${SHIPS[m.ship].name}, ${worldOf(m.world)}, ${m.level}</span></button>`; }).join('') : '<p style="text-align:center;margin-top:14px">L’un crée un salon et donne le code. L’autre le rejoint. Vous appuyez tous les deux sur « Prêt », et c’est parti\u00a0!</p>';
  for (const b of $('duList').querySelectorAll('.match')) b.onclick = () => { snd.play('tap'); result(L[+b.dataset.i]); };
}
function leave() { if (!duel) return; const d = duel; duel = null; clearInterval(d.timer); clearInterval(d.clock); d.link.send({ ...note(d), p: 'left' }, 'left'); d.link.close(); }
const newMatch = () => { const f = duel?.foe, [ha, hb] = prog.duo.hc && f ? edge(prog.vs, duel.n, f.n) : [1, 1]; return { seed: 1 + Math.floor(Math.random() * 1e9), ship: prog.ship, world: gate(vsW) ? vsW : 0, level: vsL ??= opt.level, sab: prog.duo.sab, ha, hb, fc: prog.duo.fc }; };
function odds(d) {                                   // what each score is worth: the handicap, then the level each one chose
  const m = d.m, a = d.host ? d.lv : LV[d.foe?.k], b = d.host ? LV[d.foe?.k] : d.lv, x = (m?.ha || 1) * (WORTH[a] || 1), y = (m?.hb || 1) * (WORTH[b] || 1), low = Math.min(x, y); return { a: x / low, b: y / low };
}
const times = k => 'x' + String(Math.round(k * 100) / 100).replace('.', ',');
function enter(host, code) {
  const n = clean(prog.nick); leave(); const d = duel = { host, code, n, m: host ? newMatch() : null, lv: vsL ??= opt.level, sh: prog.ship, ready: 0, p: 'room', foe: null, heard: 0, born: now(), msg: '' };
  d.link = new Link(code, o => duel === d && hear(o), () => duel === d && room()); d.timer = setInterval(() => { if (duel !== d) return; tell1(); if (screen === 'room') room(); else if (screen === 'vsEnd' && d.over) wait1(); }, 700); scene.reset(); scene.setSky(4); sim = pilot = null; snd.mode = 'menu'; show('room'); room(true);
}
function note(d) {                                   // everything the other phone needs, said again and again: a lost note costs nothing
  const s = sim?.vs?.live ? sim : null, o = { h: d.host ? 1 : 0, n: d.n, v: VERSION, p: d.p, r: d.ready, k: LV.indexOf(d.lv), sh: ORDER.indexOf(d.sh), hu: prog.duo.hull, to: d.foe?.i || '' }; if (d.face) { o.f = d.face; o.fs = d.last?.seed || d.m?.seed; if (screen === 'pause' || document.hidden) o.z = 1; } if (d.host) o.m = d.m; if (d.p === 'count') o.g = Math.max(0, Math.round(d.at - now()));
  if (d.p === 'play' && s) Object.assign(o, { s: Math.round(s.score), l: s.step7 + 1, hp: Math.max(0, s.hp), mx: s.maxHp, u: s.dragons.length ? 1 : 0, x: s.ultis }); if (d.p === 'done' && d.res) o.s = d.res.score; if (d.last) o.last = d.last; return o;
}
const tell1 = () => { const d = duel; if (!d) return; const o = note(d); d.link.send(o, [o.p, o.r, o.k, o.sh, o.hu, o.z, o.f?.l, o.f?.pk, o.f?.hp, o.x, o.m?.seed, o.to, o.hp, d.link.up > 0].join(), !d.host); };
const fair = k => Number.isFinite(k) ? Math.max(1, Math.min(6, k)) : 1, okMatch = m => m && Number.isInteger(m.seed) && m.seed > 0 && m.seed <= 1e9 + 1 && SHIPS[m.ship] && [0, 1, 2].includes(m.world) && LV.includes(m.level) ? { seed: m.seed, ship: m.ship, world: m.world, level: m.level, sab: m.sab ? 1 : 0, ha: fair(m.ha), hb: fair(m.hb), fc: m.fc ? 1 : 0 } : null;
function hear(o) {
  const d = duel; if (!!o.h === d.host) return; if (d.foe && d.foe.i !== o.i) { if (!quiet() || d.p === 'play') return; d.foe = null; }      // the seat is taken
  if (o.to && o.to !== d.link.id) { if (!d.host && !d.foe) { d.msg = 'Ce salon est complet.'; room(); } return; }
  const num = (v, max) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0, was = d.foe, f = { i: o.i, n: NAMEOF(o.n), v: num(o.v, 9999), p: String(o.p), r: num(o.r, 2e9), raw: num(o.s, 1e8), s: Math.round(num(o.s, 1e8) * (d.kr || 1)), x: num(o.x, 99), k: num(o.k, 2), sh: ORDER[num(o.sh, ORDER.length - 1)], hu: num(o.hu, 2), z: !!o.z, l: num(o.l, 7), hp: num(o.hp, 30), mx: num(o.mx, 30), u: !!o.u, res: null, seed: 0 };
  if (o.f && sim?.face && !sim.bot && o.fs === sim.seed) { const q = o.f; sim.hear({ a: num(q.a, 360), b: num(q.b, 1000), hp: num(q.hp, 12), mx: num(q.mx, 12), l: num(q.l, NEED), rd: num(q.rd, 20), x: num(q.x, 500), pk: num(q.pk, 12), up: String(q.up || '').replace(/\D/g, '').slice(0, 20) }); }
  if (o.p === 'left') { if (was) { d.gone = f.n; if (was.res || was.p !== 'play') d.foe = was.res ? was : null; else { was.p = 'left'; } if (screen === 'room') { d.ready = 0; d.msg = f.n + ' a quitté le salon.'; snd.play('drop'); if (!d.host) { d.m = null; } room(); } else if (screen === 'count') stopCount(f.n + ' a quitté le salon.'); else if (screen === 'vsEnd') wait1(); } return; }
  const over = d.over?.seed ?? sim?.vs?.seed; if (o.last && o.last.seed === over) { const c = decode(encode({ seed: 1, ship: 'hayabusa', world: 0, level: 'normal', v: 1, a: { ...o.last.res, n: f.n }, b: null })); if (typeof c === 'object') f.res = c.a; }
  const m = okMatch(o.m); if (!d.host && m && m.seed !== d.last?.seed) { d.next = m; if ((d.p === 'room' || d.p === 'count') && m.seed !== d.m?.seed) { d.m = m; d.ready = 0; } }
  if (was && was.p === 'play' && f.p === 'play' && d.p === 'play') { if (f.hp < was.hp) flashGoal(); }
  if (was?.p === 'play' && f.p === 'done' && d.p === 'play' && sim?.state === 'room' && !sim.face) { big(f.n + (f.res?.win ? ' a fini' : ' est tombé'), sim.score > f.s ? 'Tu es devant !' : 'Encore ' + fmt(f.s - Math.round(sim.score)) + ' points à rattraper'); snd.play(sim.score > f.s ? 'ready' : 'drop'); }
  d.foe = f; d.heard = now(); d.gone = ''; if (!was) { snd.play('coin'); d.msg = ''; if (d.host && d.p === 'room' && prog.duo.hc) d.m = newMatch(); tell1(); }
  if (d.host) { if (d.p === 'room' && screen === 'room' && d.ready === d.m.seed && f.r === d.m.seed) count(3600); }
  else if ((o.p === 'count' || o.p === 'play') && d.p === 'room' && screen === 'room' && d.m && m?.seed === d.m.seed && d.ready === d.m.seed) count(o.p === 'play' ? 900 : num(o.g, 3600));
  if (screen === 'room') room(); else if (screen === 'vsEnd' && d.over) wait1();
}
function room(first) {
  const d = duel; if (!d || screen !== 'room') return; const f = alone() ? null : d.foe, m = d.m, up = d.link.up; if (d.foe && !f && d.p === 'room') { d.foe = null; d.ready = 0; }
  if (first) { $('roCode').textContent = d.code; $('roCode').hidden = $('roSend').hidden = !d.host; $('roOut').hidden = true; $('roSend').textContent = 'ENVOYER LE CODE'; $('roHost').hidden = !d.host; $('roGuest').hidden = d.host; delete seen.room; if (d.host) { pickShip(); hostBar(); } }
  const old = f && f.v !== VERSION, crawl = f && m?.fc && d.link.slow, state = d.msg || (!up ? (now() - d.born > 12000 ? 'Pas de connexion. Vérifie ton réseau.' : 'Connexion...') : !f ? (d.host ? 'En attente de ton adversaire...' : now() - d.born > 14000 ? 'Personne ici. Vérifie le code, et que l’autre a bien son salon ouvert.' : 'Recherche du salon...') : old ? 'Vos deux applis n’ont pas la même version. Mettez-les à jour.' : crawl ? 'Liaison trop lente pour le face-à-face. Choisissez la course.' : f.p === 'done' ? f.n + ' regarde le résultat...' : !m ? 'Préparation...' : d.ready === m.seed ? 'En attente de ' + f.n + '...' : f.r === m.seed ? f.n + ' est prêt. Et toi ?' : 'Appuyez tous les deux sur « Prêt ».');
  const key = [state, d.n, f?.n, f?.r, f?.k, f?.sh, f?.hu, d.lv, d.sh, prog.duo.hull, d.ready, m?.seed, m?.ship, d.link.which].join('|'); if (seen.room === key) return; seen.room = key; if (d.msg) { clearTimeout(d.mt); d.mt = setTimeout(() => { if (duel === d) { d.msg = ''; room(); } }, 4000); }
  $('roCode').hidden = $('roSend').hidden = !d.host || !!f; if (f) $('roOut').hidden = true; const fc = !!m?.fc; $('roKind').hidden = !d.host; [...$('roKind').children].forEach((b, i) => b.setAttribute('aria-pressed', i === (fc ? 1 : 0))); $('roOpts').hidden = !d.host || !f || fc; $('roMine').hidden = !f; $('roMine').textContent = fc ? `MA COQUE : ${HULLS[prog.duo.hull]} POINTS` : 'MON NIVEAU : ' + caps(d.lv); $('roHost').classList.toggle('fc', fc); $('roOwn').hidden = !fc; if (fc) ownShip(); $('roHc').textContent = 'HANDICAP : ' + (prog.duo.hc ? 'OUI' : 'NON'); $('roSab').textContent = 'ATTAQUES : ' + (prog.duo.sab ? 'OUI' : 'NON');
  const K = f && !old ? odds(d) : { a: 1, b: 1 }, up1 = K.a > 1 ? [d.host ? 'Ton score' : `Le score de ${f.n}`, K.a] : K.b > 1 ? [d.host ? `Le score de ${f.n}` : 'Ton score', K.b] : null; $('roRule').textContent = fc ? `Face à face : premier à ${NEED} manches. Tes tirs partent vers l’autre : cadre doré, il est à portée. Le perdant de chaque manche choisit une amélioration.` : !f || !m ? '' : [up1 ? `${up1[0]} compte ${times(up1[1])}.` : d.host && prog.duo.hc ? 'Handicap : il se calcule sur vos trois derniers matchs. Rien à compenser pour l’instant.' : '', m.sab ? 'Chaque dragon libéré envoie une attaque chez l’autre.' : ''].filter(Boolean).join(' ');
  $('roLead').textContent = f ? '' : d.host ? 'Donne ce code à ton adversaire.' : 'Salon ' + d.code; $('roState').textContent = caps(state); $('roLine').textContent = `Liaison : ${up} relais sur ${d.link.relays.length || 6}` + (up ? ' (' + d.link.which + ')' : '') + (d.link.bad ? ' - envoi : ' + d.link.bad : ''); const seat = (n, r, k) => `<div class="${n ? r ? 'ok' : 'in' : ''}"><b>${n || '...'}</b><span class="ar">${n ? r ? 'PRET !' : 'PAS ENCORE PRET' : 'PLACE LIBRE'}</span>${n && f ? `<em class="ar">${caps(k)}</em>` : ''}</div>`, mine = m && d.ready === m.seed;
  $('roSeats').innerHTML = seat(d.n, mine, fc ? SHIPS[d.sh].name : d.lv) + seat(f?.n, m && f?.r === m.seed, fc ? SHIPS[f?.sh || 'hayabusa'].name : LV[f?.k ?? 1]); if (!d.host) $('roGuest').innerHTML = m ? `<i></i><img src="img/${m.ship}.png" alt=""><p><b class="ar">${caps(SHIPS[m.ship].name)}</b><span>${WORLDS[m.world].name}</span></p><i></i>` : ''; $('roGuest').hidden = d.host || !m || fc;
  $('roReady').disabled = !f || !m || old || crawl; $('roReady').textContent = mine ? 'ANNULER' : 'JE SUIS PRET'; $('roReady').classList.toggle('on', !!mine);
}
function hostBar() {
  const B = [...$('roWorld').children], put = () => { B.slice(0, 3).forEach((b, i) => { b.disabled = !gate(i); b.setAttribute('aria-pressed', i === duel.m.world); }); }, redo = () => { snd.play('tap'); duel.m = newMatch(); duel.ready = 0; put(); tell1(); room(); };
  B.slice(0, 3).forEach((b, i) => { b.onclick = () => { vsW = i; redo(); }; }); [...$('roKind').children].forEach((b, i) => { b.onclick = () => { prog.duo.fc = i; keep(); redo(); }; }); $('roHc').onclick = () => { prog.duo.hc ^= 1; keep(); redo(); }; $('roSab').onclick = () => { prog.duo.sab ^= 1; keep(); redo(); }; put();
}
function ownShip() {                                  // ship against ship: everyone brings their own
  const d = duel, r = $('roOwn'), S = SHIPS[d.sh]; r.innerHTML = `<button class="arrow" aria-label="Vaisseau précédent"></button><img src="${pic(d.sh)}" alt=""><p><b class="ar">${caps(S.name)}</b><span>${GUNS[d.sh].text}</span></p><button class="arrow r" aria-label="Vaisseau suivant"></button>`;
  [r.firstChild, r.lastChild].forEach((b, i) => { b.onclick = () => { const l = mine(); d.sh = l[(l.indexOf(d.sh) + (i ? 1 : -1) + l.length) % l.length]; d.ready = 0; snd.play('tap'); tell1(); room(); }; });
}
function count(ms) {                                 // both phones count down together
  const d = duel; d.p = 'count'; d.at = now() + ms; d.k = odds(d); d.kr = d.host ? d.k.b / d.k.a : d.k.a / d.k.b; tell1(); scene.reset(); scene.setSky(d.m.world * 7); show('count'); $('coWho').textContent = `${d.n} contre ${d.foe.n}`; $('coSub').textContent = d.m.fc ? `${caps(SHIPS[d.sh].name)} CONTRE ${caps(SHIPS[d.foe.sh].name)}` : `${caps(SHIPS[d.m.ship].name)} - ${caps(WORLDS[d.m.world].name)}`; let last = 9; clearInterval(d.clock);
  const step = () => { if (duel !== d || screen !== 'count') return clearInterval(d.clock); const n = Math.ceil((d.at - now() - 600) / 1000); if (n !== last && n <= 3) { last = n; $('coN').textContent = n > 0 ? n : 'GO'; $('coN').className = 'mono'; void $('coN').offsetWidth; $('coN').className = 'mono pop'; snd.play(n > 0 ? 'count' : 'countgo'); buzz(n > 0 ? 25 : 80); } if (now() >= d.at) { clearInterval(d.clock); d.p = 'play'; d.res = null; d.over = null; d.passed = 0; d.took = 0; d.hit = now(); if (d.m.fc) { faceOff({ seed: d.m.seed, world: d.m.world, ship: d.sh, foe: d.foe.sh, hull: HULLS[prog.duo.hull], foeHull: HULLS[d.foe.hu] }); return tell1(); } begin(null, null, null, { ...d.m, level: d.lv, v: VERSION, split: [], me: d.n, live: 1 }); tell1(); } }; d.clock = setInterval(step, 40); step();
}
// ---------- ship against ship ----------
let trainer = null;
function faceOff(o, bot) {                             // o: { seed, world, ship, foe, hull }; bot: the level of the training pilot, played by a second copy of the same rules
  scene.reset(); clock = makeClock(); finale = 0; stop = 0; news = []; place = -1; frames = []; sim = new Face({ ...o, H }); sim.vs = null; sim.bot = bot || null; sim.rival.hp = sim.rival.mx = o.foeHull || o.hull; trainer = null; lastFace = o;
  if (bot) { const b = new Face({ ...o, H, ship: o.foe, foe: o.ship }), q = new FaceBot(b, bot, o.seed % 999), mail = []; let t = 0, next = 0; trainer = dt => { t += dt; if (t > next) { next = t + 0.1; mail.push([t + 0.08, sim, b.say1()], [t + 0.08, b, sim.say1()]); } while (mail.length && mail[0][0] <= t) { const m = mail.shift(); m[1].hear(m[2]); } q.step(dt); b.step(dt); b.ev.length = 0; }; } else { duel.face = sim.say1(); duel.last = null; }
  scene.setSky(o.world * 7 + 2); snd.world = o.world; face(); show('play'); hud(true); lesson();
}
let lastFace = null;
const myself = () => sim.bot ? 'Toi' : duel?.n || 'Toi';
const them = () => sim.bot ? 'L’ordi' : duel?.foe?.n || 'L’autre';
function faceBar(s) {                                // runs on every frame: tells the other phone where I am, and watches for silence
  const d = duel, f = d?.foe; let cut = false; if (!s.bot) { if (!d) return; s.frozen = !!f?.z && f.p === 'play'; cut = !f || f.p === 'left' || quiet(); d.face = s.say1(); if (now() - (d.sent || 0) > 125) { d.sent = now(); d.link.send(note(d), '', true, true); } if (!s.over && (!f || f.p === 'left' || now() - d.heard > 13000)) { s.over = true; return closeFace(true); } }
  set('faceN', s.won + '/' + s.lost, () => { $('score').textContent = s.won; $('hiS').textContent = s.lost; }); const w = s.frozen ? them() + ' est en pause' : cut ? 'Coupure...' : s.phase === 'wait' && s.phT > 0.4 ? `${them()} choisit une amélioration...` : '';
  set('goal', w, () => { $('goal').hidden = !w; $('goal').textContent = caps(w); });
}
function perks() {                                   // the loser of the round picks, the other one waits: twenty seconds at most
  const s = sim, at = performance.now(); show('choice'); snd.mode = 'calm'; $('under').hidden = true; $('choiceT').textContent = 'Améliore'; $('choiceSub').textContent = `Manche perdue : ${s.won} à ${s.lost}. Prends de quoi te refaire.`;
  $('cards').innerHTML = s.cards.map(id => { const c = PERK[id]; return `<button class="card tri${c.ulti ? ' dragon' : ''}" data-id="${id}">${icon(c, s.st.kind, 60)}<div><b class="ar">${caps(c.name)}</b><span>${c.text}</span>${c.max > 1 ? pips(s.up[id] || 0, c.max, true) : ''}</div></button>`; }).join('');
  const go = id => { clearTimeout(t); if (sim !== s || screen !== 'choice' || !s.take(id)) return; snd.play('card'); buzz(15); show('play'); if (duel) { duel.face = s.say1(); tell1(); } }, t = setTimeout(() => go(s.cards?.[0]), 20000); for (const b of $('cards').children) b.onclick = () => { if (performance.now() - at > 450) go(b.dataset.id); };
}
function closeFace(gone) {                            // gone: the other one left; 'quit': I did
  const s = sim, d = s.bot ? null : duel, foe = s.bot ? 'L’ordi' : d?.foe?.n || NAMEOF(''), me = s.bot ? 'Toi' : d?.n || 'Toi', w = gone === 'quit' ? -1 : gone ? 1 : Math.sign(s.won - s.lost), up = Object.entries(s.up).filter(([, v]) => v).map(([k, v]) => k + v).join(' ');
  if (gone === 'quit' && s.bot) { sim = trainer = null; return duo(); } bilan(`face à face, ${me} ${s.won} contre ${foe} ${s.lost} : ${w > 0 ? 'victoire' : w < 0 ? 'défaite' : 'égalité'}${gone ? ' (abandon)' : ''}, ${SHIPS[s.ship].name} contre ${SHIPS[s.rival.ship].name}`); const gain = s.bot ? 20 + s.won * 5 : 60 + s.won * 15; if (gone !== 'quit') prog.bank += gain;
  let tally = ''; if (d) { const T = prog.face[foe] ??= [0, 0]; if (w > 0) { T[0]++; prog.duels = (prog.duels || 0) + 1; } else if (w < 0) T[1]++; tally = `EN TOUT : ${caps(me)} ${T[0]} - ${T[1]} ${caps(foe)}`; d.p = 'done'; d.ready = 0; d.over = null; d.last = { seed: s.seed, res: { score: 0, room: 1, win: false, hits: 0, t: 0, split: [0] } }; d.face = s.say1(); d.end = now(); }
  for (const g of check(prog)) news.push(g.name); keep(); const list = q => Object.entries(q).filter(([, v]) => v).map(([k, v]) => PERK[k].name + (v > 1 ? ' x' + v : '')).join(', ') || 'Aucune amélioration'; snd.mode = 'menu'; snd.play(w > 0 ? 'win' : 'over'); if (gone === 'quit') { sim = null; return duo(); }
  show('vsEnd'); $('veT').textContent = w > 0 ? 'Victoire' : w < 0 ? 'Défaite' : 'Égalité'; $('veP').textContent = gone ? `${foe} a quitté le match.` : `${s.won} manche${s.won > 1 ? 's' : ''} à ${s.lost}, en ${mmss(s.t)}. +${gain} éclats.`; const box = (n, v, sh, u, on) => `<div class="${on ? 'w' : ''}"><b>${n}</b><u class="ar">${v}</u><span>${SHIPS[sh].name}<br>${list(u)}</span></div>`;
  $('veDuel').innerHTML = box(me, s.won, s.ship, s.up, w > 0) + box(foe, s.lost, s.rival.ship, s.rival.up, w < 0); $('veRooms').innerHTML = ''; $('veTally').textContent = tally; $('veIn').hidden = true; $('veHere').hidden = true; $('veCopy').hidden = false; $('veCopy').textContent = 'COPIER LE BILAN'; $('veSend').hidden = !!gone; $('veSend').textContent = 'REVANCHE'; faceOver = s.bot ? 'bot' : 'live'; sim = trainer = null; if (d) tell1();
}
let faceOver = '';
function train() { const l = ORDER.filter(k => k !== 'hoshi' || prog.owned.includes(k)); credit++; snd.play('coin'); faceOff({ seed: 1 + Math.floor(Math.random() * 1e9), world: gate(vsW) ? vsW : 0, ship: prog.ship, foe: l[Math.floor(Math.random() * l.length)], hull: HULLS[prog.duo.hull] }, opt.level); }
function stopCount(msg) { const d = duel; clearInterval(d.clock); d.p = 'room'; d.ready = 0; d.msg = msg; if (!d.host) d.m = d.next || d.m; show('room'); room(true); }
function flashGoal() { const G = $('goal'); G.classList.remove('hot'); void G.offsetWidth; G.classList.add('hot'); }
function foeBar(s) {                                 // the other pilot, live, in the corner of the screen
  const d = duel, f = d?.foe; if (!f) { set('goal', '', () => { $('goal').hidden = true; }); return; } const cut = f.p !== 'done' && (f.p === 'left' || quiet()), me = Math.round(s.score), ahead = me > f.s;
  if (s.vs.sab && f.p === 'play' && f.x > d.took && now() - d.hit > 5000 && s.strike(d.took % 3)) { d.hit = now(); snd.play('warn'); buzz([40, 30, 40]); big('Attaque !', ['Comètes', 'Essaim', 'Spectres'][d.took % 3] + ' de ' + f.n, true); d.took++; }
  set('goal', [f.s, f.l, f.hp, f.p, cut, ahead].join(), () => { const G = $('goal'); G.hidden = false; G.innerHTML = `${caps(f.n)} <b class="${ahead ? '' : 'bad'}">${fmt(f.s)}</b><br>${f.p === 'done' ? (f.res?.win ? 'BOSS VAINCU' : 'TERMINE') : f.p === 'left' ? 'A QUITTE' : cut ? 'COUPURE...' : f.p === 'play' ? `SALLE ${f.l} - COQUE ${f.hp}` : ''}`; });
  const side = ahead ? 1 : -1; if (s.state === 'room' && s.t > 20 && d.side && side !== d.side && now() - (d.swap || -1e9) > 12000) { d.swap = now(); if (ahead) { snd.play('ready'); big('Devant !', 'Tu dépasses ' + f.n); } else { snd.play('drop'); big('Attention', f.n + ' te dépasse'); } } d.side = side;
}
function closeLive(win) {
  const s = sim, V = s.vs, d = duel, r = { n: V.me, score: Math.round(s.score), room: s.step7 + 1, win: !!win, hits: Math.min(99, s.hits.length), t: Math.round(s.t), split: V.split.slice(0, 7) }; prog.last = r.score; prog.bank += Math.round(s.gems); keep(); snd.mode = 'menu';
  bilan(`1 vs 1 en direct, ${r.n} ${r.score}${d?.foe ? ` contre ${d.foe.n} ${d.foe.s}` : ''} : ${win ? 'victoire' : 'arrêt'} ${WORLDS[s.world].id} salle ${r.room}, ${SHIPS[s.ship].name}`); if (!d) return duo(); d.res = r; d.last = { seed: V.seed, res: r }; d.p = 'done'; d.ready = 0; d.end = now(); d.over = { seed: V.seed, ship: V.ship, world: V.world, level: V.level, v: VERSION, [d.host ? 'a' : 'b']: r }; sim = null; tell1(); show('vsEnd'); snd.play(win ? 'win' : 'over'); wait1(true);
}
function wait1(first) {                              // my match is over: watch the other one finish, then the same verdict on both phones
  const d = duel, o = d?.over; if (!o || o.shown) return; const f = d.foe, side = d.host ? 'b' : 'a', lost = !f || f.p === 'left' || now() - d.heard > 32000;
  if (f?.res || (lost && now() - d.end > 1500)) { const last = f?.res || (f ? { n: f.n, score: f.raw, room: Math.max(1, f.l), win: false, hits: 0, t: 0, split: [] } : null); if (!last) { o.shown = 1; return duo('Ton adversaire est parti avant le début.'); } o[side] = last; o.shown = 1; const A = d.k || { a: 1, b: 1 }, _ = (o.a = lift(o.a, A.a), o.b = lift(o.b, A.b), 0), m = o.a.score && o.b.score ? merge(prog.vs, { seed: o.seed, ship: o.ship, world: o.world, level: o.level, v: o.v, a: o.a, b: o.b, live: 1 }) : { ...o, live: 1 }; if (winner(m) === (d.host ? 'a' : 'b')) prog.duels = (prog.duels || 0) + 1; for (const g of check(prog)) news.push(g.name); keep(); d.fin = 1; result(m, d.host ? 'a' : 'b'); if (!f?.res) $('veP').textContent = `${last.n} a quitté : son dernier score connu compte.`; return; }
  if (first) { $('veT').textContent = 'Terminé'; $('veRooms').innerHTML = ''; $('veTally').textContent = ''; $('veIn').hidden = true; $('veCopy').hidden = false; $('veCopy').textContent = 'COPIER LE BILAN'; $('veSend').hidden = true; $('veHere').hidden = true; delete seen.wait; }
  const me = d.res; set('wait', [f.s, f.l, f.hp, f.p].join(), () => { $('veP').textContent = `${f.n} joue encore${f.s > me.score ? ', et il est passé devant...' : ` : il lui manque ${N(me.score - f.s)} points.`}`; const box = (n, sc, sub, w) => `<div class="${w ? 'w' : ''}"><b>${n}</b><u class="ar">${fmt(sc)}</u><span>${sub}</span></div>`; $('veDuel').innerHTML = box(me.n, me.score, 'Terminé', me.score >= f.s) + box(f.n, f.s, `Salle ${f.l} sur 7<br>Coque ${f.hp} sur ${f.mx}`, f.s > me.score); });
}
function again1() {                                  // rematch: same room, new match, both must be ready again
  const d = duel; if (!d) return duo(); d.p = 'room'; d.ready = 0; d.over = null; d.res = null; d.face = null; d.fin = 0; d.born = now(); d.msg = ''; if (d.host) d.m = newMatch(); else d.m = d.next && d.next.seed !== d.last?.seed ? d.next : null; sim = null; scene.reset(); scene.setSky(4); show('room'); room(true); tell1();
}
// ---------- missions: rescue, defence, story ----------
const legOf = s => s.q.forever ? 'Combat ' + (s.at + 1) : s.q.id === 'garder' ? 'Assaut ' + (s.at + 1) : s.q.id === 'sauver' ? `Salle ${s.at + 1} sur 9` : `Étape ${s.at + 1} sur 3`;
const mine = () => ORDER.filter(k => prog.owned.includes(k));
function pickShip() {                                  // the same little chooser on both mission screens
  const S = SHIPS[prog.ship]; for (const r of document.querySelectorAll('.pickship[data-ship]')) {
    r.innerHTML = `<button class="arrow" aria-label="Vaisseau précédent"></button><img src="${pic(prog.ship)}" alt=""><p><b class="ar">${caps(S.name)}</b><span>${S.role}</span></p><button class="arrow r" aria-label="Vaisseau suivant"></button>`;
    [r.firstChild, r.lastChild].forEach((b, i) => { b.onclick = () => { const l = mine(); prog.ship = l[(l.indexOf(prog.ship) + (i ? 1 : -1) + l.length) % l.length]; keep(); if (screen === 'room' && duel?.host) { duel.m = newMatch(); duel.ready = 0; tell1(); room(); } snd.play('tap'); pickShip(); }; });
  }
}
let mission = 'sauver', chat = null;
function quest(id) {
  sim = pilot = null; snd.quiet = false; snd.mode = 'menu'; scene.reset(); mission = id; const q = MODES[id], b = prog.best[id]; scene.setSky(id === 'sauver' ? 2 : id === 'arene' ? 5 : 9); show('quest'); $('qT').textContent = q.name; $('qRules').innerHTML = q.rules.map(r => `<li>${r.replace(/ ([?!:;])/g, '\u00a0$1')}</li>`).join('');
  $('qArt').innerHTML = (id === 'arene' ? [] : id === 'sauver' ? [['inno0_1', 42], ['inno1_1', 42], ['rapt_0', 96], ['inno2_1', 42]] : [['egg', 104]]).map(([k, w]) => `<img src="img/${k}.png" alt="" style="width:${w}px">`).join('') + (id === 'arene' ? ['twin', 'toad_0', 'kasa_fold_alt'].map(k => `<img src="${scene.textures.get(scene.coat(k, '')).getSourceImage().toDataURL()}" alt="" style="height:92px;width:auto;image-rendering:pixelated">`).join('') : '');
  $('qBest').innerHTML = b ? (id === 'sauver' ? `<dt>MEILLEUR SAUVETAGE</dt><dd>${b.n}</dd>` : id === 'arene' ? `<dt>COMBATS GAGNES</dt><dd>${b.n}</dd>` : `<dt>MEILLEUR ASSAUT</dt><dd>${b.n}</dd>`) + `<dt>MEILLEUR SCORE</dt><dd>${fmt(b.score)}</dd>` : ''; pickShip();
}
const doneCh = () => { let n = 0; while (prog.story.stars[n]) n++; return n; };
const starRow = m => `<span class="stars">${[1, 2, 4].map(b => `<i class="${m & b ? 'on' : ''}"></i>`).join('')}</span>`;
function story() {
  sim = pilot = null; snd.quiet = false; snd.mode = 'menu'; scene.reset(); const n = doneCh(), total = prog.story.stars.reduce((a, m) => a + [1, 2, 4].filter(b => m & b).length, 0); scene.setSky([3, 9, 16][STORY[Math.min(n, 8)].w]); show('story'); $('stSum').textContent = `ETOILES : ${total} SUR 27` + (prog.story.easy.some(Boolean) ? ' - A REFAIRE EN NORMAL : ' + prog.story.easy.map((e, i) => e ? i + 1 : 0).filter(Boolean).join(', ') : '');
  $('stList').innerHTML = STORY.map((c, i) => { const m = prog.story.stars[i] || 0, f = prog.story.fails[i] || 0, miss = starText({ goal: c.rooms.map(r => r[1]).find(Boolean) || '' }).filter((_, k) => !(m & 1 << k)); return `<button class="chap${i === n ? ' next' : ''}" ${i > n ? 'disabled' : ''}><u class="ar">${i + 1}</u><b class="ar">${caps(c.name)}</b>${i > n ? '' : starRow(m)}<span>${i > n ? 'Termine le chapitre précédent.' : m === 7 ? WORLDS[c.w].name + '. Trois étoiles, bravo !' : m ? 'Il manque : ' + miss.join(', ').toLowerCase() + '.' : WORLDS[c.w].name + '.' + (f > 1 ? ` Coque renforcée de ${Math.min(3, f >> 1)} pour t’aider.` : '')}</span></button>`; }).join('');
  [...$('stList').children].forEach((b, i) => { b.onclick = () => { snd.start(); snd.play('coin'); tell(i); }; }); pickShip(); $('stList').children[Math.min(n, 8)].scrollIntoView({ block: 'center' });
}
function tell(ch) { const c = STORY[ch]; scene.setSky(WORLDS[c.w].sky ? Object.values(WORLDS[c.w].sky)[ch % 3 * 2] : c.w * 7); talk(c.before, `${ch + 1}. ${c.name}`, () => begin(null, null, { mode: 'histoire', ch })); }
function talk(lines, title, then) { chat = { lines: lines.map(([w, l]) => [w, l.replace(/ ([?!:;])/g, '\u00a0$1')]), i: -1, then, t: 0, n: 0 }; $('tkCh').textContent = title; show('talk'); nextLine(); }
function nextLine() {
  if (!chat) return; const c = chat; if (c.i >= 0 && c.n < c.lines[c.i][1].length) { c.n = 1e4; $('tkTxt').textContent = c.lines[c.i][1]; return; }
  if (++c.i >= c.lines.length) return endTalk(); const [who] = c.lines[c.i]; c.n = 0; c.t = 0; $('tkImg').src = `img/port_${who}.png`; $('tkWho').textContent = caps(CAST[who]); $('tkTxt').textContent = ''; $('talk').classList.toggle('foe', who === 'kuroda'); if (who === 'ryu') { snd.play('hatch'); scene.flashOf(0.8, 0xffc83d); }
}
function endTalk() { const f = chat?.then; chat = null; f?.(); }
function typing(dt) { const c = chat; if (!c || c.i < 0) return; const l = c.lines[c.i], was = Math.floor(c.n); if (was >= l[1].length) return; c.n = reduced ? 1e4 : c.n + dt * 46; const n = Math.floor(c.n); if (n !== was) { $('tkTxt').textContent = l[1].slice(0, n); if (n >> 2 !== was >> 2) snd.play('talk', l[0]); } }
const hold = s => 1 + 0.1 * (s.kit.soute || 0);
function closeMission(win) {
  const s = sim, q = s.q, dur = s.t; prog.last = Math.round(s.score); let m = 0, extra = 0, better = false; place = -1; let won = false;
  if (q.id === 'histoire') {
    const was = prog.story.stars[q.ch] || 0; if (win) { starsOf(s).forEach((b, i) => { if (b) m |= 1 << i; }); if (s.level !== 'facile') prog.story.easy[q.ch] = 0; else if (!was) prog.story.easy[q.ch] = 1; prog.story.stars[q.ch] = was | m; prog.story.fails[q.ch] = 0; if (!was) extra += 200 + 100 * q.ch; extra += 100 * [1, 2, 4].filter(b => m & b && !(was & b)).length; if (!was && q.ch === 8) { extra += 3000; news.push('Histoire terminée'); } if (won = gift()) news.push('Vaisseau Hoshi'); } else prog.story.fails[q.ch] = (prog.story.fails[q.ch] || 0) + 1;
  } else { const n = q.id === 'sauver' ? s.saved : s.at + (q.forever ? 0 : 1), o = prog.best[q.id]; better = !o || n > o.n; prog.best[q.id] = { n: Math.max(n, o?.n || 0), score: Math.max(prog.last, o?.score || 0) }; if (win) extra += 500; if (better && o) news.push('Nouveau record'); }
  log({ win, q });
  s.gems = Math.round(s.gems * hold(s) + extra); prog.bank += s.gems; prog.rank[s.level] = +s.rank.value.toFixed(3); keep(); $('iniBox').hidden = true;
  $('endT').textContent = win ? (q.id === 'histoire' ? 'Réussi' : 'Victoire') : 'Game over'; $('endP').textContent = win ? (q.id === 'histoire' ? `Chapitre ${q.ch + 1} : ${q.name}.` : 'Tous ceux que tu as sauvés te font signe.') : s.why === 'sauver' ? 'Trop de disparus.' : s.why === 'garder' ? 'La barrière a cédé.' : q.forever ? `${s.boss ? s.bossName : s.miniName} t’a arrêté au combat ${s.at + 1}.` : `${legOf(s)} : ton vaisseau est tombé.`;
  const rows = [['Score', fmt(s.score)], ...(q.forever ? [['Combats gagnés', s.at]] : []), ...(q.goal === 'sauver' ? [['Innocents sauvés', s.saved], ['Disparus', s.lost]] : q.goal === 'garder' ? [q.id === 'garder' ? ['Assauts repoussés', s.at] : ['Barrière', `${s.wall} / ${s.wallMax}`]] : []), ['Éclats gagnés', '+' + s.gems], ['Durée', mmss(dur)], ['Coups reçus', s.hits.length]];
  $('endS').innerHTML = (q.id === 'histoire' && win ? starText(q).map((t, i) => `<dt>${t}</dt><dd><span class="stars"><i class="${m & 1 << i ? 'on' : ''}"></i></span></dd>`).join('') : '') + rows.map(([a, b]) => `<dt>${a}</dt><dd class="ar">${b}</dd>`).join(''); $('unl').textContent = news.length ? caps(news.join(', ')) + ' !' : '';
  bilan(`${q.id === 'histoire' ? `histoire, chapitre ${q.ch + 1} (${q.name})` : q.name.toLowerCase()} : ${win ? 'réussi' : 'perdu ' + legOf(s).toLowerCase() + (s.why ? ', ' + (s.why === 'sauver' ? 'disparus' : 'barrière') : ', coque')}, ${SHIPS[s.ship].name}${q.goal === 'sauver' ? `, sauvés ${s.saved}, disparus ${s.lost}` : q.goal === 'garder' ? `, barrière ${s.wall}/${s.wallMax}` : ''}`);
  const more = q.id === 'histoire' && win && q.ch < 8; $('again').textContent = more ? 'CHAPITRE SUIVANT' : 'REJOUER'; $('home').textContent = 'RETOUR'; snd.play(win ? 'win' : 'over'); snd.mode = 'menu';
  if (q.id === 'histoire' && win) { const c = STORY[q.ch]; return talk([...c.after, ...(won ? GIFT : [])], c.name, () => { if (q.ch < 8 && !won) return show('end'); $('finT').textContent = 'La pluie s’arrête. Sur le quai, Genzo lève les yeux vers une ombre familière, et Ryu s’envole pour la première fois.' + (won ? ' Hoshi t’attend au hangar.' : prog.feats.story ? '' : ' Finis chaque chapitre en normal, et cette ombre se posera.'); show('fin'); }); }
  show('end');
}
function bilan(head) {
  const s = sim, f = frames.slice().sort((a, b) => a - b), q = p => f.length ? f[Math.min(f.length - 1, Math.floor(f.length * p))] : 0, gap = s.hits.length ? s.t / s.hits.length : 0;
  $('report').value = [`Vikotoryu, version ${VERSION}${s.daily ? ' (défi du ' + dayText(s.daily) + ')' : ''} : ${head}`, `Niveau ${s.level}, danger ${s.danger}${s.danger ? ' (' + Object.entries(s.pact).map(([k, v]) => k + v).join(' ') + ')' : ''}, allègement ${lite}, adaptatif ${s.adaptive ? 'oui' : 'non'}, vitesse ${opt.speed} %, rang final ${s.rank.value.toFixed(2)}, partie n° ${prog.runs}`, `Durée ${mmss(s.t)}, score ${fmt(s.score)}, dragons ${s.ultis}, frôlés ${s.grazes}, éclats ${s.gems}`, `Coups : ${s.hits.length}${gap ? ' (un toutes les ' + Math.round(gap) + ' s)' : ''} : ${s.hits.map(h => h.join('/')).join(' ')}`, ...(s.met?.length ? [`Surprises : ${s.met.join(', ')}`] : []), `Cartes : ${Object.entries(s.up).map(([k, v]) => k + v).join(' ')}`, ...(Object.keys(s.kit).length ? [`Modules : ${Object.entries(s.kit).map(([k, v]) => k + v).join(' ')}`] : []), ...(faults.length ? [`Erreurs : ${faults.join(' | ')}`] : []), `Images : médiane ${q(0.5).toFixed(1)} ms, 95 % sous ${q(0.95).toFixed(1)} ms, pire ${q(1).toFixed(0)} ms, écran ${innerWidth}x${innerHeight} x${(+devicePixelRatio).toFixed(2)}`].join('\n');
  $('report').hidden = true; $('copy').textContent = 'COPIER LE BILAN';
}
const afterEnd = () => { const q = sim?.q; if (!q) return hangar(); q.id === 'histoire' ? story() : quest(q.id); };
function finish(win) {
  if (sim.vs) return closeVs(win); if (sim.q) return closeMission(win); $('again').textContent = 'REJOUER'; $('home').textContent = 'HANGAR';
  const s = sim, dur = s.t; prog.last = Math.round(s.score); s.gems = Math.round(s.gems * s.bonus * hold(s)); prog.bank += s.gems; if (!s.daily) prog.rank[s.level] = +s.rank.value.toFixed(3);
  if (s.daily) { const o = prog.daily?.d === s.daily ? prog.daily : { d: s.daily, best: 0, n: 0, room: 0 }; o.n++; if (prog.last >= o.best) Object.assign(o, { best: prog.last, room: s.step7 + 1, win }); prog.daily = o; } else if (win && !s.from) { (prog.crown ??= {})[s.ship] = Math.max(prog.crown[s.ship] || 0, 1 + s.danger); while (prog.cells < CELLS.length && s.danger >= CELLS[prog.cells]) { prog.cells++; prog.bank += 1000 * prog.cells; news.push('Cellule ' + prog.cells + ' et ' + 1000 * prog.cells + ' éclats'); } }
  log({ win }); if (win && !s.daily && !prog.dMax) { prog.dMax = 1; news.push('Pacte du danger'); }
  win ? (prog.wins++, prog.fails = 0) : prog.fails++; checkpoint = null; store.set('run', null);
  place = prog.scores.findIndex(e => s.score > e[1]); if (place >= 0) { prog.scores.splice(place, 0, [prog.ini, prog.last, s.ship]); prog.scores.length = 6; } keep(); initials();
  $('endT').textContent = win ? 'Victoire' : 'Game over'; $('endP').textContent = win ? (s.daily ? 'Défi du jour réussi !' : s.from ? `${WORLDS[2].bossName} : arrêté.` : 'Les trois univers, d’une seule traite. Champion !') : `${WORLDS[s.world].name}, salle ${s.step7 + 1} sur 7.`;
  $('endS').innerHTML = [['Score', fmt(s.score)], ['Éclats gagnés', '+' + s.gems], ['Durée', mmss(dur)], ['Dragons libérés', s.ultis], ['Coups reçus', s.hits.length]].map(([a, b]) => `<dt>${a}</dt><dd class="ar">${b}</dd>`).join(''); $('unl').textContent = news.length ? caps(news.join(', ')) + ' !' : '';
  bilan(`${win ? 'victoire' : 'défaite ' + WORLDS[s.world].id + ' salle ' + (s.step7 + 1)}, ${SHIPS[s.ship].name}, départ ${WORLDS[s.from].id}`);
  snd.play(win ? 'win' : 'over'); snd.mode = 'menu';
  if (win && !s.daily) { $('finT').textContent = s.from ? 'La pluie s’arrête. L’express Tetsuja est à quai, et le soleil se lève enfin sur la ville.' : 'De l’espace à la ville, personne ne t’a arrêté. La pluie cesse, l’express Tetsuja est à quai, et le soleil se lève.'; show('fin'); } else show('end');
}
function initials() {
  $('iniBox').hidden = place < 0; if (place < 0) return; const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', l = [...prog.ini];
  $('ini').innerHTML = l.map((c, i) => `<div><button aria-label="Lettre suivante"></button><b>${c}</b><button class="d" aria-label="Lettre précédente"></button></div>`).join('');
  [...$('ini').children].forEach((d, i) => { const turn = k => { l[i] = A[(A.indexOf(l[i]) + k + A.length) % A.length]; d.children[1].textContent = l[i]; prog.ini = l.join(''); prog.scores[place][0] = prog.ini; keep(); snd.play('tap'); }; d.children[0].onclick = () => turn(1); d.children[2].onclick = () => turn(-1); });
}
const copyText = async t => app ? app.copy(t) : navigator.clipboard.writeText(t);
$('copy').onclick = async () => { const r = $('report'); try { await copyText(r.value); $('copy').textContent = 'BILAN COPIE'; } catch { r.hidden = false; r.focus(); r.select(); $('copy').textContent = 'TEXTE CI-DESSUS'; } };
const tap = (id, f) => $(id).addEventListener('click', () => { snd.start(); snd.play('tap'); f(); });
const coin = () => { credit++; snd.play('coin'); buzz(30); place = -1; hangar(); };
tap('play', coin); tap('demo', coin); tap('resume', () => begin(checkpoint)); tap('again', () => { credit++; snd.play('coin'); const q = sim?.q; if (q) { if (q.id !== 'histoire') return begin(null, null, { mode: q.id }); const won = $('again').textContent !== 'REJOUER'; return won ? tell(q.ch + 1) : begin(null, null, { mode: 'histoire', ch: q.ch }); } sim?.daily ? begin(null, dailyOf(sim.daily)) : begin(); });
tap('openVs', () => duo()); tap('vsHome', () => duo()); tap('duHome', () => { leave(); home(); }); tap('duLate', () => versus());
const seat = go => { const n = named('duName'); if (!n) return; prog.nick = n; keep(); if (!canLive()) return duo('Le direct ne marche que dans l’appli.'); snd.start(); snd.play('coin'); go(); };
tap('duNew', () => seat(() => enter(true, newCode()))); tap('duJoin', () => seat(() => { show('join'); $('joCode').value = ''; $('joMsg').hidden = true; })); tap('joBack', () => duo());
const joinIt = t => { const c = readCode(t); if (c) return enter(false, c); $('joMsg').hidden = false; $('joMsg').textContent = 'Il faut les cinq lettres du code.'; snd.play('tink'); }; tap('joGo', () => { $('joCode').blur(); joinIt($('joCode').value); }); tap('joPaste', async () => { let t = ''; try { t = app ? app.paste() : await navigator.clipboard.readText(); } catch { } joinIt(t); });
tap('roSend', () => send(`Vikotoryu, 1 vs 1 en direct : ${duel.n} t’attend ! Ouvre l’appli, 1 VS 1, puis Rejoindre un salon, et entre le code ${duel.code}`, 'roSend', 'roOut')); tap('roQuit', () => duo());
tap('duBot', train); tap('roMine', () => { const d = duel; if (!d) return; if (d.m?.fc) { prog.duo.hull = (prog.duo.hull + 1) % 3; keep(); d.ready = 0; snd.play('tap'); tell1(); return room(); } d.lv = vsL = LV[(LV.indexOf(d.lv) + 1) % 3]; d.ready = 0; tell1(); room(); }); tap('roReady', () => { const d = duel; if (!d?.m) return; snd.play(d.ready === d.m.seed ? 'tap' : 'ready'); d.ready = d.ready === d.m.seed ? 0 : d.m.seed; tell1(); room(); if (d.host && d.foe?.r === d.m.seed && d.ready === d.m.seed && !alone()) count(3600); });
addEventListener('visibilitychange', () => { if (!document.hidden) { duel?.link.kick(); setTimeout(tell1, 400); } }); addEventListener('online', () => duel?.link.kick()); addEventListener('pagehide', () => { if (duel && duel.p !== 'room') tell1(); }); tap('vsGo', () => { const n = named('vsName'); if (!n) return; prog.nick = n; keep(); credit++; snd.play('coin'); fresh1({ ship: prog.ship, world: vsW, level: vsL, me: n }); });
tap('vsBack', () => { const r = store.get('vsrun', null); r ? begin(r.save, null, null, r.V) : versus(); }); $('vsName').addEventListener('change', () => { const n = clean($('vsName').value); if (n) { prog.nick = n; keep(); } }); for (const i of ['vsName', 'vaName', 'duName', 'joCode']) $(i).addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
tap('vsPaste', async () => { let t = ''; try { t = app ? app.paste() : await navigator.clipboard.readText(); } catch { } const no = got(t || ''); if (!no) return; $('vsIn').hidden = false; $('vsIn').value = ''; $('vsMsg').hidden = false; $('vsMsg').textContent = t && t.includes('VS1.') ? no : 'Copie le message reçu, puis appuie de nouveau. Ou colle-le dans ce cadre.'; }); $('vsIn').addEventListener('input', () => { const no = got($('vsIn').value); if (no) $('vsMsg').textContent = no; });
tap('vaLater', () => versus()); tap('vaGo', () => { const n = named('vaName'); if (!n) return; if (n.toLowerCase() === ask.a.n.toLowerCase()) { $('vaWho').textContent = `${ask.a.n}, c’est déjà le nom de ton adversaire.`; return; } if (store.get('vsrun', null)) return versus(); if (!prog.nick) prog.nick = n; keep(); credit++; snd.play('coin'); begin(null, null, null, { seed: ask.seed, ship: ask.ship, world: ask.world, level: ask.level, v: ask.v, a: ask.a, me: n, split: [] }); });
tap('veSend', () => faceOver === 'bot' ? train() : faceOver === 'live' ? again1() : shownVs?.live ? again1() : send(words(shownVs), 'veSend', 'veIn')); tap('veBack', () => faceOver || duel || shownVs?.live || shownVs?.b ? duo() : versus()); tap('veCopy', async () => { try { await copyText($('report').value); $('veCopy').textContent = 'BILAN COPIE'; } catch { const r = $('veIn'); r.value = $('report').value; r.hidden = false; r.focus(); r.select(); } });
tap('veHere', () => { const m = shownVs; if (!m.b) { prog.nick = m.a.n; return asked(m); } vsW = m.world; vsL = m.level; if (prog.owned.includes(m.ship)) prog.ship = m.ship; versus('Revanche ! Choisis le terrain, et lance ton défi.'); });
tap('openStory', story); tap('openSave', () => quest('sauver')); tap('openHold', () => quest('garder')); tap('openArena', () => quest('arene')); tap('openLog', () => { carnet(); $('cnList').scrollTop = 0; }); tap('cnBack', home); tap('qBack', home); tap('stBack', home); tap('qGo', () => { credit++; snd.play('coin'); begin(null, null, { mode: mission }); }); $('tkSkip').addEventListener('click', e => { e.stopPropagation(); snd.play('tap'); endTalk(); }); $('talk').addEventListener('click', () => { snd.start(); snd.play('tap'); nextLine(); });
 tap('openDaily', daily); tap('dyGo', () => { credit++; snd.play('coin'); begin(null, dailyOf(day())); }); tap('dyBack', home); tap('dyShare', share); tap('finGo', () => show('end')); tap('home', afterEnd); tap('quit', () => { if (sim?.face) return closeFace('quit'); if (sim?.drill) return hangar(sim.ship); if (!sim?.vs) return home(); if ($('quit').textContent !== 'SUR ?') { $('quit').textContent = 'SUR ?'; return; } finish(false); }); tap('cont', resume); $('pause').onclick = pause; tap('back', home); tap('try', () => { credit++; drill(ORDER[shown]); }); tap('openAt', atelier); tap('atBack', () => hangar(ORDER[shown])); [...$('atTabs').children].forEach((b, i) => { b.onclick = () => { atTab = i; snd.play('tap'); bench(); $('atList').scrollTop = 0; }; }); [...$('from').children].slice(0, 3).forEach((b, i) => { b.onclick = () => { prog.from = i; keep(); snd.play('tap'); scene.setSky([3, 9, 15][i]); bay(); }; }); tap('launch', launch); tap('danger', pact); tap('pcBack', hangar); tap('pcNone', () => { prog.pact = {}; keep(); clauses(); }); tap('tipX', () => { if (sim?.drill) return nextStep(); if (sim) { sim.guide = 0; sim.enemies = []; sim.foe.n = 0; sim.waveT = 1; lesson(); } }); tap('tuto', () => { prog.tuto = 1; keep(); $('tuto').textContent = 'PRETE POUR TA PROCHAINE PARTIE'; }); tap('openScores', () => { place = -1; scores(); }); tap('closeScores', home);
const turn = k => { shown = (shown + k + ORDER.length) % ORDER.length; bay(); }; tap('prev', () => turn(-1)); tap('next', () => turn(1));
let sx = null; $('hangar').addEventListener('pointerdown', e => { sx = e.clientX; }); $('hangar').addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) { snd.play('tap'); turn(e.clientX < sx ? 1 : -1); } sx = null; });
tap('full', () => { const d = document; try { (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen({ navigationUI: 'hide' }))?.catch?.(() => { $('full').textContent = 'INDISPONIBLE'; }); } catch { $('full').textContent = 'INDISPONIBLE'; } });
tap('openSet', () => { $('set').hidden = false; $('set').scrollTop = 0; }); tap('set2', () => { $('set').hidden = false; $('set').scrollTop = 0; }); for (const b of ['seeCards', 'endCards']) tap(b, recap); tap('closeRecap', () => { $('recap').hidden = true; }); tap('closeSet', () => { $('set').hidden = true; });
// ---------- carry a save from the web page to the app, or to another phone ----------
const pack = () => 'VIKO1.' + btoa(unescape(encodeURIComponent(JSON.stringify({ prog, opt, run: checkpoint }))));
function unpack(t) {
  try {
    const m = /VIKO1\.([A-Za-z0-9+/=]+)/.exec(t.replace(/\s+/g, '')), d = JSON.parse(decodeURIComponent(escape(atob(m[1])))); if (!Array.isArray(d.prog.owned) || !Array.isArray(d.prog.scores) || !d.prog.owned.every(k => SHIPS[k])) return false;
    for (const k in prog) delete prog[k]; Object.assign(prog, d.prog); outfit(); for (const k in opt) if (typeof d.opt?.[k] === typeof opt[k]) opt[k] = d.opt[k]; checkpoint = d.run?.v === 2 ? d.run : null; store.set('run', checkpoint); keep(); fields(); apply(); return true;
  } catch { return false; }
}
const took = () => { snd.play('win'); $('saveT').hidden = true; $('saveIn').textContent = 'PROGRESSION REPRISE'; };
tap('saveOut', async () => { const t = pack(), r = $('saveT'); try { await copyText(t); $('saveOut').textContent = 'CODE COPIE'; } catch { r.value = t; r.hidden = false; r.focus(); r.select(); $('saveOut').textContent = 'CODE CI-DESSOUS'; } });
tap('saveIn', async () => { let t = ''; try { t = app ? app.paste() : await navigator.clipboard.readText(); } catch { } if (unpack(t || '')) return took(); const r = $('saveT'); r.value = ''; r.hidden = false; r.focus(); $('saveIn').textContent = 'COLLE LE CODE CI-DESSOUS'; });
$('saveT').addEventListener('input', () => { if (unpack($('saveT').value)) took(); });
function back() {                                    // the Android back button; false lets the app close
  if (!$('recap').hidden) $('recap').hidden = true; else if (!$('set').hidden) $('set').hidden = true;
  else if (screen === 'play') pause(); else if (screen === 'pause') resume(); else if (screen === 'fin') show('end'); else if (screen === 'pact' || screen === 'atelier') hangar(ORDER[shown]); else if (screen === 'market') leaveMarket(); else if (screen === 'talk') endTalk(); else if (screen === 'vsAsk' || screen === 'vs') versus(); else if (['vsEnd', 'room', 'join'].includes(screen)) duo(); else if (screen === 'end' && sim?.q) afterEnd(); else if (['hangar', 'carnet', 'scores', 'daily', 'end', 'demo', 'quest', 'story', 'duo'].includes(screen)) home(); else if (screen === 'title' || screen === 'load') return false;
  return true;
}
if (app) $('full').hidden = true;
// ---------- updates: the Android side does the work, this only tells the player ----------
export const VERSION = 23;
let fresh = null, looked = performance.now();
// Android keeps the app alive in the background, so looking only at start-up is not enough: look again on every return
function seek() { if (!app?.check || fresh || performance.now() - looked < 45000) return; looked = performance.now(); app.check(); }
function update(state, v, notes) {                   // 'ready': files are on the phone; 'shell': the app itself must be replaced; 'same', 'offline'
  const t = { ready: `VERSION ${v} PRETE !`, shell: 'NOUVELLE APPLI A INSTALLER' }[state]; if (t) fresh = state;
  $('news').hidden = !t; if (t) { $('news').textContent = t; $('newsP').textContent = notes || ''; $('newsP').hidden = !notes; }
  $('newsH').hidden = !t; if (t) $('newsH').textContent = t;
  $('verB').textContent = { ready: 'INSTALLER LA VERSION ' + v, shell: 'NOUVELLE APPLI DISPONIBLE', same: 'TU AS LA DERNIERE VERSION', offline: 'RIEN POUR LE MOMENT, REESSAIE DANS 5 MINUTES' }[state] || 'CHERCHER UNE MISE A JOUR';
}
const takeNew = () => { if (fresh === 'ready') app.restart(); else if (fresh === 'shell') app.open(); };
tap('news', takeNew); tap('newsH', takeNew); tap('verB', () => { if (fresh) return takeNew(); if (app?.check) { $('verB').textContent = 'RECHERCHE...'; looked = performance.now(); app.check(); } }); $('ver').textContent = 'VERSION ' + VERSION; $('verB').hidden = !app?.check;
function apply() {
  snd.vol = { music: opt.music / 100, sfx: opt.sfx / 100 }; snd.setVol(); $('crt').hidden = !opt.crtOn; $('ult').classList.toggle('right', opt.right); $('perf').hidden = !opt.showPerf; if (scene) { scene.shake = opt.shake ? 1 : 0.12; scene.calm = !opt.shake; scene.mono = !opt.inks; }
  for (const b of $('level').children) b.setAttribute('aria-pressed', b.dataset.v === opt.level); if (sim) sim.adaptive = opt.adaptive; store.set('opt', opt); store.set('opt2', { help: opt.help, crtOn: opt.crtOn });
}
for (const k of ['adaptive', 'help', 'right', 'lift', 'vibe', 'shake', 'crtOn', 'showPerf', 'auto', 'inks']) { $(k).checked = opt[k]; $(k).onchange = e => { opt[k] = e.target.checked; if (k === 'auto') { slowN = 0; win = []; if (lite) setLite(0); } apply(); }; }
for (const k of ['speed', 'music', 'sfx']) { $(k).value = opt[k]; $(k).oninput = e => { opt[k] = +e.target.value; apply(); if (k === 'sfx') snd.play('gem'); }; }
function fields() { for (const k of ['adaptive', 'help', 'right', 'lift', 'vibe', 'shake', 'crtOn', 'showPerf', 'auto', 'inks']) $(k).checked = opt[k]; for (const k of ['speed', 'music', 'sfx']) $(k).value = opt[k]; }
$('level').onclick = e => { if (e.target.dataset.v) { opt.level = e.target.dataset.v; snd.play('tap'); apply(); } };

// ---------- HUD: the page is touched only when a value changes ----------
const seen = {}; const set = (k, v, f) => { if (seen[k] !== v) { seen[k] = v; f(v); } };
const arc = document.querySelector('#ult .arc'), bossB = document.querySelector('#bossbar b'), dbB = document.querySelector('#dbar b');
function hud(force) {
  if (force) { const F = !!sim.face; $('hud').classList.toggle('face', F); $('upT').textContent = F ? caps(myself()) : '1UP'; $('hiT').textContent = F ? caps(them()) : 'RECORD'; }
  if (force) for (const k in seen) delete seen[k]; const s = sim;
  set('hull', s.hp + '/' + s.maxHp, () => { $('hull').className = s.hp <= 1 ? 'low' : ''; $('hull').innerHTML = Array.from({ length: s.maxHp }, (_, i) => `<i class="${i < s.hp ? '' : 'off'}"></i>`).join(''); $('hull').setAttribute('aria-label', `Coque ${s.hp} sur ${s.maxHp}`); });
  if (!s.face) set('score', Math.floor(s.score / 5), () => { $('score').textContent = fmt(s.score); $('hiS').textContent = fmt(Math.max(s.score, hiScore())); }); set('mult', s.mult, m => { $('mult').textContent = m > 1 ? 'x' + m : ''; });
  // the head fills with colour as it charges, the figure says how far, and the ring empties while the dragon flies
  const fly = s.dragons.length ? Math.max(0, 1 - s.dragons[0].t / s.st.uTime) : 0, full = s.charge >= 1, part = full ? (s.st.uStock > 1 ? s.charge - 1 : 1) : s.charge, state = fly ? 'fly' : full ? 'ready' : 'load';
  set('arc', Math.floor((fly || part) * 12 + 1e-6), v => arc.style.strokeDasharray = v ? Array(v).fill('15.85 3').join(' ') + ' 0 999' : '0 999'); set('fill', full ? 100 : Math.floor(s.charge * 100), v => { $('ultF').style.clipPath = `inset(${100 - v}% 0 0 0)`; });
  set('ustate', state, v => { $('ult').classList.toggle('ready', v === 'ready'); $('ult').classList.toggle('fly', v === 'fly'); }); set('ulv', state === 'fly' ? '' : full ? 'PRET' : Math.floor(s.charge * 100) + '%', v => { $('ulv').textContent = v; }); set('ustock', full && s.st.uStock > 1 ? 'x' + Math.floor(s.charge) : '', v => { $('uls').textContent = v; $('uls').hidden = !v; });
  const left = fly * s.st.uTime; set('dbs', state + (fly && left < 1 ? '1' : ''), () => { $('dbar').className = 'ar' + (state === 'load' ? '' : ' ' + state) + (fly && left < 1 ? ' last' : ''); });      // the same gauge at the top, where the eyes are; while the dragon flies it says how long he stays
  set('dbw', Math.round((fly || part) * 100), v => { dbB.style.transform = `scaleX(${v / 100})`; }); set('dbv', fly ? left.toFixed(1).replace('.', ',') + ' S' : full ? (s.st.uStock > 1 ? 'x' + Math.floor(s.charge) : 'PRET') : Math.floor(s.charge * 100) + '%', v => { $('dbV').textContent = v; });
  if (s.face) faceBar(s); else if (s.vs?.live) foeBar(s); else if (s.vs?.a) { const o = s.vs.a, L = rival(s), over = s.score > o.score; set('goal', 'vs' + s.step7 + over + (s.score > L), () => { const G = $('goal'); G.hidden = false; G.innerHTML = over ? `<b>DEVANT ${caps(o.n)}</b><br>${fmt(o.score)}` : `${caps(o.n)} <b class="${s.score > L ? '' : 'bad'}">${fmt(L)}</b><br>${s.step7 < o.split.length ? 'FIN DE SALLE ' + (s.step7 + 1) : 'SCORE FINAL'}`; }); if (over && !s.vs.passed && s.state === 'room') { s.vs.passed = 1; snd.play('ready'); buzz([30, 30, 90]); big('Devant !', 'Tu dépasses ' + o.n); } } else set('goal', s.goal ? s.goal + [s.inn.reduce((a, o) => a + (o.st === 'tail'), 0), s.saved, s.lost, s.wall, s.at] : '', v => { const G = $('goal'); G.hidden = !v; if (v) G.innerHTML = s.goal === 'sauver' ? `A BORD <b>${s.inn.reduce((a, o) => a + (o.st === 'tail'), 0)}</b> SAUVES <b>${s.saved}</b><br>DISPARUS <b class="${s.lost > s.q.lim * 0.6 ? 'bad' : ''}">${s.lost}/${s.q.lim}</b>` : `BARRIERE <b class="${s.wall < s.wallMax * 0.35 ? 'bad' : ''}">${s.wall}/${s.wallMax}</b>${s.q.endless ? `<br>ASSAUT <b>${s.at + 1}</b>` : ''}`; });
  const duel = !s.boss && s.mini && s.miniHp > 0; set('boss', (!!s.boss || !!duel) && s.state === 'room', v => { $('bossbar').hidden = !v; }); if (duel) set('bhp', Math.round(s.miniHp * 200), v => { bossB.style.transform = `scaleX(${v / 200})`; }); if (s.boss) set('bhp', Math.max(0, Math.round(s.boss.hp / s.boss.max * 200)), v => { bossB.style.transform = `scaleX(${v / 200})`; });
}
function big(t, sub = '', alert) { const b = $('big'); b.className = ''; b.innerHTML = '<span class="mono"></span><span class="ar"></span>'; b.children[0].textContent = t; b.children[1].textContent = caps(sub); void b.offsetWidth; b.className = 'on' + (alert ? ' alert' : ''); }

// ---------- time ----------
function react() {
  for (const e of sim.ev) {
    scene.react(e, sim);
    if (screen === 'demo' && !['boom', 'hurt', 'ulti', 'shot'].includes(e.t)) continue;
    switch (e.t) {
      case 'feat': feat(e.id); break;
      case 'round': big('Manche ' + e.n, `${sim.won} à ${sim.lost}`); snd.play('count'); break; case 'go': big('Feu !', ''); snd.play('countgo'); buzz(50); break; case 'struck': snd.play('struck'); break; case 'warnDragon': snd.play('warn'); buzz([30, 40, 30]); big('Dragon !', 'Écarte-toi', true); break;
      case 'downed': case 'foeDown': snd.play('boom', 1); buzz(e.t === 'downed' ? [80, 40, 160] : 60); break; case 'roundEnd': big(e.win ? 'Manche gagnée' : 'Manche perdue', `${sim.won} à ${sim.lost}`, !e.win); break; case 'pick': perks(); break; case 'faceEnd': sim.ev.length = 0; return closeFace();
      case 'market': market(); break; case 'drill': lesson(); break; case 'drillOk': snd.play('ready'); buzz([20, 30, 60]); big('Bien', sim.drill.steps[sim.drill.i].t); lesson(); break; case 'drilled': sim.ev.length = 0; nextStep(); return;
      case 'lesson': snd.play('ready'); lesson(); if (!sim.guide) big('A toi de jouer', 'Bonne chance'); break;
      case 'boom': snd.play('boom', Math.min(1, e.r / 40)); if (e.r > 16 && stop <= 0 && opt.shake) { stop = 0.03; stopK = 0.1; } break;
      case 'ulti': stop = 0.3; stopK = 0.25; snd.play('ulti', { fire: 1, ice: 1.5, bolt: 2, dark: 0.7, star: 1.35 }[sim.st.kind]); break;
      case 'hurt': snd.play('hurt'); stop = 0.16; stopK = 0.06; buzz(90); break;
      case 'over': buzz([80, 40, 160]); stop = 0.9; stopK = 0.1; finale = 1.7; break;
      case 'won': snd.play('won'); buzz([40, 40, 120]); finale = 1.5; break;
      case 'fall': snd.play('fall'); buzz([80, 40, 160]); stop = 0.9; stopK = 0.15; finale = 1.8; break;
      case 'breach': snd.play('breach'); buzz(e.d > 1 ? 70 : 25); break; case 'catch': snd.play('catch', e.n); buzz(12); break; case 'home': snd.play('home', e.n); break; case 'lost': snd.play('lost'); buzz(50); break;
      case 'bossDead': snd.play('bossDead'); snd.mode = 'calm'; finale = 3.4; buzz([60, 60, 60, 60, 200]); break;
      case 'phase': snd.play('phase'); stop = 0.45; stopK = 0.15; big('Phase ' + (sim.boss.phase + 1)); break;
      case 'room': scene.setSky(sim.sky); if (screen === 'play') mark(); if (e.boss) { $('bossName').textContent = caps(e.name); big('ALERTE', e.name, true); } else if (e.fight) big('Combat ' + (sim.at + 1), e.name); else if (sim.q && !sim.guide) big({ sauver: 'Sauve-les', garder: 'Tiens bon' }[sim.goal] || e.name, legOf(sim) + (sim.goal ? ' - ' + e.name : '')); else if (!sim.guide) big(e.name, `Salle ${sim.step7 + 1} sur 7` + (sim.danger ? ` - danger ${sim.danger}` : '')); break;
      case 'world': snd.world = e.world; if (e.world && !e.quiet) scene.flashOf(0.9, [0, 0xd8ffd0, 0xbfe0ff][e.world]); break;
      case 'mini': big('Duel', e.name, true); $('bossName').textContent = e.name.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); snd.play('warn'); break;
      case 'sup': {
        const T = TITLE[e.k]; if (e.s === 'in') { snd.play('sup', e.k); big(Array.isArray(T.t) ? T.t[e.world] : T.t, T.s, e.k === 'rival'); buzz(30); }
        else { if (e.k !== 'marchand' && e.k !== 'averse') snd.play(e.win ? 'supwin' : 'supout'); if (e.k === 'convoi') big(e.win ? 'Pillé !' : 'Il est passé', e.note.slice(7).replace('/', ' sur ')); else if (e.k === 'rival') big(e.win ? 'Ginga battu' : 'Ginga file', e.win ? 'Il reviendra' : 'Il t’attend plus loin'); else if (e.k === 'averse') big('Bien joué', 'Le ciel est dégagé'); else if (e.k === 'marchand' && sim.sup.poor) big('Il repart', 'Pas assez d’éclats'); }
        break;
      }
      case 'buy': snd.play('buy'); buzz(30); break;
      case 'reborn': snd.play('reborn'); stop = 0.4; stopK = 0.1; big('Renaissance'); buzz([60, 40, 160]); break;
      case 'bossWarn': snd.play('warn'); break;
      case 'voice': snd.voice(e.k, e.a); break; case 'land': snd.voice('toad', 'land'); buzz(35); break; case 'charge': if (!e.mute) snd.play('charge'); break;
      case 'ready': snd.play('ready'); buzz(25); if (!prog.taught) { prog.taught = 1; keep(); big('Dragon', touch ? 'Touche son bouton ou pose un second doigt' : 'Appuie sur Espace'); } break;
      case 'clear': snd.play('clear'); if (sim.vs) { sim.vs.split[sim.step7] = Math.round(sim.score); if (sim.vs.live && duel?.foe) { const d = Math.round(sim.score) - duel.foe.s; big('Bravo', `${d >= 0 ? '+' : '-'}${fmt(Math.abs(d))} sur ${duel.foe.n}`); break; } if (sim.vs.a) { const d = Math.round(sim.score) - rival(sim); big('Bravo', `${d >= 0 ? '+' : '-'}${fmt(Math.abs(d))} sur ${sim.vs.a.n}`); break; } } big('Bravo', sim.goal === 'sauver' ? 'Tout le monde à bord' : sim.goal === 'garder' ? 'La barrière tient' : sim.roomHits ? 'Salle nettoyée' : 'Sans une égratignure'); break;
      case 'choice': choice(); break; case 'route': route(); break;
      default: snd.play(e.t);
    }
  }
  sim.ev.length = 0;
}
// A drawing or rules error must never freeze the game: note it, skip the frame, and go back to the saved room if it keeps failing.
const faults = []; let bad = 0;
function fault(e) { const t = String(e?.message || e).slice(0, 90); if (!faults.includes(t) && faults.length < 5) faults.push(t); console.error(e); }
function safeFrame(ms) { try { frame(ms); bad = 0; } catch (e) { fault(e); if (++bad > 40) { bad = 0; home(); $('credit').textContent = 'ERREUR : REPRENDS LA PARTIE'; } } }
addEventListener('error', e => fault(e.error || e.message));
function frame(ms) {
  const dt = Math.min(ms, 100) / 1000; idle += dt;
  if (screen === 'title' && $('set').hidden && idle > 12) return demo();
  if (screen === 'scores' && place < 0 && idle > 9) return home();
  if (screen === 'title') return scene.title(dt);
  if (screen === 'fin') return scene.dawn(dt, sim.st.kind);
  if (screen === 'end' && scene.skyI === -2) return scene.dawn(dt, sim.st.kind);
  if (screen === 'talk') { typing(dt); return scene.still(dt); }
  if (screen === 'quest' || screen === 'story' || screen === 'vs' || screen === 'vsAsk' || screen === 'vsEnd' || ['duo', 'join', 'room', 'count'].includes(screen) || screen === 'hangar' || screen === 'scores' || screen === 'daily' || screen === 'pact' || screen === 'atelier' || screen === 'carnet' || !sim) return scene.still(dt);
  if (screen === 'pause' || screen === 'choice' || screen === 'market' || screen === 'route') return scene.draw(sim, 1, 0, 0);
  if (screen === 'end') return scene.draw(sim, 1, dt * 0.4, 0.5);
  const s = sim; stop -= dt; warp = Math.max(0, warp - dt);
  if (keys.size) { const h = (a, b, c) => keys.has(a) || keys.has(b) || keys.has(c), v = 330 * dt, p = s.p; p.tx = Math.max(12, Math.min(W - 12, p.tx + ((h('ArrowRight', 'KeyD') ? 1 : 0) - (h('ArrowLeft', 'KeyA', 'KeyQ') ? 1 : 0)) * v)); p.ty = Math.max(70, Math.min(H - 22, p.ty + ((h('ArrowDown', 'KeyS') ? 1 : 0) - (h('ArrowUp', 'KeyW', 'KeyZ') ? 1 : 0)) * v)); }
  const free = !pilot && touch && opt.lift && lead === null && s.state === 'room' && !s.guide && !s.drill && !s.face; liftK += ((free ? 0.12 : 1) - liftK) * Math.min(1, dt * 12); $('hold').hidden = !(free && liftK < 0.4);
  const k = (s.daily || s.vs ? 1 : opt.speed / 100) * liftK * (stop > 0 ? stopK : 1);
  const a = clock(dt * 1000 * k, st => { if (pilot) pilot.step(); s.step(st); if (s.bot && trainer) trainer(st); }); react(); if (sim?.face) stop = 0; if (screen !== 'play' && screen !== 'demo') return sim && scene.draw(s, 1, 0, 0);
  if (pilot) { if (idle > 24 || s.state !== 'room') return scores(); snd.mode = 'menu'; } else if (s.state === 'room') { gauge(ms); if (s.drill && s.drill.steps[s.drill.i].n > 1) set('drl', s.drill.i + '/' + doneStep(s), lesson); if (s.guide === 2) $('tipN').textContent = `INITIATION 2/3 : ${Math.min(3, s.grazes - s.seenG)} SUR 3`; frames.push(ms); if (frames.length > 90000) frames.splice(0, 30000); snd.mode = s.boss || (s.mini && s.miniHp > 0) ? 'boss' : s.rank.value > 0.45 || s.wave >= s.waves.length - 1 ? 'high' : 'play'; }
  scene.draw(s, a, dt * k, warp > 0 ? 1 + warp * 5 : 1); hud();
  if (finale > 0) { finale -= dt; if (finale <= 0) { if (s.state === 'dying' && s.q?.forever) { scene.reset(); if (!s.fury) s.hp = Math.min(s.maxHp, s.hp + 1); s.nextFight(); react(); return; } if (s.state === 'dying' && s.room < FINAL && !s.daily && !s.q && !s.vs) { scene.reset(); s.nextWorld(); react(); return; } return finish(s.state === 'dying'); } }
  if (opt.showPerf && (frameT += dt) > 0.5) { frameT = 0; const l = frames.slice(-120).sort((x, y) => x - y); if (l.length) $('perf').textContent = `${Math.round(1000 / l[l.length >> 1])} im/s, pire ${l[l.length - 1].toFixed(0)} ms, rang ${s.rank.value.toFixed(2)}, ${s.foe.n} tirs`; }
}

// ---------- start ----------
layout();
const P = window.Phaser, host = { frame: safeFrame, ready(s) { scene = s; scene.wears = k => sim?.daily || screen === 'demo' ? '' : prog.paint[k] || ''; scene.ease(lite); layout(); apply(); $('load').remove(); home(); app?.ready?.(); }, progress(v) { $('load').querySelector('i').style.width = v * 100 + '%'; } };
if (!P) $('loadT').textContent = 'LE JEU N’A PAS PU SE CHARGER. RECHARGE LA PAGE.';
else new P.Game({ type: P.AUTO, parent: 'game', width: Math.round(W * res), height: Math.round(H * res), backgroundColor: '#0a0610', banner: false, pixelArt: true, roundPixels: false, powerPreference: 'high-performance', scale: { mode: P.Scale.NONE }, input: false, audio: { noAudio: true }, scene: makeScene(P, host) });
window.claude?.hot?.snapshot?.(() => ({ run: checkpoint })); window.claude?.hot?.ready?.(d => { if (!checkpoint && d?.run) { checkpoint = d.run; if (screen === 'title') home(); } });
export { sim as _sim, begin as _begin };
window.__viko = { train, faceOff, closeFace, carnet, enter, atelier, bench, drill, nextStep, market, hangar, demo, scores, prog, bay, set shown(v) { shown = v; }, get sim() { return sim; }, get screen() { return screen; }, finish, get frames() { return frames; }, faults, recap, home, daily, dailyOf, duo, get duel() { return duel; }, versus, got, words, get match() { return shownVs; }, quest, story, tell, talk, nextLine, get chat() { return chat; }, get scene() { return scene; }, get lite() { return lite; }, setLite, begin, back, pack, unpack, update };
