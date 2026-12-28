// PIANO: two real pianos, an old upright and a concert grand, from recordings of single notes at several loudnesses (kit/worklets/pianos.js plays them). INSTRUMENT picks which one stands there;
// all knobs mean the same on each. PEDAL is a foot: it can stay up, stay down, or follow the harmony, which is what a pianist's does: up for a moment
// whenever the chord changes, so that chords ring on but never into each other. With a cable in it, it's a real sustain pedal: up or down, nothing else (`gate` in params.js). TOUCH is the hand: the same notes, played more softly or harder.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { recordPiano } from '../kit/recordings.js';
import { SCALES } from './melody.js';
import { Nebula } from './nebula.js';

// both grow at the END (params store the index)
export const PIANOS = { upright: 'upright', grand: 'concert' };      // name → recording
export const PEDALS = ['up', 'with the chords', 'down'];
export const HALL = 0.22;                  // how much of it the hall gets (hall())
export const PLAIN = 0.62;                 // how hard a note is that doesn't say

export class RealPiano extends Device {
  static type = 'pianos';
  static family = 'instrument';
  static worklets = ['pianos'];
  static playable = true;
  many = true;                   // every note has strings of its own
  static params() {
    return [
      { id: 'kind', label: 'instrument', options: Object.keys(PIANOS), default: 0 },
      { id: 'touch', label: 'touch', min: 0, max: 1, default: 0.5, fmt: v => (v < 0.45 ? 'softer ' + fmt.pct(1 - v * 2) : v > 0.55 ? 'harder ' + fmt.pct(v * 2 - 1) : 'as played') },
      { id: 'pedal', label: 'pedal', options: PEDALS, mod: true, gate: true, default: 1 },
      { id: 'lid', label: 'lid', min: 0, max: 1, default: 0.7, fmt: v => (v < 0.02 ? 'shut' : v > 0.98 ? 'wide open' : fmt.pct(v) + ' open') },
      { id: 'noise', label: 'key noise', min: 0, max: 1, default: 0.35, fmt: fmt.pct },
      { id: 'room', label: 'room', min: 0, max: 1, default: 0.25, fmt: fmt.pct },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 4 },     // minor
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-pianos', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { kind: PIANOS[p.kind.option], set: this.knobs() } }));
    this.lvl = this.gain(0); this.whole = this.gain(1); this.node.connect(this.lvl).connect(this.whole);
    this.outs.out = { kind: 'audio', node: this.whole }; this.ins.notes = { kind: 'note', node: this };
    this.held = new Set(); this.seen = { keys: [], pedal: false }; this.node.port.onmessage = ({ data }) => { this.seen = data; };
    this.down = false; this.chord = ''; this.lift = 1; this.ledTo = 0; this.loading = true; this.watch();
  }
  knobs() { const { p } = this; return { lid: p.lid.value, noise: p.noise.value, room: p.room.value }; }
  apply() {
    const { p } = this, kind = PIANOS[p.kind.option], pedal = p.pedal.option; if (kind !== this.kind) { this.kind = kind; this.load(kind); }
    if (pedal !== this.way) { this.way = pedal; this.foot(pedal === 'down' || (pedal !== 'up' && this.held.size > 0)); }
    this.node.port.postMessage({ set: this.knobs() }); this.to(this.lvl.gain, p.level.value ** 2 * 4.1, 0.05);      // measured: CHORDS and a SEQUENCER on it as loud as on a FELT PIANO
  }
  // the old one plays on until the new one is there
  async load(kind) { await recordPiano(this.ac, kind, this.node.port); if (this.kind !== kind) return; this.node.port.postMessage({ kind }); this.loading = false; this.apply(); }

  // the foot. Also for the pedal on the panel, and for whoever plays a written piece
  foot(down, at = 0, calm = 1) { if (down === this.down && !at) return; this.down = down; this.node.port.postMessage({ foot: { down, at: Math.max(at, this.ac.currentTime), calm } }); }
  // a large hall round it, asked for by whoever plays (the lamb on PIANO ROLL): a REVERB as it comes, fed as much as a channel's 22 % would. Built when it is first wanted, taken away once it has rung out
  hall(on) {
    if (!!on === !!this.inHall) return; this.inHall = !!on; clearTimeout(this.leaves);
    if (on && !this.space) {
      const p = Object.fromEntries(Nebula.params().map(q => [q.id, { value: q.default, on: () => () => {} }])), dev = new Nebula(this.host, p, { wetOnly: true }), send = this.gain(0); dev.ready();
      this.lvl.connect(send).connect(dev.ins.in.node); dev.outs.out.node.connect(this.whole); this.space = { dev, send };
    }
    this.to(this.space.send.gain, on ? HALL : 0, 0.25); if (!on) this.leaves = setTimeout(() => this.leave(), 12000);
  }
  leave() { clearTimeout(this.leaves); const x = this.space; if (!x) return; this.space = null; this.lvl.disconnect(x.send); x.dev.outs.out.node.disconnect(); x.dev.dispose(); }
  dispose() { super.dispose(); this.leave(); }
  // somebody who plays a written piece brings a foot along (PIANO ROLL): while they do, it's theirs, unless PEDAL says always up or always down. null = they have stopped
  led(down, at = 0) { if (down === null) { if (this.ledTo && this.way === 'with the chords') this.foot(false); this.ledTo = 0; return; } this.ledTo = at + 12; if (this.way === 'with the chords') this.foot(down, at, 0.08); }
  // with the chords: up exactly when a new one comes, down again once the dampers have done their work. Nobody knows the chord: once a bar
  step(s, t, dur) {
    if (this.way !== 'with the chords' || this.ledTo > t) return; const said = this.host.chordFor?.(this.id, s)?.chord, now = said ? said.join() : 'bar ' + Math.floor(s / 16);
    if (now !== this.chord || !this.down) { this.chord = now; this.foot(false, t); this.foot(true, t + Math.min(0.11, dur * 0.9)); }
  }
  force(loud) { const t = this.p.touch.value; return Math.max(0.03, Math.min(1, loud)) ** (3 ** (1 - 2 * t)); }
  noteOn(id, hz, at = 0, loud = PLAIN) {
    if (!this.host.running) return false; const t = Math.max(at, this.ac.currentTime + 0.003);
    this.node.port.postMessage({ on: { id, hz, at: t, v: this.force(loud), up: this.lift } }); this.held.add(id); this.host.noted?.(this.id, true, t); return true;
  }
  noteOff(id, at = 0) { if (!this.held.delete(id)) return; const t = Math.max(at, this.ac.currentTime); this.node.port.postMessage({ off: { id, at: t } }); if (!this.held.size) this.host.noted?.(this.id, false, t); }
  allNotesOff() { if (this.held.size) this.host.noted?.(this.id, false, this.ac.currentTime); this.held.clear(); this.chord = ''; this.node.port.postMessage('hush'); this.down = false; if (this.way === 'down') this.foot(true); }
}
