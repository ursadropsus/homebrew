// ACCOMPANIST: sing into it and a small band plays along: a horsehead fiddle, a jaw harp, strings that ring by themselves, a shaman's drum.
// Made for throat singing (a steady low note with one of its overtones whistled on top), but any voice will do. Hearing and playing are both in
// 'hb-band' (kit/worklets/band.js); here are the microphone, the cable in its IN, and the notes it sends on: the melody it hears can play another instrument.
// The microphone is only asked for when MIC is pressed, and never remembered: after a reload it's off. With it off, IN is heard (opts.hears + from, as on STRIKE).
import { Player } from './sequencer.js';
import { fmt } from '../kit/params.js';

export const PLAYERS = ['fiddle', 'harp', 'strings', 'drum'];
const SETTLE = 45;                                            // ms a note has to last before it's sent on: a voice slides

export class Accompanist extends Player {
  static type = 'band';
  static family = 'instrument';
  static params() {
    const level = (id, label) => ({ id, label, min: 0, max: 1, default: 0.7, fmt: fmt.pct });
    return [
      { id: 'on', label: 'band plays', options: ['off', 'on'], default: 1 },
      level('fiddle', 'fiddle'), level('harp', 'jaw harp'), level('strings', 'strings'), level('drum', 'drum'),
      { id: 'sens', label: 'sensitivity', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'voice', label: 'your voice', min: 0, max: 1, default: 0, fmt: v => (v ? fmt.pct(v) : 'not heard') },
      { id: 'energy', label: 'energy', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'follow', label: 'follow', min: 0, max: 1, default: 0.7, fmt: v => (v > 0.95 ? 'like a shadow' : v < 0.05 ? 'goes its own way' : fmt.pct(v)) },
      { id: 'tune', label: 'tuned to', options: ['your voice', 'the rack'], mod: false, default: 0 },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
      { id: 'from', label: 'in', min: 0, max: 24, step: 1, mod: false, default: 0, fmt: v => (v ? 'channel ' + v : 'the microphone') },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-band', { outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0); this.node.connect(this.lvl);
    this.self = this.gain(0); this.self.connect(this.lvl);     // your own voice, from the microphone only
    this.outs.out = { kind: 'audio', node: this.lvl };
    // a moment of delay: if cables ever go in a circle, the browser would silence all of it without one
    this.ear = this.ac.createDelay(0.05); this.ear.delayTime.value = 0.003; this.ear.connect(this.node);
    this.seen = null; this.mic = null; this.singing = false;
    this.node.port.onmessage = ({ data: m }) => {
      if (m.note !== undefined) this.heardNote(m);
      else if (m.harm) { this.seen = m; if (m.voiced !== this.singing) { this.singing = m.voiced; host.noted?.(this.id, m.voiced, this.ac.currentTime); } }
    };
    this.unsubs.push(host.onKey?.(() => this.apply()) ?? (() => {}));
    this.watch();
  }
  knobs() { const { p, host } = this; return { home: host.home(), ...Object.fromEntries(['on', ...PLAYERS, 'sens', 'energy', 'follow', 'tune'].map(k => [k, p[k].value])) }; }
  say(m) { this.node.port.postMessage(m); }
  apply() {
    if (!this.lvl) return;
    this.to(this.lvl.gain, this.p.level.value ** 2 * 2.2, 0.04); this.to(this.self.gain, this.p.voice.value ** 2 * 3, 0.04);
    this.due ??= queueMicrotask(() => { this.due = null; this.say({ set: this.knobs() }); }) ?? true;      // cables move several knobs at once: one message for all
  }
  step(s, t) { this.say({ beat: { at: t, s } }); }
  pluck(i) { this.say({ pluck: i }); }
  // the melody, for whoever is plugged into NOTES
  heardNote({ note, loud }) {
    clearTimeout(this.soon);
    this.soon = setTimeout(() => { const t = this.ac.currentTime + 0.004; if (note && this.p.on.value) this.play(note, t, null, loud); else this.rest(t); }, SETTLE);
  }

  // ---------- what it hears ----------
  // → 'ok', or why not
  async listen(on) {
    if (!on) { this.closeMic(); return 'ok'; }
    if (this.mic) return 'ok';
    if (!navigator.mediaDevices?.getUserMedia) return 'none';
    try {
      // exactly as it hears: what cleans up a phone call takes the whistle for noise
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (this.gone) { stream.getTracks().forEach(t => t.stop()); return 'ok'; }
      this.untap();
      this.mic = { stream, node: this.ac.createMediaStreamSource(stream) }; this.mic.node.connect(this.ear); this.mic.node.connect(this.self);
      stream.getAudioTracks()[0]?.addEventListener('ended', () => this.closeMic());
      return 'ok';
    } catch (e) { return e?.name === 'NotAllowedError' ? 'refused' : 'none'; }
  }
  closeMic() { if (!this.mic) return; this.mic.node.disconnect(); this.mic.stream.getTracks().forEach(t => t.stop()); this.mic = null; }
  tick() {
    if (this.mic) return;
    const { host, p } = this, [source] = this.opts.hears ?? [], from = source ?? (p.from.value ? `ch${p.from.value}` : null);
    const loop = from && (from === this.id || host.upstream?.(from).includes(this.id));
    const node = (!from || loop ? null : source ? host.inst.get(source)?.dev?.outs.out?.node : host.listen(p.from.value)) ?? null;
    if (node === this.tap) return;
    this.untap(); this.tap = node; node?.connect(this.ear);
  }
  untap() { if (this.tap) { try { this.tap.disconnect(this.ear); } catch {} } this.tap = null; }
  get listening() { return !!this.mic || !!this.tap; }
  allNotesOff() { super.allNotesOff(); this.say?.('hush'); }
  silence() { clearTimeout(this.soon); super.silence(); }
  dispose() { this.gone = true; this.untap(); this.closeMic(); this.ear.disconnect(); super.dispose(); }
}
