// audio.js: every sound and all the music are made here, with Web Audio. No files, no licences.
const N = m => 440 * 2 ** ((m - 69) / 12);
export class Audio {
  constructor() { this.ctx = null; this.vol = { music: 0.7, sfx: 0.8 }; this.mode = 'menu'; this.last = {}; }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC({ latencyHint: 'interactive' }), g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(c.destination);
    this.music = g(0); this.sfx = g(0); this.duck = g(1); this.music.connect(this.duck); this.duck.connect(comp); this.sfx.connect(comp);
    const d = c.createDelay(1), fb = g(0.34), wet = g(0.28); d.delayTime.value = 60 / 138 * 0.75; this.echo = g(1); this.echo.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(this.music);
    const len = c.sampleRate, b = c.createBuffer(1, len, c.sampleRate), q = b.getChannelData(0); for (let i = 0; i < len; i++) q[i] = Math.random() * 2 - 1; this.noise = b;
    this.setVol(); this.next = c.currentTime + 0.1; this.i = 0; this.timer = setInterval(() => this.pump(), 40);
  }
  setVol() { if (this.ctx) { this.music.gain.setTargetAtTime(this.vol.music * 0.42, this.ctx.currentTime, 0.05); this.sfx.gain.setTargetAtTime(this.vol.sfx * 0.55, this.ctx.currentTime, 0.02); } }
  pause(on) { if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); }
  tone(type, f0, f1, t, len, v, out, o = {}) {
    const c = this.ctx, s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    let n = s; if (o.cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = o.q || 4; f.frequency.setValueAtTime(o.cut, t); f.frequency.exponentialRampToValueAtTime(o.cut1 || o.cut, t + len); s.connect(f); n = f; }
    n.connect(g); g.connect(out); if (o.echo) g.connect(this.echo); s.start(t); s.stop(t + len + 0.02);
  }
  hiss(t, len, v, out, type, f0, f1, q = 1) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5, len + 0.05);
  }
  // ---------- music: 16 steps a bar, eight bars, layers follow the action ----------
  pump() { if (this.ctx.state !== 'running') return; const s = 60 / (this.world === 2 && this.mode !== 'menu' && this.mode !== 'calm' ? (this.mode === 'boss' ? 132 : 116) : this.mode === 'boss' ? 150 : 138) / 4; if (this.next < this.ctx.currentTime - 0.3) this.next = this.ctx.currentTime + 0.05; while (this.next < this.ctx.currentTime + 0.16) { this.stepAt(this.next, this.i++, s); this.next += s; } }
  stepAt(t, i, s) {
    const m = this.mode, bar = (i >> 4) & 7, k = i & 15, out = this.music, boss = m === 'boss', full = m === 'high' || boss, menu = m === 'menu' || m === 'calm';
    if (this.world === 1 && !menu) return this.jungle(t, i, s, m); if (this.world === 2 && !menu) return this.ville(t, i, s, m);
    const roots = boss ? [40, 40, 41, 41, 38, 38, 43, 47] : [45, 45, 41, 41, 48, 48, 43, 43], root = roots[bar], third = boss ? [3, 3, 4, 4, 3, 3, 4, 4][bar] : [3, 3, 4, 4, 4, 4, 4, 4][bar];
    const arp = [0, 7, 12, 12 + third, 19, 12 + third, 12, 7, 0, 7, 12 + third, 19, 24, 19, 12 + third, 12][k];
    if (menu ? k % 2 === 0 : true) this.tone('square', N(root + 12 + arp), N(root + 12 + arp), t, menu ? 0.22 : 0.11, menu ? 0.05 : 0.055, out, { cut: menu ? 1100 : 1500 + 900 * Math.sin(i / 21), echo: true, q: 2 });
    if (k === 0 && bar % 2 === 0) for (const n of [0, third, 7]) this.tone('sawtooth', N(root + 12 + n), N(root + 12 + n), t, s * 30, 0.035, out, { a: 0.5, cut: 700, cut1: 420, q: 1 });
    if (menu) return;
    if (k % 4 === 0) { this.tone('sine', 150, 44, t, 0.2, 0.62, out); this.tone('triangle', 900, 200, t, 0.02, 0.2, out); }
    if (k % 4 !== 0) { const n = root - 12 + (k % 8 === 6 ? 12 : k === 15 ? 7 : 0); this.tone('sawtooth', N(n), N(n), t, s * 1.1, 0.26, out, { cut: full ? 1100 : 650, cut1: 180, q: 6 }); }
    if (k === 4 || k === 12) this.hiss(t, 0.15, 0.32, out, 'bandpass', 1900, 1100, 0.7);
    if (k % 4 === 2) this.hiss(t, 0.05, 0.16, out, 'highpass', 8000, 9000);
    if (full && k % 2) this.hiss(t, 0.025, 0.07, out, 'highpass', 9500, 9500);
    if (full) {
      const lead = boss ? { 0: 76, 3: 77, 6: 76, 8: 71, 11: 72, 14: 74 } : bar % 4 < 2 ? { 0: 76, 6: 74, 8: 72, 11: 74, 14: 76 } : { 0: 79, 4: 76, 8: 74, 12: 71 }, up = boss && bar > 3 ? -2 : 0;
      if (lead[k]) for (const det of [0.997, 1.004]) this.tone('sawtooth', N(lead[k] + up) * det, N(lead[k] + up) * det, t, s * 2.9, 0.05, out, { cut: 3200, cut1: 1300, q: 2, echo: true, a: 0.01 });
    }
  }
  // the jungle: hand drums, a wooden arpeggio in a five-note scale, a flute when it heats up
  jungle(t, i, s, m) {
    const bar = (i >> 4) & 7, k = i & 15, out = this.music, boss = m === 'boss', full = m === 'high' || boss, root = (boss ? [38, 38, 41, 41, 36, 36, 43, 43] : [43, 43, 46, 46, 41, 41, 48, 48])[bar], P5 = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22];
    const mar = [0, 4, 2, 5, 7, 5, 4, 2, 5, 7, 8, 7, 5, 4, 2, 4][(k + bar * 3) % 16], n = root + 24 + P5[mar]; if (k % 2 === 0 || (k * 7 + bar) % 5 < 2) { this.tone('triangle', N(n), N(n), t, 0.16, 0.15, out, { echo: true }); this.tone('sine', N(n) * 3.9, N(n) * 3.9, t, 0.03, 0.05, out); }
    const drum = (f, v, l = 0.16) => this.tone('sine', f * 1.5, f, t, l, v, out);
    if ([0, 6, 8, 11].includes(k)) drum(62, 0.6, 0.24); if ([3, 4, 10, 14].includes(k)) drum(118, 0.32); if ([2, 7, 13, 15].includes(k)) drum(178, 0.2, 0.1); if (full && [1, 5, 9, 12].includes(k)) drum(240, 0.14, 0.08);
    if (k % 4 === 2) this.hiss(t, 0.06, 0.12, out, 'highpass', 6500, 8500); if (k === 4 || k === 12) this.hiss(t, 0.09, 0.16, out, 'bandpass', 1500, 900, 1.4);
    if (k % 8 === 0 || k === 6 || (full && k === 11)) this.tone('sawtooth', N(root - 12), N(root - 12), t, s * 2.6, 0.26, out, { cut: full ? 900 : 560, cut1: 160, q: 5 });
    if (full) { const f = { 0: 5, 5: 7, 8: 6, 12: 4 }, g = { 0: 9, 6: 8, 8: 7, 11: 5, 14: 6 }, l = bar % 2 ? g : f; if (l[k] !== undefined) this.tone('sine', N(root + 24 + P5[l[k]]) * 0.985, N(root + 24 + P5[l[k]]), t, s * 4.5, 0.12, out, { a: 0.04, echo: true }); }
    if (boss && k === 0 && bar % 2 === 0) for (const v of [0, 7, 10]) this.tone('sawtooth', N(root + v), N(root + v), t, s * 30, 0.05, out, { a: 0.4, cut: 620, cut1: 300, q: 2 });
  }
  // the city: slow machine drums, a pulsing bass, wide chords in the rain, a lonely lead
  ville(t, i, s, m) {
    const bar = (i >> 4) & 7, k = i & 15, out = this.music, boss = m === 'boss', full = m === 'high' || boss, root = (boss ? [37, 37, 38, 38, 35, 35, 40, 40] : [42, 42, 38, 38, 45, 45, 40, 40])[bar], third = (boss ? [3, 3, 4, 4, 3, 3, 4, 4] : [3, 3, 4, 4, 4, 4, 4, 4])[bar];
    if (k === 0 && bar % 2 === 0) for (const [n, d] of [[0, 1], [7, 1.004], [12 + third, 0.997], [14, 1.002], [19, 1]]) this.tone('sawtooth', N(root + 12 + n) * d, N(root + 12 + n) * d, t, s * 33, 0.03, out, { a: 0.7, cut: 500, cut1: full ? 1500 : 850, q: 1, echo: true });
    if (k % 2 === 0 || full) { const n = root - 12 + (k % 8 === 4 ? 12 : k === 14 ? 7 : 0), duck = k % 8 === 0 ? 0.12 : 0.27; this.tone('sawtooth', N(n), N(n), t, s * 1.5, duck, out, { cut: full ? 950 : 520, cut1: 130, q: 7 }); }
    if (k === 0 || k === 10 || (boss && k % 4 === 0)) { this.tone('sine', 130, 40, t, 0.26, 0.66, out); this.tone('triangle', 700, 160, t, 0.02, 0.16, out); }
    if (k === 8 || (boss && (k === 4 || k === 12))) { this.hiss(t, 0.26, 0.4, out, 'bandpass', 1500, 700, 0.6); this.tone('triangle', 210, 120, t, 0.12, 0.22, out); }
    if (k % 2 === 0) this.hiss(t, 0.035, k % 4 === 2 ? 0.13 : 0.06, out, 'highpass', 8500, 9500); if (bar % 4 === 3 && k > 11) this.tone('sine', 260 - k * 9, 90, t, 0.12, 0.2, out);
    const seq = [0, 12, 7, 12 + third, 14, 7, 19, 12][(k >> 1) + (bar % 2 ? 0 : 0)]; if (k % 2 === (bar % 4 === 1 ? 1 : 0)) this.tone('square', N(root + 24 + seq), N(root + 24 + seq), t, 0.12, 0.03, out, { cut: 1300 + 700 * Math.sin(i / 30), echo: true, q: 3 });
    if (full) { const L = [{ 0: 73, 6: 76, 10: 78 }, { 0: 81, 8: 78 }, { 0: 78, 6: 76, 10: 74 }, { 0: 73, 12: 71 }][bar % 4], d = boss ? -1 : 0; if (L[k]) for (const q of [0.996, 1.004]) this.tone('sawtooth', N(L[k] + d - 0.6) * q, N(L[k] + d) * q, t, s * 5.4, 0.045, out, { a: 0.03, cut: 2600, cut1: 900, q: 2, echo: true }); }
  }
  // ---------- effects ----------
  play(n, o = 0) {
    const c = this.ctx; if (!c || this.quiet || c.state !== 'running') return; const t = c.currentTime, min = { shot: 0.09, spark: 0.05, pop: 0.045, gem: 0.04, tink: 0.07, venom: 1, graze: 0.05, boom: 0.04, blast: 0.08, aim: 0.2 }[n] || 0;
    if (t - (this.last[n] || -1) < min) return; this.last[n] = t; const S = this.sfx, r = 1 + (Math.random() - 0.5) * 0.12;
    const T = (...a) => this.tone(...a), H = (...a) => this.hiss(...a);
    switch (n) {
      case 'shot': T('square', 1250 * r, 420, t, 0.05, 0.035, S, { cut: 2600 }); break;
      case 'spark': T('triangle', 2100 * r, 1200, t, 0.03, 0.05, S); break;
      case 'pop': T('sine', 700 * r, 1400, t, 0.05, 0.07, S); break;
      case 'graze': T('sine', 2600 * r, 3400, t, 0.06, 0.09, S); break;
      case 'gem': this.gemN = t - (this.gemT || 0) < 0.4 ? Math.min(12, (this.gemN || 0) + 1) : 0; this.gemT = t; T('square', N(81 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28][this.gemN]), N(81 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28][this.gemN]), t, 0.07, 0.045, S, { cut: 5000 }); break;
      case 'boom': { const big = o; H(t, 0.18 + big * 0.35, 0.34 + big * 0.3, S, 'lowpass', 2400 - big * 900, 90); T('sine', 170 - big * 60, 34, t, 0.2 + big * 0.3, 0.38 + big * 0.3, S); break; }
      case 'aim': T('sine', 1900, 2500, t, 0.12, 0.07, S); break;
      case 'beam': T('sawtooth', 1400, 180, t, 0.42, 0.22, S, { cut: 5200, cut1: 700, q: 6 }); H(t, 0.3, 0.28, S, 'bandpass', 3600, 900, 1.5); break;
      case 'horn': for (const f of [233, 277, 349]) T('sawtooth', f, f * 0.97, t, 0.9, 0.13, S, { cut: 1500, a: 0.03 }); H(t, 0.9, 0.5, S, 'lowpass', 700, 120); break;
      case 'raise': T('triangle', 220, 880, t, 0.5, 0.22, S); T('sine', 110, 440, t, 0.5, 0.25, S); break;
      case 'fold': H(t, 0.22, 0.4, S, 'highpass', 1800, 5200); T('square', 320, 900, t, 0.14, 0.12, S, { cut: 2400 }); break;
      case 'lure': T('sine', 1300, 700, t, 0.16, 0.08, S); T('sine', 1950, 1050, t + 0.03, 0.16, 0.05, S); break;
      case 'blast': H(t, 0.16, 0.26, S, 'lowpass', 1500, 120); T('sine', 150, 50, t, 0.14, 0.24, S); break;
      case 'sup': ({ averse: () => { H(t, 1.2, 0.5, S, 'lowpass', 160, 700); [48, 47, 46].forEach((m, i) => T('sawtooth', N(m), N(m - 3), t + i * 0.26, 0.3, 0.16, S, { cut: 700 })); }, convoi: () => { for (const f of [147, 185, 220]) T('sawtooth', f, f * 0.99, t, 0.8, 0.09, S, { cut: 1300, a: 0.05 }); [76, 79, 84].forEach((m, i) => T('square', N(m), N(m), t + 0.5 + i * 0.08, 0.14, 0.1, S, { cut: 3600 })); }, nuit: () => { T('sawtooth', 320, 38, t, 1.1, 0.22, S, { cut: 1400, cut1: 120, q: 6 }); T('sine', 58, 50, t + 0.3, 1.6, 0.4, S); }, rival: () => { [57, 63, 57, 64].forEach((m, i) => T('sawtooth', N(m), N(m), t + i * 0.13, 0.16, 0.16, S, { cut: 1900, q: 5 })); H(t + 0.4, 0.5, 0.3, S, 'bandpass', 700, 2600, 1.4); }, marchand: () => { [79, 83, 86, 91, 86].forEach((m, i) => { T('triangle', N(m), N(m), t + i * 0.13, 0.4, 0.18, S); T('sine', N(m + 12), N(m + 12), t + i * 0.13, 0.2, 0.06, S); }); } })[o]?.(); break;
      case 'count': T('square', 440, 440, t, 0.16, 0.2, S, { cut: 2600 }); T('sine', 220, 220, t, 0.2, 0.25, S); break;
      case 'countgo': T('square', 880, 880, t, 0.5, 0.2, S, { cut: 3600 }); T('sine', 440, 440, t, 0.5, 0.25, S); H(t, 0.4, 0.3, S, 'highpass', 5000, 1500); break;
      case 'supwin': [76, 81, 85, 88].forEach((m, i) => T('square', N(m), N(m), t + i * 0.07, 0.2, 0.12, S, { cut: 3800 })); break;
      case 'supout': [69, 64, 61].forEach((m, i) => T('triangle', N(m), N(m), t + i * 0.12, 0.2, 0.18, S)); break;
      case 'aid': T('sawtooth', 220, 330, t, 0.16, 0.13, S, { cut: 1400 }); T('sawtooth', 220, 440, t + 0.2, 0.26, 0.15, S, { cut: 1700 }); break;
      case 'buy': [83, 88, 95].forEach((m, i) => T('square', N(m), N(m), t + i * 0.06, 0.16, 0.13, S, { cut: 4200 })); H(t, 0.05, 0.2, S, 'highpass', 6000, 4000); break;
      case 'nope': for (const d of [0, 0.12]) T('square', 150, 130, t + d, 0.08, 0.14, S, { cut: 900 }); break;
      case 'reborn': H(t, 1, 0.7, S, 'bandpass', 500, 2600, 1); [57, 64, 69, 76, 81].forEach((m, i) => T('sawtooth', N(m), N(m), t + i * 0.09, 0.5, 0.14, S, { cut: 2600 })); break;
      case 'unform': T('triangle', 1300, 420, t, 0.35, 0.2, S); H(t, 0.3, 0.25, S, 'highpass', 5200, 1800); break;
      case 'roar': H(t, 1, 0.8, S, 'bandpass', 900, 200, 0.9); T('sawtooth', 210, 60, t, 0.9, 0.45, S, { cut: 2400, cut1: 300, q: 6 }); break;
      case 'tink': T('square', 2600 * r, 2100, t, 0.03, 0.03, S); break;
      case 'web': T('triangle', 1500, 500, t, 0.09, 0.12, S); break;
      case 'quake': H(t, 0.3, 0.6, S, 'lowpass', 500, 60); T('sine', 80, 28, t, 0.3, 0.6, S); break;
      case 'ram': H(t, 0.25, 0.6, S, 'lowpass', 2400, 120); T('square', 240, 60, t, 0.22, 0.25, S, { cut: 1200 }); break;
      case 'charge': T('sawtooth', 220, 880, t, 0.38, 0.05, S, { cut: 1800, a: 0.2 }); break;
      case 'dash': H(t, 0.45, 0.3, S, 'bandpass', 600, 3200, 2); break;
      case 'hurt': H(t, 0.5, 0.8, S, 'lowpass', 5000, 120); T('sawtooth', 320, 50, t, 0.5, 0.4, S, { cut: 1800, cut1: 200 }); this.dip(0.7); break;
      case 'struck': H(t, 0.2, 0.4, S, 'lowpass', 3200, 300); T('square', 520, 160, t, 0.16, 0.12, S, { cut: 2400 }); break;
      case 'phaseHit': T('sine', 900, 180, t, 0.4, 0.35, S); H(t, 0.25, 0.3, S, 'highpass', 3000, 900); break;
      case 'phaseUp': T('sine', 500, 1000, t, 0.25, 0.16, S); break;
      case 'ready': [69, 76, 81, 88].forEach((m, i) => T('square', N(m), N(m), t + i * 0.07, 0.16, 0.1, S, { cut: 3800 })); break;
      case 'coin': T('square', 988, 988, t, 0.08, 0.16, S); T('square', 1319, 1319, t + 0.08, 0.5, 0.16, S); break;
      case 'implode': H(t, 0.7, 0.9, S, 'lowpass', 900, 50); T('sine', 90, 24, t, 0.9, 0.8, S); break;
      case 'ulti': H(t, 1.5, 0.8, S, 'bandpass', 300, 3800, 0.8); T('sawtooth', 70 * (o || 1), 260 * (o || 1), t, 1.1, 0.5, S, { cut: 500, cut1: 3200, q: 9 }); T('sawtooth', 71.5 * (o || 1), 254 * (o || 1), t, 1.1, 0.4, S, { cut: 400, cut1: 2600, q: 9 }); T('sine', 120, 32, t, 0.8, 0.8, S); this.dip(0.5); break;
      case 'catch': T('triangle', N(76 + Math.min(12, (o || 1) * 2)), N(81 + Math.min(12, (o || 1) * 2)), t, 0.14, 0.24, S); T('sine', N(88), N(93), t + 0.05, 0.1, 0.1, S); break;
      case 'home': T('square', N(72 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][(o || 0) % 11]), N(72 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][(o || 0) % 11]), t, 0.14, 0.13, S, { cut: 3600 }); break;
      case 'grab': for (const d of [0, 0.11]) T('square', 880, 620, t + d, 0.08, 0.13, S, { cut: 2400 }); break;
      case 'drop': T('triangle', 900, 420, t, 0.18, 0.16, S); break;
      case 'lost': [67, 63, 58].forEach((m, i) => T('sawtooth', N(m), N(m - 0.6), t + i * 0.12, 0.22, 0.2, S, { cut: 1300 })); break;
      case 'breach': T('sine', 130, 40, t, 0.24, 0.42, S); H(t, 0.18, 0.3, S, 'bandpass', 900, 260, 1.4); break;
      case 'fall': T('sawtooth', 320, 36, t, 1.5, 0.4, S, { cut: 1500, cut1: 100, q: 6 }); H(t, 1.1, 0.4, S, 'lowpass', 900, 70); this.dip(0.8); break;
      case 'won': [72, 76, 79, 84, 88].forEach((m, i) => T('square', N(m), N(m), t + i * 0.09, 0.3, 0.12, S, { cut: 3800 })); break;
      case 'talk': T('square', ({ viko: 520, genzo: 190, hana: 640, kuroda: 105, ryu: 880 }[o] || 400) * r, ({ viko: 500, genzo: 180, hana: 660, kuroda: 98, ryu: 1100 }[o] || 400) * r, t, 0.035, 0.05, S, { cut: 1500 }); break;
      case 'hatch': for (let i = 0; i < 5; i++) H(t + i * i * 0.05, 0.05, 0.3, S, 'bandpass', 2600, 1200, 3); [76, 81, 85, 88, 93].forEach((m, i) => T('triangle', N(m), N(m), t + 1.3 + i * 0.1, 0.6, 0.16, S)); break;
      case 'heal': [72, 76, 79].forEach((m, i) => T('triangle', N(m), N(m), t + i * 0.06, 0.25, 0.2, S)); break;
      case 'clear': [69, 72, 76, 81].forEach((m, i) => T('square', N(m), N(m), t + i * 0.09, 0.3, 0.09, S, { cut: 2600 })); break;
      case 'warn': for (const k of [0, 0.55, 1.1, 1.65]) { T('square', 392, 392, t + k, 0.24, 0.16, S, { cut: 1400 }); T('square', 277, 277, t + k + 0.25, 0.24, 0.16, S, { cut: 1400 }); } break;
      case 'phase0': case 'phase': case 'bossDead': for (let k = 0; k < (n === 'bossDead' ? 9 : 3); k++) { H(t + k * 0.17, 0.5, 0.6, S, 'lowpass', 1800, 70); T('sine', 130, 30, t + k * 0.17, 0.4, 0.5, S); } break;
      case 'card': [76, 83].forEach((m, i) => T('square', N(m), N(m), t + i * 0.06, 0.15, 0.1, S, { cut: 3000 })); break;
      case 'tap': T('square', 660, 880, t, 0.05, 0.07, S, { cut: 2500 }); break;
      case 'over': [64, 60, 57, 52].forEach((m, i) => T('sawtooth', N(m), N(m), t + 0.2 + i * 0.24, 0.6, 0.16, S, { cut: 1400, cut1: 300 })); break;
      case 'win': [69, 73, 76, 81, 85, 88].forEach((m, i) => T('square', N(m), N(m), t + i * 0.12, 0.7, 0.1, S, { cut: 3400 })); break;
    }
  }
  // ---------- voices: every boss and every duel has its own throat ----------
  voice(k, a) {
    const c = this.ctx; if (!c || this.quiet || c.state !== 'running') return; const t = c.currentTime, id = k + a; if (t - (this.last[id] || -1) < ({ gun: 0.06, clack: 0.3, rush: 0.12, whirl: 0.3 }[a] || 0.12)) return; this.last[id] = t;
    const S = this.sfx, r = 1 + (Math.random() - 0.5) * 0.1, T = (...q) => this.tone(...q), H = (...q) => this.hiss(...q);
    const croak = (at, f, l, v) => { for (let i = 0; i < l; i++) T('sawtooth', f * (1 + i * 0.012), f * 0.72, at + i * 0.034, 0.03, v, S, { cut: 760, cut1: 320, q: 8 }); };      // a rattle of short pulses
    const growl = (at, f, d, v) => { for (const q of [1, 1.013, 1.5]) T('sawtooth', f * q, f * q * 0.6, at, d, v, S, { a: 0.05, cut: 900, cut1: 200, q: 6 }); H(at, d, v * 0.7, S, 'bandpass', 500, 160, 1.2); };
    const glass = (at, n, v) => n.forEach((m, i) => { T('sine', N(m), N(m), at + i * 0.05, 0.5, v, S); T('sine', N(m) * 2.76, N(m) * 2.76, at + i * 0.05, 0.22, v * 0.4, S); });
    const metal = (at, v) => { for (const f of [410, 623, 911, 1370]) T('square', f * r, f * r * 0.98, at, 0.16, v, S, { cut: 3200, cut1: 600 }); H(at, 0.07, v * 3, S, 'highpass', 4200, 2500); };
    switch (id) {
      // Kaeru, the toad
      case 'toadin': croak(t, 92, 14, 0.42); croak(t + 0.72, 74, 18, 0.5); this.dip(0.5); break;
      case 'toadup': T('sine', 120, 520, t, 0.24, 0.42, S); T('triangle', 90, 340, t, 0.2, 0.25, S); croak(t, 130, 4, 0.25); break;
      case 'toadland': T('sine', 96, 26, t, 0.5, 0.95, S); H(t, 0.32, 0.75, S, 'lowpass', 620, 60); H(t + 0.03, 0.28, 0.36, S, 'bandpass', 1500, 380, 1.6); for (let i = 0; i < 4; i++) T('sine', 420 + i * 130, 900 + i * 160, t + 0.12 + i * 0.05, 0.05, 0.12, S); this.dip(0.25); break;
      case 'toadcharge': croak(t, 108 * r, 7, 0.36); break;
      case 'toaddead': croak(t, 100, 20, 0.5); T('sawtooth', 190, 40, t + 0.3, 0.9, 0.4, S, { cut: 900, cut1: 160, q: 7 }); break;
      // Kagami, the twins
      case 'twinin': glass(t, [84, 88, 91, 96], 0.16); glass(t + 0.4, [96, 91, 88, 84], 0.16); break;
      case 'twincharge': glass(t, [88 + Math.floor(Math.random() * 3) * 3, 95], 0.1); break;
      case 'twinrage': H(t, 0.5, 0.5, S, 'highpass', 5200, 1800); glass(t, [97, 93, 90, 85, 79], 0.2); T('sawtooth', 1500, 240, t, 0.7, 0.22, S, { cut: 4200, cut1: 500, q: 8 }); this.dip(0.4); break;
      case 'twindead': H(t, 0.4, 0.5, S, 'highpass', 6000, 2400); for (let i = 0; i < 7; i++) T('sine', 3600 - i * 330, 2500 - i * 260, t + i * 0.045, 0.16, 0.11, S); break;
      // Karakasa, the umbrella
      case 'kasain': for (let i = 0; i < 5; i++) metal(t + i * i * 0.022, 0.07 + i * 0.012); H(t + 0.5, 0.35, 0.42, S, 'highpass', 1500, 5400); break;
      case 'kasawhirl': H(t, 0.32, 0.15, S, 'bandpass', 700, 1700, 3); break;
      case 'kasadive': T('sawtooth', 1700, 210, t, 0.5, 0.26, S, { cut: 3800, cut1: 500, q: 7 }); H(t, 0.5, 0.32, S, 'bandpass', 3600, 600, 1.4); break;
      case 'kasacharge': metal(t, 0.06); T('triangle', 660, 990, t, 0.2, 0.16, S); break;
      case 'kasadead': for (let i = 0; i < 6; i++) metal(t + i * 0.09, 0.09 - i * 0.01); H(t, 0.7, 0.4, S, 'bandpass', 2600, 300, 1); break;
      // the station: a great cold machine
      case 'bossin': T('sawtooth', 40, 88, t, 1.7, 0.42, S, { a: 0.5, cut: 200, cut1: 1100, q: 9 }); T('sawtooth', 40.7, 89, t, 1.7, 0.36, S, { a: 0.5, cut: 200, cut1: 900, q: 9 }); metal(t + 1.55, 0.12); T('sine', 70, 34, t + 1.55, 0.6, 0.7, S); break;
      case 'bosscharge': T('square', 150, 460, t, 0.34, 0.1, S, { cut: 700, cut1: 2300, q: 8, a: 0.05 }); H(t, 0.3, 0.12, S, 'bandpass', 400, 2200, 3); break;
      case 'bossphase': for (const f of [311, 233]) for (let i = 0; i < 3; i++) T('square', f, f, t + 0.35 + i * 0.4 + (f === 233 ? 0.2 : 0), 0.18, 0.13, S, { cut: 1500 }); metal(t, 0.14); break;
      case 'bossdead': T('sawtooth', 240, 22, t + 0.4, 2.2, 0.5, S, { cut: 1600, cut1: 90, q: 6 }); break;
      // Dokubana, the queen: breath, sap and teeth
      case 'queenin': growl(t, 78, 1.3, 0.26); H(t + 0.2, 1.1, 0.34, S, 'bandpass', 900, 2600, 2); this.dip(0.6); break;
      case 'queencharge': H(t, 0.36, 0.3, S, 'bandpass', 700, 2300, 3.5); T('sine', 240, 170, t, 0.3, 0.2, S); break;
      case 'queenphase': growl(t, 118, 1, 0.32); T('sawtooth', 780, 190, t, 0.8, 0.22, S, { cut: 2600, cut1: 500, q: 9 }); break;
      case 'queendead': growl(t, 130, 1.9, 0.34); T('sine', 520, 60, t + 0.3, 1.6, 0.32, S); break;
      case 'snapperbite': H(t, 0.09, 0.5, S, 'highpass', 2600, 1200); T('square', 190, 70, t, 0.1, 0.32, S, { cut: 1400 }); T('square', 230, 90, t + 0.07, 0.07, 0.24, S, { cut: 1600 }); break;
      // Tetsuja, the express
      case 'expressin': for (const f of [208, 247, 311, 370]) T('sawtooth', f, f * 0.985, t, 1.25, 0.1, S, { cut: 1700, a: 0.05 }); for (let i = 0; i < 6; i++) H(t + 0.5 + i * 0.16, 0.09, 0.3, S, 'lowpass', 900, 200); this.dip(0.5); break;
      case 'expressclack': for (const d of [0, 0.09]) { H(t + d, 0.035, 0.16, S, 'bandpass', 1900, 1100, 2); T('sine', 105, 60, t + d, 0.05, 0.2, S); } break;
      case 'expressrush': H(t, 0.17, 0.5, S, 'lowpass', 700, 130); T('sine', 74, 44, t, 0.14, 0.55, S); break;
      case 'expresscharge': H(t, 0.4, 0.26, S, 'highpass', 3000, 6200); T('sawtooth', 130, 260, t, 0.32, 0.14, S, { cut: 800, cut1: 1700, q: 6 }); break;
      case 'expressphase': T('sawtooth', 2700, 1500, t, 0.8, 0.11, S, { cut: 5200, q: 10 }); T('sawtooth', 2760, 1470, t, 0.8, 0.09, S, { cut: 5200, q: 10 }); metal(t, 0.15); metal(t + 0.22, 0.11); break;
      case 'expressdead': T('sawtooth', 2400, 300, t, 1.8, 0.12, S, { cut: 4600, cut1: 400, q: 9 }); for (let i = 0; i < 9; i++) metal(t + 0.3 + i * 0.17, 0.1 - i * 0.008); break;
      case 'affutgun': H(t, 0.07, 0.3, S, 'bandpass', 1300, 380, 1); T('square', 260, 90, t, 0.07, 0.16, S, { cut: 1500 }); break;
    }
  }
  dip(s) { const g = this.duck.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(0.25, t); g.linearRampToValueAtTime(1, t + s); }
}
