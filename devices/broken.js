// BROKEN BEAT: a drummer's sentence instead of a grid. One hook, a round long (nine beats, or eight), comes back every time; four rounds are a sentence that swells and eases off; and each
// round closes with a turn: the last hits are caught and repeated, slower and slower, until the next round begins. The hook's main kicks and snares never leave. Of its lighter hits a few step
// aside for a guest (a knock, metal, pixels, a staggered three, a hall that is held): a guest always stands IN for a hit, never on top of one, and it sits on the kick's pulse.
// The way it swells, repeats and waits was measured in Lamb's "Angelica"; the hook, the sounds and the bass line are our own. Next to a PIANO ROLL that holds a bar it goes round with it.
// at(r, N) = everything that happens in round r, pure sums with chance as a hash. The sounds are devices/recordings/broken-beat (made by a script of ours, 0BSD).
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { recordBroken } from '../kit/recordings.js';

// these grow at the END (params store the index)
export const ROUNDS = ['nine beats', 'eight beats'], TURNS = ['none', 'short', 'long every 4th', 'long every 2nd'];
const SIZE = [36, 32], mod = (a, n) => ((a % n) + n) % n, hash = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + 9.1) * 43758.5453; return x - Math.floor(x); };
// the hook: [step, who, how hard]. k kick · s snare · d snare with two grace notes · g soft snare · r rim
const HOOK = [[0, 'k', 1], [2, 'k', 0.5], [4, 's', 0.95], [5, 'k', 0.95], [7, 'r', 0.5], [8, 's', 0.8], [10, 'g', 0.38], [11, 'g', 0.5], [12, 'k', 0.95], [14, 'g', 0.28], [16, 'd', 1], [17, 'k', 1], [18, 'k', 0.5], [20, 's', 0.9], [22, 'r', 0.45],
  [24, 'k', 0.95], [26, 'k', 0.45], [28, 's', 0.9], [29, 'k', 0.85], [31, 'g', 0.4], [32, 's', 0.8], [33, 'g', 0.3], [34, 'k', 0.5]];
const SHAPE = [0.42, 0.62, 0.6, 0.64, 0.92, 0.86, 0.62, 0.58, 0.5], LIFT = [-0.1, -0.02, 0.08, 0.16];       // how a round breathes, beat by beat, and a sentence, round by round
// where a hit may step aside, who can stand in for it, and which hits then rest
const PLACES = [
  { s: 7, who: ['wood', 'clank', 'tin', 'glass'] }, { s: 20, who: ['three', 'clap', 'toms', 'bits', 'crushed'] }, { s: 8, who: ['held', 'chord'], rest: [10, 11] }, { s: 22, who: ['pixels', 'scratch', 'tin'] },
  { s: 14, who: ['back'] }, { s: 31, who: ['zap', 'dust'] }, { s: 10, who: ['pixels', 'dust'], rest: [11] },
];
// the first two sentences, as they were worked out by ear: which places, and who comes. Afterwards chance picks
const PLAN = [{ 7: 'wood' }, { 7: 'wood', 20: 'three' }, { 8: 'held' }, { 20: 'clap', 22: 'pixels' }, { 7: 'clank', 22: 'scratch' }, { 14: 'back', 20: 'toms' }, { 8: 'chord', 31: 'zap' }, { 7: 'wood', 20: 'bits', 22: 'tin' }];
export const COLOURS = { wood: 1, clank: 1, tin: 1, glass: 1, three: 2, toms: 2, bits: 2, clap: 2, crushed: 3, pixels: 3, zap: 3, dust: 3, scratch: 4, back: 4, held: 5, chord: 5 };      // for the picture
const BASS = [[0, 1.7, 1], [2, 1.2, 2], [5, 3.2, 1], [10, 1.4, 2], [12, 3.4, 1], [17, 2.8, 1], [20.5, 1.2, 2], [24, 1.7, 1], [26, 1.2, 1], [29, 2.8, 1], [33, 2.6, 1]];

export class Broken extends Device {
  static type = 'broken';
  static family = 'instrument';
  static worklets = ['broken'];
  static params() {
    return [
      { id: 'on', label: 'broken beat', options: ['off', 'on'], default: 1 },
      { id: 'swaps', label: 'swaps', min: 0, max: 1, default: 0.5, fmt: v => (v < 0.02 ? 'none' : fmt.pct(v)) },
      { id: 'swell', label: 'swell', min: 0, max: 1, default: 0.7, fmt: v => (v < 0.02 ? 'level' : fmt.pct(v)) },
      { id: 'loose', label: 'loose', min: 0, max: 1, default: 0.5, fmt: v => (v < 0.02 ? 'on the grid' : fmt.pct(v)) },
      { id: 'turns', label: 'turn', options: TURNS, default: 2 },
      { id: 'sink', label: 'sink', min: 0, max: 1, default: 0.5, fmt: v => (v < 0.02 ? 'keeps its pitch' : fmt.pct(v)) },
      { id: 'echo', label: 'echo', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'hold', label: 'held halls', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'bass', label: 'bass', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'round', label: 'round', options: ROUNDS, default: 0 },
      { id: 'seed', label: 'guests', min: 0, max: 999, step: 1, mod: false, default: 0 },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  static beats = i => !!i.p.on.value;
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-broken', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0); this.node.connect(this.lvl); this.outs.out = { kind: 'audio', node: this.lvl };
    this.origin = 0; this.many = 36; this.log = []; this.lean = 0; this.turning = null; this.loading = true; recordBroken(this.ac, this.node.port).then(() => { this.loading = false; }); this.watch();
  }
  knobs() { const { p } = this; return { echo: p.echo.value, hold: p.hold.value, bass: p.bass.value }; }
  apply() { const { p } = this; this.node.port.postMessage({ set: this.knobs() }); this.to(this.lvl.gain, p.on.value ? p.level.value ** 2 * TRIM : 0, 0.03); }

  // ---------- where in which round step s is ----------
  // a held bar of a PIANO ROLL says how long a round is and where it began; it may be longer than a sentence can carry, then it is several rounds
  place(s) {
    const roll = [...(this.host.inst?.values() ?? [])].find(i => i.type === 'roll' && i.p.on.value && i.p.hold.value && i.dev?.cycle)?.dev.cycle; let from = 0, N = SIZE[this.p.round.value] ?? 36;
    if (roll) { let n = roll.steps; while (n > 36) n = n % 36 === 0 ? 36 : n % 32 === 0 ? 32 : n / (n % 3 ? 2 : 3); if (Number.isInteger(n) && n >= 8) { N = n; from = roll.s; } } this.following = !!roll;
    if (N !== this.many || mod(from - this.origin, N)) { this.origin = from; this.many = N; } return { N, k: mod(s - this.origin, N), r: Math.floor((s - this.origin) / N) };
  }
  push(k, r, N) { const x = Math.max(0, Math.min(8, k / N * 9 - 0.5)), i = Math.floor(x), f = x - i, y = SHAPE[i] + f * ((SHAPE[i + 1] ?? SHAPE[i]) - SHAPE[i]) + LIFT[mod(r, 4)]; return Math.max(0.2, Math.min(1.1, 0.72 + (y - 0.72) * this.p.swell.value / 0.7)); }
  // where the turn of round r begins, what it catches, and its gaps in steps: they grow, and end with the round
  turn(r, N) {
    const way = this.p.turns.value, q = mod(r, 4); if (!way) return null; const big = (way === 2 && q === 3) || (way === 3 && q % 2 === 1); if (N < 24) return { at: N - 4, src: N - 8, gaps: [1, 1.35, 1.65], big: false };
    if (big) return { at: N - 12, src: N === 32 ? 16 : N - 20, gaps: [0.5, 0.5, 0.67, 0.83, 1, 1.25, 1.6, 2.15, 3.5], big };
    return q === 1 ? { at: N - 6, src: N - 8, gaps: [0.75, 1, 1.2, 1.4, 1.65], big } : { at: N - 4, src: N - 8, gaps: [1, 1.35, 1.65], big };
  }
  // who comes in round r: { step: name }
  guests(r, N) {
    const want = this.p.swaps.value, seed = this.p.seed.value; if (want < 0.02) return {}; const out = {}, end = this.turn(r, N)?.at ?? N, many = Math.round((1 + 2 * hash(r, seed, 3)) * want * 2 * 0.75 + (want > 0.75 ? 1 : 0));
    const take = (s, name) => { if (s < end && !(s === 10 && out[8]) && !(s === 8 && out[10])) out[s] = name; };
    if (!seed && r >= 0 && r < 8) { const plan = Object.entries(PLAN[r]); plan.slice(0, want >= 0.45 ? 9 : Math.max(1, Math.round(plan.length * want * 2))).forEach(([s, name]) => take(+s, name)); }
    const free = PLACES.filter(x => !out[x.s] && x.s < end).sort((a, b) => hash(a.s, r, seed) - hash(b.s, r, seed)); for (const x of free) { if (Object.keys(out).length >= (!seed && r >= 0 && r < 8 ? (want > 0.75 ? 4 : 0) : Math.max(1, many))) break; take(x.s, x.who[Math.floor(hash(x.s, Math.floor(r / 2), seed + 5) * x.who.length)]); }      // the same guest twice running, so that it is known
    return out;
  }
  // round r as a list of [step, what, how hard]
  at(r, N) {
    const T = this.turn(r, N), end = T?.at ?? N, G = this.guests(r, N), rest = new Set(PLACES.flatMap(x => (G[x.s] ? [x.s, ...(x.rest ?? [])] : []))), q = mod(r, 4), out = HOOK.filter(([s]) => s < end && !rest.has(s)); if (q >= 2) for (const [s, v] of [[19, 0.35], [23, 0.42]]) if (s < end) out.push([s, 'g', v]);
    return { hits: out, guests: G, turn: T, end };
  }

  // ---------- sound ----------
  say(m) { this.node.port.postMessage(m); }
  hit(name, v, at, gain, bus, pan = 0, more = {}) { this.say({ hit: { name, v, at, gain, bus, pan, ...more } }); }
  snare(at, u, v = Math.random() * 4, bus = 1, pan = 0, more = {}) { this.hit('snare' + Math.max(0, Math.min(4, Math.round(u * 5) - 1)), Math.floor(v), at, u, bus, pan, more); }
  step(s, t, dur) {
    const { p, host } = this; if (!p.on.value) return; const { N, k, r } = this.place(s), key = `${r}|${N}|${p.swaps.value}|${p.turns.value}|${p.seed.value}`; if (key !== this.key) { this.key = key; this.now = this.at(r, N); this.now.r = r; this.now.N = N; if (dur !== this.dur) { this.dur = dur; this.say({ set: { step: dur } }); } }
    const now = this.now, e = this.push(k, r, N), loose = p.loose.value * 2, tight = dur / 0.125, min = this.ac.currentTime + 0.003, bend = (0.014 - 0.016 * e) * loose; this.lean = this.lean * 0.8 + (Math.random() - 0.5) * 0.004 * loose;
    const when = w => Math.max(min, t + (bend + this.lean + (k % 2 ? 0.013 * Math.min(1.2, tight) : 0) + { k: 0, s: 0.01, g: 0.013, h: -0.001 }[w]) * Math.min(1, loose)), note = (kind, name, at) => { this.log.push([at, k, kind, name]); if (this.log.length > 160) this.log.splice(0, 60); };
    if (this.cutUntil > t + 0.02 && !(now.turn && k >= now.end)) this.cutUntil = 0; this.say({ arc: [t, (e - 0.7) * 7] });
    if (this.askTurn && k % 4 === 0 && k < now.end && N - k <= 16) { const left = N - k, g = [0.5, 0.5, 0.67, 0.83, 1, 1.25, 1.6, 2.15, 3.5], f = left / 12; now.turn = { at: k, src: k - 8, gaps: g.map(x => x * f), big: true }; now.end = k; this.askTurn = false; }      // TURN was pressed
    if (now.turn && k === now.end) this.turnNow(now.turn, t, dur, r, note);
    if (k >= now.end) return;
    for (const [x, who, v] of now.hits) if (x === k) this.play(who, Math.min(1.05, v * (0.45 + 0.62 * e)), k, when, note, t);
    const G = now.guests[k]; if (G) this.guest(G, k, r, t + 0.003 + bend * Math.min(1, loose), dur, 0.55 + 0.5 * e, note, s);
    // hats carry the swell: eighths when it is low, sixteenths when it is up
    const y = (k % 4 === 0 ? 0.3 : k % 2 === 0 ? 0.22 : 0.17 * Math.max(0, e - 0.55) * 2.2) * (0.35 + 0.9 * e) * (r >= 4 ? 1.15 : 0.85) * (0.88 + 0.2 * Math.random()), h = when('h');
    if (y > 0.02) { if (k % 12 === 6 && mod(r, 4) % 2) this.hit('open', 0, h, y * 0.8, 1, 0.28); else { this.hit('hat', k * 3 + mod(r, 4), h, y * 1.05, 1, 0.28); this.hit('tight', 0, h, y * 0.95, 1, -0.25); } note('hat', 'hat', h); host.struck?.('hat', h, this.id); }
    if (k === 0 && mod(r, 4) === 0) this.hit('ride', 0, h, 0.22, 1, 0.35);
    // the bass goes along with the kick
    for (const [x, long, up] of BASS) if (Math.floor(x) === k && x < now.end) { const c = host.chordFor?.(this.id, s)?.chord, home = host.home(); let hz = home * 2 ** ((c?.[0] ?? 0) / 12); while (hz > 55) hz /= 2; while (hz < 32) hz *= 2; if (up === 2 && hz * 2 < 95) hz *= 2; const at = when('k') + (x - k) * dur; this.say({ bass: { at, hz, long: Math.min(long, now.end - x) * dur, gain: (0.35 + 0.6 * e) * 0.8 } }); }
  }
  play(who, u, k, when, note, t) {
    const { host } = this;
    if (who === 'k') { const at = when('k'), v = Math.max(0, Math.min(4, Math.round(u * 5) - 1)); this.hit('kick' + v, Math.floor(Math.random() * 3), at, u, 0); this.hit('knock', 0, at, (k % 12 ? 0.65 : 0.5) * u, 1); note('k', 'kick', at); host.struck?.('kick', at, this.id); return; }
    if (who === 'g') { const at = when('g'); this.hit(u < 0.35 ? 'snare0' : 'snare1', Math.floor(Math.random() * 4), at, u, 1, -0.18); note('g', 'soft snare', at); return; }
    if (who === 'r') { const at = when('g'); this.hit('rim', 0, at, u, 1, 0.18); note('g', 'rim', at); return; }
    const at = when('s'); if (who === 'd') for (const [z, q] of [[0.062, 0.24], [0.029, 0.34]]) this.hit('snare0', Math.floor(Math.random() * 4), Math.max(this.ac.currentTime + 0.002, at - z), q * u, 1, -0.2);
    this.snare(at, u, undefined, 1, 0, k % 12 === 4 ? { long: 0.115 } : {}); note('s', 'snare', at); host.struck?.('snare', at, this.id);
  }
  // somebody stands in for a hit
  guest(name, k, r, t, dur, u, note, s) {
    const at = Math.max(this.ac.currentTime + 0.003, t), w = Math.floor(hash(r, k, 8) * 100), g = (n, v, gain, pan = 0, echo = 0, d = 0, more = {}) => { this.hit(n, v, at + d * dur, gain * u, 2, pan, { echo, ...more }); note('x', name, at + d * dur); }, three = (q, v = 1) => q.forEach(([n, i], j) => g(n, i, [1, 0.72, 0.86][j] * v, [0, -0.35, 0.35][j], 0, j * 2 / 3));
    if (k === 20 || k === 8) this.host.struck?.('snare', at, this.id);
    if (name === 'wood') g('wood', 0, 0.75, 0.2, 0.7); if (name === 'clank') g('clank', 0, 0.62, -0.3, 0.75); if (name === 'tin') g('tin', 0, 0.55, 0.5, 0.6); if (name === 'glass') g('glass', 0, 0.5, -0.5, 0.8); if (name === 'clap') g('clap', 0, 0.95); if (name === 'crushed') g('bitsnare', 0, 0.95, 0, 0.5);
    if (name === 'three') three([['snare4', w], ['snare3', w + 1], ['snare2', w + 2]]); if (name === 'toms') three([['tom', 0], ['tom', 1], ['tom', 2]], 0.95); if (name === 'bits') three([['bitsnare', 0], ['bittom', 0], ['bittom', 0]]);
    if (name === 'back') g('back', 0, 0.85, -0.15); if (name === 'scratch') g('scratch', w, 0.95, 0.35); if (name === 'zap') g('zap', w, 0.45, 0.4, 0.6); if (name === 'dust') for (const i of [0, 1, 2]) g('dust', w + i, 0.6 - 0.12 * i, 0.5 - 0.5 * i, 0.3, i / 4);
    if (name === 'pixels') this.pixels(at, 4, 0.5 * dur, 0.62 * u, 0.5, s, w, 0.45, note);
    if (name === 'held' || name === 'chord') {      // a hit goes in, its hall stands still, and is shut dead when the next bar comes
      if (name === 'held') g('bitsnare', 0, 0.95); else this.snare(at, 0.95 * u, w, 2); note('x', name, at); this.hit('hold', 0, at + 0.4 * dur, name === 'held' ? 1 : 0.35, 2, 0, { long: 3.45 * dur }); note('hold', name, at + 0.4 * dur);
      if (name === 'chord') this.tones(s).slice(0, 3).forEach((hz, i) => this.say({ pix: { at: at + (0.4 + i * 0.5) * dur, hz: hz * 2, long: (3 - i * 0.5) * dur, gain: 0.16 * u * this.p.hold.value / 0.6, pan: i - 1, echo: 0.5, duty: 0.5 } }));
    }
  }
  tones(s) { const c = this.host.chordFor?.(this.id, s)?.chord ?? [0, 7, 12], home = this.host.home(), all = [...new Set(c.map(x => mod(x, 12)))]; return all.map(x => { let hz = home * 2 ** (x / 12); while (hz < 270) hz *= 2; while (hz > 545) hz /= 2; return hz; }).sort((a, b) => a - b); }
  pixels(at, many, gap, gain, pan, s, w, echo, note) { const c = this.tones(s), all = [...c, ...c.map(x => x * 2), ...c.map(x => x * 4)].filter(x => x < 2300); for (let i = 0; i < many; i++) { const hz = all[mod(w + i * (i % 3 ? 1 : 2), all.length)]; this.say({ pix: { at: at + i * gap, hz, long: 0.03 + gap * 0.24, gain: gain * (1 - 0.35 * i / many), pan: pan * Math.cos(i * 1.3), echo, duty: [0.5, 0.25, 0.125][i % 3] } }); note('x', 'pixels', at + i * gap); } }
  // the turn: its snare and its kick, caught and played again with growing gaps, the groove itself slowing down
  turnNow({ at, src, gaps, big }, t, dur, r, note) {
    const to = t + gaps.reduce((a, b) => a + b, 0) * dur, slices = [], from = t + (src - at) * dur + 0.008 * Math.min(1, this.p.loose.value * 2), many = gaps.length - 1; let x = 0;
    if (from < t - 11) return;
    gaps.forEach((g, i) => {
      const u = i / many, rate = 2 ** (-(big ? 5 : 2.5) * u * this.p.sink.value * 1.2 / 12), gain = big ? 0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, u * 1.25 + 0.15)) : 0.95 - 0.22 * u, dark = 9000 * (1 - 0.75 * u * (big ? 1 : 0.5)), a = t + x * dur;
      slices.push({ at: a, from, long: Math.min(g, 1 / rate) * dur, rate, gain, dark }); this.log.push([a, at + x, 'turn', 'turn']); if (g >= 0.95) { slices.push({ at: a + g * dur / 2, from: from + dur, long: Math.min(g / 2, 1 / rate) * dur, rate, gain, dark }); this.log.push([a + g * dur / 2, at + x + g / 2, 'turn', 'turn']); }
      if (big && i >= many - 2 && this.p.swaps.value > 0.02) this.pixels(a + g * dur / 2, 2, g * dur / 8, 0.42, 0.7 * (-1) ** i, this.origin + r * this.many + at, i * 5 + r, 0.5, note);
      x += g;
    });
    this.say({ cut: { at: t, to, slices } }); this.turning = { at: t, to }; this.host.struck?.('snare', t, this.id);
  }
  // the TURN key: the next beat that is near enough to the end of the round turns
  turnSoon() { this.askTurn = true; }
  allNotesOff() { this.say('hush'); this.log = []; this.turning = null; this.askTurn = false; this.key = ''; }
}
const TRIM = 1.2;      // measured: between GROOVE MAKER and RIDDIM SECTION
