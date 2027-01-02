// TIMER: on for a while, then done. Something on a wire into its IN starts it (again, if it runs already), or START does, or a click on its light.
// How long is counted in bars of the rack or in seconds; when that is over it can wait for the next beat or bar line. It thinks in steps (16ths), see
// instruments/studio/signals.js.
import { Device } from '../kit/device.js';

// how long in bars, in steps. Saved by number: only ever add at the END
export const LONGS = [[4, '1 beat'], [8, '2 beats'], ...[1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 20, 24, 28, 32, 40, 48, 56, 64, 80, 96, 128].map(n => [n * 16, n === 1 ? '1 bar' : `${n} bars`])];
// seconds come to rest on numbers one would say: every second up to a minute, then every 5, 30, 60
export const neat = s => { const g = s < 60 ? 1 : s < 300 ? 5 : s < 1200 ? 30 : 60; return Math.max(1, Math.round(s / g) * g); };
export const clockOf = s => (s < 120 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`);
const GRID = [1, 4, 16], EPS = 1e-4;

export class Timer extends Device {
  static type = 'timer';
  static family = 'tool';
  static box = {
    ins: { in: 'something on a wire in here starts it · empty: it starts with START, or when you click its light' },
    outs: { on: 'on for as long as it runs · drag this to a MUTE or SOLO in the mixer, or to the IN of another box', done: 'on for a moment as it ends · drag this to the IN of the next box and they run one after the other' },
  };
  static params() {
    return [
      { id: 'barLong', label: 'how long', options: LONGS.map(l => l[1]), default: 5 },
      { id: 'secLong', label: 'how long', min: 1, max: 3600, curve: 'log', default: 30, detent: neat, mod: false, fmt: v => clockOf(neat(v)) },
      { id: 'unit', label: 'counts in', options: ['seconds', 'bars'], default: 1 },
      { id: 'lands', label: 'ends on', options: ['now', 'beat', 'bar'], default: 2 },
      { id: 'begin', label: 'begins on start', options: ['off', 'on'], default: 1 },
    ];
  }
  // the first one on a rack begins by itself, further ones wait for their turn
  static fresh = host => ({ begin: [...host.inst.values()].some(i => i.type === 'timer' && i.p.begin.base) ? 0 : 1 });
  run = null; was = false; done = false; knock = false; trail = [];
  // steps until it's over, counted from here
  left(s, dur) {
    const { p } = this, need = p.unit.value ? LONGS[p.barLong.value][0] - this.run.gone : Math.ceil((neat(p.secLong.value) - this.run.time) / dur - EPS), g = GRID[p.lands.value];
    return Math.ceil((s + Math.max(0, need)) / g - EPS) * g - s;
  }
  think({ s, t, dur, tick, first, ins }) {
    if (tick) { this.done = false; if (this.run) { this.run.gone++; this.run.time += this.dur ?? dur; } this.dur = dur; }
    const got = ins('in'), go = (got && !this.was) || (first && this.p.begin.value) || this.knock; this.was = got; this.knock = false;
    if (tick && this.run && this.left(s, dur) <= 0) { this.run = null; this.done = true; }
    if (go) this.run = { gone: 0, time: 0 };
    const rest = this.run ? this.left(s, dur) : 0, mark = { t, f: this.run ? rest / (this.run.gone + rest) : 0, rest: rest * dur, run: !!this.run };
    if (this.trail.at(-1)?.t === t) this.trail.pop(); this.trail.push(mark); if (this.trail.length > 24) this.trail.shift();
    return { on: !!this.run, done: this.done };
  }
  start() { this.knock = true; }
  halt() { this.run = null; this.was = this.done = this.knock = false; this.trail = []; }
  // as it's heard at audio time t: { run, f: how much is left (1..0), rest: the same in seconds }
  seen(t) {
    const l = this.trail; let i = l.length - 1; while (i >= 0 && l[i].t > t) i--;
    const a = l[i], b = l[i + 1]; if (!a?.run) return { run: false, f: 0, rest: 0 };
    const k = Math.min(1, (t - a.t) / ((b?.t ?? a.t + (this.dur ?? .125)) - a.t)), to = b ? (b.run && b.f <= a.f ? b.f : 0) : a.f;
    return { run: true, f: a.f + (to - a.f) * k, rest: Math.max(0, a.rest - (t - a.t)) };
  }
}
