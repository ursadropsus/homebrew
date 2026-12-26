// The tunes FIDDLE and BANJO know by themselves, and how a player reads them: pure sums, no sound, so both play the same tune the same way and in step.
// A tune = 16 bars, a bar = `per` places: 8 (four to a beat) or 6 (three to a beat, a jig). Two beats a bar, so a bar is half a bar of the rack.
// Original pieces in the manner of the old ones. TUNES grows at the END (params store the index).
const P = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, mod = (a, n) => ((a % n) + n) % n;
const midi = s => { const up = s[0] === '^', t = up ? s.slice(1) : s; return 12 * (+t.slice(1) + 1) + P[t[0]] + (up ? 1 : 0); }, bars = s => s.trim().split('|').map(b => b.trim().split(/\s+/));      // 'B4' · '^F5' sharp · '-' goes on · '.' rest
const CH = { D: [2, 6, 9], G: [7, 11, 2], A: [9, 1, 4], Bm: [11, 2, 6], C: [0, 4, 7], Em: [4, 7, 11], Am: [9, 0, 4] };
// key: the note the tune comes home to; style: whose ornaments it wants (0 Irish, 1 bluegrass)
export const TUNES = {
  jig: { per: 6, key: 62, style: 0, chords: 'D G D A D G A D D G D A Bm G A D'.split(' '), bars: bars(`^F5 E5 D5 A4 ^F4 A4 | B4 - G4 B4 D5 B4 | A4 ^F4 A4 D5 E5 ^F5 | G5 ^F5 E5 ^C5 - A4 | ^F5 E5 D5 A4 ^F4 A4 | B4 G4 B4 D5 ^C5 B4 | A4 ^C5 E5 G5 E5 ^C5 | D5 ^C5 D5 D5 - . |
    A5 ^F5 D5 D5 ^F5 A5 | B5 G5 D5 G5 - B5 | A5 ^F5 D5 D5 E5 ^F5 | G5 E5 ^C5 A4 ^C5 E5 | D5 ^C5 B4 B4 D5 ^F5 | G5 ^F5 G5 B5 G5 E5 | E5 ^C5 A4 G5 E5 ^C5 | D5 - ^F4 D4 - .`) },
  breakdown: { per: 8, key: 67, style: 1, chords: 'G G C G G G D G G G C G G Em D G'.split(' '), bars: bars(`G4 A4 B4 D5 B4 D5 E5 D5 | G5 E5 D5 B4 A4 B4 D5 E5 | E5 G5 E5 D5 C5 D5 E5 C5 | D5 B4 G4 A4 B4 G4 D4 E4 | G4 A4 B4 D5 B4 D5 E5 D5 | G5 E5 D5 B4 D5 - E5 D5 | A4 B4 A4 ^F4 D4 ^F4 A4 C5 | B4 G4 A4 ^F4 G4 - - . |
    G5 - B5 G5 A5 G5 E5 D5 | B5 - A5 G5 E5 G5 D5 E5 | C5 E5 G5 E5 A5 G5 E5 C5 | D5 E5 G5 A5 B5 A5 G5 E5 | G5 - B5 G5 A5 G5 E5 D5 | E5 ^F5 G5 E5 D5 B4 G4 B4 | A4 D5 ^F5 A5 ^F5 D5 C5 A4 | G4 B4 A4 ^F4 G4 - - .`) },
  reel: { per: 8, key: 64, style: 0, chords: 'Em D Em Em Em D Em Em Em D Em Em Em D G Em'.split(' '), bars: bars(`E4 G4 B4 E5 D5 B4 A4 B4 | G4 A4 B4 G4 A4 ^F4 D4 ^F4 | E4 G4 B4 E5 ^F5 E5 D5 B4 | B4 G4 ^F4 D4 E4 - - . | E4 G4 B4 E5 D5 B4 A4 B4 | G4 B4 A4 G4 ^F4 A4 D5 ^C5 | B4 E5 E5 D5 B4 A4 G4 B4 | A4 G4 ^F4 D4 E4 - - . |
    E5 ^F5 G5 E5 B5 G5 E5 G5 | ^F5 E5 D5 ^F5 A5 ^F5 D5 ^F5 | G5 - E5 G5 B5 G5 E5 D5 | B4 D5 ^F5 D5 E5 - B4 D5 | E5 ^F5 G5 E5 B5 G5 E5 G5 | A5 G5 ^F5 A5 D5 ^F5 A4 D5 | G5 ^F5 E5 D5 B4 A4 G4 B4 | A4 ^F4 D4 ^F4 E4 - - .`) },
  'old hills': { per: 8, key: 69, style: 1, chords: 'Am Am G Am Am Am G Am Am Am G Am Am Am G Am'.split(' '), bars: bars(`A4 - C5 D5 E5 - D5 C5 | A4 C5 D5 C5 A4 G4 E4 G4 | G4 - A4 B4 D5 B4 A4 G4 | E4 G4 A4 G4 A4 - - . | A4 - C5 D5 E5 G5 E5 D5 | C5 D5 E5 D5 C5 A4 G4 A4 | B4 D5 B4 G4 E4 G4 A4 B4 | A4 G4 E4 G4 A4 - - . |
    A5 - G5 E5 G5 - E5 D5 | E5 G5 A5 G5 E5 D5 C5 D5 | G5 - D5 E5 G5 E5 D5 B4 | D5 E5 D5 B4 A4 - G4 A4 | A5 - G5 E5 G5 A5 G5 E5 | D5 E5 G5 E5 D5 C5 A4 C5 | B4 D5 G4 A4 B4 D5 B4 A4 | G4 E4 G4 B4 A4 - - .`) },
};
export const dice = (n, k) => { let h = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul(k + 77, 0x9e3779b1); h = Math.imul(h ^ h >>> 15, 0x85ebca6b); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
// how a place leans behind the beat, in places
export const LILT = { 6: [0, 0.12, 0.04, 0, 0.12, 0.04], 8: [0, 0.1, 0, 0.08, 0, 0.1, 0, 0.08] };
// how many steps of the rack a place lasts. Very fast racks get it at half the speed
export const placeOf = (per, bpm) => (per === 6 ? 4 / 3 : 1) * (bpm >= 150 ? 2 : 1);

// a tune's notes as a player reads them, each at a place from the start (u, `end` where it stops): m = half-tones above the key; strong; arch = the breath of four bars;
// bind = how likely it stays on the same bow; touch = [half-tones, how likely] a note touched first; r = its own dice
const read = new Map();
export function notesOf(name) {
  if (read.has(name)) return read.get(name); const T = TUNES[name], n = T.per, jig = n === 6, out = [], lilt = LILT[n];
  T.bars.forEach((bar, b) => bar.forEach((c, i) => {
    if (c === '-') { out.at(-1).end = b * n + i + 1; return; } if (c === '.') return; const m = midi(c) - T.key, was = out.at(-1), strong = jig ? i % 3 === 0 : i % 4 === 0;
    out.push({ u: b * n + i, lilt: lilt[i], end: b * n + i + 1, m, strong, back: !jig && i % 4 === 2, high: m + T.key > 80, arch: 1 - 0.16 * Math.abs((b % 4) - 1.8) / 2, bind: was && was.m !== m ? (jig ? (i % 3 === 1 ? 0.7 : 0) : i % 4 === 1 ? 0.75 : 0) : 0,
      touch: strong && bar[i + 1] === '-' ? [T.style ? -1 : 2, 1] : !strong && was?.m === m ? [3, 1] : !T.style && strong ? [2, 0.3] : [0, 0], bar: b, n: out.length });
  }));
  out.forEach((q, i) => { const next = out[i + 1]; q.joined = !!next && next.u - q.end < 0.01; q.tail = q.joined ? next.lilt : 0; }); read.set(name, out); return out;
}
export const longOf = name => TUNES[name].per * TUNES[name].bars.length;
export const loudOf = q => Math.min(1, (q.strong ? 0.95 : q.back ? 0.9 : 0.66) * q.arch + (q.high ? 0.04 : 0));
// the chord of a bar, half-tones above the key, root first
export const chordIn = (name, bar) => { const T = TUNES[name]; return CH[T.chords[mod(bar, T.chords.length)]].map(x => mod(x - T.key, 12)); };
// which bar of its tune a module is in at step s of the rack
export const barAt = (name, s, bpm) => Math.floor(mod(s / placeOf(TUNES[name].per, bpm) + 1e-6, longOf(name)) / TUNES[name].per);
// where the tune comes home, as a note number, for a key centre in Hz: as near as can be to where it was written, never lower than `least` for its lowest note
export function homeOf(name, hz, least) {
  const T = TUNES[name], low = Math.min(...notesOf(name).map(q => q.m)), key = 69 + 12 * Math.log2(hz / 440); let k = key + 12 * Math.round((T.key - key) / 12); while (k + low < least - 0.5) k += 12; return k;
}
// what a player in this rack is playing by itself right now ('' = nothing): the others can count along with it
export function session(host, not) { for (const i of host.inst?.values?.() ?? []) if ((i.type === 'fiddle' || i.type === 'banjo' || i.type === 'upright') && i.id !== not && i.dev?.tune) return i.dev.tune; return ''; }
// metre for notes that come without a loudness: where time t falls on the beat. 0.8 = not on the grid, somebody plays by hand
export function weigh(host, t) { const s = host.position?.(t) ?? 0.5, r = Math.round(s); return !host.running || Math.abs(s - r) > 0.12 ? 0.8 : [0.92, 0.68, 0.86, 0.68][mod(r, 4)]; }

// the small room both were tried out in: early reflections and very little after. → { in, out, set(0..1) }
const rooms = new WeakMap();
export function parlour(device) {
  const { ac } = device; if (!rooms.has(ac)) { const n = ac.sampleRate * 0.45 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let low = 0; const r = i => dice(i, 9 + k); for (let j = 0; j < 9; j++) d[(0.006 + 0.045 * r(-1 - j)) * ac.sampleRate | 0] += (r(-50 - j) < 0.5 ? -1 : 1) * (0.5 - j * 0.04); for (let i = 700; i < n; i++) { low += 0.3 * (r(i) * 2 - 1 - low); d[i] += low * 0.5 * Math.exp(-i / ac.sampleRate / 0.09); } } rooms.set(ac, b); }
  const inp = device.gain(1), out = device.gain(1), wet = device.gain(0), c = device.track(ac.createConvolver()); c.buffer = rooms.get(ac); inp.connect(out); inp.connect(c); c.connect(wet); wet.connect(out); return { in: inp, out, set: v => device.to(wet.gain, v * 0.75, 0.05) };
}
