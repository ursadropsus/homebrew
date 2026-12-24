// Measures ACOUSTIC GUITAR's strings without a rack or a speaker. In the console of any page of the studio's server:
//   const g = await import('/lab/guitar.js'); await g.tuning(); await g.knobs(); await g.torture()
import { recordGuitar } from '../kit/recordings.js';
import { OPEN, KINDS } from '../devices/guitar.js';
const RATE = 48000, hz = m => 440 * 2 ** ((m - 69) / 12), rms = (x, a, b) => Math.sqrt(x.slice(a * RATE | 0, b * RATE | 0).reduce((s, v) => s + v * v, 0) / ((b - a) * RATE)), db = v => +(20 * Math.log10(Math.max(1e-9, v))).toFixed(1);
// play: what is sent to the strings, as messages. They are sent while the clock stands still, one after the other
async function render(seconds, kind, set, messages, wait = 300) {
  const ac = new OfflineAudioContext(2, seconds * RATE, RATE); await ac.audioWorklet.addModule(new URL('../kit/worklets/guitar.js', import.meta.url));
  const node = new AudioWorkletNode(ac, 'hb-guitar', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { kind, set } }); node.connect(ac.destination); await recordGuitar(ac, kind, node.port);
  for (const m of messages) node.port.postMessage(m); await new Promise(r => setTimeout(r, wait)); const out = await ac.startRendering(), both = [out.getChannelData(0), out.getChannelData(1)];
  if (rms(both[0], 0, seconds) > 1e-6) return both; if (wait > 3000) throw new Error('silent: the recording never arrived'); return render(seconds, kind, set, messages, wait * 2);      // it wasn't there yet
}
// how strong one pitch is in a stretch of sound
function tone(x, f, a, n) { let re = 0, im = 0; for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n), p = 2 * Math.PI * f * i / RATE; re += x[a + i] * w * Math.cos(p); im += x[a + i] * w * Math.sin(p); } return Math.hypot(re, im); }
function cents(x, want, a, n) { let best = 0, top = -1; for (const wide of [[-60, 60, 6], [-6, 6, 1]]) { const mid = best; for (let c = mid + wide[0]; c <= mid + wide[1]; c += wide[2]) { const v = tone(x, want * 2 ** (c / 1200), a, n); if (v > top) { top = v; best = c; } } } return best; }
export async function tuning() {
  const out = {}; for (const kind of KINDS) {
    const list = OPEN.flatMap((o, s) => [0, 1, 4, 7, 11, ...(s === 5 ? [16, 19] : [])].map(f => ({ s, m: o + f }))), [l] = await render(list.length, kind, { room: 0 }, list.map(({ s, m }, i) => ({ pluck: { n: i + 1, s, hz: hz(m), at: i, g: 0.7, layer: i % 3 } })));
    const off = list.map(({ m }, i) => cents(l, hz(m), (i + 0.12) * RATE | 0, 0.75 * RATE | 0)), loud = list.map((_, i) => db(rms(l, i, i + 0.6))); out[kind] = { cents: [Math.min(...off), Math.max(...off)], dB: [Math.min(...loud), Math.max(...loud)] };
  } return out;
}
export async function knobs() {
  const out = {}, one = [{ pluck: { n: 1, s: 1, hz: hz(48), at: 0, g: 0.7, layer: 1 } }]; for (const [name, set] of Object.entries({ plain: {}, neck: { pick: 0 }, bridge: { pick: 1 }, 'mute half': { mute: 0.5 }, 'mute full': { mute: 1 }, thin: { body: 0 }, deep: { body: 1 }, room: { room: 1 } })) {
    const [l] = await render(3, 'steel', { room: 0, ...set }, one), high = [1, 2, 3, 4, 5, 6, 8, 10, 14].map(k => tone(l, hz(48) * k, 2400, 24000)), sum = high.reduce((a, b) => a + b, 0); out[name] = { start: db(rms(l, 0, 0.3)), 'after 1 s': db(rms(l, 1, 1.4)), 'middle overtone': +(high.reduce((a, v, i) => a + v * [1, 2, 3, 4, 5, 6, 8, 10, 14][i], 0) / sum).toFixed(2) };
  } return out;
}
export async function torture(rounds = 6) {
  let peak = 0, bad = 0, jump = 0, at = null; for (let r = 0; r < rounds; r++) {
    const R = Math.random, set = { pick: R(), mute: R() ** 2, body: R(), room: R() }, all = []; for (let n = 1; n < 260; n++) { const s = R() * 6 | 0, at = R() * 7.5; all.push({ pluck: { n, s, hz: hz(OPEN[s] + R() * 19), at, g: 0.4 + R() * 0.6, layer: R() * 3 | 0 } }); if (R() < 0.5) all.push({ damp: { n, at: at + R() * 0.4, tau: 0.02 + R() } }); }
    for (const x of await render(8, KINDS[r % 2], set, all.sort((a, b) => (a.pluck ?? a.damp).at - (b.pluck ?? b.damp).at))) for (let i = 1; i < x.length; i++) { if (!Number.isFinite(x[i])) bad++; const v = Math.abs(x[i]); if (v > peak) peak = v; const d = Math.abs(x[i] - x[i - 1]); if (d > jump) { jump = d; at = { kind: KINDS[r % 2], ...set }; } }
  } return { bad, peak: +peak.toFixed(2), jump: +jump.toFixed(2), at };
}
