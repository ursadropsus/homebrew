// Measures ROBOT VOICE without a speaker, faster than real time. In the console of any page of the dev server: const m = await import('/lab/robot.js'); await m.levels(); await m.torture(); await m.drop()
import { MOUTHS, WAHS } from '../devices/robot.js';
const SR = 48000, DUR = 0.15, db = x => +(20 * Math.log10(x + 1e-9)).toFixed(1), KNOBS = { mouth: 0, morph: 0, wet: 0.65, split: 0.7, grit: 0.4, sub: 0.6, slide: 0.03, wah: 0 };
const SHAPES = [[450, 820, 2500], [290, 2250, 3000], [760, 1250, 2600], [310, 700, 2300], [560, 1750, 2550]];
// bars of a long note, the mouth moving every three 16ths
export function score(bars, { hz = 41.2, dur = DUR, notes = null } = {}) {
  const todo = notes ?? [{ on: { hz, at: 0.02 } }]; for (let s = 0; s < bars * 16; s++) { todo.push({ beat: { s, at: 0.02 + s * dur, dur } }); if (s % 3 === 0) todo.push({ say: { at: 0.02 + s * dur, F: SHAPES[(s / 3) % 5], av: 1, no: 0, hiss: 4000 } }); } return todo;
}
export async function render(set = {}, todo = score(2), seconds = 4.8) {
  const ac = new OfflineAudioContext(2, SR * seconds, SR); await ac.audioWorklet.addModule(new URL('../kit/worklets/robot.js', import.meta.url).href + new URL(import.meta.url).search);
  new AudioWorkletNode(ac, 'hb-robot', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: { ...KNOBS, ...set }, todo } }).connect(ac.destination); const t = performance.now(), b = await ac.startRendering(); return Object.assign([b.getChannelData(0), b.getChannelData(1)], { cost: (performance.now() - t) / 1000 / seconds });
}
const rms = (x, a = 0, b = x.length) => { let e = 0; for (let i = a; i < b; i++) e += x[i] * x[i]; return Math.sqrt(e / (b - a)); }, top = o => Math.max(...o.map(x => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
const each = async (list, f) => Object.fromEntries(await Promise.all(list.map(async ([name, ...x]) => [name, await f(...x)])));
// the voice alone (SUB at 0), whatever its knobs say; and the sub alone
export async function levels() {
  const out = { sub: db(rms((await render({ mouth: 0, grit: 0, sub: 1 }))[0])) }, ways = [['plain', {}], ['grit 0', { grit: 0 }], ['grit 1', { grit: 1 }], ['wet 0', { wet: 0 }], ['wet 1', { wet: 1 }], ['split 0', { split: 0 }], ['split 1', { split: 1 }], ['rhythm', { morph: 1 }], ['wah', { wah: 4 }]];
  for (const [mouth, name] of Object.keys(MOUTHS).entries()) out[name] = await each(ways, async set => db(rms((await render({ mouth, sub: 0, ...set }))[0]))); return out;
}
export async function torture(rounds = 40) {
  let bad = 0, loud = 0, cost = 0; const pick = a => a[Math.floor(Math.random() * a.length)], r = () => (Math.random() < 0.4 ? Math.round(Math.random()) : Math.random());
  await Promise.all(Array.from({ length: 4 }, async (_, lane) => { for (let j = lane; j < rounds; j += 4) {
    const dur = 0.06 + Math.random() * 0.25, notes = []; for (let k = 0, t = 0.02; t < 4.4; k++) { const long = 0.03 + Math.random() * 0.6; notes.push({ on: { hz: 20 * 2 ** (Math.random() * 5.5), at: t, loud: Math.random(), tie: Math.random() < 0.4 } }); if (Math.random() < 0.7) notes.push({ off: { at: t + long * 0.8 } }); if (k % 7 === 3) notes.push({ wait: true, at: t }); t += long; } if (Math.random() < 0.6) notes.push({ drop: 1 + Math.random() * 3 });
    const o = await render({ mouth: j % 3, morph: r(), wet: r(), split: r(), grit: r(), sub: r(), slide: r() * 0.6, wah: pick(Object.values(WAHS)) }, score(1, { dur, notes })); for (const d of o) for (const x of d) if (!Number.isFinite(x)) bad++; loud = Math.max(loud, top(o)); cost = Math.max(cost, o.cost); } }));
  return { bad, loudest: db(loud), cost: +cost.toFixed(3) };
}
// held back from bar 1, dropped on bar 2: the low end (under 90 Hz) every half beat, and where it comes back, in ms from where it should
export async function drop(mouth = 0) {
  const at = 0.02 + 32 * DUR, o = await render({ mouth }, [...score(4), { wait: true, at: 0.02 + 16 * DUR }, { drop: at }], 9.6), x = o[0], low = new Float32Array(x.length); let a = 0, b = 0; const k = 1 - Math.exp(-2 * Math.PI * 90 / SR); for (let i = 0; i < x.length; i++) { a += k * (x[i] - a); b += k * (a - b); low[i] = b; }
  const n = Math.round(DUR * 2 * SR), line = Array.from({ length: 32 }, (_, i) => db(rms(low, i * n, (i + 1) * n))); let i = Math.round((at - 0.01) * SR); while (i < x.length && Math.abs(low[i]) < 0.06) i++; let least = 9; for (let j = Math.round((at + 0.05) * SR); j < 9.5 * SR; j += 2400) least = Math.min(least, rms(low, j, j + 2400)); return { low: line.join(' '), late: +((i / SR - at) * 1000).toFixed(1), 'quietest 50 ms after it': db(least) };
}
