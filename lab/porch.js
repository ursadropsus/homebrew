// Measures UPRIGHT BASS and BARN CROWD in the listening room's renderer, without a speaker. In the console of lab/room.html:
//   const p = await import('/lab/porch.js'); await p.tuning(); await p.lines(); await p.beats(); await p.sounds(); await p.torture()
import { render, toDoc } from './room/room.js';
import { LINES, OPEN } from '../devices/upright.js';
import { BEATS, GROUPS } from '../devices/crowd.js';
const hz = m => 440 * 2 ** ((m - 69) / 12), db = v => +(20 * Math.log10(Math.max(1e-9, v))).toFixed(1), mid = l => [...l].sort((a, b) => a - b)[l.length >> 1], names = 'C C# D D# E F F# G G# A A# B'.split(' '), called = m => names[m % 12] + (Math.floor(m / 12) - 1);
const level = (x, a = 0, b = x.length) => { let s = 0, p = 0, bad = 0; for (let i = a; i < b; i++) { if (!Number.isFinite(x[i])) bad++; s += x[i] ** 2; p = Math.max(p, Math.abs(x[i])); } return { rms: db(Math.sqrt(s / (b - a))), peak: +p.toFixed(2), ...(bad && { bad }) }; };
// cents off, by how alike the sound is to itself some rounds later
function off(x, m, at, rate, N = 9600) { const a = at * rate | 0, per = rate / hz(m), M = Math.max(1, Math.round(0.03 * rate / per)), f = d => { let c = 0, u = 0, v = 0; for (let i = a; i < a + N; i++) { c += x[i] * x[i + d]; u += x[i] ** 2; v += x[i + d] ** 2; } return c / Math.sqrt(u * v || 1); }; let best = -1, D = 0; for (let d = Math.floor(per * M * 0.965); d <= per * M * 1.035; d++) { const v = f(d); if (v > best) { best = v; D = d; } } const l = f(D - 1), r = f(D + 1); return [1200 * Math.log2(per * M / (D + (l - r) / (2 * (l - 2 * best + r) || 1))), best]; }
export async function tuning() {
  const all = Array.from({ length: 35 }, (_, i) => OPEN[0] + i), o = await render(toDoc('tempo 120 key C2\nupright1 = UPRIGHT_BASS slide=0 slap=0 room=0 long=0'), { bars: 35, play: all.map((m, i) => [i, 'upright1', m, 1.8, 0.8]) }), x = o.stems.upright1, at = all.map((m, i) => off(x, m, i * 2 + 0.25, o.rate));
  return { errors: o.errors, cents: Object.fromEntries(all.map((m, i) => [called(m), `${at[i][0].toFixed(0)}${at[i][1] < 0.8 ? '?' : ''}`])), level: all.map((m, i) => level(x, i * 2 * o.rate, (i * 2 + 0.5) * o.rate | 0).rms).join(' ') };
}
// each line under a tune's chords: how loud, and whether anything goes wrong
export async function lines(text = 'fiddle1 = FIDDLE tune="breakdown"\nupright1 = UPRIGHT_BASS tune="play along"') {
  const out = {}; for (const line of Object.keys(LINES)) { const o = await render(toDoc(`tempo 112 key G2\n${text} line="${line}"`), { bars: 8, stems: true }); out[line] = { ...level(o.stems.upright1), errors: o.errors }; } return out;
}
export async function beats() { const out = {}; for (const b of Object.keys(BEATS)) { const o = await render(toDoc(`tempo 112 key G2\ncrowd1 = BARN_CROWD beat="${b}"`), { bars: 8 }); out[b] = { ...level(o.stems.crowd1), hits: o.hits.length, errors: o.errors }; } return out; }
// each of the four by a note of its own, for one and for twelve people
export async function sounds() { const out = {}; await [1, 5, 12].reduce((p, n) => p.then(async () => { const o = await render(toDoc(`tempo 120 key C2\ncrowd1 = BARN_CROWD people=${n}`), { bars: 8, play: GROUPS.flatMap((_, i) => [0, 1].map(k => [i * 2 + k, 'crowd1', 36 + [0, 3, 5, 7][i], 1, 0.9])) }), x = o.stems.crowd1; out[n] = Object.fromEntries(GROUPS.map((k, i) => [k, level(x, i * 4 * o.rate, (i * 4 + 0.6) * o.rate | 0)])); if (o.errors.length) out.errors = o.errors; }), Promise.resolve()); return out; }
export async function torture() {
  const R = (n => () => { n = (n * 16807) % 2147483647; return n / 2147483647; })(77), pct = () => `${Math.round(R() * 100)}%`, any = l => l[Math.floor(R() * l.length)], out = [];
  for (let k = 0; k < 6; k++) { const o = await render(toDoc(`tempo ${60 + Math.round(R() * 120)} key ${any(['C2', 'G1', 'F#2'])}\nupright1 = UPRIGHT_BASS line="${any(Object.keys(LINES))}" tune="${any(['notes sent', 'play along', 'reel', 'jig'])}" slap=${pct()} long=${pct()} slide=${pct()} tone=${pct()} room=${pct()} level=100%\ncrowd1 = BARN_CROWD beat="${any(Object.keys(BEATS))}" people=12 loose=${pct()} rowdy=100% tone=${pct()} room=${pct()} level=100%`), { bars: 6, seed: k + 1, play: Array.from({ length: 24 }, () => [R() * 6, any(['upright1', 'crowd1']), 24 + Math.floor(R() * 50), R() * 3, R()]) }); out.push({ bass: level(o.stems.upright1), crowd: level(o.stems.crowd1), mix: level(o.l), errors: o.errors }); }
  return out;
}
