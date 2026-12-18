// Studio host: a rack of device instances you can add and remove, mixed on channel strips.
// No DOM. Params are declared as soon as a device is added (its panel needs them);
// audio nodes are built on the first start, and for later additions straight away.
//
//  routing (automatic, Reason-style):
//    channel: sources → fx … → strip ─┬→ master
//                                     └ send → space bus → space fx … → master
//    master (PIP-OUT): volume → send → master fx … → return → tilt → comp → speakers
import { define, undefine, getParam } from '../../kit/params.js';
import { declare, fullId, Graph, RACK_FORMAT } from '../../kit/device.js';
import { createRecorder } from '../../kit/recorder.js';
import { Blip } from '../../devices/blip.js';
import { Puff } from '../../devices/puff.js';
import { Air } from '../../devices/air.js';
import { Ensemble } from '../../devices/ensemble.js';
import { Nebula } from '../../devices/nebula.js';
import { PipOut } from '../../devices/pipout.js';
import { Melody, SCALES } from '../../devices/melody.js';
import { Sprout } from '../../devices/sprout.js';
import { Zap } from '../../devices/zap.js';
import { Drums } from '../../devices/drums.js';
import { Sequencer } from '../../devices/sequencer.js';
import { Delay, Drive, Eq, Compressor } from '../../devices/effects.js';
import { Lfo } from '../../devices/lfo.js';
import { Envelope } from '../../devices/envelope.js';
import { Arpeggiator } from '../../devices/arp.js';
import { Follower } from '../../devices/follower.js';
import { Poly } from '../../devices/poly.js';
import { PitchShift } from '../../devices/pitch.js';
import { Sampler } from '../../devices/sampler.js';
import { sampleStore } from '../../kit/samples.js';
import { Channel, Bus } from '../../devices/mixer.js';

export const TYPES = { blip: Blip, air: Air, sprout: Sprout, melody: Melody, puff: Puff, ensemble: Ensemble, nebula: Nebula, zap: Zap,
  drums: Drums, seq: Sequencer, delay: Delay, drive: Drive, eq: Eq, comp: Compressor, lfo: Lfo, sampler: Sampler, env: Envelope, arp: Arpeggiator,
  poly: Poly, pitch: PitchShift, follow: Follower };
const SOURCE_FAMILIES = ['voice', 'instrument'];
// devices that play notes: the keyboard and sequencers can drive them
const PLAYABLE = ['melody', 'sampler', 'poly'];
export const isPlayable = type => PLAYABLE.includes(type);
export const isMover = type => TYPES[type].family === 'mover';
export const isSource = type => SOURCE_FAMILIES.includes(TYPES[type].family);
// new voices start on a chord (root, fifth, octave, …) so a few added in a row sound good
const VOICE_START = [[55, 0.7, 2], [82.5, 0.55, 1], [110.4, 0.45, 0], [164.6, 0.35, 1]];
const DEFAULT_OPTS = {
  blip: n => { const [hz, level, wave] = VOICE_START[(n - 1) % 4]; return { ownShape: true, on: 1, hz, level, wave }; },
  // each new texture starts on a different sound
  sprout: n => ({ tex: ['glass', 'waves', 'choir', 'stars', 'bowl', 'radio'][(n - 1) % 6] }),
};

export class Studio extends EventTarget {
  constructor({ space = '' } = {}) {
    super();
    this.samples = sampleStore(space);
    this.ac = null;
    this.running = false;
    this.inst = new Map();      // id → { id, type, prefix, n, opts, p, dev, x, y }
    this.channels = [];         // [{ id, sources: [ids], fx: [ids], p, dev }]
    this.spaceFx = [];          // ids on the space (send) bus
    this.masterFx = [];         // ids in the master insert
    this.counts = {};
    this.keyHz = define({ id: 'key', label: 'key', mod: false, min: 30, max: 480, curve: 'log', default: 55, coarse: 1 / 48, fine: 1 / 4800,
      fmt: hz => fmt0(hz), detail() { return fmt0(this.value); } });
    this.master = { id: 'master', p: declare(PipOut, 'master') };
    // ---- clock: 16th notes, handed out a little ahead of time to every device with step() ----
    this.tempo = define({ id: 'tempo', label: 'tempo', min: 40, max: 200, step: 1, default: 84, fmt: v => v + ' bpm' });
    this.swing = define({ id: 'swing', label: 'swing', min: 0, max: 0.6, default: 0, fmt: v => Math.round(v * 100) + '%' });
    this.beat = { step: 0, next: null, heard: [] };
    this.keyHz.on(() => this.dispatchEvent(new Event('key')));
  }

  // ---------- key (host service) ----------
  home() { let r = this.keyHz.value; while (r < 130) r *= 2; while (r >= 260) r /= 2; return r; }
  textureScale() {
    const lead = [...this.inst.values()].find(i => i.type === 'melody');
    return (lead && SCALES[lead.p.scale.option]) || SCALES['minor pent'];
  }
  textureHz(d, oct = 0) {
    const s = this.textureScale(), n = s.length, o = Math.floor(d / n);
    return this.home() * 2 ** (oct + (s[((d % n) + n) % n] + 12 * o) / 12);
  }
  onKey(fn) { this.addEventListener('key', fn); return () => this.removeEventListener('key', fn); }

  // ---------- clock ----------
  clock(now, until) {
    const b = this.beat;
    if (!this.running) return;
    if (b.next == null || b.next < now - 0.1) b.next = now + 0.06;      // start, or catch up after a stall
    while (b.next < until) {
      const dur = 15 / this.tempo.value, t = b.next + (b.step % 2 ? this.swing.value * dur * 0.66 : 0), s = b.step;
      for (const i of this.inst.values()) i.dev?.step?.(s, t, dur);
      b.heard.push({ s, t });
      if (b.heard.length > 32) b.heard.shift();
      b.step++;
      b.next += dur;
    }
  }
  // restart the beat right now, unless something is following it (then: false, wait for the next step)
  downbeat() {
    const follows = i => (i.type === 'lfo' && i.p.sync.value) || (i.type === 'env' && i.p.trigger.option.startsWith('every'));
    if (!this.running || this.rhythmic() || [...this.inst.values()].some(i => i.p.on?.value && follows(i))) return false;
    const now = this.ac.currentTime;
    Object.assign(this.beat, { step: 0, next: now + 0.01, heard: [] });
    setTimeout(() => this.clock(now, now + 0.15));     // after the key is registered
    return true;
  }
  // the 16th note being heard right now (-1 when stopped), for playheads
  heardStep() {
    if (!this.running) return -1;
    const t = this.ac.currentTime;
    return this.beat.heard.findLast(x => x.t <= t)?.s ?? -1;
  }
  // which device a sequencer plays: the one it was added to, else the first that takes notes
  seqTarget(id) {
    const want = this.inst.get(this.inst.get(id)?.opts.target);
    return want && isPlayable(want.type) ? want : [...this.inst.values()].find(i => isPlayable(i.type)) ?? null;
  }
  // position in 16th notes since the start, without swing
  position(now) { const b = this.beat; return b.next == null ? 0 : b.step - (b.next - now) * this.tempo.value / 15; }

  // ---------- the player's notes: through an ARPEGGIATOR if one is on for that device ----------
  arpFor(inst) { return [...this.inst.values()].find(i => i.type === 'arp' && i.dev && i.p.on.value && this.seqTarget(i.id) === inst)?.dev; }
  press(inst, id, hz) {
    this.dispatchEvent(new CustomEvent('press', { detail: { type: inst.type, hz } }));
    const arp = this.arpFor(inst); if (arp) arp.press(id, hz); else inst.dev?.noteOn(id, hz);
  }
  lift(inst, id) { for (const i of this.inst.values()) if (i.type === 'arp') i.dev?.lift(id); inst.dev?.noteOff(id); }
  // devices report their notes and drum hits here, with exact times; envelopes listen
  noted(id, on, t) { for (const i of this.inst.values()) if (i.type === 'env') i.dev?.note(id, on, t || this.ac.currentTime); }
  struck(track, t) { for (const i of this.inst.values()) if (i.type === 'env') i.dev?.hit(track, t); }

  // ---------- cables from LFOs and ENVELOPEs to knobs ----------
  link(id, slot, param) {
    const inst = this.inst.get(id);
    if (!inst) return;
    inst.opts.links = Object.assign([null, null, null, null], inst.opts.links, { [slot]: param });
    this.dispatchEvent(new Event('links'));
  }
  // add up what every LFO and ENVELOPE does to every linked knob
  modulate() {
    const sums = new Map();
    if (this.running) {
      const now = this.ac.currentTime, pos = this.position(now);
      for (const i of this.inst.values()) {
        if (!isMover(i.type) || !i.dev || !i.p.on.value) continue;
        i.dev.advance(now, pos);
        i.opts.links?.forEach((id, slot) => {
          const p = id && getParam(id);
          if (!p?.canMod) return;
          const s = sums.get(p) ?? { v: 0, down: 0, up: 0 }, d = i.dev.depth(slot), [down, up] = i.dev.reach(d);
          s.v += d * i.dev.value; s.down += down; s.up += up;
          sums.set(p, s);
        });
      }
    }
    for (const p of this.moved ?? []) if (!sums.has(p)) p.setMod(0);
    for (const [p, s] of sums) p.setMod(s.v, s.down, s.up);
    this.moved = [...sums.keys()];
  }

  // a meter to read: 0 = the whole mix, n = the nth mixer row
  listen(n) { return n ? this.channels.find(c => +c.id.slice(2) === n)?.dev?.meter : this.analyser; }

  // ---------- for the sampler ----------
  rhythmic() { return [...this.inst.values()].some(i => i.p.on?.value && (['drums', 'seq'].includes(i.type) || (i.type === 'arp' && i.dev?.keys.size))); }
  // when a recording should start: on the next bar if there's a beat, else right away
  nextBar() {
    const now = this.ac.currentTime, b = this.beat;
    if (!this.rhythmic() || b.next == null) return now + 0.05;
    const dur = 15 / this.tempo.value;
    let t = b.next + ((16 - (b.step % 16)) % 16) * dur;
    if (t - 16 * dur > now + 0.03) t -= 16 * dur;        // that bar is scheduled but not heard yet
    return t;
  }
  // 0 = the whole mix, n = the nth mixer row
  sampleSource(n) { return n ? this.channels.find(c => +c.id.slice(2) === n)?.dev?.outs.out.node : this.master.dev.comp; }
  // the note a recording is based on: its lowest drone, else the key; folded next to the keyboard's octave
  sampleRoot(n) {
    const drones = [...this.inst.values()].filter(i => i.type === 'blip' && i.p.on.value && i.p.level.value > 0.05 && !this.channelOf(i.id)?.p.mute.value && (!n || +this.channelOf(i.id).id.slice(2) === n));
    const home = this.home();
    let hz = drones.length ? Math.min(...drones.map(i => i.p.pitch.base)) : home;
    while (hz < home / Math.SQRT2) hz *= 2;
    while (hz > home * Math.SQRT2) hz /= 2;
    return Math.round(69 + 12 * Math.log2(hz / 440));
  }

  // ---------- devices ----------
  nextN(type) { return (this.counts[type] = (this.counts[type] || 0) + 1); }
  // add a device. where: { channel } puts an effect on that channel; { bus: 'space' | 'master' }
  add(type, { id, n, opts, params, where, x, y } = {}) {
    const cls = TYPES[type];
    n ??= this.nextN(type);
    if (n > (this.counts[type] || 0)) this.counts[type] = n;
    id ??= `${type}${n}`;
    while (this.inst.has(id)) id = `${type}${(n = this.nextN(type))}`;
    opts = { ...DEFAULT_OPTS[type]?.(n), ...(type === 'nebula' && where?.bus === 'space' ? { wetOnly: true } : {}), ...opts, n, index: n - 1 };
    const inst = { id, type, prefix: id, n, opts, p: declare(cls, id, opts), dev: null, x, y, unsubs: [] };
    if (params) for (const [k, v] of Object.entries(params)) inst.p[k]?.set(v, 'restore');
    this.inst.set(id, inst);
    if (isSource(type)) {
      // new voices join a voice bank (a channel of DRONEs, up to four) so one filter covers them
      const bank = type === 'blip' && !where && this.channels.find(c => c.sources.length < 4 && c.sources.every(s => this.inst.get(s)?.type === 'blip'));
      const ch = (where?.channel && this.channels.find(c => c.id === where.channel)) || bank;
      if (ch) ch.sources.push(id);
      else this.addChannel([id]);
    } else if (['player', 'mover'].includes(cls.family)) { /* makes no sound: not on any channel */ }
    else if (where?.bus === 'space') this.spaceFx.push(id);
    else if (where?.bus === 'master') this.masterFx.push(id);
    else {
      const ch = this.channels.find(c => c.id === where?.channel) ?? this.channels.at(-1);
      if (ch) ch.fx.push(id); else this.masterFx.push(id);
    }
    if (this.ac) this.build(inst);
    this.rewire();
    this.changed();
    return inst;
  }
  addChannel(sources, { id, params } = {}) {
    id ??= `ch${this.nextN('ch')}`;
    const ch = { id, sources, fx: [], p: declare(Channel, id), dev: null };
    if (params) for (const [k, v] of Object.entries(params)) ch.p[k]?.set(v, 'restore');
    this.channels.push(ch);
    if (this.ac) ch.dev = this.make(Channel, ch);
    return ch;
  }
  remove(id) {
    const inst = this.inst.get(id);
    if (!inst) return;
    this.inst.delete(id);
    for (const list of [this.spaceFx, this.masterFx, ...this.channels.flatMap(c => [c.sources, c.fx])]) {
      const i = list.indexOf(id);
      if (i >= 0) list.splice(i, 1);
    }
    // a channel with no sources left goes too, with its effects
    for (const ch of this.channels.filter(c => !c.sources.length)) {
      this.channels.splice(this.channels.indexOf(ch), 1);
      ch.fx.forEach(f => this.remove(f));
      this.retire(ch);
    }
    this.rewire();
    this.retire(inst);
    this.changed();
  }
  // unplug first (cables fade out), then free the nodes and the params
  retire(obj) {
    obj.unsubs?.forEach(u => u());
    obj.level?.stop?.();
    const dev = obj.dev;
    setTimeout(() => dev?.dispose(), 120);
    Object.values(obj.p).forEach(p => undefine(p.id));
    // unplug cables that went to it
    const ids = new Set(Object.values(obj.p).map(p => p.id));
    for (const i of this.inst.values()) if (i.opts.links?.some(l => ids.has(l))) i.opts.links = i.opts.links.map(l => (ids.has(l) ? null : l));
  }
  // move an effect to another place: { channel, index } or { bus, index }
  moveFx(id, where) {
    for (const list of [this.spaceFx, this.masterFx, ...this.channels.map(c => c.fx)]) {
      const i = list.indexOf(id);
      if (i >= 0) list.splice(i, 1);
    }
    const list = where.bus === 'space' ? this.spaceFx : where.bus === 'master' ? this.masterFx : this.channels.find(c => c.id === where.channel).fx;
    list.splice(where.index ?? list.length, 0, id);
    this.rewire();
    this.changed();
  }
  channelOf(id) { return this.channels.find(c => c.sources.includes(id) || c.fx.includes(id)); }

  // ---------- audio ----------
  make(cls, obj) {
    const dev = new cls(this, obj.p, obj.opts || {});
    Object.assign(dev, { id: obj.id });
    return dev;
  }
  build(inst) { inst.dev = this.make(TYPES[inst.type], inst); if (inst.dev.ready) inst.dev.ready(); }

  async init() {
    const ac = (this.ac = new AudioContext({ latencyHint: 'interactive' }));
    await Promise.all(['shifter', 'crusher', 'capture'].map(w => ac.audioWorklet.addModule(new URL(`../../kit/worklets/${w}.js`, import.meta.url))));
    this.graph = new Graph(ac);
    this.master.dev = this.make(PipOut, this.master);
    this.space = { id: 'space', dev: this.make(Bus, { id: 'space', p: {} }) };
    for (const ch of this.channels) ch.dev = this.make(Channel, ch);
    for (const inst of this.inst.values()) this.build(inst);
    this.analyser = this.master.dev.analyser;
    this.meters = this.master.dev.meters;
    this.recorder = await createRecorder(ac, this.master.dev.comp);
    this.rewire();
    setInterval(() => this.modulate(), 20);
    setInterval(() => {
      const now = this.ac.currentTime;
      this.clock(now, now + 0.15);
      for (const i of this.inst.values()) i.dev?.tick?.(now, now + 0.15);
    }, 50);
  }
  async start() {
    this._init ??= this.init();
    await this._init;
    await this.ac.resume();
    Object.assign(this.beat, { step: 0, next: null, heard: [] });
    this.running = true;
    this.master.dev.apply();
  }
  stop() {
    this.running = false;
    for (const i of this.inst.values()) i.dev?.allNotesOff?.();
    this.master.dev?.apply();
    setTimeout(() => !this.running && !this.recorder?.recording && this.ac.suspend(), 600);
  }

  // the cables the current layout needs: [fromObj, out, toObj, in]
  wanted() {
    const D = id => this.inst.get(id)?.dev, out = [], chain = (from, ids, to, inName = 'in') => {
      let prev = from;
      for (const id of ids) { const d = D(id); if (!d) continue; out.push([prev[0], prev[1], d, 'in']); prev = [d, 'out']; }
      out.push([prev[0], prev[1], to, inName]);
    };
    const M = this.master.dev, S = this.space.dev;
    for (const ch of this.channels) {
      if (!ch.dev) continue;
      const fx = ch.fx.map(D).filter(Boolean), head = fx[0] ?? ch.dev;
      for (const s of ch.sources) if (D(s)) out.push([D(s), 'out', head, 'in']);
      for (let i = 0; i < fx.length; i++) out.push([fx[i], 'out', fx[i + 1] ?? ch.dev, 'in']);
      out.push([ch.dev, 'out', M, 'in']);
      out.push([ch.dev, 'send', S, 'in']);
    }
    chain([S, 'out'], this.spaceFx, M);
    if (this.masterFx.some(D)) chain([M, 'send'], this.masterFx, M, 'return');
    return out;
  }
  rewire() {
    if (!this.graph) return;
    const key = c => `${c[0].id}.${c[1]}>${c[2].id}.${c[3]}`;
    const want = new Map(this.wanted().map(c => [key(c), c]));
    for (const c of [...this.graph.cables]) {
      const k = `${c.from.id}.${c.outName}>${c.to.id}.${c.inName}`;
      if (!want.has(k)) this.graph.disconnect(c); else want.delete(k);
    }
    for (const [a, o, b, i] of want.values()) this.graph.connect(a, o, b, i);
  }

  // ---------- saves (rack doc v2) ----------
  changed() { this.dispatchEvent(new Event('change')); }
  doc() {
    const vals = p => Object.fromEntries(Object.entries(p).map(([k, q]) => [k, q.base]));
    return {
      format: RACK_FORMAT, version: 2, instrument: 'studio',
      devices: [...this.inst.values()].map(i => ({ id: i.id, type: i.type, prefix: i.prefix, n: i.n, opts: plain(i.opts), params: vals(i.p), x: i.x, y: i.y })),
      channels: this.channels.map(c => ({ id: c.id, sources: [...c.sources], fx: [...c.fx], params: vals(c.p) })),
      spaceFx: [...this.spaceFx], masterFx: [...this.masterFx],   // copies: a doc must survive clearing the rack
      master: vals(this.master.p),
      panel: { key: this.keyHz.base, tempo: this.tempo.base, swing: this.swing.base },
    };
  }
  // an empty rack with every mixer and panel knob at its default
  blank() {
    const start = p => Object.fromEntries(Object.entries(p).map(([k, q]) => [k, q.default]));
    return { devices: [], channels: [], master: start(this.master.p), panel: { key: this.keyHz.default } };
  }
  clear() {
    for (const id of [...this.inst.keys()]) this.remove(id);
    this.counts = {};
  }
  load(doc) {
    this.clear();
    const chans = new Map(), placed = new Set();
    for (const c of doc.channels || []) chans.set(c.id, this.addChannel([], { id: c.id, params: c.params }));
    for (const [id, c] of chans) {
      const src = doc.channels.find(x => x.id === id);
      for (const s of src.sources) { const d = doc.devices.find(x => x.id === s); if (d) { this.add(d.type, { ...d, where: { channel: id } }); placed.add(s); } }
      for (const f of src.fx) { const d = doc.devices.find(x => x.id === f); if (d) { this.add(d.type, { ...d, where: { channel: id } }); placed.add(f); } }
    }
    for (const [bus, ids] of [['space', doc.spaceFx || []], ['master', doc.masterFx || []]])
      for (const f of ids) { const d = doc.devices.find(x => x.id === f); if (d) { this.add(d.type, { ...d, where: { bus } }); placed.add(f); } }
    for (const d of doc.devices) if (!placed.has(d.id)) this.add(d.type, d);
    for (const [k, v] of Object.entries(doc.master || {})) this.master.p[k]?.set(v, 'restore');
    if (doc.panel?.key) this.keyHz.set(doc.panel.key, 'restore');
    for (const k of ['tempo', 'swing']) this[k].set(doc.panel?.[k] ?? this[k].default, 'restore');
    for (const c of doc.channels || []) { const n = +c.id.slice(2); if (n > (this.counts.ch || 0)) this.counts.ch = n; }
    this.changed();
  }
}

const plain = o => JSON.parse(JSON.stringify(o, (k, v) => (k === 'shape' ? undefined : v)));
const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const fmt0 = hz => { const m = Math.round(69 + 12 * Math.log2(hz / 440)); return NOTE[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };
export { fullId };
