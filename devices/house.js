// HOUSE DRUMS: a drum machine for house and dance music that you steer rather than program. Its sound is twelve drum circuits made
// live in 'hb-house' (kit/worklets/house.js). What it plays is worked out step by step from rules, never from a stored pattern:
//   STYLE    deep house, disco, tech house, garage, breakbeat: which drums go where, and how much they shuffle
//   ENERGY   brings the layers in one after another (kick and hats first, percussion and ride last)
//   SECTION  INTRO, GROOVE or BREAK, from the next bar; BUILD (a key, not a setting) rolls up to the next four-bar line and drops there
//   VARIETY  ghost notes, small fills at the end of a phrase, percussion that moves every eight bars
//   FEEL     the drums apart in time (clap a little late, hats a little early, the off-beats shuffled) and never quite the same loudness
// Everything that chance decides is a hash of the bar and the step, so a rack plays the same groove again when it is loaded.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

// the drums, in the order the worklet knows them. New ones go at the END
export const VOICES = ['kick', 'clap', 'snare', 'rim', 'closed hat', 'open hat', 'ride', 'crash', 'shaker', 'low conga', 'high conga', 'cowbell'];
const V = Object.fromEntries(VOICES.map((n, i) => [n, i]));
const LOUD = { X: 1.15, x: 0.85, g: 0.4 };
// a lane: [drum, the ENERGY it comes in at, 16 steps (X accent, x hit, g ghost), { vary: moves every 8 bars, alt: another pattern for some phrases }]
const lane = (v, at, p, o = {}) => ({ v: V[v], at, p, ...o });
// the styles. swing = how far the off-beat 16ths of hats and percussion lean late, at full FEEL. New ones go at the END
export const STYLES = {
  'deep house': { swing: 0.25, fills: [0, 2, 3], lanes: [
    lane('kick', 0, 'X...X...X...X...'), lane('open hat', 0.12, '..x...x...x...x.'), lane('clap', 0.3, '....x.......x...'),
    lane('closed hat', 0.42, '.g.g.g.g.g.g.g.g'), lane('shaker', 0.55, 'ggxgggxgggxgggxg'), lane('rim', 0.68, '...x.....x....x.', { vary: true }),
    lane('low conga', 0.78, '......x....x..x.', { vary: true }), lane('high conga', 0.86, '...x.x.....x....', { vary: true }), lane('ride', 0.93, 'x...x...x...x...')] },
  disco: { swing: 0.1, fills: [0, 1, 2], lanes: [
    lane('kick', 0, 'X...X...X...X...'), lane('open hat', 0.08, '..X...X...X...X.'), lane('snare', 0.22, '....x.......x...'),
    lane('closed hat', 0.35, 'xg.gxg.gxg.gxg.g'), lane('clap', 0.45, '....x.......x...'), lane('high conga', 0.58, '..x..x....x..x..', { vary: true }),
    lane('low conga', 0.66, 'x......x..x.....', { vary: true }), lane('shaker', 0.74, 'gggggggggggggggg'), lane('cowbell', 0.86, '.....x.x.....x..', { vary: true })] },
  'tech house': { swing: 0.15, fills: [2, 3, 1], lanes: [
    lane('kick', 0, 'X...X...X...X...'), lane('closed hat', 0.1, 'gg.ggg.ggg.ggg.g'), lane('clap', 0.2, '....x.......x...'),
    lane('open hat', 0.3, '..x...x...x...x.'), lane('rim', 0.45, '...x..x...x..x..', { vary: true }), lane('shaker', 0.58, '.g.x.g.x.g.x.g.x'),
    lane('low conga', 0.7, '......x.......x.', { vary: true }), lane('high conga', 0.8, '...x.......x..x.', { vary: true }), lane('cowbell', 0.9, '..........x.....', { vary: true }),
    lane('ride', 0.96, 'x...x...x...x...')] },
  garage: { swing: 0.55, fills: [0, 2], lanes: [
    lane('kick', 0, 'X.........x.....', { alt: 'X......x..x.....' }), lane('snare', 0.08, '....x.......x...'), lane('closed hat', 0.15, 'x.xgx.x.x.xgx.x.'),
    lane('clap', 0.3, '....x.......x...'), lane('open hat', 0.45, '......x.......x.'), lane('rim', 0.55, '...x..x..x....x.', { vary: true }),
    lane('shaker', 0.68, 'gggggggggggggggg'), lane('high conga', 0.8, '.......x.....x..', { vary: true }), lane('ride', 0.94, 'x...x...x...x...')] },
  breakbeat: { swing: 0.2, fills: [0, 1], lanes: [
    lane('kick', 0, 'X.....x...x.....', { alt: 'X......x..x...x.' }), lane('snare', 0, '....X.......X...'), lane('closed hat', 0.12, 'x.x.x.x.x.x.x.x.'),
    lane('open hat', 0.35, '..............x.'), lane('snare', 0.4, '.......g.g....g.'), lane('clap', 0.62, '....x.......x...'),
    lane('rim', 0.7, '..x.......x.....', { vary: true }), lane('low conga', 0.8, '...........x..x.', { vary: true }), lane('high conga', 0.86, '.......x.x......', { vary: true }),
    lane('ride', 0.93, 'x.x.x.x.x.x.x.x.')] },
};
export const SECTIONS = ['intro', 'groove', 'break'];
// how many ms each drum sits behind (or, below 0, ahead of) the beat at full FEEL, and which of them shuffle
const LATE = [0, 7, 5, 3, -3, -2, -2, 0, 2, 4, 2, 0];
const SWINGS = new Set([V.rim, V['closed hat'], V['open hat'], V.ride, V.shaker, V['low conga'], V['high conga'], V.cowbell]);
const INTRO = new Set([V.kick, V['closed hat'], V['open hat'], V.shaker, V.rim, V.ride]);
const BUILDS = new Set([V['closed hat'], V['open hat'], V.shaker, V.ride]);
const STRUCK = ['kick', 'snare', 'snare', 'snare', 'hat', 'hat', 'hat', 'hat', 'hat'];

// chance that is the same every time for the same bar and step
const hash = (...xs) => { let h = 2166136261; for (const x of xs) { h = Math.imul(h ^ (x | 0), 16777619); h ^= h >>> 15; } h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

export class House extends Device {
  static type = 'house';
  static family = 'instrument';
  static params() {
    return [
      { id: 'on', label: 'on', options: ['off', 'on'], default: 1 },
      { id: 'style', label: 'style', options: Object.keys(STYLES), default: 0 },
      { id: 'energy', label: 'energy', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'section', label: 'section', options: SECTIONS, default: 1 },
      { id: 'variety', label: 'variety', min: 0, max: 1, default: 0.35, fmt: fmt.pct },
      { id: 'feel', label: 'feel', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'pump', label: 'pump', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'tune', label: 'tuning', min: -12, max: 12, step: 1, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v, mod: false },
      { id: 'drive', label: 'drive', min: 0, max: 1, default: 0.3, fmt: fmt.pct },
      { id: 'tail', label: 'length', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-house', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0);
    this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.played = [];                  // what sounded when, for the floor: { t, v, loud }
    this.sec = p.section.option;       // the section playing now; the knob's is the one asked for
    this.building = null;              // { from, to } in bars while a BUILD rolls
    this.lastS = null;
    this.unsubs.push(host.onKey(() => this.apply()));
    this.watch();
  }
  // the kick in the key (on its fifth when the root is too low for a kick), the congas on the root and its fifth
  knobs() {
    const { p } = this, home = this.host.home(), r = 2 ** (p.tune.value / 12);
    let kick = home / 4; if (kick < 43) kick *= 1.5;
    const conga = home < 160 ? home * 1.5 : home;
    return { kick: kick * r, conga: conga * r, tone: p.tone.value, drive: p.drive.value, tail: p.tail.value };
  }
  apply() {
    this.node.port.postMessage({ set: this.knobs() });
    this.to(this.lvl.gain, this.p.level.value ** 2 * 2, 0.05);      // measured: about as loud as DRUMS at their defaults
  }
  style() { return STYLES[this.p.style.option] ?? STYLES['deep house']; }
  sectionAt(bar) { return this.building && bar >= this.building.from && bar < this.building.to ? 'build' : this.sec; }

  // BUILD: from the next bar up to the next four-bar line at least two bars away, then the drop. Pressed again: called off
  build() {
    if (this.lastS == null) return false;
    if (this.building) { this.building = null; this.sweep({ hp: 20, over: 0.15 }); return false; }
    const from = Math.floor(this.lastS / 16) + 1;
    this.building = { from, to: Math.ceil((from + 2) / 4) * 4 };
    return true;
  }
  sweep(s, at = this.ac.currentTime) { this.node.port.postMessage({ sweep: { at, over: 0, ...s } }); }

  // what sounds on step i of a bar: [{ v, loud, off (s) }]
  hitsAt(bar, i, sec, dur) {
    const { p } = this, S = this.style(), si = this.p.style.base, variety = p.variety.value, feel = p.feel.value;
    const phrase = Math.floor(bar / 8), last = bar % 8 === 7 || (bar % 4 === 3 && hash(bar, 77, si) < variety * 0.45);
    let energy = p.energy.value;
    if (sec === 'intro') energy = Math.min(energy, 0.55);
    const out = [];
    const add = (v, loud) => out.push({ v, loud });
    // a fill: some bars end differently
    const fill = last && sec === 'groove' && hash(bar, 91, si) < (bar % 8 === 7 ? 0.3 + 0.6 * variety : 1) ? S.fills[Math.floor(hash(bar, 5, si) * S.fills.length)] : -1;
    const q = sec === 'build' ? ((bar - this.building.from) * 16 + i) / ((this.building.to - this.building.from) * 16) : 0;
    const gap = sec === 'build' && bar === this.building.to - 1 && i >= 12;          // the breath before the drop
    if (gap) return [];
    S.lanes.forEach((L, n) => {
      if (sec === 'intro' && !INTRO.has(L.v)) return;
      if (sec === 'break' && L.v === V.kick) return;
      if (sec === 'build' && !BUILDS.has(L.v) && L.v !== V.kick) return;
      if (sec === 'build' && L.v === V.kick && bar === this.building.to - 1) return;
      const here = Math.min(1, (energy - L.at) / 0.08 + 1);                          // comes in over a little of the fader
      if (here <= 0) return;
      let pat = L.alt && hash(phrase, n, 31, si) < variety * 0.8 ? L.alt : L.p;
      if (L.vary && variety > 0.25) { const r = [0, 2, 14, 3][Math.floor(hash(phrase, n, 17, si) * 4)]; pat = pat.slice(16 - r) + pat.slice(0, 16 - r); }      // moved along by a few steps
      const c = pat[i];
      if (fill === 3 && L.v === V.kick && i === 12) return;                          // the kick drops out for a beat
      if (fill >= 0 && fill !== 3 && i >= 12 && (L.v === V.clap || L.v === V.snare)) return;
      if (c === '.') {                                                               // ghost notes between
        if ([V['closed hat'], V.shaker, V.rim, V['high conga']].includes(L.v) && i % 2 && hash(bar, i, n, 3) < variety * 0.12 * here) add(L.v, 0.28);
        return;
      }
      if (here < 1 && hash(bar, i, n, 1) > here) return;
      if (L.v !== V.kick && c !== 'X' && hash(bar, i, n, 2) < variety * 0.07) return;    // now and then one left out
      let loud = LOUD[c] ?? 0.8;
      if (sec === 'break' && (L.v === V.clap || L.v === V.snare)) loud *= 0.6;
      if (sec === 'build' && L.v === V.kick) { if (i % 4) return; loud = 0.9; }
      add(L.v, loud);
    });
    if (fill === 0 && i >= 12) add(V.snare, [0.5, 0.65, 0.8, 1][i - 12]);
    if (fill === 1 && i >= 8) add(i % 2 ? V['low conga'] : V['high conga'], 0.55 + 0.05 * (i - 8));
    if (fill === 2 && [12, 14, 15].includes(i)) add(V.clap, i === 15 ? 1 : 0.75);
    if (fill === 3 && i === 14) add(V['open hat'], 1.15);
    if (sec === 'build') { const every = q < 0.34 ? 4 : q < 0.67 ? 2 : 1; if (i % every === 0) add(V.snare, 0.4 + 0.7 * q); }
    if (sec === 'groove' && i === 0 && bar % 8 === 0 && energy > 0.65 && hash(bar, 13, si) < 0.35 + 0.4 * variety) add(V.crash, 0.8);
    // where each one lands, and how loud: the drums apart in time, the off-beats shuffled, no two hits the same
    for (const h of out) {
      h.off = (LATE[h.v] / 1000 + (i % 2 && SWINGS.has(h.v) ? S.swing * dur * 0.34 : 0) + (hash(bar, i, h.v, 7) - 0.5) * 0.004) * feel;
      h.loud *= 1 + feel * 0.2 * (hash(bar, i, h.v, 8) - 0.5);
    }
    return out;
  }

  step(s, t, dur) {
    this.lastS = s;
    if (!this.p.on.value) return;
    const bar = Math.floor(s / 16), i = ((s % 16) + 16) % 16, { p } = this;
    if (i === 0) {
      const b = this.building;
      if (b && bar >= b.to) {                                                        // the drop
        this.building = null; this.sec = p.section.option;
        this.sweep({ hp: 20, lp: this.sec === 'break' ? 1500 : 20000, over: 0.01 }, t);
        this.hit(V.crash, t, 1.1);
      } else if (b && bar === b.from) this.sweep({ hp: 700, over: (b.to - b.from) * 16 * dur }, t);
      if (!this.building && this.sec !== p.section.option) {
        const was = this.sec; this.sec = p.section.option;
        if (this.sec === 'break') this.sweep({ lp: 1500, over: 16 * dur }, t);
        else if (was === 'break') this.sweep({ lp: 20000, over: 4 * dur }, t);
      }
    }
    for (const h of this.hitsAt(bar, i, this.sectionAt(bar), dur)) this.hit(h.v, Math.max(this.ac.currentTime + 0.003, t + h.off), h.loud, dur);
  }
  // one drum, now or at t. Kicks duck the other channels (PUMP); envelopes hear it
  hit(v, t = this.ac.currentTime + 0.005, loud = 1, dur = 15 / this.host.tempo.value) {
    this.node.port.postMessage({ hit: { v, at: t, loud } });
    if (STRUCK[v]) this.host.struck?.(STRUCK[v], t, this.id);
    if (v === V.kick && this.p.pump.value) this.host.duck?.(this.id, t, this.p.pump.value * Math.min(1, loud), dur);
    this.played.push({ t, v, loud });
    if (this.played.length > 96) this.played.shift();
  }
  allNotesOff() { this.node.port.postMessage('hush'); this.building = null; this.sweep({ hp: 20, lp: 20000, over: 0.05 }); }
}
