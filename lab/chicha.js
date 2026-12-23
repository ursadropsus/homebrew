// Measures CHICHA BAND without a speaker, faster than real time. In the console of any page of the dev server:
//   const c = await import('/lab/chicha.js'); await c.levels(); await c.tuning(); await c.torture()
import { ChichaBand, GROOVES, PLAYERS, TUNES } from '../devices/chicha.js';
import { EthioBand } from '../devices/ethio.js';
const SR = 48000, NAMES = Object.keys(PLAYERS), db = x => +(20 * Math.log10(x + 1e-9)).toFixed(1);
// a band without a rack: only what decides the notes
export function band(Kind, set = {}, home = 220) {
  const p = Object.fromEntries(Kind.params({}).map(d => { const value = set[d.id] ?? d.default; return [d.id, { value, base: value, get option() { return d.options?.[this.value]; } }]; }));
  const b = Object.create(Kind.prototype); return Object.assign(b, { p, host: { home: () => home, tempo: { value: 100 }, struck() {}, inst: new Map(), values: () => [] }, shown: [], was: [1, 1, 1, 1], origin: 0, fillTo: 0, back: [false, false, false, false], breakAt: -1, call: null, rate: 1, dur: 0.15, out: [], say(m) { if (m.hits) this.out.push(...m.hits); } });
}
export async function render(Kind, name, set = {}, { bars = 8, bpm = 96, extra = [], home = 220, options = {} } = {}) {
  const b = band(Kind, { space: 0, ...set }, home), dur = 15 / bpm; b.dur = dur; for (let s = 0; s < bars * 16; s++) b.play(s, 0.05 + s * dur, dur);
  const sec = bars * 16 * dur + 0.5, ac = new OfflineAudioContext(12, SR * sec, SR); await ac.audioWorklet.addModule(new URL(`../kit/worklets/${name}.js`, import.meta.url));
  const node = new AudioWorkletNode(ac, 'hb-' + name, { numberOfInputs: 0, numberOfOutputs: 6, outputChannelCount: [2, 2, 2, 2, 2, 2], processorOptions: { set: { ...b.knobs(), ...options }, first: [{ hits: b.out.slice(0, 400) }, ...extra] } }), join = ac.createChannelMerger(12);
  for (let o = 0; o < 6; o++) { const s = ac.createChannelSplitter(2); node.connect(s, o); s.connect(join, 0, o * 2); s.connect(join, 1, o * 2 + 1); } join.connect(ac.destination); const buf = await ac.startRendering(); return Object.assign(buf, { hits: b.out });
}
export function stats(buf, names = NAMES, wet = 'springs') {
  const n = buf.length, sum = new Float32Array(n), one = o => { let e = 0, top = 0, bad = 0; for (const c of [0, 1]) { const d = buf.getChannelData(o * 2 + c); for (let i = 0; i < n; i++) { if (!Number.isFinite(d[i])) bad++; e += d[i] ** 2; top = Math.max(top, Math.abs(d[i])); if (!c) sum[i] += d[i]; } } return { rms: db(Math.sqrt(e / n / 2)), top: db(top), bad }; };
  const all = [0, 1, 2, 3, 4, 5].map(one); let e = 0, top = 0; for (const x of sum) { e += x * x; top = Math.max(top, Math.abs(x)); } return { ...Object.fromEntries([...names, wet].map((k, i) => [k, `${all[i].rms} / ${all[i].top}`])), all: `${db(Math.sqrt(e / n))} / ${db(top)}`, bad: all.reduce((a, q) => a + q.bad, 0) };
}
// each entry is rendered in a context of its own, a few at a time
export async function all(jobs, at = 4) { const out = {}, list = Object.entries(jobs); await Promise.all(Array.from({ length: at }, async () => { while (list.length) { const [k, f] = list.shift(); out[k] = await f(); } })); return out; }
export function levels() {
  const chicha = (set, more) => async () => stats(await render(ChichaBand, 'chicha', set, { bars: 4, ...more })), jobs = { ethio: async () => stats(await render(EthioBand, 'ethio', { solo: 0 }, { bars: 4 })) };
  Object.keys(TUNES).forEach((t, i) => { jobs[t] = chicha({ tune: i, groove: i % Object.keys(GROOVES).length, solo: 0 }); }); for (const k of [1, 2, 3]) jobs['solo ' + k] = chicha({ solo: 1, who: k });
  for (const k of ['wah', 'fuzz', 'trem']) for (const h of [0, 1]) jobs[k + ' ' + h] = chicha({ solo: 0, [k]: 1, [k + 'How']: h }, { bars: 2 }); return all(jobs);
}
const cents = (d, from, hz) => { let best = 0, top = -1; for (let c = -120; c <= 120; c += 2) { const w = 2 * Math.PI * hz * 2 ** (c / 1200) / SR; let a = 0, b = 0; for (let i = 0; i < 24000; i++) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / 24000), x = d[from + i] * h; a += x * Math.cos(w * i); b += x * Math.sin(w * i); } if (a * a + b * b > top) { top = a * a + b * b; best = c; } } return best; };
export async function tuning() {
  const out = {}; for (const hz of [110, 196, 330, 523, 880, 1400]) { const buf = await render(ChichaBand, 'chicha', { on: 0, echo: 0, wear: 0 }, { bars: 1, extra: [{ hits: [{ k: 'guitar', at: 0.05, hz, g: 1, len: 1.4 }, { k: 'organ', at: 0.05, hz, g: 1, len: 1.4 }, { k: 'bass', at: 0.05, hz: hz / 4, g: 1, len: 1.4 }] }] }); out[hz] = { guitar: cents(buf.getChannelData(8), 6000, hz), organ: cents(buf.getChannelData(6), 6000, hz) }; } return out;
}
export async function torture(rounds = 12) {
  let bad = 0, top = -99; const n = k => Math.random() * k | 0; for (let r = 0; r < rounds; r++) { const set = Object.fromEntries(ChichaBand.params().filter(d => !NAMES.includes(d.id) && d.id !== 'on').map(d => [d.id, d.options ? n(d.options.length) : Math.random() < 0.4 ? Math.round(Math.random()) : Math.random()])); set.space = 0;
    const s = stats(await render(ChichaBand, 'chicha', set, { bars: 6, bpm: 50 + Math.random() * 130, home: 130 + Math.random() * 129, extra: [{ hand: { hz: 200 + n(900), g: 1 } }] })); bad += s.bad; top = Math.max(top, +s.all.split('/ ')[1]); } return { bad, loudest: top };
}
