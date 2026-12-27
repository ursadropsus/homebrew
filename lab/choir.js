// Measures CHOIR without a speaker, faster than real time. In the console of any page of the dev server: const m = await import('/lab/choir.js'); await m.levels(); await m.tuning(); await m.torture()
const SR = 44100, BEAT = 60 / 63, KNOBS = { voices: .5, waver: 0, pace: 5.3, mouth: 0, flick: .5, glide: .5 }, hz = n => 440 * 2 ** ((n - 69) / 12), db = x => +(20 * Math.log10(x + 1e-9)).toFixed(1);
// the line the three sketches sang: [beats, top, middle, low, waver at its end, mouth]
const LINE = [[2, 69, 67, 62, 0, 0], [1, 70, 67, 62, 0, .3], [3, 69, 67, 62, .15, .5], [1, 67, 62, 62, 0, .2], [1, 69, 67, 62, 0, .4], [7, 74, 72, 69, 1, 1], [1, 75, 72, 69, .5, .9], [1, 72, 69, 67, .1, .6], [1, 70, 67, 62, 0, .3], [4, 69, 67, 62, .1, 0]];
export const WAYS = { breath: 0, many: .5, open: 1 };
async function run(set, notes, seconds, moves = []) {
  const ac = new OfflineAudioContext(2, SR * seconds, SR); await ac.audioWorklet.addModule(new URL('../kit/worklets/choir.js', import.meta.url).href + new URL(import.meta.url).search);
  const node = new AudioWorkletNode(ac, 'hb-choir', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: { ...KNOBS, ...set }, notes } }); node.connect(ac.destination);
  for (const [t, m] of moves) ac.suspend(t).then(async () => { node.port.postMessage({ set: m }); await new Promise(r => setTimeout(r, 1)); ac.resume(); });
  const t = performance.now(), b = await ac.startRendering(); return Object.assign([b.getChannelData(0), b.getChannelData(1)], { cost: (performance.now() - t) / 1000 / seconds });
}
export async function line(set = {}) {
  let at = .5; const notes = [], moves = []; LINE.forEach(([b, x, y, z, w, v], i) => { notes.push({ on: { hz: [x, y, z].map(hz), at, loud: 1, tie: i > 0 && i !== 5 } }); if (i === 4 || i === 9) notes.push({ off: { at: at + b * BEAT - .14 } }); for (let q = 0; q < b * 4; q++) moves.push([at + q * BEAT / 4, { waver: w * (q / b / 4) ** 1.4, mouth: v * .5 }]); at += b * BEAT; });
  return run(set, notes, at + 1, moves);
}
const rms = (x, a = 0, b = x.length) => { let e = 0; for (let i = a; i < b; i++) e += x[i] * x[i]; return Math.sqrt(e / (b - a)); };
// dB by band from a to b seconds, against all of it
export function bands(x, a, b, edges = [0, 300, 800, 2000, 5000, 12000]) {
  const N = 4096, sum = edges.slice(1).map(() => 0); let all = 0;
  for (let s = Math.round(a * SR); s + N < b * SR; s += N) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = x[s + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); fft(re, im); for (let k = 1; k < N / 2; k++) { const f = k * SR / N, p = re[k] ** 2 + im[k] ** 2, j = edges.findIndex((e, q) => f >= e && f < edges[q + 1]); if (j >= 0) { sum[j] += p; all += p; } } }
  return sum.map(p => +(10 * Math.log10(p / all + 1e-12)).toFixed(1));
}
function fft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + len / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } }
}
// each way of singing on the sketches' line: how loud, how much at each height in the calm start and in the long hold
export async function levels() {
  const out = {}; for (const [name, voices] of Object.entries(WAYS)) { const o = await line({ voices }), [x] = o; out[name] = { all: db(rms(x, .5 * SR, 21 * SR)), calm: db(rms(x, .8 * SR, 3 * SR)), hold: db(rms(x, 11 * SR, 14.5 * SR)), top: db(x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)), start: bands(x, .8, 3), held: bands(x, 10.9, 14.7), cost: +o.cost.toFixed(3) }; } return out;
}
// how far a held note is from where it should be (cents), one line, no waver: the middle of its first overtone
export async function tuning() {
  const out = {}; for (const [name, voices] of Object.entries(WAYS)) for (const n of [50, 57, 62, 69, 74, 81]) {
    const [x] = await run({ voices, flick: 0 }, [{ on: { hz: [hz(n), hz(n), hz(n)], at: .02, loud: 1 } }], 5), f0 = hz(n), dt = .25, L = Math.round(dt * SR); let turn = 0, last = null, k = 0;
    for (let s = SR; s + L < 4.9 * SR; s += Math.round(L / 2)) { let a = 0, b = 0; for (let i = 0; i < L; i++) { const w = .5 - .5 * Math.cos(2 * Math.PI * i / L), p = 2 * Math.PI * f0 * (s + i) / SR; a += x[s + i] * w * Math.cos(p); b -= x[s + i] * w * Math.sin(p); } const ph = Math.atan2(b, a); if (last != null) { let d = ph - last; d -= 2 * Math.PI * Math.round(d / 2 / Math.PI); turn += d; k++; } last = ph; }
    (out[name] ??= {})[n] = +(1200 * Math.log2(1 + turn / (k * Math.round(L / 2) / SR) / 2 / Math.PI / f0)).toFixed(1);
  } return out;
}
export async function torture(rounds = 24) {
  let bad = 0, loud = 0, cost = 0, left = 0; const r = () => (Math.random() < .4 ? Math.round(Math.random()) : Math.random());
  for (let j = 0; j < rounds; j++) {
    const set = () => ({ voices: r(), waver: r(), mouth: r(), flick: r(), glide: r(), pace: 2.5 + 6.5 * r() }), notes = [], moves = []; for (let t = .02; t < 3; t += .02 + Math.random() * .4) { const n = 40 + Math.random() * 50; notes.push({ on: { hz: [hz(n), hz(n - 3), hz(n - 12)], at: t, loud: r(), tie: Math.random() < .5 } }); if (Math.random() < .4) notes.push({ off: { at: t + Math.random() * .3 } }); moves.push([t, set()]); } notes.push({ off: { at: 3.3 } });
    const o = await run(set(), notes, 6, moves); for (const d of o) for (const x of d) { if (!Number.isFinite(x)) bad++; loud = Math.max(loud, Math.abs(x)); } left = Math.max(left, rms(o[0], 5 * SR)); cost = Math.max(cost, o.cost);
  }
  return { bad, loudest: db(loud), afterwards: db(left), cost: +cost.toFixed(3) };
}
export async function wav(voices, set = {}) { const o = await line({ voices, ...set }), n = o[0].length, b = new DataView(new ArrayBuffer(n * 4)); for (let i = 0; i < n; i++) for (const c of [0, 1]) b.setInt16(i * 4 + c * 2, Math.max(-1, Math.min(1, o[c][i])) * 32767, true); return b.buffer; }
