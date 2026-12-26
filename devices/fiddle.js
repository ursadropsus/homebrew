// FIDDLE by Levee & Daughters: a real fiddle, recorded stroke by stroke and note by note ('hb-fiddle', kit/worklets/fiddle.js). It plays whatever notes it gets, one at a time as a fiddler would: some notes share a bow,
// some are touched or slid into (STYLE), and an open string that fits the chord sounds along (OPEN STRINGS). `bowed` tells a LOOM to hold its threads for as long as they are up.
// TUNE lets it play one of the tunes of hoedown.js by itself, in the rack's KEY and on its clock; then it knows the chords, so the others can go along (`says`). Notes from outside always come first: the tune waits for them.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { recordHoedown } from '../kit/recordings.js';
import { SCALES } from './melody.js';
import { TUNES, barAt, chordIn, dice, homeOf, longOf, loudOf, notesOf, parlour, placeOf, weigh } from './hoedown.js';

export const OPEN = [55, 62, 69, 76];      // the four strings, low to high
export const BOWS = ['singing', 'bouncing'], STYLES = ['Irish', 'bluegrass'];
export const OWN = 'notes sent', PLAYS = [OWN, ...Object.keys(TUNES)];
const mod = (a, n) => ((a % n) + n) % n, midi = hz => 69 + 12 * Math.log2(hz / 440), hz = m => 440 * 2 ** ((m - 69) / 12), LOW = 55, HIGH = 91;

export class Fiddle extends Device {
  static type = 'fiddle';
  static family = 'instrument';
  static worklets = ['fiddle'];
  static beats = i => i.p.tune.value > 0;
  bowed = true;
  static params() {
    return [
      { id: 'tune', label: 'tune', options: PLAYS, default: 0 },
      { id: 'kind', label: 'bow', options: BOWS, mod: true, default: 0 },
      { id: 'style', label: 'style', options: STYLES, mod: true, default: 0 },
      { id: 'orn', label: 'ornaments', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'slur', label: 'slurs', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'drone', label: 'open strings', min: 0, max: 1, default: 0.5, fmt: v => (v < 0.01 ? 'none' : fmt.pct(v)) },
      { id: 'vib', label: 'vibrato', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'room', label: 'room', min: 0, max: 1, default: 0.4, fmt: fmt.pct },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 2 },     // major pent
      { id: 'oct', label: 'octave', min: -1, max: 2, step: 1, mod: true, bipolar: true, default: 1, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); const { ac } = this;
    this.node = this.track(new AudioWorkletNode(ac, 'hb-fiddle', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: { set: this.knobs() } }));
    const wood = this.track(ac.createBiquadFilter()); this.air = this.track(ac.createBiquadFilter()); wood.type = 'peaking'; wood.frequency.value = 480; wood.Q.value = 0.8; wood.gain.value = 1.5; this.air.type = 'highshelf'; this.air.frequency.value = 5200; this.air.gain.value = -2.5;
    this.place = parlour(this); this.lvl = this.gain(0); this.node.connect(wood); wood.connect(this.air); this.air.connect(this.place.in); this.place.out.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl }; this.ins.notes = { kind: 'note', node: this };
    this.held = []; this.pitch = new Map(); this.last = null; this.count = 0; this.tune = ''; this.at = null;
    this.seen = { hz: 0, amp: 0, turns: 0, open: 0 }; this.node.port.onmessage = ({ data }) => { this.seen = data; };      // for the picture
    this.loading = true; recordHoedown(ac, 'fiddle', this.node.port).then(() => { this.loading = false; }); this.watch();
  }
  knobs() { const { p } = this; return { kind: p.kind.value, vib: p.vib.value }; }
  apply() {
    const { p } = this, tune = p.tune.value ? p.tune.option : ''; if (tune !== this.tune) { this.quiet(); this.tune = tune; }
    this.node.port.postMessage({ set: this.knobs() }); this.to(this.air.gain, -2.5 + (p.tone.value - 0.5) * 17, 0.05); this.place.set(p.room.value); this.to(this.lvl.gain, p.level.value ** 2 * 2.15, 0.05);
  }
  steps() { return SCALES[this.p.scale.option] ?? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]; }
  chordAt(t) { return this.host.chordFor?.(this.id, Math.max(0, Math.floor((this.host.position?.(t) ?? 0) + 0.01)))?.chord?.map(x => mod(x, 12)) ?? [0, 7]; }
  fold(m) { while (m < LOW - 0.5) m += 12; while (m > HIGH + 0.5) m -= 12; return m; }
  // an open string under note m that belongs to the chord (half-tones above the key)
  string(m, chord) { const key = midi(this.host.home()); return OPEN.filter(o => o < m - 0.5 && m - o < 9.5 && chord.some(c => Math.abs(mod(o - key - c + 6, 12) - 6) < 0.3)).at(-1) ?? 0; }
  above(m) { const at = m - midi(this.host.home()), o = Math.floor((at + 0.01) / 12), r = at - 12 * o, s = this.steps(), up = s.find(x => x > r + 0.5); return m + (up != null ? up : s[0] + 12) - r; }
  blue(m) { const c = mod(Math.round(m - midi(this.host.home())), 12); return c === 4 || c === 11 || c === 3; }      // the notes a bluegrass fiddler slides up to

  // ---------- notes from outside ----------
  noteOn(id, f, at = 0, loud) {
    if (!this.host.running) return false;
    const { p, last, host } = this, t = Math.max(at, this.ac.currentTime + 0.003), m = this.fold(midi(f)), going = this.held.length > 0, keys = going && !this.held.includes(id), n = this.count++, r = k => dice(n, k), force = loud ?? weigh(host, t), strong = force > 0.84, far = last ? Math.abs(m - last.m) : 99, since = last ? t - last.at : 9;
    if (this.at != null) this.quiet();                                      // the tune waits
    // what stays on the bow: a key pressed while another is down, and now and then a light note close by; two in a row at most
    const tie = going && far > 0.3 && (keys || (far < 7.5 && last.ties < 2 && !strong && r(1) < p.slur.value * 1.3)), orn = p.orn.value, irish = !p.style.value, again = far < 0.3 && since < 0.6;
    const cut = irish && !tie && since > 0.1 && r(2) < orn * (again ? 2 : strong ? 0.6 : 0.16) ? this.above(m) : 0, slide = !irish && !tie && since > 0.1 && (this.blue(m) || strong) && r(3) < orn * (this.blue(m) ? 1.4 : 0.35) ? -0.8 : 0;
    const open = p.drone.value > 0.01 && (strong || tie) && r(4) < p.drone.value * 1.2 ? this.string(m, this.chordAt(t)) : 0;
    this.say(id, m, t, force, { tie, cut, slide, open }); this.last = { m, at: t, ties: tie ? last.ties + 1 : 0 }; this.pitch.set(id, m); this.held = [...this.held.filter(h => h !== id), id]; host.noted?.(this.id, true, t); return true;
  }
  say(id, m, at, loud, { tie = false, cut = 0, slide = 0, open = 0, brief } = {}) { this.node.port.postMessage({ on: { id, hz: hz(m) * 2 ** ((dice(this.count++, 9) - 0.5) * 4 / 1200), at, loud, tie, slide, cut: cut ? hz(cut) : 0, open: open ? hz(open) : 0, ...(brief == null ? {} : { brief }) } }); }
  noteOff(id, at = 0) {
    if (!this.held.includes(id)) return; const top = this.held.at(-1) === id, t = Math.max(at, this.ac.currentTime); this.held = this.held.filter(h => h !== id); this.pitch.delete(id); this.host.noted?.(this.id, false, t);
    const back = this.held.at(-1); if (top && back != null) { const m = this.pitch.get(back); this.say(back, m, t, 0.8, { tie: true }); this.last = { m, at: t, ties: 0 }; } else if (top) this.node.port.postMessage({ off: { id, at: t } });      // a key still down is heard again
  }
  allNotesOff() { for (const _ of this.held) this.host.noted?.(this.id, false, this.ac.currentTime); this.held = []; this.pitch.clear(); this.last = null; this.at = null; this.node.port.postMessage('hush'); }

  // ---------- a tune by itself ----------
  quiet() { this.at = null; this.node.port.postMessage({ drop: 'tune' }); this.node.port.postMessage({ off: { id: 'tune', at: 0 } }); }
  // for a GLITCHER, a BANJO and whoever else asks for the chord
  says(s) { return this.tune ? chordIn(this.tune, barAt(this.tune, s, this.host.tempo.value)) : null; }
  step(s, t, dur) {
    const { p, host, tune } = this; if (!tune || this.held.length) return; const T = TUNES[tune], bpm = host.tempo.value, U = placeOf(T.per, bpm), L = longOf(tune), list = notesOf(tune), key = homeOf(tune, host.home(), LOW), from = s / U, to = (s + 1) / U, first = Math.floor(from / L + 1e-6), when = u => t + (u * U - s) * dur;
    for (let pass = first; pass * L < to - 1e-6; pass++) for (const q of list) {
      const u = pass * L + q.u; if (u < from - 1e-6 || u >= to - 1e-6) continue; const r = k => dice(q.n + 1000 * mod(pass, 4), k), m = key + q.m, orn = p.orn.value * 2, at = Math.max(when(u + q.lilt) + (r(1) - 0.5) * 0.006, this.ac.currentTime + 0.003), end = when(pass * L + q.end + q.tail), long = end - at;
      const tie = this.at != null && r(2) < q.bind * p.slur.value * 2, touch = !tie && r(3) < q.touch[1] * orn ? q.touch[0] : 0, irish = !p.style.value, cut = irish && touch > 0 ? m + 2 : 0, slide = !irish && !tie && long > 0.1 && (touch < 0 || (this.blue(m) && r(4) < 0.7 * orn)) ? -0.8 : 0;
      const open = (q.strong || q.back) && r(5) < (T.per === 6 ? 0.6 : 1.2) * p.drone.value ? this.string(m, chordIn(tune, q.bar)) : 0;
      this.say('tune', m, at, loudOf(q), { tie, cut, slide, open, brief: long < 0.2 ? 1 : 0 }); this.at = u; host.noted?.(this.id, true, at); host.noted?.(this.id, false, end - 0.005); if (!q.joined) this.node.port.postMessage({ off: { id: 'tune', at: end + 0.01 } });
    }
  }

  // ---------- by hand ----------
  // a finger on string s (0 = the lowest), `up` half-tones above it: the nearest note of the scale
  press(s, up) {
    const key = midi(this.host.home()), scale = this.steps(), want = OPEN[s] + up; let m = want, d = Infinity; for (let o = -1; o < 6; o++) for (const x of scale) { const n = key + 12 * o + x; if (n > OPEN[s] - 0.5 && Math.abs(n - want) < d) { d = Math.abs(n - want); m = n; } }
    if (this.held.includes('hand')) { if (Math.abs(this.pitch.get('hand') - m) < 0.1) return; this.pitch.set('hand', m); this.say('hand', m, 0, 0.82, { tie: true }); this.last = { m, at: this.ac.currentTime, ties: 0 }; } else this.noteOn('hand', hz(m), 0, 0.82);
  }
  lifted() { this.noteOff('hand'); }
  // the bow in the player's hand: how fast, -1..1; null = let go. It plays the note that is held, or the last one; each turn of the hand is a new stroke
  bow(v) {
    const way = Math.sign(v ?? 0), port = this.node.port; if (v == null) { if (this.way) { port.postMessage({ hand: null }); if (!this.held.length) port.postMessage({ off: { id: 'bow', at: 0 } }); } this.way = 0; return; }
    port.postMessage({ hand: Math.min(1, Math.abs(v)) }); if (Math.abs(v) < 0.04 || way === this.way) return; if (this.at != null) this.quiet(); this.way = way; const id = this.held.at(-1) ?? 'bow', m = this.pitch.get(id) ?? this.last?.m ?? this.fold(midi(this.host.home() * 2 ** this.p.oct.value)); this.say(id, m, 0, 0.95, { brief: 0, open: this.p.drone.value > 0.3 ? this.string(m, this.chordAt(this.ac.currentTime)) : 0 }); this.last = { m, at: this.ac.currentTime, ties: 0 };
  }
}
