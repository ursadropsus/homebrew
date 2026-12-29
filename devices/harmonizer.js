// HARMONIZER: sing into it and you're a choir: copies of your own voice on the notes of a chord, and your own voice brought in tune. Hearing and singing are both in
// 'hb-harmonizer' (kit/worklets/harmonizer.js); here are the microphone, the cable in its IN, and what the chord is.
// The chord (CHORD FROM): the keys that are held, else what the rack plays (host.chordFor), else one it finds under your note. In that last case it tells the others (says), so they follow you.
// HEARS on a whole song: a mix has no single pitch, so nothing waits for one: a vocoder that is always open, with the chord read from the music (it tells that one too).
// The microphone is only asked for when it's pressed, never remembered, and let go when the rack stops. With it off, IN is heard (opts.hears + from, as on STRIKE).
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';
import { seven } from './harmony.js';

// both grow at the END
export const FROM = { auto: 'the keys you hold or what is plugged into NOTES, else the chord the rack plays, else one found under your note, or in the song', you: 'always one found under your note, or in the song', keys: 'only the keys you hold or what is plugged into NOTES: no key, no choir' };
export const LAYINGS = { close: 'round your note, as near as they fit', open: 'wider, with gaps between them', wide: 'over three octaves', fifths: 'only roots and fifths: bare and big', along: 'they move with every note you sing, a third above and below', 'one note': 'all on your own note' };
const LAYERS = ['you', 'correct', 'double', 'chord', 'low', 'high', 'air'], pct = (id, label, d, f = fmt.pct) => ({ id, label, min: 0, max: 1, default: d, fmt: f });
const near = (v, a) => Math.abs(v - a) < .03;

export class Harmonizer extends Device {
  static type = 'harmonizer';
  static family = 'instrument';
  static worklets = ['harmonizer'];
  static playable = true;        // takes notes, but is never picked by itself: without a voice it's silent
  many = true;                   // CHORDS gives it the whole chord
  bowed = true;                  // a LOOM holds a note for as long as its thread stays up
  static params() {
    return [
      pct('sound', 'sound', 0, v => (near(v, 0) ? 'a choir of you' : near(v, .5) ? 'tight machine' : near(v, 1) ? 'glass' : v < .5 ? `choir ${Math.round(100 - v * 200)}%` : `glass ${Math.round(v * 200 - 100)}%`)),
      pct('you', 'you', .8), pct('correct', 'correct', .55, v => (v < .02 ? 'as you sing' : v > .98 ? 'locked to the note' : fmt.pct(v))),
      pct('double', 'double', .35), pct('chord', 'chord', .8), pct('low', 'low', .5), pct('high', 'high', .3), pct('air', 'air', .15),
      { id: 'by', label: 'chord from', options: Object.keys(FROM), default: 0, detail() { return FROM[this.option]; } },
      { id: 'lay', label: 'spread', options: Object.keys(LAYINGS), mod: true, default: 0, detail() { return `${this.option} · ${LAYINGS[this.option]}`; } },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: Object.keys(SCALES).indexOf('major') },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      pct('glide', 'glide', .3), pct('room', 'room', .35), pct('level', 'level', .7),
      { id: 'hold', label: 'hold', options: ['off', 'on'], default: 0 },
      { id: 'song', label: 'hears', options: ['one voice', 'a whole song'], default: 0 },
      { id: 'from', label: 'in', min: 0, max: 24, step: 1, mod: false, default: 0, fmt: v => (v ? 'channel ' + v : 'the microphone') },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); const ac = this.ac;
    this.keys = new Map(); this.seen = null; this.mic = null; this.rackNow = ''; this.tuneNow = JSON.stringify(this.tune());
    this.node = this.track(new AudioWorkletNode(ac, 'hb-harmonizer', { outputChannelCount: [2], processorOptions: { set: this.knobs(), tune: this.tune() } }));
    this.lvl = this.gain(0); this.wet = this.gain(0); this.hall = ac.createConvolver(); this.hall.buffer = hallOf(ac); this.cut = this.biquad('highpass', 220);
    this.node.connect(this.lvl); this.node.connect(this.cut).connect(this.hall).connect(this.wet).connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl }; this.ins.notes = { kind: 'note', node: this };
    // a moment of delay: if cables ever go in a circle, the browser would silence all of it without one
    this.ear = ac.createDelay(0.05); this.ear.delayTime.value = 0.003; this.ear.connect(this.node);
    this.node.port.onmessage = ({ data: m }) => { const was = !!this.seen?.v; this.seen = m; if (m.v !== was) host.noted?.(this.id, m.v, ac.currentTime); };
    this.unsubs.push(host.onKey?.(() => this.retune()) ?? (() => {})); this.watch();
  }
  knobs() { return Object.fromEntries(['sound', ...LAYERS, 'glide', 'hold', 'song'].map(k => [k, this.p[k].value])); }
  // the scale that is heard in the rack if somebody plays in one, else its own
  tune() {
    const { host, p } = this, heard = host.harmony?.(this.id) ?? p.scale, own = heard === p.scale, name = heard.option, all = seven(name) ?? null;
    return { home: host.home(), scale: own ? SCALES[name] : all, seven: all?.length === 7 ? all : SCALES.major, by: p.by.value, lay: p.lay.value };
  }
  say(m) { this.node.port.postMessage(m); }
  retune() { const t = this.tune(), is = JSON.stringify(t); if (is === this.tuneNow) return; this.tuneNow = is; this.say({ tune: t }); }
  apply() {
    if (!this.lvl) return; const { p } = this; this.to(this.lvl.gain, p.level.value ** 2 * 2.4, .04); this.to(this.wet.gain, p.room.value * 2, .06); this.retune();
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; if (!this.gone) this.say({ set: this.knobs() }); }); }      // several knobs at once are one message
  }
  // ---------- the chord ----------
  noteOn(id, hz, at = 0) { if (!this.host.running) return false; this.keys.set(id, hz); this.say({ on: String(id), hz, at }); return true; }
  noteOff(id, at = 0) { if (this.keys.delete(id)) this.say({ off: String(id), at }); }
  allNotesOff() { this.keys.clear(); this.say('hush'); }
  vibrato() {}
  step(s, t) {
    this.asking = true; const said = this.host.chordFor?.(this.id, s)?.chord ?? null; this.asking = false;
    const is = said ? said.join() : ''; if (is !== this.rackNow) { this.rackNow = is; this.say({ rack: said, at: t }); } this.retune();
  }
  // the chord it found itself, for whoever wants to play along with a singer
  says() { const c = this.seen?.chord; return !this.asking && (c?.from === 'you' || c?.from === 'song') && this.singing ? c.pcs : null; }
  get singing() { const s = this.seen; if (s && (s.v || s.held > .1)) this.last = this.ac.currentTime; return this.last != null && this.ac.currentTime - this.last < 3; }

  // ---------- what it hears ----------
  // → 'ok', or why not
  async listen(on) {
    if (!on) { this.closeMic(); return 'ok'; }
    if (this.mic) return 'ok';
    if (!navigator.mediaDevices?.getUserMedia) return 'none';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (this.gone || this.mic) { stream.getTracks().forEach(t => t.stop()); return 'ok'; }
      this.untap(); this.mic = { stream, node: this.ac.createMediaStreamSource(stream) }; this.mic.node.connect(this.ear);
      stream.getAudioTracks()[0]?.addEventListener('ended', () => this.closeMic()); return 'ok';
    } catch (e) { return e?.name === 'NotAllowedError' ? 'refused' : 'none'; }
  }
  closeMic() { if (!this.mic) return; this.mic.node.disconnect(); this.mic.stream.getTracks().forEach(t => t.stop()); this.mic = null; }
  tick() {
    if (this.mic) return;
    const { host, p } = this, [source] = this.opts.hears ?? [], from = source ?? (p.from.value ? `ch${p.from.value}` : null), loop = from && (from === this.id || host.upstream?.(from).includes(this.id));
    const node = (!from || loop ? null : source ? host.inst.get(source)?.dev?.outs.out?.node : host.listen(p.from.value)) ?? null; if (node === this.tap) return;
    this.untap(); this.tap = node; node?.connect(this.ear);
  }
  untap() { if (this.tap) { try { this.tap.disconnect(this.ear); } catch {} } this.tap = null; }
  get listening() { return !!this.mic || !!this.tap; }
  dispose() { this.gone = true; this.untap(); this.closeMic(); this.ear.disconnect(); for (const n of [this.cut, this.hall, this.wet]) n.disconnect(); super.dispose(); }
}

// a room of two seconds that gets darker as it fades: made once per sound card
const halls = new Map();
function hallOf(ac) {
  const sr = ac.sampleRate; if (halls.has(sr)) return halls.get(sr); const n = Math.round(sr * 2.1), b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr }); let seed = 5; const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const t = i / n; low += (r() - low) * (.55 * (1 - t) ** 2 + .06); d[i] = low * Math.exp(-6.9 * t) * Math.min(1, i / (sr * .019)); } }
  halls.set(sr, b); return b;
}
