// Measures the TINY boxes without a speaker, faster than real time. In the console of any page of the dev server:
//   const m = await import('/lab/tiny.js'); await m.levels(); await m.tuning(); await m.effects(); await m.torture()
import { SETS } from '../kit/worklets/oddments.js';
import { BASSES, EFFECTS, KITS, SOUNDS, TinyBass, TinyDrums, TinyTune } from '../devices/tiny.js';
const SR = 48000, db = x => +(20 * Math.log10(x + 1e-9)).toFixed(1), n = k => Math.random() * k | 0;
const params = (Kind, set) => Object.fromEntries(Kind.params().map(d => { const value = set[d.id] ?? d.default; return [d.id, { value, base: value, get option() { return d.options?.[this.value]; } }]; }));
const measure = (buf, from = 0, to = buf.length) => { let e = 0, top = 0, bad = 0; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = from; i < to; i++) { const x = d[i]; if (!Number.isFinite(x)) bad++; e += x * x; top = Math.max(top, Math.abs(x)); } } return { rms: db(Math.sqrt(e / (to - from) / buf.numberOfChannels)), top: db(top), bad }; };
// four at a time: more at once and the messages reach their worklets too late, which measures as silence
const all = async jobs => { const list = Object.entries(jobs), out = {}; await Promise.all([0, 1, 2, 3].map(async () => { while (list.length) { const [k, f] = list.shift(); out[k] = await f(); } })); return out; };
async function render(name, { sec = 6, say = [], input = null } = {}) {
  const ac = new OfflineAudioContext(2, SR * sec, SR); await ac.audioWorklet.addModule(new URL('../kit/worklets/tiny.js', import.meta.url)); const node = new AudioWorkletNode(ac, name, { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
  for (const m of say) node.port.postMessage(m); if (input) { const s = ac.createBufferSource(); s.buffer = input; s.connect(node); s.start(); } node.connect(ac.destination);
  ac.suspend(256 / SR).then(async () => { await new Promise(r => setTimeout(r, 200)); ac.resume(); }); return ac.startRendering();
}
// what a box says to its worklet in so many bars
export function said(Kind, set = {}, { bars = 4, bpm = 84, home = 220 } = {}) { const list = [], d = Object.assign(Object.create(Kind.prototype), { p: params(Kind, set), host: { home: () => home, struck() {}, wires: [], inst: new Map() }, log: [], now: null, row: () => [], say: m => list.push(m) }), dur = 15 / bpm; for (let s = 0; s < bars * 16; s++) d.step(s, 0.1 + s * dur, dur); return list; }
export const play = (Kind, name, first, set, o = {}) => render(name, { sec: (o.bars ?? 4) * 240 / (o.bpm ?? 84) + 0.3, say: [first, ...said(Kind, set, o)] });
export const drums = (set = {}, o) => play(TinyDrums, 'hb-tiny-drums', { kit: set.kit ?? 0, tone: set.tone ?? 0.45 }, set, o), tune = (set = {}, o) => play(TinyTune, 'hb-tiny-tune', { sound: set.sound ?? 0, tone: set.tone ?? 0.5 }, set, o);
export const bass = (set = {}, o) => play(TinyBass, 'hb-tiny-bass', { sound: set.sound ?? 1, tone: set.tone ?? 0.45 }, set, o);
export const basses = () => all(Object.fromEntries(BASSES.flatMap((k, sound) => [0, 0.45, 1].map(tone => [`${k} ${tone}`, async () => measure(await bass({ sound, tone }))]))));
export const bassTuning = () => all(Object.fromEntries(BASSES.map((k, sound) => [k, async () => cents((await render('hb-tiny-bass', { sec: 1, say: [{ sound, tone: 0.5 }, { hz: 110, t: 0.1, len: 0.8, loud: 1 }] })).getChannelData(0), 9600, 110)])));
// every noise by itself, its loudest 50 ms: multiply its `g` by 10 ** ((want - it) / 20) to even them out
export async function noises(home = 196) {
  const out = {}; await all(Object.fromEntries(Object.entries(SETS).map(([name, list], set) => [name, async () => { const b = await render('hb-tiny-noises', { sec: 16 * 1.3 + 0.2, say: list.map((_, k) => ({ k, set, t: 0.1 + k * 1.3, loud: 1, home, pitch: 1 })) }); out[name] = Object.fromEntries(list.map((r, k) => { let best = -99, bad = 0; for (let q = 0; q < 24; q++) { const at = Math.round((0.1 + k * 1.3 + q * 0.05) * SR), m = measure(b, at, at + 2400); best = Math.max(best, m.rms); bad += m.bad; } return [r.name, best + (bad ? ' BAD' : 0)]; })); }]))); return out;
}
export const levels = () => all({ ...Object.fromEntries(KITS.map((k, kit) => ['drums ' + k, async () => measure(await drums({ kit }))])), ...Object.fromEntries(SOUNDS.flatMap((k, sound) => [0, 1, 2].map(way => [`${k} ${way}`, async () => measure(await tune({ sound, way }))]))) });
const cents = (d, from, hz) => { let best = 0, top = -1; for (let c = -60; c <= 60; c += 2) { const w = 2 * Math.PI * hz * 2 ** (c / 1200) / SR; let a = 0, b = 0; for (let i = 0; i < 24000; i++) { const x = d[from + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / 24000)); a += x * Math.cos(w * i); b += x * Math.sin(w * i); } if (a * a + b * b > top) { top = a * a + b * b; best = c; } } return best; };
export const tuning = () => all(Object.fromEntries(SOUNDS.map((k, sound) => [k, async () => cents((await render('hb-tiny-tune', { sec: 1, say: [{ sound, tone: 0.5 }, { hz: 440, t: 0.1, len: 0.8, loud: 0.8 }] })).getChannelData(0), 9600, 440)])));
// each effect for a bar on the drums and tune: how loud against what went in, and after it is let go
export async function effects(set = {}) {
  const a = await drums({ kit: 1 }), b = await tune({ sound: 5 }), mix = new AudioBuffer({ length: a.length, numberOfChannels: 2, sampleRate: SR }); for (const c of [0, 1]) { const o = mix.getChannelData(c), x = a.getChannelData(c), y = b.getChannelData(c); for (let i = 0; i < o.length; i++) o[i] = (x[i] + y[i]) * 0.7; }
  const dur = 15 / 84, at = s => Math.round((0.1 + s * dur) * SR), clock = [...Array(64)].map((_, s) => ({ s, t: 0.1 + s * dur, dur })), out = {}, dry = measure(mix, at(16), at(32)).rms;
  const same = (x, from, to) => { let e = 0; const p = x.getChannelData(0), q = mix.getChannelData(0); for (let i = from; i < to; i++) e = Math.max(e, Math.abs(p[i] - q[i])); return +e.toFixed(4); };
  await all(Object.fromEntries(EFFECTS.map(([name], k) => [name, async () => { const o = await render('hb-tiny-fx', { sec: a.length / SR, input: mix, say: [{ on: 1, amount: 1, rate: 1, ...set }, clock[0], { k, go: 1, by: 'hand', at: 0.1 + 16 * dur }, { k, go: 0, by: 'hand', at: 0.1 + 32 * dur }] }); const m = measure(o, at(16), at(32)); out[name] = { louder: +(m.rms - dry).toFixed(1), top: m.top, bad: m.bad, before: same(o, 0, at(15)), after: same(o, at(56), at(62)) }; }]))); return out;
}
export async function torture(rounds = 8) {
  const a = await drums({ kit: 3, tone: 1 }, { bars: 2 }), dur = 15 / 84; let bad = 0, top = -99, end = -99; await all(Object.fromEntries([...Array(rounds)].map((_, r) => [r, async () => { const say = [{ on: 1, amount: 1, rate: [2, 1, 0.5][n(3)] }, { s: 0, t: 0.1, dur }]; for (let q = 0; q < 60; q++) { const k = n(16), at = Math.random() * 5; say.push({ k, go: 1, by: 'hand' + q, at }, { k, go: 0, by: 'hand' + q, at: at + Math.random() * 1.5 }); } const o = await render('hb-tiny-fx', { sec: 14, input: a, say }), m = measure(o); bad += m.bad; top = Math.max(top, m.top); end = Math.max(end, measure(o, SR * 13).rms); }]))); return { bad, top, end };
}
