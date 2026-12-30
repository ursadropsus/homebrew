// SWARM by AntiStar Techlogiq: one crack in a pane, then another, until nobody can count them, over two clean tones that sink towards each other. The worklet 'hb-swarm'
// does the cracking, kit/glass.js holds what glass sounds like; here are the settings and the clock: how far along it is, when it ends and when it begins again.
// After an idea by Han Young ("Buffons Needle Pentagon", tttptiii.com, 2026), whom the user asked: things that fall, counted by ear. None of its sound or pictures is in here.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { glass } from '../kit/glass.js';

export const BUILDS = { 'by hand': 0, '4 bars': 4, '8 bars': 8, '16 bars': 16, '32 bars': 32, '64 bars': 64 };      // both grow at the END
export const ENDS = { 'stops dead': 'cut', 'breaks': 'break', 'stays': '' };
const pct = (id, label, value, low, high) => ({ id, label, min: 0, max: 1, default: value, fmt: v => (low && v < .03 ? low : high && v > .97 ? high : fmt.pct(v)) });
const SOUND = ['on', 'snap', 'ring', 'knock', 'shards', 'size', 'run', 'near', 'room', 'drone', 'unease'];

export class Swarm extends Device {
  static type = 'swarm';
  static family = 'instrument';
  static playable = true;                   // a note is a crack, but it's never picked by itself
  static worklets = ['swarm'];
  static params() {
    return [
      { id: 'on', label: 'cracks', options: ['off', 'on'], default: 1 },
      pct('much', 'how many', 1, 'one now and then', 'countless'),
      { id: 'bars', label: 'builds over', options: Object.keys(BUILDS), default: 3 },
      { id: 'end', label: 'then it', options: Object.keys(ENDS), default: 0 },
      pct('snap', 'snap', .6, 'none'), pct('ring', 'ring', .35, 'dead', 'crystal'), pct('knock', 'knock', .4, 'none'), pct('shards', 'shards', .25, 'none'),
      pct('size', 'pane', .5, 'a lens', 'a wall'), pct('run', 'run', .5, 'single ticks', 'right across'),
      pct('near', 'near', .4, 'far off', 'at your ear'), pct('room', 'room', .3, 'none'),
      pct('drone', 'drone', .5, 'none'), pct('unease', 'unease', .5, 'one tone'), pct('level', 'level', .7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); this.seen = { x: 0, count: 0, busy: 0, shut: false }; this.log = []; this.past = []; this.origin = null; this.last = -1; this.rest = null;
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-swarm', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { bank: glass(this.ac.sampleRate), set: this.knobs(), hz: this.hz() } }));
    this.node.port.onmessage = ({ data }) => { this.seen = data; if (data.log.length && this.log.length < 2000) this.log.push(...data.log); };
    this.lvl = this.gain(0); this.node.connect(this.lvl); this.outs.out = { kind: 'audio', node: this.lvl }; this.ins.notes = { kind: 'note', node: this }; const off = host.onKey?.(() => this.say({ hz: this.hz() })); if (off) this.unsubs.push(off);
    this.unsubs.push(p.bars.on(() => { this.origin = this.rest = null; })); this.watch();
  }
  // the next of what has been reported, for whoever draws it (the panel, or the full view); past = the cracks on the pane right now
  next() { const c = this.log.shift(); if (c.fresh || c.end) this.past = []; else if (!c.mute) { this.past.push(c); if (this.past.length > 1500) this.past.shift(); } return c; }
  hz() { return this.host.home() * 2; }
  knobs() { return Object.fromEntries(SOUND.map(k => [k, this.p[k].value])); }
  say(m) { this.node.port.postMessage(m); }
  apply() { this.to(this.lvl.gain, this.p.level.value ** 2 * 4.2, .05); if (this.due) return; this.due = true; queueMicrotask(() => { this.due = false; if (!this.gone) this.say({ set: this.knobs() }); }); }
  step(s, t) {
    const { p } = this, bars = BUILDS[p.bars.option], long = bars * 16; if (s < this.last) this.origin = this.rest = null; this.last = s;
    if (!p.on.value) { this.origin = this.rest = null; return; }
    if (this.rest != null) { if (s < this.rest) { this.say({ at: t, wait: 1 }); return; } this.rest = null; this.origin = null; }
    if (this.origin == null) { this.origin = s; this.say({ at: t, fresh: 1 }); }
    const k = s - this.origin, end = ENDS[p.end.option]; if (long && k >= long && end) { this.say({ at: t, end }); this.rest = s + Math.max(16, bars * 4); return; }
    this.say({ at: t, x: p.much.value * (long ? Math.min(1, k / long) : 1) });
  }
  // the key: all of it goes now, and after two bars there's a new pane
  smash() { if (!this.p.on.value) return; this.say({ at: this.ac.currentTime, end: 'break' }); this.rest = (Math.floor(Math.max(0, this.last) / 16) + 3) * 16; }
  // a new pane from the next bar on
  again() { this.rest = (Math.floor(this.last / 16) + 1) * 16; }
  // a note is a crack: where on the pane goes by its pitch, how hard by its loudness
  noteOn(id, hz, at = 0, loud = .8) { if (!this.host.running || !this.p.on.value) return false; const t = Math.max(at, this.ac.currentTime); this.say({ at: t, crack: loud, where: 3.2 * Math.max(.03, Math.min(.97, Math.log2(hz / 110) / 4)) }); this.host.noted?.(this.id, true, t); this.host.noted?.(this.id, false, t + .1); return true; }
  noteOff() {}
  allNotesOff() { this.say({ hush: 1 }); }
  dispose() { this.gone = true; super.dispose(); }
}
