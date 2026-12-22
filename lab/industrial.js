// Measures INDUSTRIAL BAND without a speaker. In the console of any page of the dev server: const m = await import('/lab/industrial.js'); await m.levels(); await m.torture(); await m.tuning()
import { IndustrialBand, PLAYERS, STYLES } from '../devices/industrial.js';
import { all, band } from './chicha.js';
const SR = 48000, NAMES = Object.keys(PLAYERS), P = NAMES.length, n = k => Math.random() * k | 0, db = x => +(20 * Math.log10(x + 1e-9)).toFixed(1);
// bars faster than real time, at a steady pressure (build 0) unless told otherwise. sing = a made voice in its IN · cut = it starts with so many bars of a cut
export async function render(set = {}, { bars = 4, bpm = 100, home = 220, extra = [], sing = false, cut = 0 } = {}) {
  const b = Object.assign(band(IndustrialBand, { space: 0, build: 0, ...set }, home), { origin: 0, burstAt: -1, held: false, shut: false }), dur = 15 / bpm, cuts = []; b.say = m => { if (m.hits) b.out.push(...m.hits); else if (m.cut !== undefined) cuts.push(m); }; for (let u = 0; u < bars * 16; u++) { b.held = u < cut * 16; b.play(u, 0.05 + u * dur, dur); }
  const sec = bars * 16 * dur + 0.5, ac = new OfflineAudioContext(P * 2, SR * sec, SR); await ac.audioWorklet.addModule(new URL('../kit/worklets/industrial.js', import.meta.url).href + new URL(import.meta.url).search);
  const node = new AudioWorkletNode(ac, 'hb-industrial', { numberOfInputs: 1, numberOfOutputs: P, outputChannelCount: Array(P).fill(2), processorOptions: { set: b.knobs(), first: [{ gate: b.gates() }, { hits: b.out }, ...(cut ? [{ cut: true }, ...cuts.slice(1, 2)] : []), ...extra] } }), join = ac.createChannelMerger(P * 2);
  if (sing) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = home / 2; g.gain.value = 0.2; o.connect(g).connect(node); o.start(); }
  for (let o = 0; o < P; o++) { const s = ac.createChannelSplitter(2); node.connect(s, o); s.connect(join, 0, o * 2); s.connect(join, 1, o * 2 + 1); } join.connect(ac.destination); const t = performance.now(), buf = await ac.startRendering(); return Object.assign(buf, { hits: b.out, cost: (performance.now() - t) / 1000 / sec });
}
export function stats(buf) {
  const N = buf.length, sum = new Float32Array(N), out = {}; let bad = 0; for (let o = 0; o < P; o++) { let e = 0, top = 0; const d = buf.getChannelData(o * 2); for (let i = 0; i < N; i++) { if (!Number.isFinite(d[i])) bad++; e += d[i] ** 2; top = Math.max(top, Math.abs(d[i])); sum[i] += d[i]; } if (top > 1e-4) out[NAMES[o]] = `${db(Math.sqrt(e / N))}/${db(top)}`; }
  let e = 0, top = 0, eg = 0; for (const x of sum) { e += x * x; top = Math.max(top, Math.abs(x)); eg += (Math.tanh(x * 0.9) / 0.9) ** 2; } return { ...out, all: `${db(Math.sqrt(e / N))}/${db(top)}`, glued: db(Math.sqrt(eg / N)), bad, cost: +buf.cost.toFixed(2) };
}
export const levels = () => all(Object.fromEntries(Object.keys(STYLES).flatMap((k, i) => [0.2, 0.6, 1].map(pressure => [`${k} ${pressure}`, async () => Object.entries(stats(await render({ style: i, pressure }, { bpm: [108, 74, 90][i], sing: pressure === 1 }))).map(q => q.join(' ')).join(' | ')]))));
export async function torture(rounds = 6) {
  let bad = 0, top = -99; await all(Object.fromEntries(Array.from({ length: rounds }, (_, k) => [k, async () => { const set = Object.fromEntries(IndustrialBand.params().filter(d => !NAMES.includes(d.id) && !['on', 'from'].includes(d.id)).map(d => [d.id, d.options ? n(d.options.length) : Math.random() < 0.4 ? n(2) : Math.random()])); set.space = 0; const s = stats(await render(set, { bars: 6, bpm: 70 + n(80), home: 130 + n(129), sing: true })); bad += s.bad; top = Math.max(top, s.glued); }]))); return { bad, loudest: top };
}
// how many cents the left guitar is off (it is meant to be 3 flat, the right one 4 sharp): a power chord repeats every two turns of its root
export async function tuning() {
  const out = {}; for (const hz of [55, 73.4, 98]) { const x = (await render({ on: 0 }, { bars: 1, extra: [{ hits: [{ k: 'chord', at: 0.05, hz, g: 1, len: 2 }] }] })).getChannelData(4), T = 2 * SR / hz, o = 26000, v = l => { let a = 0, b = 0, c = 0; for (let i = 0; i < 12000; i++) { const p = x[o + i], q = x[o + i + l]; a += p * q; b += p * p; c += q * q; } return a / Math.sqrt(b * c); }; let best = -1, k = 0; for (let l = Math.round(T * 0.96); l < T * 1.04; l++) { const c = v(l); if (c > best) { best = c; k = l; } } const a = v(k - 1), c = v(k + 1); out[hz] = +(1200 * Math.log2(T / (k + (a - c) / (2 * (a - 2 * best + c))))).toFixed(1); } return out;
}
