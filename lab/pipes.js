// Measures BAGPIPES' sound without a rack or a speaker. In the console of any page of the studio's server:
//   const k = await import('/lab/pipes.js'); await k.tuning(); await k.levels(); await k.cost(); await k.torture()
const RATE = 48000, rms = (x, a, b) => Math.sqrt(x.slice(a * RATE | 0, b * RATE | 0).reduce((s, v) => s + v * v, 0) / ((b - a) * RATE)), db = v => +(20 * Math.log10(Math.max(1e-9, v))).toFixed(1), NAMES = ['highland', 'uilleann', 'gaida'];
export async function render(seconds, set, notes, home = 220) {
  const ac = new OfflineAudioContext(2, seconds * RATE, RATE); await ac.audioWorklet.addModule(new URL('../kit/worklets/pipes.js', import.meta.url));
  const node = new AudioWorkletNode(ac, 'hb-pipes', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: { room: 0, drone: 0, vib: 0, ...set }, home, notes } }); node.connect(ac.destination); const b = await ac.startRendering(); return [b.getChannelData(0), b.getChannelData(1)];
}
function pitch(x, a, n, near) { const p = RATE / near, f = d => { let s = 0; for (let i = a; i < a + n; i++) s += x[i] * x[i + d]; return s; }; let best = -1, at = 0; for (let d = Math.floor(p * 0.94); d <= p * 1.06 + 1; d++) { const v = f(d); if (v > best) { best = v; at = d; } } const l = f(at - 1), r = f(at + 1); return RATE / (at + (l - r) / 2 / (l - 2 * best + r)); }
const centre = (x, a, b) => { let d = 0, e = 0; for (let i = a * RATE | 0; i < (b * RATE | 0); i++) { d += (x[i] - x[i - 1]) ** 2; e += x[i] ** 2; } return Math.round(Math.sqrt(d / e) * RATE / 2 / Math.PI); };
export async function tuning() {
  const out = {}, P = [196, 262, 330, 392, 440, 523, 659, 880]; await Promise.all(NAMES.map(async (name, kind) => { const [x] = await render(P.length + .2, { kind }, P.map((hz, i) => ({ on: { v: 0, hz, at: i } }))); out[name] = P.map((hz, i) => `${hz}: ${(1200 * Math.log2(pitch(x, (i + .4) * RATE | 0, 14400, hz) / hz)).toFixed(1)} c ${db(rms(x, i + .3, i + .9))} dB, ${centre(x, i + .3, i + .9)}`); })); return out;
}
export async function levels() {
  const out = {}, two = [{ on: { v: 0, hz: 440, at: .1 } }, { on: { v: 1, hz: 550, at: .1 } }, { off: { v: 0, at: 3 } }, { off: { v: 1, at: 3 } }];
  await Promise.all(NAMES.flatMap((name, kind) => Object.entries({ 'one, no drones': [{}, two.filter(m => !(m.on ?? m.off).v)], both: [{ drone: .5 }, two], room: [{ drone: .5, room: .5 }, two], slack: [{ drone: .5, bag: .3 }, two], empty: [{ drone: .5, bag: 0 }, two], squeezed: [{ drone: .5, bag: 1 }, two], dark: [{ tone: 0 }, two], bright: [{ tone: 1 }, two] }).map(async ([what, [set, notes]]) => { const [l, r] = await render(8, { kind, ...set }, notes); let top = 0; for (const x of [l, r]) for (const v of x) top = Math.max(top, Math.abs(v)); out[`${name} ${what}`] = [db(rms(l, 1.5, 2.9)), db(rms(r, 1.5, 2.9)), 'peak ' + top.toFixed(2), centre(l, 1.5, 2.9) + ' Hz', 'end ' + db(rms(l, 7.5, 7.9))].join(' · '); }))); return out;
}
// part of one core, everything on
export async function cost() { const out = {}; for (let kind = 0; kind < 3; kind++) { const notes = []; for (let i = 0; i < 300; i++) notes.push({ on: { v: i % 2, hz: 220 * 2 ** (Math.random() * 2), at: i * .1, graces: [500, 600] } }); const t = performance.now(); await render(30, { kind, drone: .5, room: .5, vib: .5 }, notes); out[NAMES[kind]] = ((performance.now() - t) / 300).toFixed(1) + ' %'; } return out; }
export async function torture(rounds = 6) {
  const all = await Promise.all(Array.from({ length: rounds }, async (_, r) => { const R = Math.random, set = { kind: r % 3, bag: R(), drone: R(), tone: R(), room: R(), vib: R(), bend: R() * 2 - 1, always: r & 1 }, notes = []; for (let n = 0; n < 160; n++) { const at = R() * 7.5, v = R() < .5 ? 1 : 0; notes.push({ on: { v, hz: 40 * 2 ** (R() * 7), at, loud: R(), graces: Array.from({ length: R() * 6 | 0 }, () => 200 + R() * 900), slide: R() < .2, trill: R() < .2 ? 1.06 : 0 } }); if (R() < .6) notes.push({ off: { v, at: at + R() * .5 } }); }
    let peak = 0, bad = 0, jump = 0; for (const x of await render(8, set, notes)) for (let i = 1; i < x.length; i++) { if (!Number.isFinite(x[i])) bad++; peak = Math.max(peak, Math.abs(x[i])); jump = Math.max(jump, Math.abs(x[i] - x[i - 1])); } return { bad, peak, jump }; }));
  return { bad: all.reduce((s, q) => s + q.bad, 0), peak: +Math.max(...all.map(q => q.peak)).toFixed(2), jump: +Math.max(...all.map(q => q.jump)).toFixed(2) };
}
