// Measures HORSEHEAD FIDDLE's sound without a rack or a speaker. In the console of any page of the studio's server:
//   const k = await import('/lab/khuur.js'); await k.tuning(); await k.knobs(); await k.torture()
const RATE = 48000, hz = m => 440 * 2 ** ((m - 69) / 12), rms = (x, a, b) => Math.sqrt(x.slice(a * RATE | 0, b * RATE | 0).reduce((s, v) => s + v * v, 0) / ((b - a) * RATE)), db = v => +(20 * Math.log10(Math.max(1e-9, v))).toFixed(1);
async function render(seconds, set, notes, rate = RATE) {
  const ac = new OfflineAudioContext(2, seconds * rate, rate); await ac.audioWorklet.addModule(new URL('../kit/worklets/khuur.js', import.meta.url));
  const node = new AudioWorkletNode(ac, 'hb-khuur', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: { room: 0, drone: 0, ...set }, notes } }); node.connect(ac.destination); const b = await ac.startRendering(); return [b.getChannelData(0), b.getChannelData(1)];
}
// how long one round is, by how alike the sound is a round later
function pitch(x, a, n, near, rate = RATE) { const p = rate / near, f = d => { let s = 0; for (let i = a; i < a + n; i++) s += x[i] * x[i + d]; return s; }; let best = -1, at = 0; for (let d = Math.floor(p * 0.93); d <= p * 1.07 + 1; d++) { const v = f(d); if (v > best) { best = v; at = d; } } const l = f(at - 1), r = f(at + 1); return rate / (at + (l - r) / 2 / (l - 2 * best + r)); }
const PITCHES = [41, 45, 50, 53, 57, 60, 65, 69, 72, 77, 81];
export async function tuning(rate = RATE, more = {}) {
  const out = {}; await Promise.all([0, 1].map(async kind => { const [x] = await render(PITCHES.length * 1.2 + 0.2, { kind, vib: 0, ...more }, PITCHES.map((m, i) => ({ on: { id: i, hz: hz(m), at: i * 1.2, loud: 0.7 } })), rate); out[kind ? 'concert' : 'herder'] = PITCHES.map((m, i) => `${Math.round(hz(m))} Hz: ${(1200 * Math.log2(pitch(x, (i * 1.2 + 0.5) * rate | 0, rate * 0.3 | 0, hz(m), rate) / hz(m))).toFixed(1)} c, ${(20 * Math.log10(Math.sqrt(x.slice((i * 1.2 + 0.4) * rate | 0, (i * 1.2 + 1.1) * rate | 0).reduce((s, v) => s + v * v, 0) / (0.7 * rate)))).toFixed(1)} dB`); })); return out;
}
export async function knobs() {
  const out = {}, one = [{ on: { id: 1, hz: 220, at: 0.02, loud: 0.8, low: 87 } }, { off: { id: 1, at: 1.6 } }];
  await Promise.all([0, 1].flatMap(kind => Object.entries({ plain: {}, 'press 0': { press: 0 }, 'press 1': { press: 1 }, 'dark': { tone: 0 }, 'bright': { tone: 1 }, drone: { drone: 0.5 }, 'drone 1': { drone: 1 }, room: { room: 1 } }).map(async ([name, set]) => { const [x] = await render(3, { kind, vib: 0, ...set }, one); let d = 0, e = 0; for (let i = 24000; i < 72000; i++) { { const a = x[i] - x[i - 1], b = x[i - 1] - x[i - 2]; d += (a - b) ** 2; } e += x[i] ** 2; } out[`${kind ? 'concert' : 'herder'} ${name}`] = { dB: db(rms(x, 0.5, 1.5)), centre: Math.round(Math.sqrt(Math.sqrt(d / e)) * RATE / 2 / Math.PI), cents: +(1200 * Math.log2(pitch(x, 30000, 24000, 220) / 220)).toFixed(1), 'after 1 s': db(rms(x, 2.6, 2.9)) }; }))); return out;
}
export async function torture(rounds = 6) {
  const all = await Promise.all(Array.from({ length: rounds }, async (_, r) => {
    const R = Math.random, set = { kind: r % 2, press: R(), vib: R(), drone: R(), tone: R(), room: R() }, notes = []; for (let n = 0; n < 160; n++) { const at = R() * 7.5; notes.push({ on: { id: n, hz: 60 * 2 ** (R() * 5), at, loud: R(), tie: R() < 0.4, grace: R() < 0.2 ? 300 : 0, low: 65 + R() * 65 } }); if (R() < 0.6) notes.push({ off: { id: n, at: at + R() * 0.5 } }); if (R() < 0.6) notes.push({ stroke: { at: R() * 8, loud: R() } }); }
    let peak = 0, bad = 0, jump = 0; for (const x of await render(8, set, notes)) for (let i = 1; i < x.length; i++) { if (!Number.isFinite(x[i])) bad++; peak = Math.max(peak, Math.abs(x[i])); jump = Math.max(jump, Math.abs(x[i] - x[i - 1])); } return { bad, peak, jump }; }));
  return { bad: all.reduce((s, q) => s + q.bad, 0), peak: +Math.max(...all.map(q => q.peak)).toFixed(2), jump: +Math.max(...all.map(q => q.jump)).toFixed(2) };
}
