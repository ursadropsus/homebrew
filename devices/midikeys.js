// MIDI KEYBOARD: a real keyboard on the desk as a module, built like GAMEPAD: every part of it (HANDS) has a socket for notes and one for a dial.
// What has no cable in it does what it did before the module was there: keys play what is selected, knobs turn the knob they were given (midi.js),
// pads hit DRUMS, and STOP, PLAY, REC and TAP work the rack.
// KEYS are the real notes, a C is that C, held on by the pedal. With a cable in LOW KEYS the keyboard is two: below SPLIT and above.
// The pedal goes on holding while its dial turns a knob; only a cable in its notes ends that. On a PIANO it is the real thing: it works the foot there, so PEDAL on it goes to up.
// A knob, slider or wheel with a cable in its notes plucks a step of the scale (or of the chord) each time it gets to the next one.
// What comes in and which part it is: kit/midikeys.js. instruments/studio/midi.js brings every message here first (`take`).
import { fmt, getParam } from '../kit/params.js';
import { Hands, TIMES, TUNES } from './hands.js';
import { state, pitchOf, KNOBS, PADS, BUTTONS } from '../kit/midikeys.js';

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v)), of = id => () => state.v[id] ?? 0, many = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
const SAYS = { stop: 'STOP', play: 'PLAY', rec: 'REC', loop: 'LOOP', back: 'BACK', on: 'FORWARD', click: 'CLICK', tap: 'TAP' };
// a slot number is saved: grows at the END
export const HANDS = [
  { id: 'keys', name: 'keys', sign: 'keys' }, { id: 'low', name: 'low keys', sign: 'low keys' }, { id: 'vel', name: 'how hard', sign: 'how hard', of: of('vel') }, { id: 'after', name: 'pressing on', sign: 'pressing on', of: of('after') }, { id: 'pedal', name: 'pedal', sign: 'pedal', of: of('pedal') },
  { id: 'bend', name: 'pitch wheel', sign: 'bend', both: true, of: of('bend') }, { id: 'mod', name: 'mod wheel', sign: 'mod', of: of('mod') },
  ...many(KNOBS, i => ({ id: `k${i}`, name: `knob ${i}`, sign: '', of: of(`k${i}`) })), ...many(KNOBS, i => ({ id: `f${i}`, name: `slider ${i}`, sign: '' + i, of: of(`f${i}`) })), ...many(PADS, i => ({ id: `p${i}`, name: `pad ${i}`, sign: '', of: of(`p${i}`) })),
  ...BUTTONS.map(id => ({ id, name: SAYS[id], sign: SAYS[id].toLowerCase(), of: of(id) })), { id: 'dial', name: 'big dial', sign: 'turn', of: of('dial') }, { id: 'push', name: 'big dial, pushed', sign: 'push', of: of('push') },
];
export const slotOf = id => HANDS.findIndex(h => h.id === id);
export const TOUCH = { soft: .6, normal: 1, hard: 1.7, 'all the same': 0 }, noteName = n => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][n % 12] + (Math.floor(n / 12) - 1);
const N = Object.fromEntries(HANDS.map((h, i) => [h.id, i])), RUN = 12, DRUM = [0, 1, 3, 4, 5, 2];      // RUN: how many notes a knob goes over. DRUM: kick, snare, hats, tom, clap

export class MidiKeys extends Hands {
  static type = 'midikeys'; static family = 'mover'; static sends = true; static hands = true;
  static slots = HANDS.length; static list = HANDS; static first = 0;
  static params() {
    return [
      { id: 'on', label: 'midi keyboard', options: ['off', 'on'], default: 1 },
      { id: 'split', label: 'split', min: 24, max: 96, step: 1, default: 60, fmt: noteName },
      { id: 'oct', label: 'octave', min: -3, max: 3, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'touch', label: 'touch', options: Object.keys(TOUCH), default: 1 },
      { id: 'smooth', label: 'smooth', min: 0, max: 1, default: .1, fmt: fmt.pct },
      { id: 'time', label: 'in time', options: Object.keys(TIMES), default: 0 },
      { id: 'tune', label: 'notes from the', options: TUNES, default: 0 },
      ...HANDS.map((h, i) => ({ id: `amt${i + 1}`, label: `${h.name} amount`, min: -1, max: 1, bipolar: true, default: 1, fmt: v => (v > 0 ? '+' : '') + fmt.pct(v) })),
    ];
  }
  under = new Set(); kept = new Set(); high = { keys: .5, low: .5 }; idle = {}; last = null; walk = 0; pressed = new Set();      // under: keys a finger is on, kept: those only the pedal still holds
  constructor(host, p, opts) { super(host, p, opts); this.unsubs.push(p.on.on(() => { this.letGo(); this.under.clear(); this.kept.clear(); this.feet(false); })); }
  // the pedals of the PIANOs the keys play. One whose PEDAL has a cable in it is worked by that
  feet(on) {
    if (!on) { for (const d of this.pressed) d.foot(false); this.pressed.clear(); return; }
    for (const slot of [N.keys, N.low]) for (const to of this.plays.get(slot) ?? []) if (to?.type === 'pianos' && to.dev && !to.p.pedal.span && !this.pressed.has(to.dev)) { to.p.pedal.set(0, 'ui'); to.dev.foot(true); this.pressed.add(to.dev); }
  }
  plugged(id) { return !!this.opts.links?.[N[id]] || this.host.handsOf(this.id).some(h => h[0] === N[id]); }
  loud(v) { const t = TOUCH[this.p.touch.option]; return t ? clamp(v ** t, .05) : .8; }

  // a message for this part: true = it is played here, so nobody else takes it
  take(m) {
    const { host } = this; if (!this.p.on.value) return false;
    const plays = this.plays = new Map(); for (const [slot, id] of host.handsOf(this.id)) plays.set(slot, [...(plays.get(slot) ?? []), host.inst.get(id)]);
    for (const [key, n] of [...this.sounding]) if (!plays.has(n.slot)) this.up(key);
    const has = id => plays.has(N[id]), { part, v } = m;
    if (m.kind === 'key') {
      const key = 'n' + m.n, low = has('low') && m.n < this.p.split.value ? 'low' : 'keys', of = [...this.sounding.keys()].filter(k => k.endsWith(':' + key));
      if (!m.v) { this.under.delete(key); if (state.pedal && !has('pedal')) { if (of.length) this.kept.add(key); } else of.forEach(k => this.up(k)); return of.length > 0; }
      this.high[low] = clamp((m.n - 21) / 87); if (!has(low) || !host.running) return false;
      this.under.add(key); this.kept.delete(key); this.down(N[low], key, m.n, this.loud(v)); this.sounding.get(`${N[low]}:${key}`).exact = true; return true;
    }
    if (part === 'pedal' && host.linksOf(this.id).some(l => l[0] === N.pedal && getParam(l[1])?.gate)) host.modulate();      // a sustain pedal doesn't wait for the next round of the knobs
    if (part === 'pedal' && !has('pedal')) { this.feet(state.pedal && host.running); if (!state.pedal) { for (const key of this.kept) for (const k of [...this.sounding.keys()]) if (k.endsWith(':' + key)) this.up(k); this.kept.clear(); } return false; }
    if (!has(part) || !host.running) return this.plugged(part);
    if (m.kind === 'hit') { const i = /^p(\d+)/.exec(part)?.[1] - 1, d = i >= 0 ? i : BUTTONS.includes(part) ? BUTTONS.indexOf(part) : 0; if (v) this.down(N[part], 'hit', d, i >= 0 ? this.loud(v) : .8); else this.up(`${N[part]}:hit`); return true; }
    if (m.kind === 'press') { for (const to of plays.get(N[part])) to.dev?.bite?.(v); return true; }
    // turned: the next note when it gets to the next step. It rings for a moment and ends when the hand rests
    const key = `${N[part]}:turn`, x = part === 'dial' ? (this.walk = clamp(this.walk + Math.sign(m.by ?? 1), 0, RUN - 1)) : (part === 'bend' ? (v + 1) / 2 : v) * (RUN - 1), was = this.idle[key], d = Math.round(x);
    if (part === 'bend' && Math.abs(v) < .06) { this.up(key); if (was) was.d = null; return true; }
    if (was?.d === d || (was?.d != null && Math.abs(x - was.d) < .6)) return true;
    clearTimeout(was?.off); this.down(N[part], 'turn', d, .75); this.idle[key] = { d, off: setTimeout(() => this.up(key), 450) }; return true;
  }
  pitch(to, d, t) { return this.exact(d) ? pitchOf(d, this.host.home(), this.host.tuning(to).oct) : super.pitch(to, d, t); }
  exact(d) { return this.now === N.keys || this.now === N.low; }
  fire(n, t, again) { this.now = n.slot; super.fire(n, t, again); }
  drum(n) { return n.slot <= N.low ? { 0: 0, 2: 1, 4: 3, 5: 4, 7: 5, 9: 2 }[n.d % 12] ?? 1 : DRUM[n.d % 6]; }

  // 50 times a second, for the knobs
  advance(now) {
    const dt = Math.min(.1, now - (this.last ?? now)), soft = this.p.smooth.value, by = soft < .01 ? 1 : 1 - Math.exp(-dt / (soft * soft * 1.5 + .004)); this.last = now;
    HANDS.forEach((h, i) => { const to = h.of ? h.of() : this.high[h.id]; this.vals[i] += (clamp(to, -1) - this.vals[i]) * by; }); this.value = this.vals[0];
  }
  // a switch (the sustain of a PIANO) gets what the hand says, not how it glides there
  out(slot, to) { return to?.gate ? HANDS[slot].of?.() ?? this.vals[slot] : super.out(slot); }
  allNotesOff() { for (const q of Object.values(this.idle)) clearTimeout(q.off); this.idle = {}; this.under.clear(); this.kept.clear(); this.feet(false); super.allNotesOff(); }
}
