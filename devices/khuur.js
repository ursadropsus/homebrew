// HORSEHEAD FIDDLE (morin khuur) by Tenger: two strings of horsehair, bowed, made live in 'hb-khuur' (kit/worklets/khuur.js). Two fiddles on a switch. One note at a time; the second string is a drone
// on the KEY (or on the chord a band plays). A note that follows on the last one is either a new stroke of the bow or stays on the same one, as ORNAMENTS says, and some are touched from above first.
// BOWING: every note one long bow, or the bow turns round on the rack's clock while a note goes on: GALLOP is long, short short. `bowed` tells a LOOM to hold its threads for as long as they are up.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';

// both lists grow at the END (params store the index)
export const FIDDLES = ['herder', 'concert'];
export const BOWINGS = { 'long bows': null, gallop: { 0: 1, 2: 0.72, 3: 0.62 }, trot: { 0: 1, 2: 0.7 }, 'every 16th': { 0: 1, 1: 0.55, 2: 0.75, 3: 0.55 } };      // step of the beat → how loud the stroke is
const mod = (a, n) => ((a % n) + n) % n, dice = n => { let h = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); h = Math.imul(h ^ h >>> 15, 0x85ebca6b); return ((h ^ h >>> 13) >>> 0) / 4294967296; };

export class HorseheadFiddle extends Device {
  static type = 'khuur';
  static family = 'instrument';
  static params() {
    return [
      { id: 'kind', label: 'fiddle', options: FIDDLES, mod: true, default: 0 },
      { id: 'press', label: 'bow pressure', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'bowing', label: 'bowing', options: Object.keys(BOWINGS), mod: true, default: 0 },
      { id: 'orn', label: 'ornaments', min: 0, max: 1, default: 0.4, fmt: fmt.pct },
      { id: 'vib', label: 'vibrato', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'drone', label: 'drone', min: 0, max: 1, default: 0.5, fmt: v => (v < 0.01 ? 'none' : fmt.pct(v)) },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'room', label: 'room', min: 0, max: 1, default: 0.4, fmt: fmt.pct },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 2 },     // major pent
      { id: 'oct', label: 'octave', min: -1, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.bowed = true;
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-khuur', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0); this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl }; this.ins.notes = { kind: 'note', node: this };
    this.held = []; this.pitch = new Map(); this.last = null; this.count = 0;
    this.seen = { hz: 220, amp: 0, bow: 0, speed: 0, low: 0, turns: 0 };      // for the picture
    this.node.port.onmessage = ({ data }) => { this.seen = data; };
    this.watch();
  }
  knobs() { const { p } = this; return { kind: p.kind.value, ...Object.fromEntries(['press', 'vib', 'drone', 'tone', 'room'].map(k => [k, p[k].value])) }; }
  apply() { this.node.port.postMessage({ set: this.knobs() }); this.to(this.lvl.gain, this.p.level.value ** 2 * 1.2, 0.05); }
  steps() { return SCALES[this.p.scale.option] ?? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]; }
  // the open second string: the KEY, or what goes with the chord, between 65 and 130 Hz
  low(at) {
    const chord = this.host.chordFor?.(this.id, Math.max(0, Math.floor(this.host.position(at) + 0.01)))?.chord?.map(x => mod(x, 12)), on = !chord?.length || chord.includes(0) ? 0 : [7, 5].find(x => chord.includes(x)) ?? chord[0];
    let hz = this.host.home() * 2 ** (on / 12); while (hz >= 130) hz /= 2; while (hz < 65) hz *= 2; return hz;
  }
  // the scale note above, where a grace note is touched
  above(hz) { const s = this.steps(), at = 12 * Math.log2(hz / this.host.home()), o = Math.floor((at + 0.01) / 12), r = at - 12 * o, up = s.find(x => x > r + 0.5); return this.host.home() * 2 ** ((up != null ? up + 12 * o : s[0] + 12 * (o + 1)) / 12); }
  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running) return false;
    const t = Math.max(at, this.ac.currentTime + 0.003), { last } = this, orn = this.p.orn.value, n = this.count++, going = this.held.length > 0, keys = going && !this.held.includes(id), far = last ? Math.abs(12 * Math.log2(hz / last.hz)) : 99;
    // a key pressed while another is down stays on the bow; other notes do so now and then, two in a row at most, and never a loud one
    const tie = going && far > 0.3 && (keys || (far < 7.5 && last.ties < 2 && loud < 0.98 && dice(n) < orn * 0.8)), grace = !tie && dice(n + 7919) < orn * 0.5 && (!last || t - last.at > 0.16) ? this.above(hz) : 0;
    this.node.port.postMessage({ on: { id, hz, at: t, loud, tie, grace, low: this.low(t) } });
    this.last = { hz, at: t, ties: tie ? last.ties + 1 : 0 }; this.pitch.set(id, hz); this.held = [...this.held.filter(h => h !== id), id]; this.host.noted?.(this.id, true, t); return true;
  }
  noteOff(id, at = 0) {
    if (!this.held.includes(id)) return; const top = this.held.at(-1) === id, t = Math.max(at, this.ac.currentTime); this.held = this.held.filter(h => h !== id); this.pitch.delete(id); this.host.noted?.(this.id, false, t);
    const back = this.held.at(-1); if (top && back != null) { const hz = this.pitch.get(back); this.node.port.postMessage({ on: { id: back, hz, at: t, loud: 0.8, tie: true, low: this.low(t) } }); this.last = { hz, at: t, ties: 0 }; }      // a key still down is heard again
    else if (top) this.node.port.postMessage({ off: { id, at: t } });
  }
  allNotesOff() { for (const _ of this.held) this.host.noted?.(this.id, false, this.ac.currentTime); this.held = []; this.pitch.clear(); this.last = null; this.node.port.postMessage('hush'); }
  // the bow turns round on the clock, for as long as a note goes on. The worklet leaves out a turn that falls on a new note
  step(s, t) { const loud = BOWINGS[this.p.bowing.option]?.[mod(s, 4)]; if (loud) this.node.port.postMessage({ stroke: { at: t, loud } }); }
  // by hand: a finger on the neck (the bow goes by itself), and the bow in the player's hand (-1..1 = how fast, null = let go)
  finger(hz) { if (this.held.includes('hand')) { if (Math.abs(hz / this.pitch.get('hand') - 1) < 0.001) return; this.pitch.set('hand', hz); this.node.port.postMessage({ on: { id: 'hand', hz, loud: 0.8, tie: true, at: 0 } }); this.last = { hz, at: this.ac.currentTime, ties: 0 }; } else this.noteOn('hand', hz, 0, 0.8); }
  lifted() { this.noteOff('hand'); }
  bow(v) { this.node.port.postMessage({ hand: v }); if (v != null && !this.held.length && !this.last) { const hz = this.host.home() * 2 ** this.p.oct.value; this.node.port.postMessage({ on: { id: 'open', hz, at: 0, loud: 0.7, low: this.low(this.ac.currentTime) } }); this.node.port.postMessage({ off: { id: 'open', at: 0 } }); this.last = { hz, at: this.ac.currentTime, ties: 0 }; } }
}
