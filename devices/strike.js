// STRIKE: things that ring when they're hit, plucked, bowed or scraped: a string, a bar, a plate, a bell, a skin, a tube.
// The sound is in the 'hb-strike' worklet (kit/worklets/strike.js), the things themselves are tables in objects.js.
// Notes in by id, like the lead: noteOn(id, hz, at, loud) / noteOff(id, at); loud (0..1) is how much of HOW HARD it's hit with. A hit rings out by itself; bow and scrape go on while
// the note is held. Its IN: any sound strikes the notes played last. That cable takes the sound straight from the module it
// comes from (before its mixer channel), so a muted DRUMS still plays the bell.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { CHORDS, chordHz } from './chords.js';
import { SCALES, keyOf } from './melody.js';
import { THING_NAMES, HITTERS, tables } from './objects.js';

export const BOW = HITTERS.indexOf('bow');          // from here on: hitters that go on for as long as the note

export class StrikeBox extends Device {
  static type = 'strike';
  static family = 'instrument';
  many = true;                     // every note rings on its own (MARBLES asks)
  static params() {
    return [
      { id: 'thing', label: 'thing', options: THING_NAMES, mod: true, default: 0 },
      { id: 'hit', label: 'hit with', options: HITTERS, mod: true, default: 0 },
      { id: 'where', label: 'where', min: 0, max: 1, default: 0.3, fmt: v => (v < 0.02 ? 'edge' : v > 0.98 ? 'middle' : fmt.pct(v)) },
      { id: 'force', label: 'how hard', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'ring', label: 'ring time', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'bright', label: 'brightness', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'size', label: 'size', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'chord', label: 'chord', options: Object.keys(CHORDS), mod: true, default: 0 },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 4 },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'damp', label: 'stop when let go', options: ['off', 'on'], default: 0 },
      { id: 'from', label: 'in', min: 0, max: 24, step: 1, mod: false, default: 0, fmt: v => (v ? 'channel ' + v : 'nothing') },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-strike', { outputChannelCount: [2], processorOptions: { things: tables(), first: [{ set: this.knobs() }] } }));
    this.lvl = this.gain(0);
    this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.ins.notes = { kind: 'note', node: this };
    // a moment of delay: if cables ever go in a circle, the browser would silence all of it without one
    this.ear = this.ac.createDelay(0.05); this.ear.delayTime.value = 0.003; this.ear.connect(this.node);
    this.held = [];              // [{ id, hz }], as on the lead
    this.sounding = new Map();   // note id → the pitches it struck
    this.hits = [];              // for the picture: [{ t, kind, where, side }], the last ones and those still to come
    this.side = 0;               // which side of the middle it's hit on (an angle): where the thing was last clicked
    this.swing = null;           // how far each mode swings right now: { thing, hz, level, swing, … } from the worklet
    this.node.port.onmessage = ({ data }) => { if (data.oops) console.warn('STRIKE: the sound broke and was reset'); else this.swing = data.level ? data : null; };
    this.unsubs.push(p.oct.on(() => this.rest()), host.onKey?.(() => this.rest()) ?? (() => {}));
    this.rest();
    this.watch([p.thing, p.where, p.force, p.ring, p.bright, p.size, p.level]);
  }
  knobs() { const { p } = this; return { thing: p.thing.value, ...Object.fromEntries(['where', 'force', 'ring', 'bright', 'size'].map(k => [k, p[k].value])) }; }
  say(m) { this.node.port.postMessage(m); }
  apply() {
    this.to(this.lvl.gain, this.p.level.value ** 2 * 1.6, 0.04);
    // several knobs can move at once (cables do, 50 times a second): one message for all
    this.due ??= queueMicrotask(() => { this.due = null; this.say({ set: this.knobs() }); }) ?? true;
  }
  // the bow was drawn to another place, maybe across the middle
  move() { this.say({ set: { ...this.knobs(), around: this.side } }); }
  // the note it has before anyone has played one
  base() { return keyOf(this.host.home(), this.p).degreeHz(0); }
  rest() { this.last = null; this.say({ home: this.base() }); }
  // the note a click on the thing plays
  again() { return this.last ?? this.base(); }

  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running) return false;
    const { p } = this, t = Math.max(at, this.ac.currentTime + 0.003), kind = p.hit.value, notes = chordHz(p.chord.option, hz, this.host.home(), p);
    this.letGo(id, t, notes);
    this.held = [...this.held.filter(h => h.id !== id), { id, hz }];
    this.sounding.set(id, notes);
    this.last = hz;
    for (const f of notes) this.say({ at: t, hz: f, kind, force: p.force.value * loud, where: p.where.value, around: this.side, amp: 1 / Math.sqrt(notes.length) });
    this.hits.push({ t, kind, where: p.where.value, side: this.side });
    if (this.hits.length > 40) this.hits.shift();
    this.host.noted?.(this.id, true, t);
    return true;
  }
  // lift the bow (a hit just rings on), with a hand on the thing if it has to stop. keep: pitches that go on
  letGo(id, t, keep = []) {
    const stop = !!this.p.damp.value, others = [...this.sounding].flatMap(([k, notes]) => (k === id ? [] : notes));
    for (const f of this.sounding.get(id) ?? []) if (!keep.includes(f) && !others.includes(f)) this.say({ off: f, at: t, stop });
    this.sounding.delete(id);
  }
  noteOff(id, at = 0) {
    if (!this.held.some(h => h.id === id)) return;
    const t = Math.max(at, this.ac.currentTime);
    this.held = this.held.filter(h => h.id !== id);
    this.letGo(id, t);
    this.host.noted?.(this.id, false, t);
  }
  allNotesOff() {
    for (const h of [...this.held]) this.host.noted?.(this.id, false, this.ac.currentTime);
    this.held = []; this.sounding.clear(); this.hits = [];
    this.say({ still: 0 });
  }
  vibrato() {}

  tick() { this.listen(); }
  // whatever is plugged into IN: a module's own sound, or a whole mixer channel
  listen() {
    const { host, p } = this, [source] = this.opts.hears ?? [], from = source ?? (p.from.value ? `ch${p.from.value}` : null);
    const loop = from && (from === this.id || host.upstream?.(from).includes(this.id));
    const node = !from || loop ? null : source ? host.inst.get(source)?.dev?.outs.out?.node : host.listen(p.from.value);
    if ((node ?? null) === (this.heard ?? null)) return;
    const t = this.ac.currentTime, was = this.tap, before = this.heard;
    if (was) { was.gain.setTargetAtTime(0, t, 0.01); setTimeout(() => { try { before.disconnect(was); } catch {} was.disconnect(); }, 80); }
    this.heard = node ?? null; this.tap = null;
    if (!node) return;
    this.tap = this.gain(0);
    node.connect(this.tap).connect(this.ear);
    this.tap.gain.setTargetAtTime(1, t, 0.01);
  }
  dispose() { if (this.tap) { try { this.heard.disconnect(this.tap); } catch {} this.tap.disconnect(); } this.ear.disconnect(); super.dispose(); }
}
