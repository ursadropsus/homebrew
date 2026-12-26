// PIANO (devices/pianos.js decides who plays what): recordings of whole pianos (devices/recordings, made by tools/piano-recordings.py) and what a recording of
// single notes leaves out: the pedal, which holds every note and lets the other strings ring along, keys and pedal you can hear, a lid and a room.
//
// In: { tape, rate, L, R, layers, takes } a piano, once per context · { kind } which one plays from now on
//   { set: { lid, noise, room } } · { on: { id, hz, at, v } } v = how hard, 0..1; up = louder without being harder · { off: { id, at } } · { foot: { down, at } } · 'hush' · 'stop'
// Out: stereo. 30 times a second { keys: [[hz, loud, seconds since it was struck, held]...], pedal }
import { Hall, Two } from './space.js';
const TAPES = new Map(), ok = (v, d) => (Number.isFinite(v) ? v : d), unit = v => Math.max(0, Math.min(1, v)), fade = s => Math.exp(-1 / (s * sampleRate)), MOST = 44, BED = 30, NEVER = Infinity;
const NOTE = 0, DRY = 1, KEYUP = 2, DOWN = 3, UP = 4;
const calm = v => { const a = v < 0 ? -v : v; return a < 0.7 ? v : Math.sign(v) * (0.7 + 0.3 * Math.tanh((a - 0.7) / 0.3)); };      // never past 1
const QUICK = fade(0.012), AGAIN = fade(0.06);

class Voice {
  constructor(tape, take, hz, g, start, tilt = 0) {
    Object.assign(this, { x: tape.L, y: tape.R, from: take.start, long: take.long, ratio: (hz ? hz / take.hz : 1) * tape.rate / sampleRate, g: g * take.gain / 32767, hz, start, tilt });
    this.pos = 0; this.env = 1; this.damp = 1; this.stop = NEVER; this.top = 1; this.lx = this.ly = 0;
  }
  // tilt: harder or softer within one recorded layer is also a little brighter or duller
  run(L, R, n, at) {
    let top = 0; const { x, y, from, long, ratio, tilt } = this, soft = 1 - Math.exp(-Math.PI * 2 * 1500 / sampleRate); let i = Math.max(0, this.start - at);
    for (; i < n; i++) {
      const k = Math.floor(this.pos), f = this.pos - k; if (k + 2 >= long) { this.over = true; break; }
      const a = from + k, w = k ? x[a - 1] : 0, v = x[a], u = x[a + 1], z = x[a + 2]; const l0 = v + 0.5 * f * (u - w + f * (2 * w - 5 * v + 4 * u - z + f * (3 * (v - u) + z - w)));
      const w2 = k ? y[a - 1] : 0, v2 = y[a], u2 = y[a + 1], z2 = y[a + 2]; let l = l0, r = v2 + 0.5 * f * (u2 - w2 + f * (2 * w2 - 5 * v2 + 4 * u2 - z2 + f * (3 * (v2 - u2) + z2 - w2)));
      if (tilt) { this.lx += soft * (l - this.lx); this.ly += soft * (r - this.ly); l += tilt * (l - this.lx); r += tilt * (r - this.ly); }
      if (at + i >= this.stop) this.env *= this.damp; const g = this.env * this.g; L[i] += l *= g; R[i] += r *= g; this.pos += ratio; const m = l < 0 ? -l : l, q = r < 0 ? -r : r; if (m > top) top = m; if (q > top) top = q;
    }
    if (at + n > this.start) this.top = Math.max(top, this.top * 0.97); if (this.env < 1e-4 || (this.top < 2e-6 && at > this.start + 4800)) this.over = true;
  }
  end(f, damp) { if (this.stop > f) { this.stop = Math.max(f, this.start); this.damp = damp; } else this.damp = Math.min(this.damp, damp); }
}

class Pianos extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} }) {
    super(); this.set = { lid: 0.7, noise: 0.35, room: 0.25, ...o.set }; this.K = { ...this.set }; this.kind = o.kind ?? 'upright'; this.voices = []; this.keys = new Map(); this.queue = []; this.pedal = false; this.lift = 0; this.at = 0; this.tick = 0; this.turn = new Map(); this.alive = true;
    this.hall = new Hall(1.6); this.hall.set(1.6, 4200); this.box = [new Two('band', 330, 0.8), new Two('band', 330, 0.8)]; this.shut = [0, 0]; this.l = new Float32Array(128); this.r = new Float32Array(128);
    // the strings nobody plays, over two and a half octaves: fed by what sounds while the pedal is down, never feeding back into it
    this.bed = Array.from({ length: BED }, (_, i) => { const hz = 65.4 * 2 ** (i / 12), long = sampleRate / hz; return { d: new Float64Array(Math.floor(long)), w: 0, low: 0, g: 10 ** (-3 / (5 * hz)), p: 0.25 + 0.5 * ((i * 7) % BED) / BED }; }); this.rings = 0;
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') { this.alive = false; return; } if (m === 'hush') { this.queue = []; this.pedal = false; for (const v of this.voices) v.end(this.at, fade(0.05)); this.keys.clear(); return; }
      if (m.tape) TAPES.set(m.tape, open(m)); if (m.kind) this.kind = m.kind; if (m.set) for (const k in m.set) this.set[k] = unit(ok(m.set[k], this.set[k]));
      for (const [what, x] of [['on', m.on], ['off', m.off], ['foot', m.foot]]) if (x) { const e = { ...x, what, f: Math.max(this.at, Math.round(ok(x.at, 0) * sampleRate)) }; let i = this.queue.length; while (i && this.queue[i - 1].f > e.f) i--; this.queue.splice(i, 0, e); }
    };
  }
  near(list, midi) { return list.reduce((a, b) => (Math.abs(b.midi - midi) < Math.abs(a.midi - midi) - 1e-6 ? b : a)); }
  // one of the takes nearest to a note, another one each time where there are several
  pick(tape, what, layer, midi) {
    const list = tape.takes[what]?.[layer]; if (!list?.length) return null; const best = this.near(list, midi), all = list.filter(t => t.midi === best.midi); if (all.length < 2) return best;
    const key = `${what} ${Math.round(midi)}`, i = this.turn.get(key) ?? 0; this.turn.set(key, i + 1); return all[i % all.length];
  }
  damping(midi) { return fade(midi < 48 ? 0.055 + (48 - midi) * 0.001 : Math.max(0.026, 0.055 - (midi - 48) * 0.0009)); }
  strike({ id, hz, v, f, up = 1 }) {
    const tape = TAPES.get(this.kind); if (!tape || !(hz > 20 && hz < 6000)) return; v = unit(ok(v, 0.6)); const midi = 69 + 12 * Math.log2(hz / 440), old = this.keys.get(id); if (old) this.up({ id, f });
    for (const q of this.voices) if (q.hz && Math.abs(q.midi - midi) < 0.3) q.end(f, AGAIN);      // the same strings again
    const n = tape.layers, layer = Math.min(n - 1, Math.floor(v * n)), take = this.pick(tape, tape.takes[DRY] && !this.pedal ? DRY : NOTE, layer, midi) ?? this.pick(tape, NOTE, layer, midi); if (!take) return;
    const g = 0.6 * unit(ok(up, 1) / 4) * 4 * 10 ** ((-36 * (0.8 - v) - 0.13 * (midi - 60)) / 20), voice = new Voice(tape, take, hz, g, f, (v * n - layer - 0.5) * 0.7 * (3 / n)); Object.assign(voice, { midi, held: true, tape, g0: g, calm: up > 1 ? 0.07 : 1 }); this.voices.push(voice); this.keys.set(id, voice);
    const alive = this.voices.filter(q => q.hz && q.stop === NEVER); if (alive.length > MOST) alive.filter(q => q !== voice).reduce((a, b) => (b.top * (b.held ? 4 : 1) < a.top * (a.held ? 4 : 1) ? b : a)).end(f, QUICK);
  }
  up({ id, f }) { const v = this.keys.get(id); if (!v) return; this.keys.delete(id); v.held = false; if (!this.pedal) this.fall(v, f); }
  // the damper comes down on a string (the highest ones have none), and the key comes back up
  fall(v, f) { if (v.stop < NEVER) return; if (v.midi < 89.5) v.end(f, this.damping(v.midi)); this.knock(v.tape, KEYUP, v.midi, 0.36 * Math.min(1, v.g0) ** 0.5 * v.calm, f); }
  knock(tape, what, midi, g, f) { const n = this.set.noise; if (n < 0.01) return; const t = this.pick(tape, what, 0, midi); if (t) this.voices.push(new Voice(tape, t, 0, g * n ** 1.3 * 0.6, f)); }
  foot({ down, f, calm = 1 }) {      // calm: a pianist's foot in a quiet piece is hardly heard
    if (!!down === this.pedal) return; this.pedal = !!down; const tape = TAPES.get(this.kind); if (tape) this.knock(tape, down ? DOWN : UP, 0, 0.3 * unit(ok(calm, 1)), f);
    if (!down) for (const v of this.voices) if (v.hz && !v.held && v.stop === NEVER) this.fall(v, f);
  }
  process(_, [out]) {
    const [L, R = L] = out, n = L.length, { K, set, l, r, bed } = this; this.at = Math.max(this.at, currentFrame); const at = this.at; for (const k in K) K[k] += (set[k] - K[k]) * 0.06;
    while (this.queue.length && this.queue[0].f < at + n) { const e = this.queue.shift(); this[e.what === 'on' ? 'strike' : e.what === 'off' ? 'up' : 'foot'](e); }
    l.fill(0); r.fill(0); for (const v of this.voices) if (v.start < at + n) v.run(l, r, n, at); this.voices = this.voices.filter(v => !v.over);
    // the lid: at 0.7 the sound is as recorded; shut, the top stays inside and the case speaks more
    const lid = K.lid - 0.7, high = lid > 0 ? 1 + lid * 1.2 : 10 ** (lid * 17 / 20 / 0.7), box = lid < 0 ? -lid * 0.55 : -lid * 0.35, cut = 1 - Math.exp(-Math.PI * 2 * 1700 / sampleRate), wet = K.room ** 1.5 * 2;
    const along = this.pedal && !TAPES.get(this.kind)?.takes[DRY] ? 0.0055 : 0, still = this.pedal ? 1 : 0.985; let most = 0;      // a grand recorded with its pedal down has its other strings in the recording
    for (let i = 0; i < n; i++) {
      let a = l[i], b = r[i];
      if (along || this.rings > 1e-6) {
        const x = (a + b) * 0.5 * along; let p = 0, q = 0;
        for (let j = 0; j < BED; j++) { const s = bed[j], y = s.d[s.w]; s.low += 0.55 * (y - s.low); let v = s.low * s.g * still + x; if (!(v < 4 && v > -4)) v = s.low = 0; s.d[s.w] = v; if (++s.w >= s.d.length) s.w = 0; p += y * (1 - s.p); q += y * s.p; }
        a += p; b += q; const m = Math.abs(p) + Math.abs(q); if (m > most) most = m;
      }
      this.shut[0] += cut * (a - this.shut[0]); this.shut[1] += cut * (b - this.shut[1]); a = this.shut[0] + (a - this.shut[0]) * high + this.box[0].run(a) * box; b = this.shut[1] + (b - this.shut[1]) * high + this.box[1].run(b) * box;
      this.hall.run(a * 0.5, b * 0.5); L[i] = calm(a + this.hall.l * wet); if (R !== L) R[i] = calm(b + this.hall.r * wet);
    }
    this.rings = Math.max(most, this.rings * 0.98); if (!this.hall.ok || !Number.isFinite(this.shut[0] + this.shut[1])) { this.hall.clear(); this.shut = [0, 0]; for (const b of this.box) b.x1 = b.x2 = b.y1 = b.y2 = 0; } this.at += n;
    if (++this.tick >= sampleRate / 128 / 30) { this.tick = 0; this.port.postMessage({ keys: this.voices.filter(v => v.hz && v.start <= this.at).map(v => [v.hz, v.top, (this.at - v.start) / sampleRate, v.held ? 1 : 0]), pedal: this.pedal }); }
    return this.alive;
  }
}
function open({ rate, L, R, layers, takes }) {
  const out = []; for (const [what, midi, layer, hz, start, long, gain] of takes) ((out[what] ??= [])[layer] ??= []).push({ midi, hz, start: Math.round(start * rate), long: Math.floor(long * rate), gain }); return { rate, L, R, layers, takes: out };
}
registerProcessor('hb-pianos', Pianos);
