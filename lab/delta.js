// Measures DELTA BLUES without a speaker. In the console of any page of the dev server: const d = await import('/lab/delta.js'); await d.levels(); await d.torture()
import { DeltaBlues, FEELS, FORMS, PLAYERS } from '../devices/delta.js';
import { EthioBand } from '../devices/ethio.js';
import { all, band, render as other, stats } from './chicha.js';
const SR = 48000, NAMES = Object.keys(PLAYERS), n = k => Math.random() * k | 0;
// so many bars, faster than real time. bpm = the slow beat it plays in
export async function render(set = {}, { bars = 12, bpm = 60, home = 196, extra = [] } = {}) {
  const b = Object.assign(band(DeltaBlues, { space: 0, ...set }, home), { origin: 0, crying: null }), dur = 60 / bpm; for (let k = 0; k < bars * 4; k++) b.play(k, 0.05 + k * dur, dur);
  const sec = bars * 4 * dur + 2, ac = new OfflineAudioContext(12, SR * sec, SR); await ac.audioWorklet.addModule(new URL('../kit/worklets/delta.js', import.meta.url)); const node = new AudioWorkletNode(ac, 'hb-delta', { numberOfInputs: 0, numberOfOutputs: 6, outputChannelCount: [2, 2, 2, 2, 2, 2], processorOptions: { set: b.knobs(), first: [{ gate: b.gates() }, { hits: b.out.slice(0, 600) }, ...extra] } }), join = ac.createChannelMerger(12);
  for (let o = 0; o < 5; o++) { const s = ac.createChannelSplitter(2); node.connect(s, o); s.connect(join, 0, o * 2); s.connect(join, 1, o * 2 + 1); } join.connect(ac.destination); return Object.assign(await ac.startRendering(), { hits: b.out });
}
const read = buf => { const q = stats(buf, [...NAMES, 'porch'], 'nothing'); delete q.nothing; return Object.values(q).join(' | '); };
export function levels(only = null) {
  const jobs = { ethio: async () => stats(await other(EthioBand, 'ethio', { solo: 0 }, { bars: 4 })).all };
  Object.keys(FEELS).forEach((k, i) => { jobs[k] = async () => read(await render({ feel: i, harp: 1, guitar: i % 2 }, { bars: 8 })); }); for (const s of [0, 1]) jobs['sorrow ' + s] = async () => read(await render({ sorrow: s }, { bars: 8 })); for (const g of [0, 1]) jobs[g ? 'wood' : 'steel'] = async () => read(await render({ guitar: g }, { bars: 8 })); return all(only ? Object.fromEntries(Object.entries(jobs).filter(([k]) => only.includes(k))) : jobs);
}
export async function torture(rounds = 8) {
  let bad = 0, top = -99; await all(Object.fromEntries(Array.from({ length: rounds }, (_, i) => [i, async () => { const set = Object.fromEntries(DeltaBlues.params().filter(d => !['on', 'slide', 'thumb', 'foot'].includes(d.id)).map(d => [d.id, d.options ? n(d.options.length) : Math.random() < 0.4 ? n(2) : Math.random()])); set.space = 0;
    const hits = Array.from({ length: 60 }, () => ({ k: 'hand', at: Math.random() * 14, do: ['pluck', 'chase', 'shake', 'damp', 'slide'][n(5)], s: 8 + n(6), hz: 60 + n(900), from: 60 + n(900), over: Math.random(), deep: Math.random(), g: 1 })), s = stats(await render(set, { bars: 5, bpm: 42 + n(43), home: 130 + n(129), extra: [{ hits }] })); bad += s.bad; top = Math.max(top, +s.all.split('/ ')[1]); }]))); return { bad, loudest: top };
}
