// RIPPLES: an echo you can see. Sound drops into a tray of water, its ring runs out, and every stone it reaches plays it: far is late
// and soft, left and right are where you hear it. Stones pass rings on to each other. Hits from MARBLES or PINBALL start their ring where
// they landed, everything else starts at the buoy. Needs the 'hb-ripples' worklet.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { GRID } from './marbles.js';

export const WATER = { w: 522, h: 284, stone: 15 };          // px
export const STONES = 8;
export const DROPS = { off: 0, 'every beat': 4, 'every 2 beats': 8, 'every bar': 16, 'every 2 bars': 32, 'every 3 steps': 3, 'every 6 steps': 6 };      // in 16th notes; grows at the END
// what a drop sounds like. tones: [times the note, how loud, how long (s)], noise: [times the note, narrow, how loud, how long];
// bend: how far from its note it starts (semitones), slide: how long it takes to get there (s). New ones go at the END
export const DROP_SOUNDS = {
  water: { tones: [[2, 1, 0.055]], bend: -20.28, slide: 0.014, hold: 0.016 },
  bubble: { tones: [[2, 1, 0.07]], bend: -12, slide: 0.07, rise: 0.012, hold: 0.06 },
  bell: { tones: [[2, 0.62, 0.5], [5.52, 0.26, 0.28], [10.8, 0.12, 0.13], [1, 0.16, 0.6]], rise: 0.002 },
  glass: { tones: [[4, 0.5, 0.3], [9.3, 0.22, 0.16], [4.03, 0.28, 0.36], [16.2, 0.1, 0.06]], rise: 0.0015 },
  wood: { tones: [[2, 1, 0.045], [7.8, 0.3, 0.014]], noise: [[6, 1.5, 0.5, 0.005]], rise: 0.0015 },
  pluck: { tones: [[2, 0.6, 0.2], [4, 0.34, 0.13], [6, 0.22, 0.08], [8, 0.14, 0.05], [10, 0.09, 0.035]], rise: 0.0015 },
  soft: { tones: [[1, 0.5, 0.35], [2, 0.42, 0.3], [2.01, 0.3, 0.32], [3, 0.1, 0.2]], rise: 0.06, hold: 0.08 },
  tick: { tones: [[8, 0.35, 0.007]], noise: [[14, 1.2, 1.6, 0.009]], rise: 0.0008 },
};
const MOST = 16;              // drops that can ring at once
const hiss = ac => { const b = ac.createBuffer(1, ac.sampleRate >> 1, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; return b; };
const START = [[.24, .3], [.7, .22], [.84, .7], [.36, .8]], STILL = { mod: false };
const semis = v => (v > 0 ? '+' : '') + v + ' st';
const FAR = Math.hypot(WATER.w, WATER.h);

export class Ripples extends Device {
  static type = 'ripples';
  static family = 'effect';
  static params() {
    return [
      { id: 'on', label: 'echoes', options: ['off', 'on'], default: 1 },
      { id: 'time', label: 'ring time', min: 0.15, max: 5, curve: 'log', default: 1.4, fmt: fmt.sec },
      { id: 'beat', label: 'on the beat', min: 0, max: 1, default: 1, fmt: v => (v < 0.01 ? 'free' : v > 0.99 ? 'on the beat' : fmt.pct(v)) },
      { id: 'grid', label: 'steps', options: Object.keys(GRID), mod: true, default: 0 },
      { id: 'back', label: 'ring on', min: 0, max: 0.92, default: 0.4, fmt: fmt.pct },
      { id: 'fade', label: 'fade', min: 0, max: 1, default: 0.45, fmt: fmt.pct },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.65, fmt: fmt.pct },
      { id: 'width', label: 'left / right', min: 0, max: 1, default: 0.8, fmt: fmt.pct },
      { id: 'mix', label: 'amount', min: 0, max: 1, default: 0.55, fmt: fmt.pct },
      { id: 'follow', label: 'follow hits', options: ['off', 'on'], default: 1 },
      { id: 'drops', label: 'drops', options: Object.keys(DROPS), default: 0 },
      { id: 'drop', label: 'drop level', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'sound', label: 'sound', options: Object.keys(DROP_SOUNDS), mod: true, default: 0 },
      { id: 'pitch', label: 'pitch', min: -24, max: 24, step: 1, mod: true, bipolar: true, default: 0, fmt: semis },
      { id: 'range', label: 'range', min: 1, max: 20, step: 1, mod: true, default: 12, fmt: v => (v === 1 ? 'one note' : v + ' notes') },
      { id: 'bend', label: 'bend', min: -24, max: 24, bipolar: true, default: 0, fmt: v => semis(Math.round(v)) },
      { id: 'length', label: 'length', min: 0.25, max: 8, curve: 'log', default: 1, fmt: fmt.pct },
      { id: 'bright', label: 'tone', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'x', label: 'buoy across', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'y', label: 'buoy down', min: 0, max: 1, default: 0.55, fmt: fmt.pct },
      ...Array.from({ length: STONES }, (_, i) => { const n = i + 1, [x = 0.5, y = 0.5] = START[i] ?? []; return [
        { id: `k${n}`, label: `stone ${n}`, options: ['none', 'stone'], default: +!!START[i], ...STILL },
        { id: `x${n}`, label: `stone ${n} across`, min: 0, max: 1, default: x, fmt: fmt.pct },
        { id: `y${n}`, label: `stone ${n} down`, min: 0, max: 1, default: y, fmt: fmt.pct },
      ]; }).flat(),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const inp = this.gain(1), out = this.gain(1);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-ripples', { outputChannelCount: [2] }));
    this.send_ = this.gain(p.on.value); this.wet = this.gain(0);
    inp.connect(out); inp.connect(this.send_).connect(this.node).connect(this.wet).connect(out);
    this.into = inp;
    this.meter = this.ac.createAnalyser(); this.meter.fftSize = 512; this.wet.connect(this.meter);
    this.ins.in = { kind: 'audio', node: inp };
    this.outs.out = { kind: 'audio', node: out };
    this.places = [];              // where rings started lately: [{ t, x, y }]
    this.rings = [];               // rings on the water: [{ t, x, y, level, reach: [[stone, s, loud]] }]
    this.node.port.onmessage = ({ data }) => this.ring(data);
    const moved = () => { if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; if (!this.gone) this.lay(); }); } };
    for (const [id, q] of Object.entries(p)) if (/^[kxy]\d*$/.test(id) || ['time', 'beat', 'grid', 'fade'].includes(id)) this.unsubs.push(q.on(moved));
    this.unsubs.push(host.tempo.on(moved));
    this.lay();
    this.watch([p.back, p.tone, p.width, p.mix, p.on]);
  }
  apply() {
    const { p } = this;
    for (const k of ['back', 'tone', 'width']) this.to(this.node.parameters.get(k), p[k].value, 0.03);
    this.to(this.wet.gain, p.mix.value * 1.5, 0.04);
    this.to(this.send_.gain, p.on.value, 0.01);
  }
  stones() { const { p } = this; return Array.from({ length: STONES }, (_, i) => (p[`k${i + 1}`].value ? [p[`x${i + 1}`].value * WATER.w, p[`y${i + 1}`].value * WATER.h] : null)); }
  buoy() { return [this.p.x.value * WATER.w, this.p.y.value * WATER.h]; }
  // how long a ring takes over so many px; pulled to the beat, but never to nothing
  secs(far) {
    const { p } = this, raw = Math.max(0.02, far / WATER.w * p.time.value), unit = GRID[p.grid.option] * 15 / this.host.tempo.value, k = p.beat.value;
    return Math.min(6, raw + (Math.max(1, Math.round(raw / unit)) * unit - raw) * k);
  }
  loud(far) { return 1 - this.p.fade.value * Math.min(1, far / FAR) ** 0.7; }
  ways([x, y]) { return this.stones().map(s => (s ? Math.hypot(s[0] - x, s[1] - y) : null)); }
  // stones pass rings on round a circle: to the next one, and a little to the one before. One alone gets its own back from the edge
  circle(s) {
    const there = s.map((q, i) => (q ? i : -1)).filter(i => i >= 0), mx = there.reduce((a, i) => a + s[i][0], 0) / there.length, my = there.reduce((a, i) => a + s[i][1], 0) / there.length;
    there.sort((a, b) => Math.atan2(s[a][1] - my, s[a][0] - mx) - Math.atan2(s[b][1] - my, s[b][0] - mx) || a - b);
    const to = Array(STONES * 2).fill(0), d2 = Array(STONES * 2).fill(1), { w, h } = WATER;
    there.forEach((i, k) => [1, -1].forEach((way, r) => {
      const j = there[(k + way + there.length) % there.length], [x, y] = s[i];
      to[i + r * STONES] = j; d2[i + r * STONES] = this.secs(i === j ? 2 * Math.max(8, Math.min(x, w - x, y, h - y)) : Math.max(6, Math.hypot(s[j][0] - x, s[j][1] - y)));
    }));
    return (this.round = { to, d2 });
  }
  // from time `at` on, rings start here
  from(at, place) {
    const far = this.ways(place);
    this.node.port.postMessage({ at, d: far.map(f => (f == null ? 1 : this.secs(f))), g: far.map(f => (f == null ? 0 : this.loud(f))) });
    this.places.push({ t: at, x: place[0], y: place[1] }); this.places.sort((a, b) => a.t - b.t);
    if (this.places.length > 40) this.places.shift();
  }
  lay() {
    const s = this.stones(), { w } = WATER;
    this.node.port.postMessage({ on: s.map(q => +!!q), pan: s.map(q => (q ? q[0] / w * 2 - 1 : 0)),
      ...this.circle(s) });
    this.from(this.ac.currentTime, this.hitAt > this.ac.currentTime - 6 && this.p.follow.value ? this.hitPlace : this.buoy());
  }
  // a MARBLES or PINBALL that is heard through this one hit something: x, y 0..1 of its own board
  landed(x, y, t) {
    if (!this.p.follow.value) return;
    this.hitAt = t; this.hitPlace = [x * WATER.w, y * WATER.h];
    this.from(t - 0.002, this.hitPlace);
  }
  // a sound has come in: a ring for the picture, with when it reaches which stone
  ring({ t, level, steady }) {
    const at = this.places.findLast(q => q.t <= t + 0.004) ?? { x: this.buoy()[0], y: this.buoy()[1] };
    if (!this.p.on.value) return;
    const far = this.ways([at.x, at.y]), loud = steady ? level * 0.45 : 0.25 + 0.75 * level;
    this.rings.push({ t, x: at.x, y: at.y, level: loud, sounds: this.passes(far, loud), reach: far.map((f, i) => [i, f == null ? null : this.secs(f), f]).filter(q => q[1] != null).sort((a, b) => a[2] - b[2]) });
    if (this.rings.length > 14) this.rings.shift();
  }
  // which stones sound after it and when: the ring itself, then what they pass on to each other: [[stone, s, loud]]
  passes(far, level) {
    const out = [], { to, d2 } = this.round, back = this.p.back.value;
    far.forEach((f, i) => { if (f == null) return; let s = this.secs(f), v = level * this.loud(f), k = i; for (let n = 0; n < 12 && v > 0.05; n++) { out.push([k, s, v]); s += d2[k]; k = to[k]; v *= back * 0.85; } });
    return out.sort((a, b) => a[1] - b[1]).slice(0, 40);
  }
  // something falls in: one of DROP_SOUNDS, on a note of the scale (left low, right high)
  plop(x, y, t = this.ac.currentTime + 0.01, v = 1) {
    this.from(t - 0.002, [x, y]);
    this.hitAt = t; this.hitPlace = [x, y]; this.fell = t;
    const { p } = this, range = p.range.value, hz = this.host.noteOf(this, Math.min(range - 1, Math.floor(x / WATER.w * range))) * 2 ** (p.pitch.value / 12);
    this.drip(DROP_SOUNDS[p.sound.option], hz, t, p.drop.value ** 1.5 * 0.5 * v);
  }
  drip(q, hz, t, peak) {
    const { p, ac } = this, more = (p.bright.value - 0.5) * 2, long = p.length.value, rise = (q.rise ?? 0.004) * 2 ** (Math.max(0, -more) * 4), from = 2 ** (((q.bend ?? 0) + p.bend.value) / 12), slide = q.slide ?? 0.03;
    const out = this.gain(1), dark = more < -0.02 ? this.biquad('lowpass', Math.min(18000, hz * q.tones[0][0] * 2 ** (5 + more * 4)), -3) : null;
    if (dark) out.connect(dark).connect(this.into); else out.connect(this.into);
    const me = { out, nodes: [] }, ringing = (this.ringing ??= []);
    let last = null, end = 0;
    const voice = (node, v, len, into = node) => {
      const g = this.gain(0), l = len * long, hold = (q.hold ?? 0) * long, stop = t + rise + hold + l * 7 + 0.05;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * peak, t + rise); g.gain.setTargetAtTime(0, t + rise + hold, l);
      into.connect(g).connect(out); node.start(t); node.stop(stop); me.nodes.push(node);
      if (stop > end) { end = stop; last = node; }
    };
    // TONE: to the right the overtones come up and a short bright edge is added, to the left they go and it starts softer
    const edge = more > 0 ? [[3.01, 0.3 * more, 0.02], [5.03, 0.22 * more, 0.012]] : [];
    const tones = [...q.tones.map(([ratio, v, len]) => [ratio, v * 2 ** (ratio > q.tones[0][0] ? more * Math.min(2, Math.log2(ratio / q.tones[0][0])) : 0), len]), ...edge], sum = l => l.reduce((a, b) => a + b[1], 0);
    // brighter, not louder; and many at once don't pile up
    out.gain.value = Math.min(1, sum(q.tones) / sum(tones)) * Math.min(1, Math.sqrt(4 / (ringing.length + 1)));
    for (const [ratio, v, len] of tones) {
      const f = hz * ratio; if (f > 16000) continue;
      const o = ac.createOscillator();
      o.frequency.setValueAtTime(Math.min(16000, f * from), t); if (from !== 1) o.frequency.setTargetAtTime(f, t + rise, slide);
      voice(o, v, len);
    }
    for (const [ratio, quality, v, len] of q.noise ?? []) {
      const s = ac.createBufferSource(); s.buffer = this.hiss ??= hiss(ac); s.loop = true;
      voice(s, v * 2 ** (more * 0.5), len, s.connect(this.biquad('bandpass', Math.min(16000, hz * ratio), quality)));
    }
    last.onended = () => { out.disconnect(); dark?.disconnect(); const i = ringing.indexOf(me); if (i >= 0) ringing.splice(i, 1); };
    ringing.push(me);
    if (ringing.length > MOST) { const old = ringing.shift(); old.out.gain.setTargetAtTime(0, t, 0.03); old.nodes.forEach(n => n.stop(t + 0.25)); }
  }
  step(s, t) { const every = DROPS[this.p.drops.option]; if (every && s % every === 0) this.plop(...this.buoy(), t); }
  // no hits for a while: rings start at the buoy again
  tick(now) { if (this.hitAt && now > this.hitAt + 6) { this.hitAt = null; this.from(now, this.buoy()); } }
  dispose() { this.gone = true; super.dispose(); this.wet.disconnect(); }
}
