// THE MODEL HOUSE's engine: loads the recordings, builds the hall, hosts the worklets. Knows nothing about the page.
// The music itself is made in kit/worklets/terror.js; this only passes on what the player does.
import { TAPES } from '../../kit/worklets/terror-music.js';
import { createRecorder } from '../../kit/recorder.js';
const HERE = new URL('../../devices/recordings/', import.meta.url), RATE = 48000;

// a recording as the worklet wants it: one channel, 16 bits, only the ways of playing it needs
export async function tape(name, hows) {
  const book = (await (await fetch(new URL('index.json', HERE))).json())[name], r = await fetch(new URL(`${name}.ogg`, HERE)); if (!r.ok) throw new Error(`${name}.ogg: ${r.status}`);
  const sound = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await r.arrayBuffer()), [L, R] = [0, 1].map(c => sound.getChannelData(c)), list = book.takes.filter(t => hows.includes(t[0])), size = list.reduce((n, t) => n + Math.ceil(t[4] * RATE) + 8, 0), x = new Int16Array(size), takes = {}; let o = 0;
  for (const [how, layer, hz, start, long, steady] of list) { const from = Math.round(start * RATE), n = Math.min(L.length - from, Math.round(long * RATE)); for (let i = 0; i < n; i++) x[o + i] = Math.max(-1, Math.min(1, (L[from + i] + R[from + i]) / 2)) * 32767; ((takes[how] ??= [[], []])[layer ? 1 : 0]).push({ hz, a: o, b: o + Math.round((steady || 0.1) * RATE), end: o + n - 8 }); o += Math.ceil(long * RATE) + 8; await 0; }
  return { tape: name, x, takes };
}
export const tapes = () => Object.entries(TAPES).map(([name, hows]) => tape(name, hows));

// a dark hall: noise in four colours, the low ones last longest, with a few early walls
export function hall(ac, { low = 6, mid = 4.2, high = 1.6, pre = 0.028 } = {}) {
  const FS = ac.sampleRate, n = Math.ceil(low * 1.2 * FS), b = ac.createBuffer(2, n, FS); let s = 9; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (const c of [0, 1]) { const d = b.getChannelData(c), p = pre * FS | 0, f = [[220, 0.7, 0, low, 1], [900, 0.5, 1, mid, 0.9], [3000, 0.5, 1, (mid + high) / 2, 0.55], [5200, 0.7, 2, high, 0.22]].map(([hz, q, kind, T, g]) => { const w = Math.tan(Math.PI * hz / FS), k = 1 / q; return { w, k, d: 1 / (1 + w * (w + k)), a: 0, b: 0, kind, g, r: Math.exp(-6.9 / (T * FS)), e: 1 }; });
    for (let i = p; i < n; i++) { const x = rnd() * 2 - 1; let y = 0; for (const v of f) { const hp = (x - (v.k + v.w) * v.a - v.b) * v.d, bp = v.w * hp + v.a; v.a = v.w * hp + bp; const lp = v.w * bp + v.b; v.b = v.w * bp + lp; y += (v.kind === 0 ? lp : v.kind === 1 ? bp * v.k : hp) * v.g * v.e; v.e *= v.r; } d[i] = y * (1 - Math.exp(-(i - p) / FS / 0.045)) * Math.min(1, (n - i) / 9600); }
    for (let k = 0; k < 9; k++) d[(0.011 + rnd() * 0.07) * FS | 0] += (rnd() - 0.5) * 14 * Math.exp(-k * 0.1); let e = 0; for (const x of d) e += x * x; e = Math.sqrt(e); for (let i = 0; i < n; i++) d[i] /= e; }
  return b;
}
// the whole chain in any context (live or offline) → { node, out }
export async function build(ac, options = {}) {
  await ac.audioWorklet.addModule(new URL('../../kit/worklets/terror.js', import.meta.url));
  const node = new AudioWorkletNode(ac, 'hb-terror', { numberOfInputs: 0, numberOfOutputs: 2, outputChannelCount: [2, 2], processorOptions: options }), top = new AudioWorkletNode(ac, 'hb-ceiling', { numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2] }), room = new ConvolverNode(ac, { buffer: hall(ac), disableNormalization: true });
  node.connect(top, 0, 0); node.connect(room, 1); room.connect(top, 0, 1); return { node, top };
}
export class Engine {
  constructor() { this.ac = null; this.state = null; this.set_ = {}; this.running = false; }
  async start() { const again = !!this.ready; this.ready ??= this.init(); await this.ready; if (again) this.say({ wake: 1 }); await this.ac.resume(); this.running = true; }
  async init() {
    const ac = this.ac = new AudioContext({ sampleRate: RATE, latencyHint: 'interactive' }), { node, top } = await build(ac, { set: this.set_ }); this.node = node; this.top = top; top.connect(ac.destination);
    this.scope = ac.createAnalyser(); this.scope.fftSize = 2048; top.connect(this.scope); node.port.onmessage = ({ data }) => { this.state = data; this.heard?.(data); }; this.set({}, this.volume);
    this.loaded = Promise.all(tapes().map(p => p.then(t => node.port.postMessage(t, [t.x.buffer]))));
  }
  async stop() { this.running = false; await this.ac?.suspend(); }
  say(m) { this.node?.port.postMessage(m); }
  set(k, volume) { Object.assign(this.set_, k); this.say({ set: this.set_ }); if (volume != null) { this.volume = volume; if (this.top) this.top.parameters.get('volume').value = volume; } }
  async record() { this.rec ??= await createRecorder(this.ac, this.top); this.rec.start(); }
  finish() { return this.rec.stop(); }
}
