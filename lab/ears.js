// Ears: measures how a piece of sound feels, never which notes it plays. For Claude, who can't hear, and for comparing two recordings.
// analyse(left, right, rate) → { tempo, swing, hits, bright, bands, bassMoves, loud: [dB per 2 s], contrast, punch }
// No DOM, no audio context. Use: ears.html (drop a file), or capture a running studio and call analyse() on it.

const N = 1024, HOP = 256, LOG = Math.log2(N);
const WINDOW = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
const COS = Float32Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), SIN = Float32Array.from({ length: N / 2 }, (_, i) => Math.sin(2 * Math.PI * i / N));
const FLIP = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 0; b < LOG; b++) r |= ((i >> b) & 1) << (LOG - 1 - b); return r; });
function fft(re, im) {
  for (let size = 2; size <= N; size *= 2) for (let a = 0, half = size / 2, skip = N / size; a < N; a += size) for (let k = 0; k < half; k++) {
    const i = a + k, j = i + half, c = COS[k * skip], s = SIN[k * skip], x = re[j] * c + im[j] * s, y = im[j] * c - re[j] * s;
    re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y;
  }
}
const dB = x => 10 * Math.log10(x + 1e-12), round = (x, d = 1) => +x.toFixed(d), mean = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);

export function analyse(l, r, rate) {
  const n = Math.floor((l.length - N) / HOP), fps = rate / HOP, bins = N / 2, flux = new Float32Array(n), power = new Float32Array(n);
  const edges = [0, 150, 600, 2500, 7000, rate / 2], bands = [0, 0, 0, 0, 0], re = new Float32Array(N), im = new Float32Array(N), was = new Float32Array(bins);
  let weight = 0, sum = 0, peak = 0;
  for (let f = 0; f < n; f++) {
    im.fill(0);
    for (let i = 0; i < N; i++) { const x = (l[f * HOP + FLIP[i]] + r[f * HOP + FLIP[i]]) / 2; re[i] = x * WINDOW[FLIP[i]]; }
    for (let i = 0; i < HOP; i++) { const x = (l[f * HOP + i] + r[f * HOP + i]) / 2; power[f] += x * x / HOP; peak = Math.max(peak, Math.abs(x)); }
    fft(re, im);
    for (let k = 1; k < bins; k++) {
      const p = re[k] * re[k] + im[k] * im[k], m = Math.log1p(20 * Math.sqrt(p)), hz = k * rate / N;
      flux[f] += Math.max(0, m - was[k]); was[k] = m;
      weight += Math.sqrt(p) * hz; sum += Math.sqrt(p);
      bands[edges.findIndex((e, b) => hz >= e && hz < edges[b + 1])] += p;
    }
  }
  // attacks: what sticks out of the last and next half second
  const half = Math.round(fps / 2), on = new Float32Array(n);
  for (let f = 0, run = 0; f < n; f++) {
    if (!f) for (let i = 0; i <= half && i < n; i++) run += flux[i];
    else { if (f + half < n) run += flux[f + half]; if (f - half > 0) run -= flux[f - half - 1]; }
    on[f] = Math.max(0, flux[f] - run / (Math.min(n - 1, f + half) - Math.max(0, f - half) + 1));
  }
  let hits = 0; const big = mean([...on]) * 2.5;
  for (let f = 4; f < n - 4; f++) if (on[f] > big && on[f] === Math.max(...on.subarray(f - 4, f + 5))) hits++;
  // tempo: the beat length at which the attacks repeat best, between 75 and 150 bpm (so half and double count as the same), then finer
  const at = x => { const i = Math.floor(x), k = x - i; return on[i] * (1 - k) + (on[i + 1] ?? 0) * k; };
  const like = bpm => { let s = 0; for (const m of [1, 2, 4]) { const lag = 60 / bpm * fps * m; for (let f = 0; f + lag + 1 < n; f += 2) s += on[f] * at(f + lag); } return s; };
  const best = (from, to, by) => { let top = from, v = -1; for (let b = from; b <= to; b += by) { const x = like(b); if (x > v) { v = x; top = b; } } return top; };
  let tempo = best(75, 150, 0.5); tempo = best(tempo - 0.6, tempo + 0.6, 0.02);
  // swing: lay all attacks over each other, an eighth long, in stretches of eight beats. How late is the one in the middle?
  const eighth = 30 / tempo * fps, late = [];
  for (let a = 0; a + eighth * 16 < n; a += Math.round(eighth * 16)) {
    const fold = new Float32Array(48);
    for (let f = 0; f < eighth * 16; f++) fold[Math.floor((f / eighth % 1) * 48)] += on[a + f];
    const top = fold.indexOf(Math.max(...fold)); let second = 0, where = 0;
    for (let k = 18; k <= 34; k++) { const v = fold[(top + k) % 48]; if (v > second) { second = v; where = k; } }
    if (second > fold[top] * 0.15) late.push((where - 24) / 24);
  }
  late.sort((a, b) => a - b);
  // the bass: its pitch ten times a second (autocorrelation below 200 Hz), and how often it moves
  const skip = Math.round(rate / 2000), low = new Float32Array(Math.floor(l.length / skip)), sr = rate / skip, a1 = 1 - Math.exp(-2 * Math.PI * 160 / rate);
  for (let i = 0, y1 = 0, y2 = 0; i < low.length * skip; i++) { y1 += a1 * ((l[i] + r[i]) / 2 - y1); y2 += a1 * (y1 - y2); if (i % skip === 0) low[i / skip] = y2; }
  const len = Math.round(sr * 0.09), pitches = [];
  for (let f = 0; f + len * 2 < low.length; f += Math.round(sr / 10)) {
    let top = 0, lag = 0, e = 0;
    for (let i = 0; i < len; i++) e += low[f + i] ** 2;
    for (let L = Math.floor(sr / 200); L <= sr / 35 && e / len > 1e-5; L++) { let s = 0, q = 0; for (let i = 0; i < len; i++) { s += low[f + i] * low[f + i + L]; q += low[f + i + L] ** 2; } const v = s / Math.sqrt(e * q + 1e-12); if (v > top + 0.02) { top = v; lag = L; } }
    if (top > 0.8) pitches.push(12 * Math.log2(sr / lag));
  }
  const moves = pitches.filter((p, i) => i && Math.abs(p - pitches[i - 1]) > 1.5).length, secs = l.length / rate, total = bands.reduce((a, b) => a + b);
  const part = Math.round(2 * fps), loud = Array.from({ length: Math.floor(n / part) }, (_, i) => round(dB(mean([...power.subarray(i * part, (i + 1) * part)])), 0));
  const order = [...loud].sort((a, b) => a - b), q = x => order[Math.floor((order.length - 1) * x)];
  return { seconds: round(secs), tempo: round(tempo), swing: round(late[late.length >> 1] ?? 0, 2), hits: round(hits / secs), bright: Math.round(weight / sum),
    bands: bands.map(b => Math.round(dB(b / total))), bassMoves: round(moves / secs), contrast: q(0.9) - q(0.1), punch: round(20 * Math.log10(peak + 1e-9) - dB(mean([...power]))), loud };
}
