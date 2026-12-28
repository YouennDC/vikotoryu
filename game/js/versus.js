// versus.js: a match between two people on two phones, carried by a message. Pure functions: no page here.
import { SHIPS, ORDER } from './ships.js';
export const LV = ['facile', 'normal', 'difficile'];
export const START = { facile: 0.12, normal: 0.32, difficile: 0.52 };      // the same hidden difficulty for both, room after room
export const clean = n => String(n ?? '').normalize('NFC').replace(/[^\p{L}\p{N} '’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 10);
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const sum = t => { let h = 7; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return (h % 46656).toString(36).padStart(3, '0'); };
const b64 = t => btoa(unescape(encodeURIComponent(t))), un64 = t => decodeURIComponent(escape(atob(t)));
// a match: { seed, ship, world, level, v, a: result, b: result | null }; a result: { n, score, room, win, hits, t, split: [score after each room] }
const line = r => r ? [r.n, r.score, r.room, r.win ? 1 : 0, r.hits, r.t, r.split] : 0;
export const encode = m => { const t = b64(JSON.stringify([m.seed, ORDER.indexOf(m.ship), m.world, LV.indexOf(m.level), m.v, line(m.a), line(m.b)])); return `VS1.${t}.${sum(t)}!`; };
function result(q) {
  if (!Array.isArray(q)) return null; const [n, score, room, win, hits, t, split] = q, name = clean(n);
  if (!name || !int(score, 0, 1e8) || !int(room, 1, 7) || !int(hits, 0, 99) || !int(t, 0, 7200) || !Array.isArray(split) || split.length > 7 || !split.every(x => int(x, 0, 1e8))) return null; return { n: name, score, room, win: !!win, hits, t, split };
}
export function decode(text) {                       // a match, or 'none' (no code in there), or 'cut' (the message lost its end)
  const s = String(text ?? '').replace(/\s+/g, ''), m = /VS1\.([A-Za-z0-9+/=]+)\.([0-9a-z]{3})!/.exec(s); if (!m) return s.includes('VS1.') ? 'cut' : 'none'; if (sum(m[1]) !== m[2]) return 'cut';
  try {
    const [seed, ship, world, level, v, a, b] = JSON.parse(un64(m[1])), A = result(a), B = b ? result(b) : null;
    if (!int(seed, 1, 1e9 + 1) || !SHIPS[ORDER[ship]] || !int(world, 0, 2) || !LV[level] || !A || (b && !B)) return 'cut'; return { seed, ship: ORDER[ship], world, level: LV[level], v: int(v, 1, 9999) ? v : 0, a: A, b: B };
  } catch { return 'cut'; }
}
// evening the odds: the harder level is worth more, and the handicap follows the last three matches between the two
export const WORTH = { facile: 1, normal: 1.25, difficile: 1.6 };
const raw = r => r.raw ?? r.score;
export function edge(list, x, y) {                   // [factor for x, factor for y], one of them is 1
  let g = 0, c = 0; for (const m of list) { if (!m.b || c > 2) continue; const ab = same(m.a.n, x) && same(m.b.n, y), ba = same(m.a.n, y) && same(m.b.n, x); if (!ab && !ba) continue; g += Math.log(raw(m.a) / raw(m.b)) * (ab ? 1 : -1); c++; }
  const k = c ? Math.min(6, Math.max(1, Math.round(Math.exp(Math.abs(g / c) * 0.8) * 10) / 10)) : 1; return g > 0 ? [1, k] : [k, 1];
}
export const lift = (r, k) => k === 1 || !k ? r : { ...r, raw: raw(r), k: Math.round(k * 100) / 100, score: Math.round(raw(r) * k), split: r.split.map(v => Math.round(v * k)) };
export const winner = m => !m.b ? null : m.a.score === m.b.score ? 'draw' : m.a.score > m.b.score ? 'a' : 'b';
const same = (x, y) => x.toLowerCase() === y.toLowerCase();
export function tally(list, x, y) {                  // rounds won by each, over every finished match between these two
  let p = 0, q = 0; for (const m of list) { if (!m.b) continue; const ab = same(m.a.n, x) && same(m.b.n, y), ba = same(m.a.n, y) && same(m.b.n, x); if (!ab && !ba) continue; const w = winner(m); if (w === 'draw') continue; (w === 'a') === ab ? p++ : q++; } return [p, q];
}
export function merge(list, m) {                     // put a match in the list, or complete the one that was waiting. Newest first.
  const i = list.findIndex(o => o.seed === m.seed && o.a.n === m.a.n && o.a.score === m.a.score); if (i < 0) list.unshift(m); else { if (!list[i].b && m.b) list[i].b = m.b; const [o] = list.splice(i, 1); list.unshift(o); }
  list.length = Math.min(list.length, 40); return list[0];
}
