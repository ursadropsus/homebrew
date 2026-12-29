// Measures HARMONIZER without a speaker, faster than real time. In the console of any page of the dev server: const m = await import('/lab/harmonizer.js'); await m.tuning(); await m.levels(); await m.torture(); await m.steps()
// The singer is made here: pulses through three vowels' resonances, with breath, a wobble and as many cents off as asked. `voice(url)` sings a recording instead.
const SR = 48000, MAJOR = [0, 2, 4, 5, 7, 9, 11], db = x => +(20 * Math.log10(x + 1e-9)).toFixed(1), SOUNDS = { choir: 0, half: .25, tight: .5, mixed: .75, glass: 1 }, NONE = { you: 0, correct: 0, double: 0, chord: 0, low: 0, high: 0, air: 0 };
const VOWELS = [[[730, 90, 1], [1190, 110, .5], [2600, 170, .25]], [[400, 70, 1], [2000, 120, .35], [2700, 180, .25]], [[350, 60, 1], [800, 90, .5], [2500, 170, .12]]];
// line: [[seconds, half-tones above A2, vowel or -1 = a rest, -2 = a hiss]]
export function sing(line, { off = 0, wobble = .2, breath = .01, loud = .3 } = {}) {
  const n = Math.round(line.reduce((a, q) => a + q[0], 0) * SR), x = new Float32Array(n); let i = 0, ph = 0, e = 0, seed = 3, cur = null; const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1, y = VOWELS[0].map(() => [0, 0]);
  for (const [sec, semi, vowel] of line) for (let k = 0; k < Math.round(sec * SR) && i < n; k++, i++) {
    if (vowel === -2) { x[i] += r() * .05; e *= .99; continue; } const want = vowel < 0 ? 0 : 1; e += (want - e) * .0015; if (want) cur = cur == null ? semi : cur + (semi - cur) * .0012; if (e < .0005) continue;
    const hz = 110 * 2 ** (((cur ?? 0) + off / 100 + wobble * Math.sin(2 * Math.PI * 5.3 * i / SR)) / 12); ph += hz / SR; let p = 0; if (ph >= 1) { ph -= 1; p = 1; } const src = p * 6 * Math.sqrt(220 / hz) + r() * breath * 8; let s = 0;
    VOWELS[Math.max(0, vowel)].forEach(([f, w, g], j) => { const a = Math.exp(-Math.PI * w / SR), b = 2 * a * Math.cos(2 * Math.PI * f / SR), v = src + b * y[j][0] - a * a * y[j][1]; y[j][1] = y[j][0]; y[j][0] = v; s += v * g * w / 20000; }); x[i] += s * e * loud;
  } return x;
}
export async function voice(url) { return (await new OfflineAudioContext(1, 1, SR).decodeAudioData(await (await fetch(url)).arrayBuffer())).getChannelData(0); }
export async function run(x, set, { tune = {}, notes = [], moves = [], after = .5, rate = SR, worklet = '../kit/worklets/harmonizer.js' } = {}) {
  const sec = x.length / SR + after, ac = new OfflineAudioContext(2, Math.round(rate * sec), rate); await ac.audioWorklet.addModule(new URL(worklet, import.meta.url).href + '?' + performance.now());
  const b = new AudioBuffer({ length: x.length, sampleRate: SR }); b.copyToChannel(x, 0); const s = ac.createBufferSource(); s.buffer = b; const node = new AudioWorkletNode(ac, 'hb-harmonizer', { outputChannelCount: [2], processorOptions: { set, tune: { home: 110, scale: MAJOR, seven: MAJOR, by: 0, lay: 0, ...tune }, notes } });
  const log = []; node.port.onmessage = e => log.push(e.data); s.connect(node).connect(ac.destination); s.start(); for (const [t, m] of moves) ac.suspend(Math.round(t * rate / 128) * 128 / rate).then(async () => { node.port.postMessage(m); await new Promise(r => setTimeout(r, 1)); ac.resume(); });
  const t = performance.now(), o = await ac.startRendering(), cost = (performance.now() - t) / 1000 / sec; await new Promise(r => setTimeout(r, 60)); return Object.assign([o.getChannelData(0), o.getChannelData(1)], { cost, log });
}
const rms = (x, a = 0, b = x.length) => { let e = 0; for (let i = a; i < b; i++) e += x[i] * x[i]; return Math.sqrt(e / (b - a)); };
// how strong a tone is there, and its pitch in cents from hz, over a second from t
function tone(x, hz, t, long = .9) { const at = f => { let a = 0, b = 0; const n = Math.round(long * SR), s = Math.round(t * SR); for (let i = 0; i < n; i++) { const w = .5 - .5 * Math.cos(2 * Math.PI * i / n), p = 2 * Math.PI * f * i / SR; a += x[s + i] * w * Math.cos(p); b += x[s + i] * w * Math.sin(p); } return Math.hypot(a, b) / n * 4; }; let best = 0, won = 0; for (let c = -60; c <= 60; c += 2) { const v = at(hz * 2 ** (c / 1200)); if (v > best) { best = v; won = c; } } return [won, db(best)]; }
// held notes 30 cents off: the voice at CORRECT 0, half and full, and every layer on its own, in cents from where it should be
export async function tuning() {
  const out = {}; for (const semi of [-5, 0, 7, 16, 24]) {
    const x = sing([[.3, 0, -1], [2, semi, 0]], { off: 30, wobble: 0 }), hz = 110 * 2 ** (semi / 12), q = (out[semi] = {}); for (const [name, correct] of [['raw', 0], ['half', .5], ['full', 1]]) q[name] = tone((await run(x, { ...NONE, you: .8, correct, sound: .5 }))[0], hz, 1.2)[0];
    const keys = [semi - 5, semi, semi + 4]; for (const sound of [.5, 1]) q[sound === 1 ? 'glass' : 'chord'] = await run(x, { ...NONE, chord: .8, sound }, { notes: [{ keys, at: 0 }] }).then(o => keys.map(k => { const s = o[0].map((v, i) => v + o[1][i]); return tone(s, 110 * 2 ** (k / 12), 1.2)[0]; }).join(' '));
  } return out;
}
export const LINE = [[.2, 0, -1], [.12, 0, -2], [1, 12, 0], [.7, 16, 1], [.5, 14, 0], [1.2, 19, 2], [.3, 0, -1], [.1, 0, -2], [.8, 17, 0], [.8, 16, 1], [1.5, 12, 0], [.4, 0, -1]];
export async function levels(x = sing(LINE)) { const out = {}; for (const [name, sound] of Object.entries(SOUNDS)) { const o = await run(x, { sound }); out[name] = { all: db(Math.hypot(rms(o[0]), rms(o[1])) / 1.414), top: db(o[0].reduce((m, v) => Math.max(m, Math.abs(v)), 0)), cost: +o.cost.toFixed(3) }; } for (const k of ['you', 'double', 'chord', 'low', 'high', 'air']) out[k] = Object.entries(SOUNDS).filter((_, i) => !(i % 2)).map(() => 0) && (await Promise.all([0, .5, 1].map(s => run(x, { ...NONE, [k]: 1, sound: s })))).map(o => db(rms(o[0]))).join(' '); return out; }
// quiet and loud singers, and a room with noise: what comes out for what goes in
export async function gains() { const out = {}; for (const loud of [.01, .03, .1, .3, .9]) { const x = sing([...LINE, ...LINE], { loud }); const o = await run(x, {}); out[loud] = [db(rms(x)), db(rms(o[0], 7 * SR | 0))]; } const x = Float32Array.from({ length: 4 * SR }, () => (Math.random() - .5) * .006), o = await run(x, {}); out.noise = [db(rms(x)), db(rms(o[0], SR))]; return out; }
export async function torture(rounds = 16) {
  let bad = 0, top = 0, cost = 0, left = 0; const r = () => (Math.random() < .4 ? Math.round(Math.random()) : Math.random()), set = () => ({ sound: r(), you: r(), correct: r(), double: r(), chord: r(), low: r(), high: r(), air: r(), glide: r(), hold: Math.random() < .3 ? 1 : 0 });
  await Promise.all(Array.from({ length: rounds }, async (_, j) => {
    const line = []; for (let t = 0; t < 4;) { const s = .05 + Math.random() * .6; line.push([s, -8 + Math.random() * 40, Math.floor(Math.random() * 5) - 2]); t += s; } const moves = Array.from({ length: 12 }, (_, i) => [.1 + i * .33, { set: set() }]); moves.push([4.4, { set: { hold: 0 } }]);
    const notes = Array.from({ length: 14 }, (_, i) => (i % 3 ? { keys: Array.from({ length: Math.floor(Math.random() * 6) }, () => -12 + Math.floor(Math.random() * 40)), at: i * .3 } : { tune: { lay: Math.floor(Math.random() * 6), by: Math.floor(Math.random() * 3) }, at: i * .3 }));
    const o = await run(sing(line, { off: Math.random() * 60 - 30, loud: Math.random() }), set(), { notes, moves, after: 2.5, rate: j % 4 === 3 ? 44100 : j % 8 === 6 ? 96000 : 48000 }); for (const d of o) for (const v of d) { if (!Number.isFinite(v)) bad++; top = Math.max(top, Math.abs(v)); } left = Math.max(left, rms(o[0], o[0].length - 24000)); cost = Math.max(cost, o.cost);
  })); return { bad, top: db(top), left: db(left), cost: +cost.toFixed(3) };
}
// the longest wait from a voice to its copy, by pitch (ms), and HOLD: how loud the held chord is 1 and 5 s after the singer stopped, and after letting go
export async function steps() { const out = {}; for (const semi of [-5, 0, 12, 24]) { const o = await run(sing([[.2, 0, -1], [1, semi, 0]]), {}); out[semi] = +(o.log.at(-15)?.delay * 1000).toFixed(1); } const x = new Float32Array(9 * SR); x.set(sing([[.2, 0, -1], [1.2, 12, 0], [.2, 0, -1]])); for (const sound of [0, 1]) { const o = await run(x, { sound, hold: 1 }, { moves: [[7, { set: { hold: 0 } }]] }), q = t => db(rms(o[0], t * SR | 0, (t + .5) * SR | 0)); out['hold ' + sound] = [q(.7), q(2.5), q(6.3), q(8)]; } return out; }
// chords handed over as CHORDS does it (new notes strummed in after the old ones are let go, all sent ahead): what is held must be the new chord only. And the ear: how many reports are an octave or more off
export async function handover() {
  const notes = [], hz = k => 110 * 2 ** (k / 12), A = [12, 15, 19], B = [14, 17, 21]; A.forEach((k, i) => notes.push({ on: 'a' + i, hz: hz(k), at: .1 + i * .012 })); B.forEach((k, i) => notes.push({ on: 'b' + i, hz: hz(k), at: 1 + i * .012 })); A.forEach((_, i) => notes.push({ off: 'a' + i, at: 1 })); B.forEach((_, i) => notes.push({ off: 'b' + i, at: 2 }));
  const o = await run(sing([[.1, 0, -1], [2.8, 12, 0]]), {}, { notes, after: 0 }), at = t => o.log[Math.round(t * 30)]?.chord, e = await run(sing([...LINE, ...LINE]), {}), v = e.log.filter(m => m.v); return { first: at(.6), second: at(1.5), after: at(2.5), wild: v.filter(m => m.sung < 10 || m.sung > 21).length + ' of ' + v.length };
}
// HEARS. same('/path/to/an/older/harmonizer.js'): with ONE VOICE nothing may differ (all 0). songs(url): a whole song, 8 s from each of a few places: how much of the time the chord's own notes sound, how often they come or go in a second, how loud (one voice chops: about .7 and 4)
export async function same(older) { const x = sing(LINE), out = []; for (const set of [{ sound: 0 }, { sound: .4, air: .6 }, { sound: 1, air: .5 }, { sound: .8, hold: 1 }]) { const [a, b] = await Promise.all([run(x, set, { worklet: older }), run(x, set)]); let d = 0; for (const c of [0, 1]) for (let i = 0; i < a[c].length; i++) d = Math.max(d, Math.abs(a[c][i] - b[c][i])); out.push(d); } return out; }
export async function songs(url, from = [24, 60, 100]) {
  const all = await voice(url), out = {}; for (const [name, set] of Object.entries({ 'one voice': { sound: 1 }, lush: { song: 1, sound: 0 }, middle: { song: 1, sound: .5 }, clear: { song: 1, sound: 1 } })) out[name] = await Promise.all(from.map(async t => {
    const x = all.slice(t * SR, (t + 8) * SR), o = await run(x, { you: 0, air: .1, ...set }, { after: 0 }), N = SR / 10, v = [];
    for (let i = 0; i + N < x.length; i += N / 2) { const ns = o.log[Math.min(o.log.length - 1, Math.floor((i + N / 2) / SR * 30))]?.voices.filter(q => q != null), e = rms(x, i, i + N); if (!ns?.length || e < .018) continue; let p = 0; for (const q of new Set(ns)) for (const h of [1, 2, 3]) { const w = 2 * Math.PI * 110 * 2 ** (q / 12) * h / SR; let a = 0, b = 0; for (let j = 0; j < N; j += 2) { const y = (o[0][i + j] + o[1][i + j]) * (.5 - .5 * Math.cos(2 * Math.PI * j / N)); a += y * Math.cos(w * j); b += y * Math.sin(w * j); } p += a * a + b * b; } v.push(db(Math.sqrt(p) / e)); }
    const top = [...v].sort((a, b) => a - b)[Math.floor(v.length * .8)], on = v.map(q => q > top - 12); return [(on.filter(Boolean).length / on.length).toFixed(2), (on.filter((q, i) => i && q !== on[i - 1]).length / v.length * 20).toFixed(1), db(rms(o[0]))].join(' / ');
  })); return out;
}
