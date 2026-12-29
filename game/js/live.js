// live.js: a line between two phones. Small encrypted notes go through free public MQTT relays, several at once: any one they share is enough.
const RELAYS = ['wss://mqtt.eclipseprojects.io/mqtt', 'wss://test.mosquitto.org/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'https://ntfy.sh'];      // the first two use the ordinary web port, for networks that filter the others
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', enc = new TextEncoder(), dec = new TextDecoder();
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => LETTERS[b % 24]).join('');
export const readCode = t => { const s = String(t ?? '').toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim(), m = /CODE ([A-Z]{5})\b/.exec(s); return m ? m[1] : /^[A-Z ]{5,9}$/.test(s) && s.replace(/ /g, '').length === 5 ? s.replace(/ /g, '') : ''; };
export const canLive = () => !!(globalThis.WebSocket && globalThis.crypto?.subtle);
const str = t => { const b = enc.encode(t); return [b.length >> 8, b.length & 255, ...b]; };
const packet = (head, body) => { const out = [head]; let n = body.length; do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; out.push(b); } while (n); const a = new Uint8Array(out.length + body.length); a.set(out); a.set(body, out.length); return a; };

class Relay {                                        // the few words of MQTT 3.1.1 that are needed, and a line that mends itself
  constructor(url, topic, on) { Object.assign(this, { url, topic, on, up: false, dead: false, wait: 800 }); this.open(); }
  open() {
    if (this.dead) return; let w; try { w = new WebSocket(this.url, 'mqtt'); } catch { return this.again(); } this.w = w; w.binaryType = 'arraybuffer'; let buf = new Uint8Array(0);
    const slow = setTimeout(() => { if (!this.up && this.w === w) w.close(); }, 9000);
    w.onopen = () => w.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str('viko' + Math.random().toString(36).slice(2, 14))]));
    w.onmessage = e => {
      const n = new Uint8Array(e.data), a = new Uint8Array(buf.length + n.length); a.set(buf); a.set(n, buf.length); buf = a;
      for (;;) {
        let len = 0, m = 1, i = 1, b; do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * m; m *= 128; } while (b & 128 && i < 5); if (buf.length < i + len) return;
        const type = buf[0] >> 4, body = buf.slice(i, i + len); buf = buf.slice(i + len);
        if (type === 2) { if (body[1]) return w.close(); w.send(packet(0x82, [0, 1, ...str(this.topic), 0])); } else if (type === 9) { this.up = true; this.wait = 800; this.on(null); }
        else if (type === 3) { const t = body[0] << 8 | body[1]; this.on(body.slice(2 + t)); }
      }
    };
    w.onclose = () => { clearTimeout(slow); if (this.w !== w) return; const was = this.up; this.up = false; if (was) this.on(null); this.again(); }; w.onerror = () => { };
    clearInterval(this.ping); this.ping = setInterval(() => { if (this.up) this.put(new Uint8Array([0xC0, 0])); }, 20000);
  }
  again() { if (this.dead) return; clearTimeout(this.t); this.t = setTimeout(() => this.open(), this.wait); this.wait = Math.min(8000, this.wait * 1.7); }
  put(a) { if (this.w?.readyState === 1) try { this.w.send(a); } catch { } }
  kick() { if (!this.dead && (!this.w || this.w.readyState > 1)) { clearTimeout(this.t); this.wait = 800; this.open(); } }
  close() { this.dead = true; clearTimeout(this.t); clearInterval(this.ping); this.up = false; try { this.put(new Uint8Array([0xE0, 0])); this.w?.close(); } catch { } }
}
class Post {                                         // plain web requests, for networks where the lines above are shut. Slow and rationed: used only when nothing else carries the talk.
  constructor(url, topic, on) { Object.assign(this, { url: url + '/' + topic.replace('/', '-'), on, up: false, dead: false, slow: true, wait: 1500 }); this.open(); }
  open() {
    if (this.dead || !globalThis.EventSource) return; this.es?.close(); const e = this.es = new EventSource(this.url + '/sse');
    e.addEventListener('open', () => { this.up = true; this.wait = 1500; this.on(null); }); e.onmessage = m => { try { const t = JSON.parse(m.data).message; if (t) this.on(Uint8Array.from(atob(t), c => c.charCodeAt(0))); } catch { } };
    e.onerror = () => { if (e.readyState !== 2 || this.es !== e) return; this.up = false; this.on(null); clearTimeout(this.t); this.t = setTimeout(() => this.open(), this.wait); this.wait = Math.min(20000, this.wait * 2); };
  }
  put(a) { if (Date.now() < (this.rest || 0)) return; fetch(this.url + '?cache=no&firebase=no', { method: 'POST', body: btoa(String.fromCharCode(...a)) })
    .then(r => { this.bad = r.ok ? '' : String(r.status); if (r.status === 429) this.rest = Date.now() + 20000; }, () => { this.bad = 'refus'; }); }
  kick() { if (!this.dead && this.es?.readyState === 2) this.open(); }
  close() { this.dead = true; clearTimeout(this.t); this.up = false; this.es?.close(); }
}
export class Link {                                  // on(message) for each note from the other side, onLine() when relays come and go
  constructor(code, on, onLine) {
    this.on = on; this.id = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join(''); this.q = 0; this.seen = {}; this.relays = [];
    this.ready = this.open(code, onLine).catch(() => { });
  }
  async open(code, onLine) {                         // the code gives both the meeting place and the key: relays see neither names nor scores
    const base = await crypto.subtle.importKey('raw', enc.encode('vikotoryu ' + code), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('viko et ryu'), iterations: 120000 }, base, 512));
    this.key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']); this.topic = 'vikotoryu/' + Array.from(bits.slice(32, 44), b => b.toString(16).padStart(2, '0')).join('');
    if (this.dead) return; let urls = RELAYS; try { urls = JSON.parse(localStorage.getItem('viko.relays')) || RELAYS; } catch { } this.relays = urls.map((u, i) => new (u.startsWith('ws') ? Relay : Post)(u, this.topic, a => a ? this.read(a, !u.startsWith('ws'), i) : onLine?.()));
  }
  get which() { return this.relays.map(r => r.up ? 1 : 0).join(''); }
  get bad() { return this.relays.map(r => r.bad).filter(Boolean).join(' '); }
  get up() { return this.relays.filter(r => r.up).length; }
  async read(a, slow, from) {
    try { const o = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, this.key, a.slice(12)))); if (this.dead || typeof o?.i !== 'string' || o.i === this.id || !(o.q > (this.seen[o.i] || 0))) return; this.seen[o.i] = o.q; this.slow = !!slow; if (!slow) { this.fast = Date.now(); this.best = from; } this.met = true; this.on(o); } catch { }      // not ours, or already heard through another relay
  }
  // a place in flight, many times a second: only through the relay that brings the other's news first
  async send(o, key = '', eager = true, quick = false) {              // key: what matters in this note; the slow road carries it only when that changed, or now and then
    if (!this.key || this.dead) return; this.q++; const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify({ ...o, i: this.id, q: this.q }))));
    const a = new Uint8Array(12 + c.length); a.set(iv); a.set(c, 12); const pk = packet(0x30, [...str(this.topic), ...a]); const one = quick && this.relays[this.best]?.up ? this.relays[this.best] : null; for (const r of this.relays) if (r.up && !r.slow && (!one || r === one)) r.put(pk); if (quick) return;
    const t = Date.now(); if (t - (this.fast || 0) > 5000 && (eager || this.met) && (key !== this.key1 || t - this.last1 > 8000)) { this.key1 = key; this.last1 = t; for (const r of this.relays) if (r.up && r.slow) r.put(a); }
  }
  kick() { for (const r of this.relays) r.kick(); }
  close() { this.dead = true; setTimeout(() => { for (const r of this.relays) r.close(); }, 250); }
}
