// Measures PIANO without a rack or a speaker. In the console of any page of the studio's server:
//   const p = await import('/lab/pianos.js'); await p.tuning('upright'); await p.levels(); await p.knobs(); await p.torture()
import { RealPiano, PIANOS } from '../devices/pianos.js';
import { declare } from '../kit/device.js';
const RATE = 48000, hz = m => 440 * 2 ** ((m - 69) / 12), rms = (x, a, b) => { let s = 0; const i = a * RATE | 0, j = Math.min(x.length, b * RATE | 0); for (let k = i; k < j; k++) s += x[k] * x[k]; return Math.sqrt(s / Math.max(1, j - i)); }, db = v => +(20 * Math.log10(Math.max(1e-9, v))).toFixed(1);
let count = 0;
// the real device in an offline context. play(dev) sends it whatever it likes, with times
export async function render(seconds, set, play, chordFor, wait = 400) {
  const ac = new OfflineAudioContext(2, seconds * RATE, RATE); await ac.audioWorklet.addModule(new URL('../kit/worklets/pianos.js', import.meta.url));
  const p = declare(RealPiano, `lab-piano${++count}`), host = { ac, running: true, home: () => 146.8, onKey: () => () => {}, chordFor }; for (const [k, v] of Object.entries({ pedal: 0, ...set })) p[k].set(k === 'kind' ? Object.keys(PIANOS).indexOf(v) : v);
  const dev = new RealPiano(host, p, {}); dev.outs.out.node.connect(ac.destination); for (let i = 0; dev.loading && i < 600; i++) await new Promise(r => setTimeout(r, 50)); if (dev.loading) throw new Error('the recording never arrived');
  play(dev); await new Promise(r => setTimeout(r, wait)); const out = await ac.startRendering(); dev.dispose(); const both = [out.getChannelData(0), out.getChannelData(1)]; if (rms(both[0], 0, seconds) > 1e-7) return both;
  if (wait > 6000) throw new Error('silent'); return render(seconds, set, play, chordFor, wait * 3);      // the recording hadn't reached the worklet yet
}
const KINDS = Object.keys(PIANOS), note = (d, m, at, long, loud) => { const id = `${m} ${at}`; d.noteOn(id, hz(m), at + 0.01, loud); d.noteOff(id, at + 0.01 + long); };
function tone(x, f, a, n) { let re = 0, im = 0; for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n), p = 2 * Math.PI * f * i / RATE; re += x[a + i] * w * Math.cos(p); im += x[a + i] * w * Math.sin(p); } return Math.hypot(re, im); }
function cents(x, want, a, n) { let best = 0, top = -1; for (const wide of [[-60, 60, 6], [-6, 6, 1]]) { const mid = best; for (let c = mid + wide[0]; c <= mid + wide[1]; c += wide[2]) { const v = tone(x, want * 2 ** (c / 1200), a, n); if (v > top) { top = v; best = c; } } } return best; }
export async function tuning(kind) {      // every second key, and how even they are
  const keys = Array.from({ length: 32 }, (_, i) => 33 + i * 2), [l, r] = await render(keys.length, { kind, noise: 0, room: 0 }, d => keys.forEach((m, i) => note(d, m, i, 0.85, 0.62))), x = l.map((v, i) => (v + r[i]) / 2);
  const off = keys.map((m, i) => cents(x, hz(m) * (m < 45 ? 2 : 1), (i + 0.1) * RATE | 0, 0.7 * RATE | 0)), loud = keys.map((m, i) => db(Math.hypot(rms(l, i, i + 0.6), rms(r, i, i + 0.6)))); return { kind, cents: off.join(' '), dB: loud.join(' ') };
}
const PHRASE = [[38, 0], [50, 0.25], [57, 0.5], [62, 0.75], [65, 1], [69, 1.25], [62, 1.5], [57, 1.75], [34, 2], [46, 2.25], [53, 2.5], [62, 2.75], [65, 3], [74, 3.25], [70, 3.5], [65, 3.75]];
export async function levels() {
  const out = {}; for (const kind of KINDS) for (const loud of [0.2, 0.62, 1]) { const [l, r] = await render(5, { kind }, d => PHRASE.forEach(([m, t]) => note(d, m, t, 0.6, loud))); (out[kind] ??= []).push(db(Math.hypot(rms(l, 0, 4), rms(r, 0, 4)) / Math.SQRT2)); } return out;
}
export async function knobs(kind = 'upright') {
  const out = {}, base = { kind, room: 0, noise: 0 }, chord = d => [50, 57, 62, 65].forEach(m => note(d, m, 0, 0.8, 0.62));
  for (const [name, set] of Object.entries({ plain: {}, 'pedal down': { pedal: 2 }, softer: { touch: 0.1 }, harder: { touch: 0.9 }, 'lid shut': { lid: 0 }, 'lid open': { lid: 1 }, noise: { noise: 1 }, room: { room: 1 } })) {
    const [l] = await render(4, { ...base, ...set }, chord); let up = 0, all = 0; for (let i = 1; i < RATE; i++) { up += (l[i] - l[i - 1]) ** 2; all += l[i] ** 2; } out[name] = { held: db(rms(l, 0, 0.7)), 'let go': db(rms(l, 1.1, 1.6)), 'after 3 s': db(rms(l, 3, 3.9)), bright: Math.round(Math.sqrt(up / all) * RATE / 2 / Math.PI) };
  } return out;
}
export async function torture(rounds = 8) {
  const R = Math.random, all = []; for (let r = 0; r < rounds; r++) {
    const set = { kind: KINDS[r % KINDS.length], touch: R(), lid: R(), noise: R(), room: R(), level: 0.7 }, both = await render(8, set, d => { let down = false; for (let t = 0; t < 7; t += 0.05) { if (R() < 0.15) d.foot(down = !down, t + 0.001); for (let k = 0; k < 2; k++) note(d, 21 + Math.floor(R() * 88), t, R() * 1.5, R()); } });
    let bad = 0, peak = 0, jump = 0; for (const x of both) for (let i = 1; i < x.length; i++) { if (!Number.isFinite(x[i])) bad++; peak = Math.max(peak, Math.abs(x[i])); jump = Math.max(jump, Math.abs(x[i] - x[i - 1])); } all.push({ kind: set.kind, bad, peak: +peak.toFixed(2), jump: +jump.toFixed(2) });
  } return all;
}
// a played piece: { notes: [[start, midi, length, how hard]], pedal: [[down, up]], long }
export const piece = (kind, x, set = {}) => render(x.long, { kind, ...set }, d => { for (const [a, b] of x.pedal) { d.foot(true, a + 0.012); d.foot(false, b + 0.012); } x.notes.forEach(([t, m, long, v], i) => { d.noteOn(i, hz(m), t + 0.012, v); d.noteOff(i, t + 0.012 + long); }); });
