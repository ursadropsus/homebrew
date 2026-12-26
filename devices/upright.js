// UPRIGHT BASS by Levee & Daughters: a double bass plucked with a finger, played from recordings. One note at a time, as sent; or the LINE makes something of what is sent: a held note is its root, and it goes on with
// two notes to a bar (root and fifth) or walks, for as long as the note is held. TUNE lets it go by itself: PLAY ALONG goes under the chords somebody else in the rack plays (a FIDDLE's tune, a band, CHORDS), the others are
// the tunes of hoedown.js. SLAP = the string snapping back on the board between the notes. Notes from outside always come first.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { recordPorch } from '../kit/recordings.js';
import { SCALES } from './melody.js';
import { LILT, TUNES, barAt, chordIn, dice, parlour, placeOf, session, weigh } from './hoedown.js';

export const OPEN = [28, 33, 38, 43], TOP = 62;                        // E A D G, and as high as the hand goes
export const ALONG = 'play along', PLAYS = ['notes sent', ALONG, ...Object.keys(TUNES)];
// what it makes of a chord: places of a bar of eight (or of six, a jig) and which note. r = root, f = fifth below or above, t = third, n = the step into the next bar's root. Grows at the END
const line = (a, b) => ({ 8: a.split(' '), 6: b.split(' ') });
export const LINES = {
  'as sent': null,
  'two-beat': line('r . . . f . . .', 'r . . f . .'),
  walking: line('r . t . f . n .', 'r . t f . n'),
  'long notes': line('r . . . . . . .', 'r . . . . .'),
};
const mod = (a, n) => ((a % n) + n) % n, pc = m => mod(Math.round(m), 12), midi = hz => 69 + 12 * Math.log2(hz / 440), hz = m => 440 * 2 ** ((m - 69) / 12);
export const stringOf = m => { let s = 0; for (let k = 1; k < 4; k++) if (m - OPEN[k] > -0.4) s = k; return s; };

export class Upright extends Device {
  static type = 'upright';
  static family = 'instrument';
  static worklets = [];
  static beats = i => i.p.tune.value > 0;
  static params() {
    return [
      { id: 'tune', label: 'tune', options: PLAYS, default: 0 },
      { id: 'line', label: 'line', options: Object.keys(LINES), mod: true, default: 0 },
      { id: 'count', label: 'beat', options: ['in fours', 'in threes'], mod: true, default: 0 },
      { id: 'pace', label: 'pace', options: ['quick', 'half'], mod: true, default: 0 },
      { id: 'slap', label: 'slap', min: 0, max: 1, default: 0, fmt: v => (v < 0.01 ? 'none' : fmt.pct(v)) },
      { id: 'long', label: 'ring on', min: 0, max: 1, default: 0.5, fmt: v => (v > 0.985 ? 'until it fades' : fmt.pct(v)) },
      { id: 'slide', label: 'slides', min: 0, max: 1, default: 0.25, fmt: fmt.pct },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'room', label: 'room', min: 0, max: 1, default: 0.25, fmt: fmt.pct },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 2 },     // major pent
      { id: 'oct', label: 'octave', min: -3, max: 1, step: 1, mod: true, bipolar: true, default: -1, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); const shelf = (type, f) => { const b = this.track(this.biquad(type, f)); return b; }; this.mix = this.gain(1); this.wood = shelf('peaking', 170); this.wood.gain.value = 1.5; this.sheen = shelf('highshelf', 900); this.place_ = parlour(this); this.lvl = this.gain(0);
    this.mix.connect(this.wood); this.wood.connect(this.sheen); this.sheen.connect(this.place_.in); this.place_.out.connect(this.lvl); this.outs.out = { kind: 'audio', node: this.lvl }; this.ins.notes = { kind: 'note', node: this };
    this.held = []; this.ringing = []; this.count = 0; this.near = 36; this.tune = ''; this.timers = new Set(); this.log = [];      // log = what the picture shows: { t, m, from, loud, slap }
    this.loading = true; recordPorch('upright').then(tape => { this.tape = tape; this.loading = false; }); this.watch();
  }
  apply() {
    const { p } = this, tune = p.tune.value > 1 ? p.tune.option : '', along = p.tune.value === 1; if ((tune !== this.tune || along !== this.along) && !this.held.length) this.damp(this.ac.currentTime); this.tune = tune; this.along = along;
    this.to(this.sheen.gain, (p.tone.value - 0.5) * 20, 0.05); this.place_.set(p.room.value * 0.8); this.to(this.lvl.gain, p.level.value ** 2 * 2, 0.05);
  }

  // ---------- the string ----------
  fold(m) { while (m < OPEN[0] - 0.5) m += 12; while (m > TOP + 0.5) m -= 12; return m; }
  // one source per note: the recording nearest to it, its two takes in turn
  pluck(m, t, loud, { from = 0, len = 0, mute = false } = {}) {
    const { ac, p, tape } = this; t = Math.max(t, ac.currentTime + 0.003); this.damp(t, 0.012, t); this.log.push({ t, m, from, loud, mute }); if (this.log.length > 40) this.log.shift(); this.near = m; const n = this.count++; if (!tape) return null;
    const f = hz(m) * 2 ** ((dice(n, 1) - 0.5) * 5 / 1200), dist = q => Math.abs(Math.log2(q[0] / f)), best = Math.min(...tape.pluck.map(dist)), two = tape.pluck.filter(q => dist(q) < best + 0.01), [real, at, long] = two[n % two.length], rate = f / real, src = ac.createBufferSource(), low = ac.createBiquadFilter(), g = ac.createGain(), k = loud * (0.95 + 0.1 * dice(n, 2));
    src.buffer = tape.buffer; if (from) { src.playbackRate.setValueAtTime(rate * 2 ** ((from - m) / 12), t); src.playbackRate.setValueAtTime(rate * 2 ** ((from - m) / 12), t + 0.045); src.playbackRate.exponentialRampToValueAtTime(rate, t + 0.045 + 0.035 * Math.abs(from - m) ** 0.6); } else src.playbackRate.value = rate;
    low.type = 'lowpass'; low.Q.value = -3; low.frequency.value = Math.min(16000, 700 + 5200 * k ** 1.6); g.gain.value = (mute ? 0.55 : 1) * k ** 1.25; src.connect(low); low.connect(g); g.connect(this.mix); src.start(t, at, long); const note = { src, g, t, end: t + long / rate }; src.onended = () => { g.disconnect(); this.ringing = this.ringing.filter(x => x !== note); }; this.ringing.push(note);
    if (mute) this.stop(note, t + 0.05, 0.02); else if (len && p.long.value < 0.985) this.stop(note, t + len, 0.03 + 0.12 * p.long.value); return note;
  }
  stop(note, t, tau) { if (note.stop <= t) return; note.stop = t; note.g.gain.cancelScheduledValues(t); note.g.gain.setTargetAtTime(0, t, tau); try { note.src.stop(t + tau * 9); } catch {} }
  damp(t, tau = 0.05, before = Infinity) { for (const x of this.ringing) if (x.t < before) this.stop(x, Math.max(t, x.t + 0.02), tau); }
  // the string snaps back on the board: a knock on wood, and a little of the note itself, stopped at once
  snap(t, loud, m = 0) {
    const { ac, tape } = this; t = Math.max(t, ac.currentTime + 0.003); const n = this.count++; if (m) this.pluck(m, t, loud * 0.8, { mute: true }); else this.log.push({ t, m: this.near, from: 0, loud, mute: true }); if (!tape) return;
    const [at, long] = tape.knock[n % tape.knock.length], src = ac.createBufferSource(), high = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = tape.buffer; src.playbackRate.value = 1.75 + 0.3 * dice(n, 4); high.type = 'highpass'; high.frequency.value = 520; g.gain.value = 0.62 * loud; src.connect(high); high.connect(g); g.connect(this.mix); src.onended = () => g.disconnect(); src.start(t, at, long); this.host.struck?.('snare', t, this.id);
  }

  // ---------- notes from outside ----------
  noteOn(id, f, at = 0, loud) {
    if (!this.host.running) return false; const t = Math.max(at, this.ac.currentTime + 0.004), m = this.fold(midi(f)), way = LINES[this.p.line.option], was = this.held.at(-1); if (way) this.held.forEach(h => { if (h.id === id) this.leave(h, t); }); else this.held = this.held.filter(h => h.id !== id); if (!this.held.length && (this.tune || this.along)) this.damp(t);
    this.held.push({ id, m, t, fresh: true, loud: loud ?? weigh(this.host, t) }); this.host.noted?.(this.id, true, t); if (way) return true;      // the line takes it from here, see step()
    const h = this.held.at(-1), gap = was && was.m !== m ? Math.abs(was.m - m) : 0, slid = gap && gap < 8 && this.p.slide.value > 0.98, into = !slid && dice(this.count, 3) < this.p.slide.value * (h.loud > 0.84 ? 0.7 : 0.25); this.pluck(m, t, h.loud, { from: slid ? was.m : into ? m - 2 : 0 }); if (this.p.slap.value > 0.01 && h.loud > 1.02 - this.p.slap.value) this.snap(t + 0.004, 0.5 + 0.5 * this.p.slap.value); return true;
  }
  // a line hears of notes ahead of time: they stay until their time is up
  leave(h, t) { h.until ??= t; const id = setTimeout(() => { this.timers.delete(id); this.held = this.held.filter(x => x !== h); if (!this.held.length && this.p.long.value < 0.985) this.damp(this.ac.currentTime, 0.03 + 0.25 * this.p.long.value); }, Math.max(0, (t - this.ac.currentTime) * 1000)); this.timers.add(id); }
  noteOff(id, at = 0) {
    const h = this.held.find(x => x.id === id && !x.until); if (!h) return; const t = Math.max(at, this.ac.currentTime), last = this.held.at(-1) === h; if (LINES[this.p.line.option]) { this.leave(h, t); this.host.noted?.(this.id, false, t); return; } this.held = this.held.filter(x => x !== h); this.host.noted?.(this.id, false, t); if (last && this.p.long.value < 0.985) this.damp(t, 0.03 + 0.25 * this.p.long.value);
  }
  allNotesOff() { for (const _ of this.held) this.host.noted?.(this.id, false, this.ac.currentTime); this.held = []; this.timers.forEach(clearTimeout); this.timers.clear(); this.damp(this.ac.currentTime, 0.03); }

  // ---------- on the clock ----------
  says(s) { return this.tune ? chordIn(this.tune, barAt(this.tune, s, this.host.tempo.value)) : null; }
  metre() { const { p } = this, tune = this.tune || session(this.host, this.id); return tune ? { per: TUNES[tune].per, U: placeOf(TUNES[tune].per, this.host.tempo.value) } : { per: p.count.value ? 6 : 8, U: placeOf(p.count.value ? 6 : 8, 100) * (p.pace.value ? 2 : 1) }; }
  step(s, t, dur) { const id = setTimeout(() => { this.timers.delete(id); if (this.host.running) this.go(s, t, dur); }, Math.max(0, (t - this.ac.currentTime) * 1000 - 22)); this.timers.add(id); }      // after CHORDS, which hands its chord over 25 ms ahead
  // the chord under step s, half-tones above the key, root first. A held note is the root; what goes with it is what the rack plays, else the scale
  chordAt(s, h) {
    const { host, p } = this, key = midi(host.home()); if (!h && this.tune) return this.says(s); const said = host.chordFor?.(this.id, s)?.chord; if (!h) return said ?? [0, 4, 7];
    const r = pc(h.m - key); if (said && pc(said[0]) === r) return said; const scale = SCALES[p.scale.option] ?? [0, 2, 4, 5, 7, 9, 11], has = x => scale.some(c => pc(c) === pc(r + x)); return [r, r + (has(3) && !has(4) ? 3 : 4), r + (has(6) && !has(7) ? 6 : 7)];
  }
  // a note of the chord as low as sounds full: between low E and the D string, near the last one
  low(n) { const key = midi(this.host.home()), o = 12 * (this.p.oct.value + 1); let m = key + n; while (m > 41.5) m -= 12; while (m < 28.5) m += 12; return this.fold(m + o); }
  go(s, t, dur) {
    const { p } = this, h = this.held.findLast(x => x.t < t + 0.02 && !(x.until < t + 0.02)), way = LINES[p.line.option] ?? (h ? null : LINES['two-beat']); if (!way || !(h || (!this.held.length && (this.tune || this.along)))) return; const { per, U } = this.metre(), slap = p.slap.value;
    for (let u = Math.ceil(s / U - 1e-6); u * U < s + 1 - 1e-6; u++) {
      const i = mod(u, per), bar = Math.floor(u / per), at = t + (u * U - s) * dur + (per === 8 ? (i % 2 ? 0.1 : 0) : LILT[6][i]) * U * dur, chord = this.chordAt(s, h), next = this.chordAt(s + (per - i) * U, h), turn = mod(bar, 4) === 3 && (pc(next[0]) !== pc(chord[0]) || mod(bar, 8) === 7), run = way === LINES['two-beat'] && turn && dice(bar, 8) < 0.7, c = run && i === per - 2 ? 'n' : way[per][i], first = h?.fresh; if (h) h.fresh = false;
      const g = (h ? 0.35 + 0.65 * h.loud : 1) * (i === 0 ? 1 : i === per / 2 ? 0.88 : 0.78), root = this.low(chord[0]);
      if (c !== '.' || first) {
        let m = root; const goal = this.low(next[0]); if (first && c === '.') m = root; else if (c === 'f') { const fifth = chord[2] - chord[0]; m = root + fifth - (root + fifth - 12 >= OPEN[0] - 0.5 && (root > 34 || mod(bar, 2)) ? 12 : 0); } else if (c === 't') m = root + chord[1] - chord[0]; else if (c === 'n') { const from = this.near, d = goal > from ? -1 : 1; m = goal + d * (dice(bar, 9) < 0.45 ? 1 : 2); if (Math.abs(m - goal) < 0.5) m = goal + 2; }
        const rest = way[per].slice(i + 1).findIndex(x => x !== '.'), places = run && i < per - 2 ? Math.min(per - 2 - i, rest < 0 ? per : rest + 1) : rest < 0 ? per - i : rest + 1; m = this.fold(m);
        this.pluck(m, at, g, { len: places * U * dur * (0.55 + 0.5 * p.long.value), from: c === 'r' && dice(bar, 10) < p.slide.value * 0.5 ? m - 2 : 0 }); this.host.noted?.(this.id, true, at); this.host.noted?.(this.id, false, at + 0.12);
      } else if (slap > 0.01) {      // slaps answer the notes: first on the beats between, then twice as many
        const back = per === 8 ? i % 4 === 2 : i % 3 === 2, more = per === 8 ? i % 4 === 3 : i % 3 === 1; if (back || (more && slap > 0.55 && dice(u, 11) < (slap - 0.55) * 2.2)) this.snap(at, (back ? 0.55 : 0.36) + 0.4 * slap, back ? 0 : this.near);
      }
    }
  }

  // ---------- by hand ----------
  // a finger on string s, so many half-tones up: the note of the scale nearest to it. Pressed again while it is down = slid there
  press(s, up, loud = 0.9) {
    const key = midi(this.host.home()), off = key - Math.round(key), scale = SCALES[this.p.scale.option], top = Math.min(TOP, OPEN[s] + 24); let m = OPEN[s] + Math.round(up); if (scale) m = Array.from({ length: 15 }, (_, i) => m - 7 + i).filter(x => x >= OPEN[s] && x <= top && scale.some(c => pc(c) === pc(x - Math.round(key)))).reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a), Infinity); if (!Number.isFinite(m)) return null; m += off;
    const was = this.finger, now = this.ac.currentTime, note = this.ringing.at(-1); if (was && was.m === m) return m;
    if (was && was.s === s && note === was.note && note && now - note.t < 1.6) { const q = note.src.playbackRate, t = now + 0.004; q.cancelScheduledValues(t); q.setTargetAtTime(was.rate * 2 ** ((m - was.first) / 12), t, 0.022); was.m = m; this.log.push({ t, m, from: 0, loud: 0, tied: true }); this.near = m; return m; }
    this.lifted(); const got = this.pluck(m, now + 0.004, loud); this.finger = { s, m, first: m, note: got, rate: got?.src.playbackRate.value }; this.host.noted?.(this.id, true, now); return m;
  }
  lifted() { if (!this.finger) return; this.finger = null; const t = this.ac.currentTime; if (this.p.long.value < 0.985) this.damp(t, 0.05 + 0.3 * this.p.long.value); this.host.noted?.(this.id, false, t); }
  dispose() { this.timers.forEach(clearTimeout); for (const x of this.ringing) try { x.src.stop(); } catch {} super.dispose(); }
}
