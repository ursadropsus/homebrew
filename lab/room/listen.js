// What a render sounds like, as numbers and as sentences. Pure sums over the sound of offline.js; nothing here knows the rack's settings
// except which modules end in a mixer channel. The numbers are kept close to hearing: loudness is K-weighted (LUFS), bands are about as
// wide as the ear's, and "covered" means that others are clearly louder in the same band at the same moment.
import { analyse } from '../ears.js';

const round = (x, d = 1) => +x.toFixed(d), dB = x => 10 * Math.log10(x + 1e-12), mod = (a, n) => ((a % n) + n) % n;
export const PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// power spectra of real frames; one table per size
const tables = new Map();
function table(n) {
  let t = tables.get(n); if (t) return t; const log = Math.log2(n);
  t = { win: Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)), cos: Float32Array.from({ length: n / 2 }, (_, i) => Math.cos(2 * Math.PI * i / n)), sin: Float32Array.from({ length: n / 2 }, (_, i) => Math.sin(2 * Math.PI * i / n)),
    flip: Uint32Array.from({ length: n }, (_, i) => { let r = 0; for (let b = 0; b < log; b++) r |= ((i >> b) & 1) << (log - 1 - b); return r; }), re: new Float32Array(n), im: new Float32Array(n) };
  tables.set(n, t); return t;
}
function power(x, at, n, out) {
  const { win, cos, sin, flip, re, im } = table(n); im.fill(0); for (let i = 0; i < n; i++) { const k = flip[i]; re[i] = (x[at + k] ?? 0) * win[k]; }
  for (let size = 2; size <= n; size *= 2) for (let a = 0, half = size / 2, skip = n / size; a < n; a += size) for (let k = 0; k < half; k++) { const i = a + k, j = i + half, c = cos[k * skip], s = sin[k * skip], u = re[j] * c + im[j] * s, v = im[j] * c - re[j] * s; re[j] = re[i] - u; im[j] = im[i] - v; re[i] += u; im[i] += v; }
  for (let k = 0; k < n / 2; k++) out[k] = (re[k] * re[k] + im[k] * im[k]) * 16 / (n * n * 1.5); return out;
}
// K-weighting (ITU-R BS.1770), worked out for any rate
function weigh(x, rate) {
  const f0 = 1681.974, G = 3.99984, Q = 0.70718, K = Math.tan(Math.PI * f0 / rate), Vh = 10 ** (G / 20), Vb = Vh ** 0.49967, a0 = 1 + K / Q + K * K, A = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
  const f1 = 38.1355, q = 0.50033, L = Math.tan(Math.PI * f1 / rate), b0 = 1 + L / q + L * L, B = [1, -2, 1, 2 * (L * L - 1) / b0, (1 - L / q + L * L) / b0], y = new Float32Array(x.length); let p = [0, 0, 0, 0], r = [0, 0, 0, 0];
  for (let i = 0; i < x.length; i++) { const v = A[0] * x[i] + A[1] * p[0] + A[2] * p[1] - A[3] * p[2] - A[4] * p[3]; p = [x[i], p[0], v, p[2]]; const w = v + B[1] * r[0] + B[2] * r[1] - B[3] * r[2] - B[4] * r[3]; r = [v, r[0], w, r[2]]; y[i] = w; } return y;
}
// → { all: LUFS, at(from, to): of a stretch }. chans: one or two channels (a mono stem counts as both sides)
function loudness(chans, rate) {
  const block = Math.round(rate * 0.1), n = Math.floor(chans[0].length / block), e = new Float64Array(n);
  for (const c of chans) { const y = weigh(c, rate); for (let b = 0; b < n; b++) { let s = 0; for (let i = b * block; i < (b + 1) * block; i++) s += y[i] * y[i]; e[b] += s / block * (chans.length === 1 ? 2 : 1); } }
  const of = (a, b) => { const w = []; for (let i = a; i + 4 <= b; i++) w.push((e[i] + e[i + 1] + e[i + 2] + e[i + 3]) / 4); const lufs = x => -0.691 + dB(x), mean = l => l.reduce((s, x) => s + x, 0) / (l.length || 1), loud = w.filter(x => lufs(x) > -70); if (!loud.length) return -99; const gate = lufs(mean(loud)) - 10; return lufs(mean(loud.filter(x => lufs(x) > gate))); };
  return { all: of(0, n), at: (a, b) => of(Math.floor(a * 10), Math.min(n, Math.ceil(b * 10))) };
}

const LONG = 16384, STEP = 4096, SHORT = 2048, LOW = 27.5, ROWS = 120;       // rows: half-tones from A0, ten octaves
const EAR = [0, 100, 200, 300, 400, 510, 630, 770, 920, 1080, 1270, 1480, 1720, 2000, 2320, 2700, 3150, 3700, 4400, 5300, 6400, 7700, 9500, 12000, 15500];      // Bark
const earOf = hz => { let b = 0; while (b < EAR.length - 1 && hz >= EAR[b + 1]) b++; return b; };

// one sound over time: half-tone rows (tones), ear bands, both per STEP
function picture(x, rate) {
  const frames = Math.max(1, Math.floor(x.length / STEP)), tones = new Float32Array(frames * ROWS), bands = new Float32Array(frames * EAR.length), P = new Float32Array(LONG / 2), Q = new Float32Array(SHORT / 2), hz = rate / LONG, hq = rate / SHORT;
  for (let f = 0; f < frames; f++) {
    power(x, f * STEP - (LONG - STEP) / 2, LONG, P);
    for (let k = 1; k < LONG / 2; k++) { const h = k * hz; bands[f * EAR.length + earOf(h)] += P[k]; if (h > 700) continue; const row = Math.round(12 * Math.log2(h / LOW)); if (row >= 0 && row < ROWS) tones[f * ROWS + row] += P[k]; }
    // high up a short window is sharp enough and shows when things happen
    for (let part = 0; part < 2; part++) { power(x, f * STEP + part * SHORT, SHORT, Q); for (let k = 1; k < SHORT / 2; k++) { const h = k * hq; if (h <= 700) continue; const row = Math.round(12 * Math.log2(h / LOW)); if (row < ROWS) tones[f * ROWS + row] += Q[k] / 2; } }
  }
  return { frames, tones, bands, step: STEP / rate };
}
// how much each of the twelve notes sounds in a stretch, from the peaks of long windows (a peak counts by its loudness, not its power)
function notesIn(x, rate, from, to) {
  const P = new Float32Array(LONG / 2), pcs = new Float64Array(12), tops = []; let count = 0;
  for (let at = Math.round(from * rate); at + LONG / 2 < Math.min(x.length, to * rate); at += LONG / 2, count++) {
    power(x, at, LONG, P); let top = 0; for (let k = 8; k < 1400; k++) top = Math.max(top, P[k]); if (top < 1e-9) continue;
    for (let k = 14; k < 700; k++) if (P[k] > P[k - 1] && P[k] >= P[k + 1] && P[k] > top * 1e-3) { const a = dB(P[k - 1]), b = dB(P[k]), c = dB(P[k + 1]), h = (k + (a - c) / (2 * (a - 2 * b + c) || 1)) * rate / LONG, note = 69 + 12 * Math.log2(h / 440); if (h < 45) continue; pcs[mod(Math.round(note), 12)] += P[k] ** 0.35 * (h > 1000 ? 0.4 : 1); tops.push([h, P[k], count]); }
  }
  const sum = pcs.reduce((a, b) => a + b, 0) || 1; return { pcs: [...pcs].map(v => v / sum), tops };
}
// how much the loudest tones rub (Sethares): 0 = clean, about 0.2 = a fifth with overtones, over 0.5 = sour
function rub(tops) {
  let all = 0, n = 0; for (const [, list] of Map.groupBy(tops, t => t[2])) { const l = list.sort((a, b) => b[1] - a[1]).slice(0, 18).map(([h, p]) => [h, Math.sqrt(p)]); let r = 0, s = 0; for (let i = 0; i < l.length; i++) { s += l[i][1] ** 2; for (let j = i + 1; j < l.length; j++) { const lo = Math.min(l[i][0], l[j][0]), d = Math.abs(l[i][0] - l[j][0]) * 0.24 / (0.0207 * lo + 18.96); r += l[i][1] * l[j][1] * (Math.exp(-3.51 * d) - Math.exp(-5.75 * d)) * 5; } } if (s) { all += r / s; n++; } } return n ? all / n : 0;
}
const CHORDS = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], sus2: [0, 2, 7], dim: [0, 3, 6], 5: [0, 7] };
function chordOf(pcs) {
  let best = null; const top = Math.max(...pcs); if (top < 0.01) return null;
  for (let r = 0; r < 12; r++) for (const [kind, set] of Object.entries(CHORDS)) { const got = set.map(x => pcs[(r + x) % 12]), three = Math.max(...got.slice(0, 3)); if (got.some((v, i) => v < three * (i === 3 || kind.startsWith('sus') && i === 1 ? 0.62 : 0.3))) continue;      // overtones alone make no seventh
    const inside = set.reduce((s, x) => s + Math.sqrt(pcs[(r + x) % 12]), 0) / Math.sqrt(set.length), v = inside + (pcs[r] / top) * 0.06 - (set.length === 2 ? 0.02 : 0) - (set.length === 4 ? 0.015 : 0); if (!best || v > best.v) best = { v, name: PC[r] + kind, sure: inside / Math.sqrt(pcs.reduce((a, b) => a + b, 0) || 1) }; } return best;
}

const HITS = ['drums', 'house', 'tabla', 'tinydrums', 'crowd'];
// render: from offline.js → everything below, plus the pictures for draw.js
export function listen(o) {
  const { l, r, rate, bar, bars } = o, n = l.length, mono = new Float32Array(n); let peak = 0, bad = 0, both = 0, side = 0, dc = 0, over = 0;
  for (let i = 0; i < n; i++) { const a = l[i], b = r[i]; if (!Number.isFinite(a + b)) { bad++; continue; } mono[i] = (a + b) / 2; peak = Math.max(peak, Math.abs(a), Math.abs(b)); if (Math.abs(a) > 1 || Math.abs(b) > 1) over++; both += (a + b) ** 2; side += (a - b) ** 2; dc += mono[i]; }
  const loud = loudness([l, r], rate), feel = analyse(l, r, rate), mix = picture(mono, rate), per = Array.from({ length: Math.max(1, Math.floor(n / rate / bar + 0.01)) }, (_, b) => round(loud.at(b * bar, (b + 1) * bar)));
  // notes and chords without the drums: their skins and metal have pitches too, but nobody hears them as harmony
  const { wires = [], channels = [], spaceFx = [], masterFx = [], devices = [] } = o.doc ?? {}, drum = id => HITS.includes(devices.find(d => d.id === id)?.type), rowOf = id => channels.find(c => wires.some(w => w[0].split(':')[0] === id && w[1] === c.id));
  const from = Object.keys(o.stems ?? {}).filter(rowOf), tonal = from.some(drum) && from.some(id => !drum(id)) ? new Float32Array(n) : mono; if (tonal !== mono) for (const id of from) { const c = rowOf(id).params, g = c.mute ? 0 : (c.level ?? 0.8) ** 2; if (!drum(id) && g) for (let i = 0; i < n; i++) tonal[i] += o.stems[id][i] * g; }
  const whole = notesIn(tonal, rate, 0, n / rate), halves = Array.from({ length: per.length * 2 }, (_, h) => chordOf(notesIn(tonal, rate, h * bar / 2, (h + 1) * bar / 2).pcs));
  // who is heard: the modules that end in a channel, as loud as the channel lets them
  const stems = {}, ends = {};
  for (const [id, x] of Object.entries(o.stems ?? {})) {
    const to = wires.filter(w => w[0].split(':')[0] === id).map(w => w[1]), row = channels.find(c => to.includes(c.id)), bus = spaceFx.includes(id) ? 'the reverb bus' : masterFx.includes(id) ? 'the master' : null, g = row ? (row.params.mute ? 0 : (row.params.level ?? 0.8) ** 2) : 0;
    let e = 0, top = 0, nan = 0; for (const v of x) { if (!Number.isFinite(v)) nan++; else { e += v * v; top = Math.max(top, Math.abs(v)); } }
    const own = loudness([x], rate), s = (stems[id] = { lufs: round(own.all), peak: round(20 * Math.log10(top + 1e-9)), heard: row ? round(own.all + 20 * Math.log10(g + 1e-9)) : null, into: bus ?? to.filter(t => t !== row?.id).join(', '), silent: own.all < -70, bars: Array.from({ length: per.length }, (_, b) => round(own.at(b * bar, (b + 1) * bar))), ...(nan ? { bad: nan } : {}) });
    if (s.silent) continue; s.picture = picture(x, rate); let w = 0, sum = 0; for (let f = 0; f < s.picture.frames; f++) for (let k = 0; k < ROWS; k++) { const p = Math.sqrt(s.picture.tones[f * ROWS + k]); w += p * k; sum += p; } s.centre = Math.round(LOW * 2 ** (w / sum / 12));
    if (row && g) ends[id] = { g: g * g, pic: s.picture };
  }
  // covered: the share of a sound (by loudness) that lies under others at least 6 dB louder in its band
  const names = Object.keys(ends), B = EAR.length;
  for (const id of names) {
    let own = 0, under = 0; const by = {}, { g, pic } = ends[id];
    for (let i = 0; i < pic.bands.length; i++) { const p = pic.bands[i] * g; if (p < 1e-9) continue; const loudOf = p ** 0.3; own += loudOf; let sum = 0, most = 0, who = null; for (const q of names) if (q !== id) { const v = ends[q].pic.bands[i] * ends[q].g; sum += v; if (v > most) { most = v; who = q; } } if (sum > p * 4) { under += loudOf; by[who] = (by[who] ?? 0) + loudOf; } }
    const [first] = Object.entries(by).sort((a, b) => b[1] - a[1]); Object.assign(stems[id], { covered: Math.round(100 * under / (own || 1)), by: first?.[0] ?? null });
  }
  // which bars are alike: the shape of the spectrum, a quarter bar at a time
  const shape = per.map((_, b) => { const v = new Float32Array(4 * B); for (let f = Math.floor(b * bar / mix.step); f < Math.min(mix.frames, (b + 1) * bar / mix.step); f++) { const q = Math.min(3, Math.floor(((f * mix.step - b * bar) / bar) * 4)); if (q < 0) continue; for (let k = 0; k < B; k++) v[q * B + k] += mix.bands[f * B + k]; } return v.map(x => Math.max(0, dB(x) + 70)); });
  const alike = (a, b) => { let x = 0, y = 0; for (let i = 0; i < a.length; i++) { x += Math.abs(a[i] - b[i]); y += Math.max(a[i], b[i]); } return y ? 1 - x / y : 1; };
  const change = shape.map((s, b) => (b ? Math.round(100 * (1 - alike(shape[b - 1], s))) : 0));
  // what the rack itself says the chords are (a band, CHORDS, a SEQUENCER's tune), and how much of the sound is in them
  const homePc = Math.round(69 + 12 * Math.log2((o.key ?? 220) / 440)), meant = halves.map((_, i) => { const c = o.said?.[i]; if (!c) return null; const s = new Set(c.map(x => mod(x - c[0], 12))); return PC[mod(homePc + c[0], 12)] + (s.has(3) ? (s.has(6) ? 'dim' : 'm') : s.has(4) ? '' : '5'); });
  const inside = halves.flatMap((_, i) => { const c = o.said?.[i]; if (!c) return []; const { pcs } = notesIn(tonal, rate, i * bar / 2, (i + 1) * bar / 2); return [c.reduce((s, x) => s + pcs[mod(homePc + x, 12)], 0)]; }), fits = Math.round(100 * inside.reduce((a, b) => a + b, 0) / (inside.length || 1));
  const width = Math.sqrt(side / (both || 1)), tones = [...whole.pcs].map((v, pc) => [PC[pc], Math.round(v * 100)]).filter(x => x[1] >= 4).sort((a, b) => b[1] - a[1]);
  return { lufs: round(loud.all), peak: round(20 * Math.log10(peak + 1e-9)), over, bad, dc: round(dc / n, 4), width: round(width, 2), rub: round(rub(whole.tops), 2), ...feel, per, change, tones, meant, fits, chords: halves.map(c => (c && c.sure > 0.76 ? c.name : '?')), stems, mix, seconds: round(n / rate) };
}

// the same in sentences, the most important first
const speak = (v, words) => words.find(([to]) => v < to)[1], INF = Infinity;
export function tell(o, h = listen(o)) {
  const out = [], notes = Object.entries(h.stems), dead = notes.filter(([, s]) => s.silent).map(x => x[0]), alive = notes.filter(([, s]) => !s.silent), warn = [...(o.errors ?? []).map(e => 'an error while it played: ' + e)];
  if (h.bad) warn.push(`${h.bad} broken samples (NaN): something in here is unstable`); if (h.over) warn.push(`it goes over the top (${h.peak} dB): it would crackle`); if (Math.abs(h.dc) > 0.01) warn.push('the wave sits off centre (DC)');
  if (dead.length) warn.push(`silent all the way: ${dead.join(', ')}`); for (const [id, s] of alive) { if (s.covered > 65) warn.push(`${id} is mostly buried (${s.covered}% covered, by ${s.by})`); if (s.bad) warn.push(`${id} sends broken samples`); }
  if (h.lufs < -80) return ['nothing to hear', ...warn.map(w => '! ' + w)].join('\n');
  out.push(`${h.seconds} s at ${o.tempo} bpm. ${h.lufs} LUFS (${speak(h.lufs, [[-32, 'very quiet'], [-25, 'soft'], [-18, 'comfortable'], [-13, 'loud'], [INF, 'very loud']])}), peaks at ${h.peak} dB, ${h.punch} dB over the average (${speak(h.punch, [[9, 'dense, no attacks'], [14, 'full'], [19, 'punchy'], [INF, 'sharp hits, much air']])}).`);
  out.push(`Colour: ${speak(h.bright, [[500, 'very dark'], [1000, 'dark and warm'], [2000, 'balanced'], [3500, 'bright'], [INF, 'very bright']])} (middle at ${h.bright} Hz). Lows ${h.bands[0]}, low mids ${h.bands[1]}, mids ${h.bands[2]}, highs ${h.bands[3]}, air ${h.bands[4]} dB. ${speak(h.width, [[0.08, 'Nearly mono'], [0.3, 'A little width'], [0.7, 'Wide'], [INF, 'Very wide, thin in mono']])} (${h.width}).`);
  out.push(`Movement: ${h.hits} attacks a second (${speak(h.hits, [[0.7, 'it floats'], [2, 'sparse'], [5, 'steady'], [INF, 'busy']])}), loud parts ${h.contrast} dB over quiet ones${h.hits > 1.5 ? `, off notes ${Math.round(h.swing * 100)}% late` : ''}.`);
  out.push(`Notes: ${h.tones.map(([k, v]) => `${k} ${v}%`).join(', ')}. ${speak(h.rub, [[0.15, 'Clean, nothing rubs'], [0.5, 'The friction chords have'], [0.8, 'Tense: tones rub'], [INF, 'Sour, or mostly noise']])} (${h.rub}). Chords heard by half bar: ${h.chords.join(' ')}`);
  if (h.meant.some(Boolean)) out.push(`Chords the rack means: ${h.meant.map(c => c ?? '?').join(' ')}. Of what sounds, ${h.fits}% is in them.`);
  out.push(`Bar by bar, LUFS: ${h.per.join(' ')}. Changed against the bar before, %: ${h.change.join(' ')}`);
  for (const [id, s] of alive.sort((a, b) => (b[1].heard ?? -99) - (a[1].heard ?? -99))) out.push(`  ${id}: ${s.heard != null ? `${s.heard} LUFS in the mix, ${s.covered}% covered${s.covered > 20 ? ' by ' + s.by : ''}` : `goes into ${s.into || 'nothing'} (${s.lufs} LUFS)`}, around ${s.centre} Hz, peak ${s.peak} dB`);
  return [...warn.map(w => '! ' + w), ...out].join('\n');
}
export { LOW, ROWS, STEP };
