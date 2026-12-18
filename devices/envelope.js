// ENVELOPE: moves knobs when something happens: a note, a drum hit, a beat. Cables like the LFO's.
// Held notes: attack → decay → stays at sustain → release. Hits and beats have no "let go":
// they rise (attack) and fall all the way back (decay).
// The host reports what happens, with exact audio times: note(key, on, t) and hit(track, t).
import { fmt } from '../kit/params.js';
import { Mover } from './lfo.js';

// what sets it off; new ones go at the END (the param stores the index)
export const TRIGGERS = ['any note', 'kick', 'snare', 'hi-hat', 'any drum', 'every beat', 'every bar'];
const DRUM = { kick: 'kick', snare: 'snare', hat: 'hi-hat' };
const AHEAD = 0.015;           // s: knobs update in small steps, so aim slightly ahead

// level `x` seconds after it was set off, starting from v0. held: settles at sustain, else falls to 0
export function rise(x, v0, { attack, decay, sustain }, held) {
  if (x < attack) return v0 + (1 - v0) * (x / attack);
  const floor = held ? sustain : 0;
  return floor + (1 - floor) * Math.exp(-4 * (x - attack) / decay);
}
export const fall = (x, v0, release) => v0 * Math.exp(-4 * x / release);

export class Envelope extends Mover {
  static type = 'env';
  static params() {
    return [
      { id: 'on', label: 'envelope', options: ['off', 'on'], default: 1 },
      { id: 'trigger', label: 'triggered by', options: TRIGGERS, default: 0 },
      { id: 'attack', label: 'attack', min: 0.002, max: 4, curve: 'log', default: 0.01, fmt: fmt.sec },
      { id: 'decay', label: 'decay', min: 0.05, max: 8, curve: 'log', default: 0.6, fmt: fmt.sec },
      { id: 'sustain', label: 'sustain', min: 0, max: 1, default: 0.3, fmt: fmt.pct },
      { id: 'release', label: 'release', min: 0.03, max: 8, curve: 'log', default: 0.8, fmt: fmt.sec },
      ...this.amounts(),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.reset();
    this.unsubs.push(p.trigger.on(() => this.reset()));
  }
  reset() { this.queue = []; this.held = new Set(); this.now = null; this.last = 0; this.value = 0; }
  allNotesOff() { this.reset(); }
  get onNotes() { return this.p.trigger.value === 0; }

  // ---- what the host reports ----
  note(key, on, t) { if (this.onNotes) this.push({ t, key, kind: on ? 'on' : 'off' }); }
  hit(track, t) {
    const want = TRIGGERS[this.p.trigger.value];
    if (want === 'any drum' || (want === DRUM[track])) this.push({ t, kind: 'hit' });
  }
  step(s, t) {
    const want = TRIGGERS[this.p.trigger.value];
    if ((want === 'every beat' && s % 4 === 0) || (want === 'every bar' && s % 16 === 0)) this.push({ t, kind: 'hit' });
  }
  push(e) {                    // keep the queue in time order; equal times stay in arrival order
    let i = this.queue.length;
    while (i && this.queue[i - 1].t > e.t) i--;
    this.queue.splice(i, 0, e);
  }

  settings() { const { attack, decay, sustain, release } = this.p; return { attack: attack.value, decay: decay.value, sustain: sustain.value, release: release.value }; }
  at(t) {
    const e = this.now, x = e && Math.max(0, t - e.t), s = this.settings();
    return !e ? 0 : e.kind === 'off' ? fall(x, e.v0, s.release) : rise(x, e.v0, s, e.kind === 'on');
  }
  advance(now) {
    const t = now + AHEAD;
    while (this.queue.length && this.queue[0].t <= t) {
      const e = this.queue.shift();
      if (e.kind === 'on') this.held.add(e.key);
      if (e.kind === 'off') {
        if (!this.held.delete(e.key) || this.held.size) continue;      // other notes are still down
      }
      this.now = { ...e, v0: this.at(e.t) };
    }
    // never step over a short peak: if the top was reached since the last look, show it once
    const top = this.now && this.now.kind !== 'off' ? this.now.t + this.p.attack.value : -1;
    this.value = top > this.last && top <= t ? 1 : this.at(t);
    this.last = t;
  }
  // it only pushes one way: up for a positive amount, down for a negative one
  reach(d) { return d > 0 ? [0, d] : [-d, 0]; }
}
