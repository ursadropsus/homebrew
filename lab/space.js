// Measures RADIO CHATTER and SPACE BAND without a speaker, faster than real time. In the console of any page of the dev server:
//   const m = await import('/lab/space.js'); await m.chatter(); await m.chatterTorture(); await m.levels(); await m.tuning(); await m.torture()
import { Chatter, SOURCES } from '../devices/chatter.js';
import { tapeOf } from '../devices/cassette.js';
import { all } from './chicha.js';
const SR = 48000, db = x => +(20 * Math.log10(x + 1e-9)).toFixed(1), n = k => Math.random() * k | 0;
const params = (Kind, set) => Object.fromEntries(Kind.params({}).map(d => { const value = set[d.id] ?? d.default; return [d.id, { value, base: value, get option() { return d.options?.[this.value]; } }]; }));
const measure = buf => { let e = 0, top = 0, bad = 0; for (let c = 0; c < buf.numberOfChannels; c++) for (const x of buf.getChannelData(c)) { if (!Number.isFinite(x)) bad++; e += x * x; top = Math.max(top, Math.abs(x)); } return { rms: db(Math.sqrt(e / buf.length / buf.numberOfChannels)), top: db(top), bad }; };
// so many bars of RADIO CHATTER
export async function talk(set = {}, { bars = 8, bpm = 84, home = 220, clip = true } = {}) {
  const t = await tapeOf(0).wait, dur = 15 / bpm, d = Object.assign(Object.create(Chatter.prototype), { p: params(Chatter, set), ac: { currentTime: 0 }, host: { home: () => home, struck() {}, chordFor: () => null }, clip, log: [], count: 0, nextCall: 0, nextBreath: 0, inhale: true, all: [], say(m) { if (m.hits) this.all.push(...m.hits); } });
  d.dur = dur; for (let s = 0; s < bars * 16; s++) d.step(s, 0.05 + s * dur, dur); const ac = new OfflineAudioContext(2, SR * (bars * 16 * dur + 1), SR); await ac.audioWorklet.addModule(new URL('../kit/worklets/chatter.js', import.meta.url));
  const node = new AudioWorkletNode(ac, 'hb-chatter', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { set: d.knobs(), clip: t.x, rate: t.x.length / t.long, first: [{ hits: d.all.slice(0, 200) }] } }); node.connect(ac.destination); return Object.assign(await ac.startRendering(), { hits: d.all });
}
export function chatter() {
  const none = Object.fromEntries(Object.keys(SOURCES).map(k => [k + 'Vol', 0])), jobs = {}; for (const v of [0, 1, 2]) jobs['voices ' + v] = async () => measure(await talk({ voices: v }));
  for (const k of Object.keys(SOURCES)) jobs['only ' + k] = async () => { const b = await talk({ ...none, [k + 'Vol']: 0.7, often: 1, busy: 1, noise: 0 }, { bars: 16 }); return { ...measure(b), hits: b.hits.length }; }; jobs.static = async () => measure(await talk({ ...none, noise: 1 })); return all(jobs);
}
export async function chatterTorture(rounds = 12) { let bad = 0, top = -99; await all(Object.fromEntries(Array.from({ length: rounds }, (_, i) => [i, async () => { const m = measure(await talk(Object.fromEntries(Chatter.params().filter(d => d.id !== 'on').map(d => [d.id, d.options ? n(d.options.length) : Math.random() < 0.5 ? n(2) : Math.random()])), { bpm: 45 + n(150), home: 130 + n(130) })); bad += m.bad; top = Math.max(top, m.top); }]))); return { bad, loudest: top }; }
// a recording as a WAV file in the page's memory, to look at outside
export function wav(buf) { const L = buf.length, a = new Int16Array(L * 2); for (const c of [0, 1]) buf.getChannelData(c).forEach((x, i) => { a[i * 2 + c] = Math.max(-1, Math.min(1, x)) * 32767; }); return a; }
