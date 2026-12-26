// TRACK WORLD's quarry, a worker: a rendered stretch of the song goes in, rock comes out. Two things:
// 1. the mix taken apart: how loud each sound is in it, left and right (least squares), and the rest: what no sound explains by itself (reverb, echo, width).
//    All of it together is the mix again, to the last sample, whatever is turned up or down
// 2. a grid for every sound: a cell per 16th along, a column per bit of pitch across, and in it how loud, 0..1
const FFT = 8192, SHORT = 2048, LOW = 27.5, ROWS = 120, DEPTH = 52;      // rows: half-tones from A0. DEPTH: dB from the top of the rock to the water

const tables = new Map();
function table(n) {
  let t = tables.get(n); if (t) return t; const log = Math.log2(n);
  t = { win: Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)), cos: Float32Array.from({ length: n / 2 }, (_, i) => Math.cos(2 * Math.PI * i / n)), sin: Float32Array.from({ length: n / 2 }, (_, i) => Math.sin(2 * Math.PI * i / n)),
    flip: Uint32Array.from({ length: n }, (_, i) => { let r = 0; for (let b = 0; b < log; b++) r |= ((i >> b) & 1) << (log - 1 - b); return r; }), re: new Float32Array(n), im: new Float32Array(n) };
  tables.set(n, t); return t;
}
// the song is a round: what is before the start is its end
function power(x, at, n, out) {
  const { win, cos, sin, flip, re, im } = table(n), L = x.length; im.fill(0); at = ((at % L) + L) % L; for (let i = 0; i < n; i++) { const k = flip[i]; re[i] = x[(at + k) % L] * win[k]; }
  for (let size = 2; size <= n; size *= 2) for (let a = 0, half = size / 2, skip = n / size; a < n; a += size) for (let k = 0; k < half; k++) { const i = a + k, j = i + half, c = cos[k * skip], s = sin[k * skip], u = re[j] * c + im[j] * s, v = im[j] * c - re[j] * s; re[j] = re[i] - u; im[j] = im[i] - v; re[i] += u; im[i] += v; }
  for (let k = 0; k < n / 2; k++) out[k] = (re[k] * re[k] + im[k] * im[k]) * 16 / (n * n * 1.5);
}
// half-tones by cells, as power
function grid(x, rate, cells) {
  const tones = new Float32Array(cells * ROWS), P = new Float32Array(FFT / 2), Q = new Float32Array(SHORT / 2), step = x.length / cells, hz = rate / FFT, hq = rate / SHORT, row = h => 12 * Math.log2(h / LOW);
  for (let f = 0; f < cells; f++) {
    const mid = Math.round((f + 0.5) * step); power(x, mid - FFT / 2, FFT, P); power(x, mid - SHORT / 2, SHORT, Q);
    // low down there are fewer lines than half-tones: a line is shared by the two it lies between
    for (let k = 3; k * hz < 900; k++) { const r = row(k * hz), a = Math.floor(r), w = r - a; if (a >= 0) tones[f * ROWS + a] += P[k] * (1 - w); if (a >= -1) tones[f * ROWS + a + 1] += P[k] * w; }
    for (let k = Math.ceil(900 / hq); k < SHORT / 2; k++) { const r = Math.round(row(k * hq)); if (r < ROWS) tones[f * ROWS + r] += Q[k]; }
  }
  return tones;
}
// how far x runs ahead of y (samples): a compressor in the master looks ahead, so the mix comes a little later than the sounds in it
function behind(x, y, most = 1024) {
  const n = Math.min(x.length, 200000), from = Math.floor((x.length - n) / 2); let best = 0, top = 0;
  const at = (d, skip) => { let s = 0; for (let i = from; i < from + n - most; i += skip) s += x[i] * y[i + d]; return Math.abs(s) * skip; };
  for (let d = 0; d < most; d += 4) { const s = at(d, 5); if (s > top) { top = s; best = d; } }
  top = 0; let fine = best; for (let d = Math.max(0, best - 6); d < Math.min(most, best + 7); d++) { const s = at(d, 1); if (s > top) { top = s; fine = d; } } return fine;
}
// A g = b
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]]; if (Math.abs(M[i][i]) < 1e-12) continue; for (let k = 0; k < n; k++) if (k !== i) { const q = M[k][i] / M[i][i]; if (q) for (let j = i; j <= n; j++) M[k][j] -= q * M[i][j]; } }
  return M.map((r, i) => (Math.abs(r[i]) < 1e-12 ? 0 : r[n] / r[i]));
}

// { l, r: the mix, stems: [mono], rate, long: samples in the round (the rest is folded over the start), cells }
onmessage = ({ data }) => {
  const { rate, long, cells } = data, all = [data.l, data.r, ...data.stems], over = Math.min(all[0].length - long, Math.round(rate * 0.12));
  // the sounds as late as the mix is
  const sum = new Float32Array(all[0].length), both = new Float32Array(all[0].length); for (const s of data.stems) for (let i = 0; i < s.length; i++) sum[i] += s[i]; for (let i = 0; i < both.length; i++) both[i] = data.l[i] + data.r[i];
  const late = data.stems.length ? behind(sum, both) : 0; if (late) for (const s of data.stems) { s.copyWithin(late, 0); s.fill(0, 0, late); }
  // a round: the end runs over into the start
  const [l, r, ...stems] = all.map(x => { const y = x.slice(0, long); for (let i = 0; i < over; i++) { const k = i / over; y[i] = y[i] * Math.sin(k * Math.PI / 2) ** 2 + x[long + i] * Math.cos(k * Math.PI / 2) ** 2; } return y; });
  const n = stems.length, A = stems.map(() => new Array(n).fill(0)), bl = new Array(n).fill(0), br = new Array(n).fill(0), dot = (a, b) => { let s = 0; for (let i = 0; i < long; i += 3) s += a[i] * b[i]; return s; };
  for (let i = 0; i < n; i++) { for (let j = i; j < n; j++) A[i][j] = A[j][i] = dot(stems[i], stems[j]); bl[i] = dot(stems[i], l); br[i] = dot(stems[i], r); } for (let i = 0; i < n; i++) A[i][i] = A[i][i] * 1.0001 + 1e-6;
  const gains = solve(A, bl).map((g, i) => [g, 0]); solve(A, br).forEach((g, i) => (gains[i][1] = g)); for (const g of gains) { g[0] = Math.max(0, Math.min(4, g[0])); g[1] = Math.max(0, Math.min(4, g[1])); }
  const restL = l, restR = r, e0 = dot(l, l) + dot(r, r); stems.forEach((s, i) => { const [a, b] = gains[i]; for (let k = 0; k < long; k++) { restL[k] -= s[k] * a; restR[k] -= s[k] * b; } });
  const left = (dot(restL, restL) + dot(restR, restR)) / (e0 || 1);

  // rock. Every sound counts as loud as it is in the mix, but a quiet one still stands (0.35 of the way towards the loudest)
  const maps = stems.map(s => grid(s, rate, cells)), tops = maps.map(m => m.reduce((a, b) => Math.max(a, b), 0)), heard = maps.map((m, i) => tops[i] * Math.max(...gains[i]) ** 2), most = Math.max(1e-12, ...heard);
  const rock = maps.map((m, i) => { const down = 10 * Math.log10(heard[i] / most + 1e-9), lift = Math.max(0.35, 1 + down / 45); return m.map(v => Math.max(0, 1 + 10 * Math.log10(v / (tops[i] || 1) + 1e-9) / DEPTH) * lift); });
  postMessage({ gains, left, late, restL, restR, stems, rock, rows: ROWS, heard: heard.map(h => h / most) }, [restL.buffer, restR.buffer, ...stems.map(s => s.buffer), ...rock.map(s => s.buffer)]);
};
