// INDUSTRIAL BAND: seven layers of machinery and dirt that pile up as PRESSURE rises, and an eighth for whatever is plugged into IN. Its sound is 'hb-industrial' (kit/worklets/industrial.js).
// What it plays is worked out from rules, with chance as a hash of the bar, so a rack plays the same again:
//   STYLES    which layer comes in at which pressure (`need` = [from, until]), what each of them plays, and the worn piano's notes. Written on 16 places to a bar
//   RIFFS     where the root goes, bar by bar, over four bars (in half-tones)
//   BUILDS    pressure climbs by itself over so many bars, up to where the knob is; from eight bars on the last one is a cut
// A cut = only piano, drone and your own sound are left; whatever comes after it comes in all together.
// 'wall' and 'decay' are slow: from 112 and 130 BPM on, a place takes two steps of the rack.
// Each layer is a part with a socket of its own (`industrial1:guitars`); without a cable there they all go through OUT.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { hash, talking } from './dub.js';

export const PLAYERS = { drums: { label: 'drums' }, bass: { label: 'bass' }, guitars: { label: 'guitars' }, machine: { label: 'machine' }, scream: { label: 'scream' }, piano: { label: 'piano' }, drone: { label: 'drone' }, yours: { label: 'yours' } };
const NAMES = Object.keys(PLAYERS), KEPT = ['piano', 'drone', 'yours'];
// lists grow at the END (params store the index)
export const STYLES = {
  machine: { fast: 170, need: { machine: [0, 1], piano: [0, 0.28], drums: [0.13, 1], bass: [0.3, 1], drone: [0.44, 1], guitars: [0.56, 1], scream: [0.8, 1] }, piano: [[2, 24], [5, 25], [8, 19], [12, 15], [18, 24], [21, 25], [24, 22], [28, 13]] },
  wall: { fast: 112, need: { drone: [0, 1], piano: [0, 0.46], machine: [0.12, 1], drums: [0.3, 1], bass: [0.4, 1], guitars: [0.5, 1], scream: [0.82, 1] }, piano: [[0, 12], [3, 19], [6, 24], [10, 25], [16, 12], [19, 19], [22, 22], [26, 20]] },
  decay: { fast: 130, need: { piano: [0, 1], machine: [0.09, 1], drone: [0.2, 1], drums: [0.32, 1], bass: [0.45, 1], scream: [0.62, 1], guitars: [0.74, 1] }, piano: [[0, 12], [4, 19], [7, 24], [11, 25], [16, 15], [20, 22], [23, 21], [27, 19]] },
};
export const RIFFS = { 'half step': [0, 0, -2, 1], 'one note': [0, 0, 0, 0], sinking: [0, -1, -2, -4], tritone: [0, 6, 3, 1] };
export const BUILDS = { 'by hand': 0, '4 bars': 4, '8 bars': 8, '16 bars': 16, '32 bars': 32 };
const LOUD = { X: 1, x: 0.7, o: 0.4 }, WIGGLE = [0, 0, 12, 0, 0, 1, 0, 12, 0, 0, 12, 0, 3, 3, 1, 1];
const pct = (id, label, d) => ({ id, label, min: 0, max: 1, default: d, fmt: fmt.pct });

export class IndustrialBand extends Device {
  static type = 'industrial';
  static family = 'instrument';
  static parts = PLAYERS;
  static partParams(p, k) { return { on: p[k], level: p[k + 'Vol'] }; }
  static params() {
    const on = (id, label) => ({ id, label, options: ['off', 'on'], default: 1 });
    return [
      on('on', 'plays'), ...NAMES.map(k => on(k, PLAYERS[k].label)), ...NAMES.map(k => pct(k + 'Vol', PLAYERS[k].label, 0.7)),
      { id: 'style', label: 'style', options: Object.keys(STYLES), default: 0 }, { id: 'riff', label: 'riff', options: Object.keys(RIFFS), default: 0 }, { id: 'build', label: 'builds over', options: Object.keys(BUILDS), default: 3 },
      { id: 'pressure', label: 'pressure', min: 0, max: 1, default: 0.9, fmt: v => (v < 0.02 ? 'cold' : v > 0.98 ? 'about to burst' : fmt.pct(v)) }, pct('dirt', 'dirt', 0.5), pct('rust', 'rust', 0.35), pct('busy', 'busy', 0.4), pct('pump', 'pump', 0.5), pct('room', 'room', 0.4),
      { id: 'space', label: 'makes room', min: 0, max: 1, default: 0.6, fmt: v => (v ? fmt.pct(v) : 'never') }, pct('level', 'level', 0.7),
      { id: 'from', label: 'in', min: 0, max: 24, step: 1, mod: false, default: 0, fmt: v => (v ? 'channel ' + v : 'nothing') },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-industrial', { numberOfInputs: 1, numberOfOutputs: 8, outputChannelCount: Array(8).fill(2), processorOptions: { set: this.knobs(), first: [{ gate: this.gates() }] } }));
    this.lvl = this.gain(0); this.outs.out = { kind: 'audio', node: this.lvl }; this.desk = this.gain(0.25); const soft = this.ac.createWaveShaper(); soft.curve = GLUE; this.desk.connect(soft).connect(this.lvl);
    this.parts = Object.fromEntries(NAMES.map((k, i) => { const out = this.gain(1), home = this.gain(1); this.node.connect(out, i); out.connect(home).connect(this.desk); return [k, { outs: { out: { kind: 'audio', node: out } }, home, p: IndustrialBand.partParams(p, k) }]; }));
    this.ear = this.ac.createDelay(0.05); this.ear.delayTime.value = 0.003; this.ear.connect(this.node);      // a moment of delay, in case cables ever go in a circle
    this.seen = null; this.held = false; this.shut = false; this.burstAt = -1; this.origin = 0; this.node.port.onmessage = ({ data }) => { this.seen = data; };
    for (const k of NAMES) this.unsubs.push(p[k].on(() => this.say({ gate: this.gates() }))); this.unsubs.push(p.build.on(() => { this.origin = this.next; }));
    this.watch();
  }
  gates() { return NAMES.map(k => this.p[k].value); }
  knobs() { const { p } = this, get = k => p[k].value; return { ...Object.fromEntries(NAMES.map((k, i) => ['vol' + i, get(k + 'Vol')])), dirt: get('dirt'), rust: get('rust'), pump: get('pump'), room: get('room') }; }
  say(m) { this.node.port.postMessage(m); }
  apply() {
    if (!this.lvl) return; this.to(this.lvl.gain, this.p.level.value ** 2 * 1.75, 0.04);
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; this.say({ set: this.knobs() }); }); }
  }
  split(out) { for (const k of NAMES) this.to(this.parts[k].home.gain, out.has(k) ? 0 : 1, 0.015); }
  // whatever is plugged into IN, straight from its module: a muted channel is still heard here
  tick() {
    const { host, p } = this, [source] = this.opts.hears ?? [], from = source ?? (p.from.value ? `ch${p.from.value}` : null), loop = from && (from === this.id || host.upstream?.(from).includes(this.id));
    const node = (!from || loop ? null : source ? host.inst.get(source)?.dev?.outs.out?.node : host.listen(p.from.value)) ?? null; if (node === this.tap) return; this.untap(); this.tap = node; node?.connect(this.ear);
  }
  untap() { if (this.tap) { try { this.tap.disconnect(this.ear); } catch {} } this.tap = null; }

  // ---------- playing ----------
  get style() { return STYLES[this.p.style.option]; }
  static per(bpm, style) { return bpm >= STYLES[style].fast ? 2 : 1; }
  get root() { let hz = this.host.home(); while (hz >= 98) hz /= 2; while (hz < 49) hz *= 2; return hz; }
  hz(n) { return this.root * 2 ** (n / 12); }
  // the bar with place u in it: how high the pressure is there, and whether it is a cut
  now(u) {
    const bar = Math.floor(u / 16), top = this.p.pressure.value, n = BUILDS[this.p.build.option], at = n ? (((bar - this.origin) % n) + n) % n : 0;
    if (bar === this.burstAt) return { bar, at, pr: 1, cut: false, burst: true }; const cut = n >= 8 && at === n - 1; return { bar, at, cut, pr: n ? top * Math.min(1, 0.06 + 0.94 * at / Math.max(1, Math.ceil(n * 0.7) - 1)) : top };
  }
  has(k, pr) { const q = this.style.need[k]; return !q || (pr >= q[0] && pr <= q[1]); }
  // everything that starts at place u: [{ layer, k, g, len (places), n (half-tones above the root) }]. slam: the first beat after a cut
  at(u, cut, slam) {
    const { p } = this, S = p.style.option, { bar, pr, burst } = this.now(u), i = u % 16, two = u % 32, r = k => hash(u, k), busy = p.busy.value, out = [], root = RIFFS[p.riff.option][bar % 4], last = bar % 4 === 3, hot = Math.max(0, (pr - 0.4) / 0.6);
    const add = (layer, k, x = {}) => out.push({ layer, k, g: 1, ...x }), row = (layer, k, s, x = {}) => { const c = s[i]; if (c !== '.') add(layer, k, { g: LOUD[c] * (0.88 + 0.2 * r(3)), ...x }); };
    if (cut || this.has('piano', pr)) for (const [a, n] of this.style.piano) if (a === two && (cut || hash(bar, 40 + a) > 0.12)) add('piano', 'piano', { n, g: (cut ? 0.95 : 0.85) - 0.25 * hot }); if (i === 0 && (cut || this.has('drone', pr))) add('drone', 'drone', { n: 0, len: 17, g: 0.6 + 0.3 * pr });
    if (cut) return out;
    if (slam) { add('drums', 'kick', { g: 1.15 }); add('drums', 'clank', { hz: 430, g: 1 }); if (this.has('guitars', pr)) add('guitars', 'chord', { n: root, len: S === 'machine' ? 3.4 : 9 }); }
    if (burst && i === 0) add('scream', 'scream', { hz: this.hz(48 + 1), to: this.hz(55), len: 15 }); if (burst && i >= 8) add('drums', 'snare', { g: 0.45 + 0.07 * (i - 8) });
    const m = this.has('machine', pr), d = this.has('drums', pr), snare = d && pr > this.style.need.drums[0] + 0.08, b = this.has('bass', pr), gt = this.has('guitars', pr), fill = last && d && hash(bar, 7) < 0.25 + busy * 0.7;
    const open = 0.12 + 0.55 * pr ** 2, sc = this.has('scream', pr) && bar % 2 === 0 && i === 0;
    if (S === 'machine') {
      if (m) { row('machine', 'piston', 'X..x..X...x.X...', { hz: i % 8 ? 390 : 290 }); if (i === 14 && r(9) < 0.4 + busy) add('machine', 'steam', { len: 3, g: 0.5 }); }
      if (d) { row('drums', 'kick', bar % 4 === 1 ? 'X..X..X...X.X..x' : 'X..X..X...X.X...'); row('drums', 'hat', 'xoxoxoxoxoxoxoxo', { len: 0.05 }); if (snare) row('drums', 'snare', fill ? '....X.......X.XX' : '....X.......X...'); row('drums', 'clank', bar % 2 ? '..........x..x..' : '......x.........', { hz: i === 13 ? 830 : 610 }); if (busy > 0.5 && i % 2 && r(11) < (busy - 0.5) * 0.7) add('drums', 'clank', { hz: 1180, g: 0.35 }); }
      if (b) add('bass', 'bass', { n: root + WIGGLE[i], len: 0.72, g: i % 4 ? 0.7 : 0.95, open: open + (i % 3 ? 0 : 0.15) });
      if (gt && !slam) { const c = 'XxxX..XxxX..XXXX'[i]; if (c !== '.') add('guitars', 'chord', { n: root + (i > 13 ? 1 : i > 11 ? 3 : 0), g: c === 'X' ? 1 : 0.8, len: c === 'X' ? 1.4 : 0.6, mute: c === 'x' }); }
      if (sc) add('scream', 'scream', { hz: this.hz(43), to: this.hz(49), len: 30, g: 0.6 });
    }
    if (S === 'wall') {
      const far = bar % 4 === 3 ? 6 : root + 3; if (m) { row('machine', 'piston', 'X.......x.......', { hz: 230 }); if (i === 8 && bar % 2) add('machine', 'steam', { len: 8, g: 0.8 }); }
      if (d) { row('drums', 'kick', bar % 2 ? 'X.....X...x..X..' : 'X.....X..X......'); if (snare) row('drums', 'snare', fill ? '........X...X.XX' : '........X.......'); row('drums', 'hat', 'x...x...x...x...', { len: 0.18 }); if (pr > 0.72) row('drums', 'clank', pr > 0.88 ? 'x...x...x...x...' : 'x...........x...', { hz: 610 }); }
      if (i === 0 || i === 12) { const n = i ? far : root, len = i ? 3.8 : 9.6; if (gt && !(slam && !i)) add('guitars', 'chord', { n, len, fifth: i && bar % 4 === 3 ? 1.4142 : undefined }); if (b) add('bass', 'bass', { n, len, g: 0.9, open }); } if (i === 10 || i === 11) { if (gt) add('guitars', 'chord', { n: root, len: 0.7, mute: true }); if (b && i === 10) add('bass', 'bass', { n: root, len: 1.8, g: 0.9, open: open + 0.12 }); }
      if (busy > 0.45 && gt && i > 12 && bar % 2 && r(12) < busy) add('guitars', 'chord', { n: far, len: 0.6, mute: true }); if (sc) add('scream', 'scream', { hz: this.hz(48), to: this.hz(47), len: 30, g: 0.6 });
    }
    if (S === 'decay') {
      if (m) row('machine', 'piston', pr > 0.4 ? 'X.....x...X..x..' : 'X.....x.........', { hz: 210, g: 0.8 });
      if (d) { row('drums', 'kick', fill ? 'X.......x.X..X.X' : 'X.......x.X.....'); if (snare) row('drums', 'clank', bar % 2 ? '....x.......x.o.' : '....x.......x...', { hz: 420 }); row('drums', 'hat', pr > 0.55 ? 'oo.ooo.xoo.oo.oo' : '..o...o...o...o.', { len: 0.05 }); if (r(13) < busy * 0.16) add('drums', 'hat', { g: 0.5, len: 0.02 }); }
      const n = bar % 2 ? (i < 8 ? 3 : 1) : i < 12 ? root : root - 2; if (b && (bar % 2 ? i % 8 === 0 : i === 0 || i === 12)) add('bass', 'bass', { n, len: bar % 2 ? 7 : i ? 3 : 11, g: 0.85, open: open * 0.8, slide: true }); if (gt && i % 8 === 0 && !(slam && !i)) add('guitars', 'chord', { n: bar % 2 ? n : i ? root - 2 : root, len: 7.8 });
      if (sc) add('scream', 'scream', { hz: this.hz(36), to: this.hz(48), len: 30, g: 0.6 });
    }
    return out;
  }
  step(s, t, dur) { const per = IndustrialBand.per(15 / dur, this.p.style.option); this.per = per; if (s % per === 0) queueMicrotask(() => { if (!this.gone) this.play(s / per, t, dur * per); }); }
  // the chord it plays on step s of the rack, root first, in half-tones above the key ; only root and fifth, like its guitars (for a GLITCHER)
  says(s) { if (!this.p.on.value) return null; const n = RIFFS[this.p.riff.option][this.now(Math.floor(s / (this.per ?? 1))).bar % 4]; return [n, n + 7]; }
  play(u, t, dur) {
    const { p, host } = this; this.last = u; if (!p.on.value) { if (this.shut) this.close(false, 0); return; } if (this.held && this.letAt !== undefined && u >= this.letAt) { this.held = false; this.letAt = undefined; }
    const cut = this.held || this.now(u).cut, slam = this.shut && !cut; if (cut !== this.shut) this.close(cut, t); const room = p.space.value, talks = room ? talking(host, t, dur * 4) : 0, hits = [];
    for (const e of this.at(u, cut, slam)) {
      if (!p[e.layer].value) continue; if (talks === 2 && room > 0.05 && !['drums', 'bass'].includes(e.layer)) continue; if (talks) e.g *= 1 - room * (e.layer === 'drums' ? 0.25 : 0.55);
      const { layer, n, ...q } = e; if (n !== undefined) q.hz = this.hz(n); if (q.k !== 'hat' || q.len === undefined) q.len = (q.len ?? 1) * dur; q.at = t + (layer === 'piano' ? 0.012 * hash(u, 60) : 0); hits.push(q); if (layer === 'drums') host.struck?.(q.k === 'kick' ? 'kick' : q.k === 'hat' ? 'hat' : 'snare', q.at, this.id);
    }
    if (hits.length) this.say({ hits });
  }
  close(cut, at) { this.shut = cut; this.say({ cut, at }); }
  // the keys. CUT for as long as it's held, and back on the next beat; BURST = the next bar at full pressure
  get next() { return Math.floor((this.last ?? -1) / 16) + 1; }
  hold(on) { if (on) { this.held = true; this.letAt = undefined; this.close(true, 0); } else if (this.held) this.letAt = (Math.floor((this.last ?? 0) / 4) + 1) * 4; }
  burst() { this.burstAt = this.next; }
  allNotesOff() { this.say('hush'); this.held = this.shut = false; this.letAt = undefined; this.burstAt = -1; this.last = undefined; this.origin = 0; }
  dispose() { this.gone = true; this.untap(); this.ear.disconnect(); for (const k of NAMES) { this.parts[k].outs.out.node.disconnect(); this.parts[k].home.disconnect(); } super.dispose(); }
}
// the band's own mix: leaves quiet things alone and never gets louder than 1.1. It is fed a quarter of the level
const GLUE = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * 4 * 0.9) / 0.9);
