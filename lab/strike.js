// Measures the sound of STRIKE without a speaker: renders hits faster than real time. Used by strike.html and from its console.
import { tables, THING_NAMES, HITTERS } from '../devices/objects.js';

const worklet = new URL('../kit/worklets/strike.js', import.meta.url);
export async function strikeNode(ac, first = []) {
  await ac.audioWorklet.addModule(worklet);
  return new AudioWorkletNode(ac, 'hb-strike', { outputChannelCount: [2], processorOptions: { things: tables(), first } });
}
// what: [{ at, hz, kind, … }] messages with a time, plus { at, set } for knobs turned on the way
export async function render(what, seconds, { set = {}, feed } = {}) {
  const ac = new OfflineAudioContext(2, Math.round(48000 * seconds), 48000), node = await strikeNode(ac, [{ set }, ...what.filter(m => !m.set)]);
  let oops = 0;
  node.port.onmessage = ({ data }) => { if (data.oops) oops++; };
  node.connect(ac.destination);
  if (feed) { const b = ac.createBuffer(1, feed.length, 48000), s = ac.createBufferSource(); b.copyToChannel(feed, 0); s.buffer = b; s.connect(node); s.start(); }
  for (const m of what) if (m.set) ac.suspend(m.at).then(async () => { node.port.postMessage({ set: m.set }); await new Promise(r => setTimeout(r)); ac.resume(); });
  const t0 = performance.now(), out = await ac.startRendering();
  return { L: out.getChannelData(0), R: out.getChannelData(1), oops, ms: performance.now() - t0 };
}

// loudness in dB of a stretch, and how much of one exact pitch is in it
export const db = (x, a = 0, b = x.length / 48000) => { let s = 0; const i0 = Math.round(a * 48000), i1 = Math.min(x.length, Math.round(b * 48000)); for (let i = i0; i < i1; i++) s += x[i] * x[i]; return 10 * Math.log10(s / (i1 - i0) + 1e-12); };
// spectrum of 32768 samples from `a` seconds on: [{ hz, db }] of its peaks, loudest first, and its balance point
export function peaks(x, a, N = 32768) {
  const re = new Float64Array(N), im = new Float64Array(N), o = Math.round(a * 48000);
  for (let i = 0; i < N; i++) re[i] = (x[o + i] ?? 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) [re[i], re[j]] = [re[j], re[i]]; }
  for (let len = 2; len <= N; len <<= 1) for (let i = 0; i < N; i += len) for (let k = 0; k < len / 2; k++) {
    const w = -2 * Math.PI * k / len, c = Math.cos(w), s = Math.sin(w), p = i + k, q = p + len / 2, r = re[q] * c - im[q] * s, m = re[q] * s + im[q] * c;
    re[q] = re[p] - r; im[q] = im[p] - m; re[p] += r; im[p] += m;
  }
  const m = Float64Array.from({ length: N / 2 }, (_, i) => Math.hypot(re[i], im[i]) / N * 4), out = [];
  let up = 0, all = 0;
  for (let i = 2; i < N / 2 - 2; i++) {
    up += m[i] * i; all += m[i];
    if (m[i] > m[i - 1] && m[i] >= m[i + 1] && m[i] > 1e-6) { const [l, c, r] = [m[i - 1], m[i], m[i + 1]].map(v => Math.log(v + 1e-15)), d = (l - r) / (2 * (l - 2 * c + r)); out.push({ hz: (i + d) * 48000 / N, db: 20 * Math.log10(m[i]) }); }
  }
  return { list: out.sort((p, q) => q.db - p.db), centre: up / all * 48000 / N };
}
export { THING_NAMES, HITTERS, tables };

// the loudest tenth of a second, in dB
export const loudest = (x, a = 0) => { let top = -200; for (let t = a; t + 0.1 <= x.length / 48000; t += 0.05) top = Math.max(top, db(x, t, t + 0.1)); return top; };
// how loud every thing is with every hitter, at its best spot and on average over four notes; `text` is for reading
export async function levels(force = 0.6) {
  const all = [];
  for (const [thing, t] of tables().entries()) all.push(await Promise.all(HITTERS.map(async (_, kind) => {
    const each = await Promise.all([98, 165, 294, 523].map(async hz => { const r = await render([{ at: 0.05, hz, kind, force, where: t.spot }], 1.8, { set: { thing } }); return loudest(r.L, kind > 2 ? 0.8 : 0); }));
    return each.reduce((a, b) => a + b) / each.length;
  })));
  return all;
}

// what a bow gets out of a thing: the loudest pitches as ratios to the note, for a few places and forces
export async function bowing(thing, wheres, hz = 220) {
  const out = [];
  for (const where of wheres) for (const force of [0.2, 0.5, 0.9]) {
    const r = await render([{ at: 0.05, hz, kind: 3, force, where }], 2.2, { set: { thing } });
    out.push(`${THING_NAMES[thing]} ${where} ${force}: ${peaks(r.L, 1.2).list.slice(0, 7).map(q => `${(q.hz / hz).toFixed(2)}:${q.db.toFixed(0)}`).join(' ')} | at 0.2 s ${db(r.L, 0.1, 0.25).toFixed(0)}, later ${db(r.L, 1.5, 2).toFixed(0)} dB${r.oops ? ' NaN!' : ''}`);
  }
  return out.join('\n');
}
export const levelText = all => all.map((r, i) => `${THING_NAMES[i]} ${r.map(v => v.toFixed(1)).join(' ')}`).join('\n');

// minutes of hits with every knob, thing and hitter thrown about, sound going in as well. The same dice for the same seed
export async function torture(seconds = 120, seed = 1) {
  let n = seed; const dice = () => (n = (n * 16807) % 2147483647) / 2147483647, what = [], feed = new Float32Array(seconds * 48000);
  for (let t = 0.1; t < seconds - 4; t += 0.03 + 0.4 * dice() ** 2) {
    const hz = 30 * 2 ** (7 * dice()), kind = Math.floor(5 * dice()), edge = () => (dice() < 0.2 ? Math.round(dice()) : dice());
    what.push({ at: t, hz, kind, force: edge(), where: edge(), around: 7 * dice() });
    if (kind > 2 || dice() < 0.3) what.push({ off: hz, at: t + dice(), stop: dice() < 0.5 });
  }
  for (let t = 0.5; t < seconds - 4; t += 0.5) what.push({ at: t, set: { thing: Math.floor(6 * dice()), ring: dice() < 0.15 ? 1 : dice(), bright: dice(), size: dice(), where: dice() } });
  for (let i = 0; i < feed.length; i++) { const part = Math.floor(i / 96000) % 4; feed[i] = part === 1 ? 2 * dice() - 1 : part === 2 ? Math.sin(i * 0.0288) : part === 3 && i % 12000 < 40 ? 3 : 0; }
  const r = await render(what, seconds, { feed });
  let top = 0, bad = 0;
  for (const v of r.L) { if (!(v === v)) bad++; top = Math.max(top, Math.abs(v)); }
  return { hits: what.length, oops: r.oops, bad, top: +top.toFixed(3), middle: +db(r.L).toFixed(1), end: +db(r.L, seconds - 0.5).toFixed(1), secondsPerMinute: +(r.ms / 1000 * 60 / seconds).toFixed(2) };
}
