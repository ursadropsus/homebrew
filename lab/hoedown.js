// Measures FIDDLE and BANJO without a rack or a speaker: tuning, evenness, long notes, grips, and random playing. In the console of any page of the studio's server:
//   const h = await import('/lab/hoedown.js'); await h.fiddle(); await h.long(); await h.banjo(); h.grips(); await h.torture()
import { recordHoedown } from '../kit/recordings.js';
import { OPEN as STRINGS, gripOf } from '../devices/banjo.js';
import { TUNES, notesOf, longOf, loudOf } from '../devices/hoedown.js';
const RATE = 48000, hz = m => 440 * 2 ** ((m - 69) / 12), db = v => +(20 * Math.log10(Math.max(1e-9, v))).toFixed(1), rms = (x, a, b) => { let s = 0; for (let i = a * RATE | 0; i < (b * RATE | 0); i++) s += x[i] ** 2; return Math.sqrt(s / ((b - a) * RATE)); };
async function render(name, seconds, set, messages, wait = 200) {
  const ac = new OfflineAudioContext(1, seconds * RATE, RATE); await ac.audioWorklet.addModule(new URL(`../kit/worklets/${name}.js`, import.meta.url)); const node = new AudioWorkletNode(ac, `hb-${name}`, { numberOfInputs: 0, outputChannelCount: [1], processorOptions: { set } }); node.connect(ac.destination);
  await recordHoedown(ac, name, node.port); for (const m of messages) node.port.postMessage(m); await new Promise(r => setTimeout(r, wait)); const x = (await ac.startRendering()).getChannelData(0); if (rms(x, 0, seconds) > 1e-6) return x; if (wait > 2000) throw new Error('silent: the recording never arrived'); return render(name, seconds, set, messages, wait * 3);
}
// how far off, by how alike the sound is to itself some rounds later: [cents, how alike]
function off(x, m, at, N = 2400) { const a = at * RATE | 0, per = RATE / hz(m), M = Math.max(1, Math.round(0.012 * RATE / per)), f = d => { let c = 0, u = 0, v = 0; for (let i = a; i < a + N; i++) { c += x[i] * x[i + d]; u += x[i] ** 2; v += x[i + d] ** 2; } return c / Math.sqrt(u * v + 1e-12); }; let best = -1, k = 1; for (let d = Math.floor(per * M * 0.965); d <= per * M * 1.035 + 1; d++) { const v = f(d); if (v > best) { best = v; k = d; } } const l = f(k - 1), r = f(k + 1); return [1200 * Math.log2(per * M / (k + (l - r) / 2 / (l - 2 * best + r || 1))), best]; }
const spread = l => { l = l.filter(Number.isFinite).sort((a, b) => a - b); return [0.05, 0.5, 0.95].map(p => +l[l.length * p | 0].toFixed(1)); };
// a tune as the module would send it, without slides, cuts and doubles
const lines = (name, beat) => { const T = TUNES[name], u = beat / (T.per === 6 ? 3 : 4); return notesOf(name).map(q => ({ m: T.key + q.m, t: 0.05 + (q.u + q.lilt) * u, end: 0.05 + (q.end + q.tail) * u, loud: loudOf(q), tie: q.bind > 0.5 && q.n % 3 !== 0, joined: q.joined })); };
export async function fiddle() {
  const out = {}; await Promise.all(['singing', 'bouncing'].flatMap((bow, kind) => ['jig', 'breakdown'].map(async name => {
    const list = lines(name, 0.53), x = await render('fiddle', list.at(-1).end + 0.6, { kind, vib: 0.5 }, list.flatMap((q, i) => [{ on: { id: 'a', hz: hz(q.m), at: q.t, loud: q.loud, tie: q.tie, brief: q.end - q.t < 0.2 ? 1 : 0 } }, ...(q.joined ? [] : [{ off: { id: 'a', at: q.end } }])]));
    const at = list.map(q => off(x, q.m, q.t + 0.045)), level = list.map(q => db(rms(x, q.t + 0.045, q.t + 0.095)) - 24 * Math.log10(q.loud)); out[`${bow} ${name}`] = { cents: spread(at.map(a => a[0])), level: spread(level), unsure: at.filter(a => a[1] < 0.7).length, of: list.length, loud: db(rms(x, 0, x.length / RATE)) };
  }))); return out;
}
// every held note for six seconds: does it stay in tune, as loud, without a pulse where it goes round
export async function long(from = 55, to = 91) {
  const all = Array.from({ length: to - from + 1 }, (_, i) => from + i), res = await Promise.all(all.map(async m => { const x = await render('fiddle', 6, { kind: 0, vib: 0 }, [{ on: { id: 'a', hz: hz(m), at: 0, loud: 0.8, brief: 0 } }]), lv = [], c = []; for (let t = 0.6; t < 5.8; t += 0.05) { lv.push(db(rms(x, t, t + 0.05))); if (Math.round(t * 20) % 4 === 0) c.push(off(x, m, t)[0]); } return { m, cents: spread(c), wobble: +(Math.max(...lv) - Math.min(...lv)).toFixed(1), level: spread(lv)[1] }; }));
  return { cents: spread(res.map(r => r.cents[1])), drift: Math.max(...res.map(r => r.cents[2] - r.cents[0])).toFixed(1), level: spread(res.map(r => r.level)), wobble: spread(res.map(r => r.wobble)), worst: res.sort((a, b) => b.wobble - a.wobble).slice(0, 6) };
}
export async function banjo() {
  const list = STRINGS.flatMap((o, s) => (s === 4 ? [-2, 0, 2, 4] : [0, 1, 2, 4, 7, 12, 17]).map(f => ({ s, m: o + f }))), out = {}; await Promise.all(Object.entries({ stopped: 0, 'as set': 0.3, ringing: 1 }).map(async ([name, ring]) => { const x = await render('banjo', list.length, { ring }, list.map((q, i) => ({ pluck: { n: i + 1, s: q.s, hz: hz(q.m), at: i, g: 0.8 } }))); out[name] = { cents: spread(list.map((q, i) => off(x, q.m, i + 0.05)[0])), dB: spread(list.map((q, i) => db(rms(x, i, i + 0.1)))), 'after half a second': spread(list.map((q, i) => db(rms(x, i + 0.5, i + 0.6)) - db(rms(x, i, i + 0.1)))) }; })); return out;
}
// the grips a player would take in G
export const grips = () => Object.fromEntries(Object.entries({ G: [55, 59, 62], C: [60, 64, 67], D: [62, 66, 69], Em: [64, 67, 71], A: [57, 61, 64], Bm: [59, 62, 66], F: [53, 57, 60], Am7: [57, 60, 64, 67], 'C#m': [61, 64, 68], Bb: [58, 62, 65] }).map(([k, n]) => [k, gripOf(n).map((m, s) => m - STRINGS[s]).join(' ')]));
export async function torture() {
  const R = Math.random, out = {}, look = x => { let peak = 0, bad = 0, jump = 0; for (let i = 1; i < x.length; i++) { if (!Number.isFinite(x[i])) bad++; peak = Math.max(peak, Math.abs(x[i])); jump = Math.max(jump, Math.abs(x[i] - x[i - 1])); } return { bad, peak: +peak.toFixed(2), jump: +jump.toFixed(2) }; };
  await Promise.all([0, 1, 2, 3].flatMap(k => [
    (async () => { const all = []; for (let i = 0; i < 200; i++) { const t = R() * 7; all.push({ on: { id: i % 5, hz: hz(50 + R() * 46), at: t, loud: 0.3 + 0.7 * R(), tie: R() < 0.4, cut: R() < 0.2 ? hz(60 + R() * 30) : 0, slide: R() < 0.2 ? -0.8 : 0, open: R() < 0.4 ? hz(STRINGS[k]) : 0, brief: [0, 1, undefined][R() * 3 | 0] } }); if (R() < 0.5) all.push({ off: { id: i % 5, at: t + R() * 0.5 } }); } out['fiddle ' + k] = look(await render('fiddle', 8, { kind: k % 2, vib: R() }, all)); })(),
    (async () => { const all = []; for (let n = 1; n < 260; n++) { const s = R() * 5 | 0, at = R() * 7.5; all.push({ pluck: { n, s, hz: hz(STRINGS[s] + R() * 19), at, g: 0.3 + 0.7 * R(), from: R() < 0.2 ? hz(STRINGS[s]) : 0 } }); if (R() < 0.4) all.push({ damp: { n, at: at + R() * 0.4, tau: 0.02 + R() } }); } out['banjo ' + k] = look(await render('banjo', 8, { ring: R(), bright: R() }, all)); })()])); return out;
}
