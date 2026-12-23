// SPACE BAND's six players and the emptiness around them (devices/space.js decides what they play). Everything is made live, nothing is a recording:
//   drums   a heartbeat, a dry machine or brushes and bongos (struck.js); a rumble that grows for LIFT-OFF
//   bass    0 a sine that swells, 1 a synth with a filter that snaps shut on every note, 2 a plucked string
//   chords  0 strings: three saws a note, a little apart, through a slow filter; 1 a vibraphone with its motor on
//   choir   saws through the three resonances of an open "ah"
//   bells   0 a glass bell, 1 a pip
//   lead    one voice that glides from note to note: a sine (ORBIT), a hollow synth (VOYAGE), a theremin (MOON LOUNGE), or the player's hand
// DRIFT lets every pitch and the filters wander. Then a tape echo and a hall that LIFT-OFF and WEIGHTLESS open further.
//
// In: { set } see S · { hits: [{ at, k, d | hz | notes, len, g, kind, pan, sweep }] } · { gate: [6] } · { hand: { hz, g } | null } · { float: 0 | 1 } · 'hush' · 'stop'
// Out 0..5: the players, 6: echo and hall. 30 times a second { t, lv: [6], hz (what the lead is on), lead (how loud) }
import { Hit } from './struck.js';
import { Tape } from './springs.js';
import { Hall, Two, lp } from './space.js';
const TAU = Math.PI * 2, N = 128, P = 6, NAMES = ['drums', 'bass', 'chords', 'choir', 'bells', 'lead'];
const S = { vol0: 0.7, vol1: 0.7, vol2: 0.7, vol3: 0.7, vol4: 0.7, vol5: 0.7, vibe: 0, open: 0.5, drift: 0.35, echo: 0.45, hall: 0.5, time: 0.54 };
const ok = (v, d) => (Number.isFinite(v) ? v : d), clamp = (v, a, b) => (v > a ? (v < b ? v : b) : a);
const MIX = [2.3, 2.3, 2.55, 3, 2.55, 2.3], WET = [0.12, 0.05, 0.55, 0.75, 0.9, 0.7], BACK = [0.03, 0.12, 0.05, 0, 0.55, 0.45];
// the balance of the three sketches the user liked, measured player by player: one row per vibe
const TRIM = [[0.32, 0.33, 0.376, 0.11, 0.25, 0.21], [0.6, 0.76, 0.4, 0.092, 0.5, 0.22], [0.93, 0.72, 0.37, 0.11, 0.35, 0.51]];
const HITS = {
  heart: { tones: [[44, 1, 7], [88, 0.12, 18]], drop: [34, 30], noise: [0.05, 60, 40, 300], drive: 1.2, gain: 0.6 },
  kick: { tones: [[50, 1, 9]], drop: [95, 34], noise: [0.12, 260, 80, 3000], drive: 1.4, gain: 0.6 },
  soft: { tones: [[54, 1, 14]], drop: [50, 40], gain: 0.38 },
  hat: { noise: [0.9, 65, 6500, 14000], gain: 0.27, pan: 0.2 }, tick: { tones: [[2600, 0.4, 90]], noise: [0.4, 120, 3000, 9000], gain: 0.2, pan: 0.3 },
  snare: { tones: [[185, 0.35, 28]], noise: [0.9, 21, 900, 6000], gain: 0.3, pan: -0.1 },
  shake: { noise: [0.9, 34, 3500, 9500], rise: 0.012, gain: 0.26, pan: -0.35 }, brush: { noise: [0.9, 13, 1500, 6500], rise: 0.05, gain: 0.2, pan: -0.15 },
  bongo: { tones: [[392, 0.9, 20], [640, 0.25, 34]], drop: [26, 40], noise: [0.2, 160, 600, 5000], gain: 0.26, pan: 0.5 }, conga: { tones: [[262, 0.95, 15], [430, 0.25, 26]], drop: [20, 35], noise: [0.2, 140, 500, 4000], gain: 0.3, pan: 0.6 },
  boom: { tones: [[38, 1, 2.4], [57, 0.3, 4]], drop: [70, 16], noise: [0.25, 5, 40, 500], drive: 1.3, gain: 0.75 }, crash: { tones: [[3120, 0.06, 2.5], [4710, 0.06, 3], [6480, 0.05, 3.4]], noise: [0.8, 2.6, 2200, 12000], gain: 0.26, pan: 0.15 },
};
const fades = (t, len, a, r) => (t < a ? t / a : 1) * (t > len ? Math.max(0, 1 - (t - len) / r) : 1);
// a saw without the harsh corner
const corner = (p, w) => (p < w ? ((p /= w), p + p - p * p - 1) : p > 1 - w ? ((p = (p - 1) / w), p * p + p + p + 1) : 0);

// strings and choir: each note is a saw of its own, all go through one filter a side. Pitches wander with DRIFT
class Pad {
  constructor(notes, h, vocal) { this.vocal = vocal; this.len = h.len; this.g = h.g / notes.length; this.a = Math.min(vocal ? 1.1 : 0.9, h.len * 0.4); this.r = vocal ? 1.5 : 1.4; this.t = 0; this.o = notes.flatMap((hz, k) => (vocal ? [[-9, 0.25], [9, 0.75]] : [[-7, 0.12], [0, 0.5], [8, 0.88]]).map(([c, pan]) => ({ w: hz * 2 ** (c / 1200) / sampleRate, ph: Math.random(), l: Math.sqrt(1 - pan), r: Math.sqrt(pan), v: (vocal ? 5.1 : 0.4) + 0.13 * k + 0.05 * c / 9, q: Math.random() * 6 })));
    this.f = [0, 1].map(() => (vocal ? [[600, 5, 1], [1040, 7, 0.55], [2650, 11, 0.22]].map(([hz, q, g]) => ({ f: new Two('band', hz, q), g })) : [new Two('low', 900, 0.6), new Two('low', 900, 0.8)])); this.k = 0; }
  run(l, r, from, box) {
    const { s } = box, dt = 1 / sampleRate, deep = this.vocal ? 0.0035 : 0.0012 + 0.005 * s.drift;
    if (this.k++ % 4 === 0 && !this.vocal) { const cut = 260 * 2 ** (4.6 * clamp(s.open + 0.17 * box.swell * (0.4 + s.drift) + box.lift * 0.25, 0, 1.1)); for (const side of this.f) for (const f of side) f.set(cut, 0.75); }
    for (const o of this.o) o.now = o.w * (1 + deep * Math.sin(TAU * o.v * this.t + o.q) + (this.vocal ? 0.004 * s.drift * box.swell : 0));
    for (let i = from; i < N; i++) {
      let a = 0, b = 0; for (const o of this.o) { o.ph += o.now; if (o.ph > 1) o.ph -= 1; const x = 2 * o.ph - 1 - corner(o.ph, o.now); a += x * o.l; b += x * o.r; }
      if (this.vocal) { let u = 0, v = 0; for (const q of this.f[0]) u += q.f.run(a) * q.g; for (const q of this.f[1]) v += q.f.run(b) * q.g; a = u * 1.5; b = v * 1.5; } else { a = this.f[0][1].run(this.f[0][0].run(a)); b = this.f[1][1].run(this.f[1][0].run(b)); }
      const e = this.g * fades(this.t, this.len, this.a, this.r); l[i] += a * e; r[i] += b * e; this.t += dt;
    }
    return this.t < this.len + this.r;
  }
}
class Mono { stereo(l, r, from, box) { const on = this.run(box.one, from, box), a = 1 - this.pan, b = 1 + this.pan; for (let i = from; i < N; i++) { l[i] += box.one[i] * a; r[i] += box.one[i] * b; } return on; } }
class Drum extends Mono { constructor(h) { super(); const d = HITS[h.d]; this.v = new Hit({ g: h.g }, d); this.pan = d.pan ?? 0; } run(out, from) { return this.v.run(out, from); } }
class Rumble extends Mono { constructor(h) { super(); this.len = h.len; this.t = 0; this.pan = 0; this.a = new Two('low', 90, 0.9); this.b = new Two('band', 300, 1.2); this.k = 0; }
  run(out, from) { for (let i = from; i < N; i++) { const t = this.t, u = Math.min(1, t / this.len); if (this.k++ % 32 === 0) { this.a.set(70 + 130 * u, 1); this.b.set(180 * 2 ** (4.6 * u), 1.6); } const n = Math.random() * 2 - 1; out[i] = (this.a.run(n) * 1.5 + this.b.run(n) * (0.1 + 0.75 * u * u)) * (0.12 + 0.5 * u * u) * fades(t, this.len, 0.4, 0.06); this.t += 1 / sampleRate; } return this.t < this.len + 0.06; } }
class Bass extends Mono {
  constructor(hz, h) { super(); this.kind = h.kind ?? 0; this.w = hz / sampleRate; this.len = h.len; this.g = h.g; this.sweep = ok(h.sweep, 0); this.t = 0; this.ph = 0; this.s = new Float64Array(4); this.pan = this.kind === 1 ? 0.18 * Math.sin(ok(h.step, 0)) : 0; this.off = this.kind === 0 ? 1 : this.kind === 1 ? 0.05 : 0.09; }
  run(out, from, box) {
    const { kind, w, s } = this, dt = 1 / sampleRate, base = (260 + 2700 * (0.5 - 0.5 * Math.cos(TAU * this.sweep)) ** 1.2) * 2 ** ((box.s.open - 0.5) * 3) * (1 + box.lift * 1.5);
    for (let i = from; i < N; i++) {
      const t = this.t; this.ph += w; if (this.ph > 1) this.ph -= 1; let x, a = TAU * this.ph;
      if (kind === 0) x = (Math.sin(a) + 0.25 * Math.sin(2 * a) + 0.08 * Math.sin(3 * a)) * 0.42 * fades(t, this.len, 0.35, 1);
      else if (kind === 1) { const cut = Math.min(9000, base * (0.35 + 0.75 * Math.exp(-t * 15)) + 60), g = 1 - Math.exp(-TAU * cut / sampleRate); x = 2 * this.ph - 1 - corner(this.ph, w); let y = Math.tanh(x * 0.9 - 2.3 * s[3]); for (let k = 0; k < 4; k++) { s[k] += g * (y - s[k]); y = s[k]; } x = y * 0.85 * fades(t, this.len, 0.003, 0.05); }
      else { x = 0; for (let k = 1; k < 7; k++) x += Math.sin(a * k) * Math.exp(-t * (1.9 + 1.5 * k)) / k; x = (x + (t < 0.01 ? (Math.random() - 0.5) * 0.3 * (1 - t / 0.01) : 0)) * 0.52 * fades(t, this.len, 0.005, 0.09); }
      out[i] = x * this.g; this.t += dt;
    }
    return this.t < this.len + this.off;
  }
}
class Bell extends Mono {
  constructor(hz, h, kind) { super(); this.kind = kind; this.w = hz / sampleRate; this.g = h.g; this.len = h.len; this.pan = clamp(ok(h.pan, 0), -0.9, 0.9); this.t = 0; this.ph = 0; }
  run(out, from) {
    const dt = 1 / sampleRate, { kind } = this; for (let i = from; i < N; i++) { const t = this.t; this.ph += this.w; const a = TAU * this.ph; let x;      // the phase runs on without wrapping: the overtones aren't whole multiples
      if (kind === 0) x = Math.sin(a + 1.2 * Math.exp(-t * 4) * Math.sin(a * 3)) * Math.exp(-t * 1.7) * 0.24; else if (kind === 1) x = Math.sin(a) * 0.17 * fades(t, 0.07, 0.004, 0.04); else x = (Math.sin(a) * Math.exp(-t * 1.9) + 0.25 * Math.sin(4 * a) * Math.exp(-t * 9)) * (1 + 0.35 * Math.sin(TAU * 5.2 * t)) * 0.21 * fades(t, Math.max(this.len, 0.5), 0.002, 0.3);
      out[i] = x * this.g * Math.min(1, t * 400); this.t += dt; }
    return kind === 0 ? this.t < 3.6 : kind === 1 ? this.t < 0.12 : this.t < Math.max(this.len, 0.5) + 0.3;
  }
}
// one voice for the whole life of the band
class Lead {
  constructor() { this.hz = this.goal = 440; this.g = 0; this.ph = 0; this.vib = 0; this.until = -1; this.loud = 0; this.held = 0; this.f = new Two('low', 2400, 1.1); this.hand = null; }
  note(h, t) { if (this.g < 0.02) this.hz = h.hz * 0.97; this.goal = h.hz; if (t > this.until + 0.12) this.held = 0; this.until = t + h.len; this.loud = h.g; }
  run(l, r, t0, box) {
    const { vibe, drift } = box.s, dt = 1 / sampleRate, hand = this.hand, glide = lp(hand ? 9 : [2.2, 9, 3][vibe] ?? 3), rise = lp(hand ? 8 : [1.1, 9, 3][vibe] ?? 3), fall = lp(hand ? 5 : [0.8, 4, 1.6][vibe] ?? 2), deep = ([0.006, 0.005, 0.013][vibe] ?? 0.006) * (0.6 + drift);
    for (let i = 0; i < N; i++) {
      const t = t0 + i * dt, on = hand ? hand.g : t < this.until ? this.loud : 0; this.g += (on > this.g ? rise : fall) * (on - this.g); if (this.g < 1e-4 && !on) { this.g = 0; continue; }
      this.held += dt; this.vib += 5.3 * dt; if (this.vib > 1) this.vib -= 1; this.hz *= 1 + glide * Math.log((hand ? hand.hz : this.goal) / this.hz); const sway = Math.sin(TAU * this.vib) * Math.min(1, this.held * 1.6), w = this.hz * (1 + deep * sway) / sampleRate; this.ph += w; if (this.ph > 1) this.ph -= 1; const a = TAU * this.ph; let x;
      if (vibe === 1) { const q = (this.ph + 0.5) % 1; x = this.f.run((2 * this.ph - 1 - corner(this.ph, w)) - (2 * q - 1 - corner(q, w))) * 0.26; } else if (vibe === 2) x = (Math.sin(a) + 0.3 * Math.sin(2 * a) + 0.12 * Math.sin(3 * a)) * (0.85 + 0.15 * sway) * 0.3; else x = (Math.sin(a) + 0.15 * Math.sin(2 * a)) * 0.33;
      x *= this.g; l[i] += x * 1.12; r[i] += x * 0.88;
    }
  }
}

registerProcessor('hb-space', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super(); this.s = { ...S, ...o.set }; this.at = 0; this.alive = true; this.due = []; this.v = []; this.next = 0; this.gate = Array(P).fill(1); this.open = Array(P).fill(1); this.vol = this.gate.map((_, g) => this.s['vol' + g] ** 2); this.lv = Array(P).fill(0);
    this.L = this.gate.map(() => new Float32Array(N)); this.R = this.gate.map(() => new Float32Array(N)); this.one = new Float32Array(N); this.lead = new Lead(); this.hall = new Hall(5); this.tape = new Tape(2); this.swell = 0; this.sw = Math.random(); this.lift = 0; this.wet = 0; this.back = 0; this.float = 0; this.up = 0;
    for (const m of o.first ?? []) this.take(m); this.port.onmessage = ({ data }) => this.take(data);
  }
  take(m) {
    if (m === 'stop') { this.alive = false; return; }
    if (m === 'hush') { this.due = []; for (const q of this.v) q.dying ??= 1; this.lead.until = -1; return; }
    if (m.set) for (const k in m.set) if (Number.isFinite(m.set[k])) this.s[k] = m.set[k];
    if (m.hits) { for (const h of m.hits) if (Number.isFinite(h.at) && NAMES.includes(h.k)) this.due.push(h); this.due.sort((a, b) => a.at - b.at); if (this.due.length > 800) this.due.length = 800; }
    if (m.gate) m.gate.forEach((v, g) => { this.open[g] = v ? 1 : 0; });
    if ('hand' in m) { const h = m.hand; if (h && h.hz > 30 && h.hz < 6000) { if (!this.lead.hand && this.lead.g < 0.02) this.lead.hz = h.hz; this.lead.hand = { hz: h.hz, g: clamp(ok(h.g, 0.8), 0, 1) }; } else { this.lead.hand = null; this.lead.until = -1; } }
    if ('float' in m) this.float = m.float ? 1 : 0;
  }
  start(h, t0, pos) {
    const g = NAMES.indexOf(h.k), q = { ...h, g: clamp(ok(h.g, 1), 0, 1.4), len: clamp(ok(h.len, 0.2), 0.03, 24) }, notes = (h.notes ?? [h.hz]).filter(x => x > 20 && x < 6000).slice(0, 6), add = (v, tag) => { this.v.push({ v, g, pos, tag }); if (this.v.length > 60) this.v.shift(); };
    if (g === 0) { if (h.d === 'rumble') add(new Rumble(q)); else if (Object.hasOwn(HITS, h.d)) add(new Drum(q)); return; } if (!notes.length) return;
    if (g === 1) { for (const o of this.v) if (o.g === 1 && o.v.len > o.v.t) o.v.len = o.v.t + pos / sampleRate; add(new Bass(notes[0], q)); }
    else if (g === 2) { if (h.kind === 1) notes.forEach((hz, k) => { const b = new Bell(hz, { ...q, pan: 0.4 - 0.2 * k }, 2); b.t = 0; this.v.push({ v: b, g, pos: Math.min(N - 1, pos), wait: k * 0.009 }); }); else add(new Pad(notes, q, false)); }
    else if (g === 3) add(new Pad(notes, q, true)); else if (g === 4) for (const hz of notes) add(new Bell(hz, q, h.kind === 1 ? 1 : 0)); else this.lead.note({ ...q, hz: notes[0] }, t0 + pos / sampleRate);
  }
  process(_, outs) {
    if (!this.alive) return false;
    this.at = Math.max(this.at, currentFrame); const t0 = this.at / sampleRate, dt = 1 / sampleRate; this.at += N;      // Chrome sometimes repeats currentFrame
    const { s, L, R } = this; for (let g = 0; g < P; g++) { L[g].fill(0); R[g].fill(0); }
    this.sw += N * dt / 17; if (this.sw > 1) this.sw -= 1; this.swell = Math.sin(TAU * this.sw); this.lift += 0.004 * ((this.v.some(q => q.v instanceof Rumble) ? 1 : 0) - this.lift);
    while (this.due.length && this.due[0].at < t0 + N * dt) { const h = this.due.shift(); if (t0 - h.at < 0.2) this.start(h, t0, clamp(Math.round((h.at - t0) * sampleRate), 0, N - 1)); }
    this.v = this.v.filter(q => {
      if (q.wait > 0) { q.wait -= N * dt; return true; } const from = q.pos; q.pos = 0; if (q.dying !== undefined) { q.dying -= N * dt / 0.03; if (q.dying <= 0) return false; q.v.g *= Math.max(0, q.dying); if (q.v.v) q.v.v.g *= Math.max(0, q.dying); }
      return q.v instanceof Pad ? q.v.run(L[q.g], R[q.g], from, this) : q.v.stereo(L[q.g], R[q.g], from, this);
    });
    this.lead.run(L[5], R[5], t0, this);
    const quick = lp(20), out = outs.map(o => [o[0], o[1] ?? o[0]]), room = out[P], hall = clamp(s.hall, 0, 1), wet = hall ** 1.2 * 1.45 * (1 + 0.6 * this.up), back = clamp(s.echo, 0, 1); this.up += 0.008 * (Math.max(this.float, this.lift) - this.up); this.hall.set((1.5 + 8 * hall) * (1 + this.up), 3200 + 2600 * s.open); this.tape.set(clamp(s.time, 0.05, 1.8), 0.15 + 0.42 * back, 0.3);
    const trim = TRIM[s.vibe] ?? TRIM[0]; for (let i = 0; i < N; i++) {
      let hl = 0, hr = 0, el = 0, er = 0; this.wet += quick * (wet - this.wet); this.back += quick * (back - this.back);
      for (let g = 0; g < P; g++) { this.gate[g] += quick * 3 * (this.open[g] - this.gate[g]); this.vol[g] += quick * (s['vol' + g] ** 2 * trim[g] - this.vol[g]); const k = this.gate[g] * this.vol[g] * MIX[g], a = L[g][i] * k, b = R[g][i] * k; if (out[g]) { out[g][0][i] = a; out[g][1][i] = b; } hl += a * WET[g]; hr += b * WET[g]; el += a * BACK[g]; er += b * BACK[g]; const m = Math.abs(a) + Math.abs(b); if (m > this.lv[g]) this.lv[g] = m; }
      this.tape.run(el * this.back * 1.3, er * this.back * 1.3); this.hall.run((hl + this.tape.l * 0.35) * this.wet, (hr + this.tape.r * 0.35) * this.wet); if (room) { room[0][i] = this.tape.l + this.hall.l; room[1][i] = this.tape.r + this.hall.r; }
    }
    if (!Number.isFinite(this.hall.l + this.hall.r + this.tape.l + this.tape.r + this.lead.g + this.lead.hz)) { this.hall.clear(); this.tape.clear(); this.v = []; this.lead = new Lead(); this.vol.fill(0); this.gate.fill(0); this.wet = this.back = 0; for (const o of outs) for (const c of o) c.fill(0); }
    if (t0 >= this.next) { this.next = t0 + 1 / 30; this.port.postMessage({ t: t0, lv: this.lv, hz: this.lead.hz, lead: this.lead.g }); this.lv = Array(P).fill(0); }
    return true;
  }
});
