// Devices, ports, cables and the rack document: the plumbing for a modular rack.
//
// A device class declares its params with LOCAL ids (`pitch`); an instance is declared
// under a prefix, giving full ids (`v1.pitch`, or `blip#2.pitch` in a studio rack). An
// empty prefix keeps bare ids (`cutoff`). Params are declared at page load (the panel
// needs them before any audio exists); audio nodes are built later, on the first start.
//
// Ports: { kind, node, normal? }
//   kind 'audio': node is an AudioNode (stereo signal)
//   kind 'cv':    node is an AudioParam or AudioNode input (modulation, audio-rate)
//   kind 'note':  node is { noteOn(id, hz), noteOff(id) }
//   kind 'clock': reserved
//   normal: a GainNode already wired inside the device (a normalled jack, like hardware):
//           it carries a default signal until a cable is plugged into this input.

import { define } from './params.js';

export const fullId = (prefix, local) => (prefix ? `${prefix}.${local}` : local);

// Declare one instance's params. specs: array from the class's static params(opts).
// Returns { local id → Param }.
export function declare(DeviceClass, prefix, opts = {}) {
  const set = {};
  for (const spec of DeviceClass.params(opts)) {
    const { id: local, ...rest } = spec;
    set[local] = define({ ...rest, id: fullId(prefix, local) });
  }
  return set;
}

export class Device {
  static type = 'device';
  static family = 'utility';
  static params() { return []; }

  // host: the rack (ac, services such as key/scale); p: { local → Param } from declare()
  constructor(host, p, opts = {}) {
    this.host = host;
    this.ac = host.ac;
    this.p = p;
    this.opts = opts;
    this.ins = {};
    this.outs = {};
    this.unsubs = [];
  }
  gain(v = 1) { const g = this.ac.createGain(); g.gain.value = v; return g; }
  biquad(type, f, q = 0.7) { const b = this.ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  // re-apply when any of these params (default: all of the device's own) change
  watch(params = Object.values(this.p)) {
    for (const p of params) this.unsubs.push(p.on(() => this.apply()));
    this.apply();
  }
  // smooth parameter move (never a hard jump)
  to(ap, v, tc = 0.06) { ap.setTargetAtTime(v, this.ac.currentTime, tc); }
  // remember nodes to stop/disconnect on dispose (oscillators, sources, worklets)
  track(...nodes) { (this.tracked ??= []).push(...nodes); return nodes[0]; }
  apply() {}
  dispose() {
    this.unsubs.forEach(u => u());
    for (const n of this.tracked ?? []) { try { n.stop?.(); } catch {} n.port?.postMessage('stop'); n.disconnect(); }
    for (const o of Object.values(this.outs)) if (o.node instanceof AudioNode) o.node.disconnect();
  }
}

// ---------- cables ----------
const FADE = 0.02; // s: cables fade in/out, so patching never clicks

export class Graph {
  constructor(ac) {
    this.ac = ac;
    this.cables = [];
  }
  connect(from, outName, to, inName) {
    const out = from.outs[outName], inp = to.ins[inName];
    if (!out || !inp) throw new Error(`no port ${from.id}.${outName} → ${to.id}.${inName}`);
    if (out.kind !== inp.kind) throw new Error(`${out.kind} → ${inp.kind} doesn't fit`);
    const cable = { from, outName, to, inName, kind: out.kind };
    if (out.kind === 'audio' || out.kind === 'cv') {
      const t = this.ac.currentTime, g = this.ac.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + FADE); // lands exactly on unity
      out.node.connect(g).connect(inp.node);
      cable.g = g;
    }
    this.cables.push(cable);
    this.renormal(inp, to, inName);
    return cable;
  }
  disconnect(cable) {
    this.cables = this.cables.filter(c => c !== cable);
    if (cable.g) {
      const t = this.ac.currentTime;
      cable.g.gain.setValueAtTime(cable.g.gain.value, t);
      cable.g.gain.linearRampToValueAtTime(0, t + FADE);
      setTimeout(() => cable.g.disconnect(), FADE * 1000 + 50);
    }
    this.renormal(cable.to.ins[cable.inName], cable.to, cable.inName);
  }
  // a normalled input carries its default only while nothing is plugged in
  renormal(inp, dev, inName) {
    if (!inp.normal) return;
    const plugged = this.cables.some(c => c.to === dev && c.inName === inName);
    const g = inp.normal.gain, t = this.ac.currentTime;
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(plugged ? 0 : 1, t + FADE);
  }
  toJSON() { return this.cables.map(c => ({ from: [c.from.id, c.outName], to: [c.to.id, c.inName] })); }
}

// ---------- rack document (save format v2) ----------
// { format: 'homebrew-rack', version: 2, devices: [{ id, type, prefix, params: { local: value } }], cables }
export const RACK_FORMAT = 'homebrew-rack';

export function rackDoc(devices, cables = []) {
  return {
    format: RACK_FORMAT, version: 2,
    devices: devices.map(d => ({
      id: d.id, type: d.type, prefix: d.prefix,
      params: Object.fromEntries(Object.entries(d.p).map(([k, p]) => [k, p.base])),
    })),
    cables,
  };
}
export const isRackDoc = x => x && x.format === RACK_FORMAT;

// flat { fullId: value } from a rack doc (what the param registry restores)
export function docToSnapshot(doc) {
  const out = {};
  for (const d of doc.devices) for (const [k, v] of Object.entries(d.params)) out[fullId(d.prefix, k)] = v;
  return out;
}
// a legacy flat snapshot (DB-4 memory slots before v2) → rack doc, given the rack's layout
// [{ id, type, prefix, p }]. Unknown ids are dropped; missing ones keep their defaults on load.
export function snapshotToDoc(snap, devices, cables = []) {
  return {
    format: RACK_FORMAT, version: 2,
    devices: devices.map(d => ({
      id: d.id, type: d.type, prefix: d.prefix,
      params: Object.fromEntries(Object.keys(d.p).filter(k => fullId(d.prefix, k) in snap).map(k => [k, snap[fullId(d.prefix, k)]])),
    })),
    cables,
  };
}
