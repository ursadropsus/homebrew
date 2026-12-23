// A render as one picture, made to be looked at by someone who can't hear it. From the top: the mix (time across, half-tones up,
// brighter = louder, a line per bar and per C), its loudness, then every module by itself in a colour of its own.
// Ticks under the mix are drum hits; little boxes on it are notes that players sent.
import { LOW, ROWS, PC } from './listen.js';

const COLOURS = ['#ffb347', '#6fd3ff', '#ff7aa8', '#9be564', '#c79bff', '#ffe066', '#5fe0c0', '#ff8f6b', '#8fa8ff', '#e0a0d0'];
const heat = v => { const k = Math.max(0, Math.min(1, v)); return [Math.round(255 * Math.min(1, k * 1.7)), Math.round(255 * Math.max(0, k * 1.5 - 0.35)), Math.round(255 * (k < 0.4 ? k * 1.3 : Math.max(0.12, k * 1.7 - 0.9)))]; };
const parse = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

export function draw(o, h, { width = 1200, tall = 3, stem = 62, title = '' } = {}) {
  const left = 92, W = width - left - 10, mixH = ROWS * tall, ids = Object.entries(h.stems).filter(([, s]) => s.picture), H = 26 + mixH + 14 + 54 + ids.length * (stem + 6) + 20, c = document.createElement('canvas'); c.width = width; c.height = H;
  const g = c.getContext('2d'), long = o.l.length / o.rate, X = t => left + t / long * W; g.fillStyle = '#0f0e13'; g.fillRect(0, 0, width, H); g.font = '11px system-ui, sans-serif'; g.textBaseline = 'middle';
  // half-tone rows of a sound into a box. The loudest of the whole sound is full brightness, 60 dB less is dark
  const paint = (p, y, height, colour) => {
    let top = 1e-12; for (const v of p.tones) top = Math.max(top, v); const im = g.createImageData(W, height), rgb = colour && parse(colour);
    for (let x = 0; x < W; x++) { const f = Math.min(p.frames - 1, Math.floor(x / W * p.frames)); for (let q = 0; q < height; q++) { const a = Math.floor((height - 1 - q) / height * ROWS), b = Math.max(a + 1, Math.floor((height - q) / height * ROWS)); let m = 0; for (let k = a; k < b; k++) m = Math.max(m, p.tones[f * ROWS + k]); const v = 1 + 10 * Math.log10(m / top + 1e-9) / 60, i = (q * W + x) * 4, [r, gg, bb] = rgb ? rgb.map(z => z * Math.max(0, v) ** 1.6) : heat(v ** 1.3 || 0); im.data[i] = r; im.data[i + 1] = gg; im.data[i + 2] = bb; im.data[i + 3] = 255; } }
    g.putImageData(im, left, y);
  };
  const barLines = (y, height) => { for (let b = 0; b * o.bar < long; b++) { g.fillStyle = b % 4 ? '#ffffff20' : '#ffffff55'; g.fillRect(X(b * o.bar), y, 1, height); } };
  let y = 26; g.fillStyle = '#e9e6f2'; g.fillText(title || `${o.tempo} bpm, ${h.lufs} LUFS`, left, 12); paint(h.mix, y, mixH); barLines(y, mixH);
  for (let k = 0; k < ROWS; k++) { const midi = 21 + k; if (midi % 12) continue; const at = y + mixH - (k + 0.5) * tall; g.fillStyle = '#ffffff18'; g.fillRect(left, at, W, 1); g.fillStyle = '#8f8b9c'; g.fillText(`C${midi / 12 - 1}  ${Math.round(440 * 2 ** ((midi - 69) / 12))} Hz`, 8, at); }
  for (const m of o.notes ?? []) { const k = 12 * Math.log2((m.hz ?? 0) / LOW); if (k > 0) { g.strokeStyle = '#ffffffb0'; g.strokeRect(X(m.t), y + mixH - (k + 1) * tall, 5, tall); } }
  h.chords.forEach((name, i) => { if (name !== '?' && name !== h.chords[i - 1]) { g.fillStyle = '#ffffffc0'; g.fillText(name, X(i * o.bar / 2) + 3, y + 8); } });
  y += mixH + 2; g.fillStyle = '#ffb347'; for (const m of o.hits ?? []) g.fillRect(X(m.t), y, 1, 9); y += 12;
  // loudness of the mix, a tenth of a second at a time, 0 to -48 dB
  g.fillStyle = '#8f8b9c'; g.fillText('loudness', 8, y + 25); g.fillStyle = '#e9e6f2'; const part = o.rate / 10; for (let i = 0; i * part < o.l.length; i++) { let e = 0; for (let k = i * part; k < Math.min(o.l.length, (i + 1) * part); k++) e += (o.l[k] ** 2 + o.r[k] ** 2) / 2; const v = Math.max(0, 1 + 10 * Math.log10(e / part + 1e-12) / 48) * 50; g.fillRect(X(i / 10), y + 50 - v, Math.max(1, W / long / 10 - 1), v); } barLines(y, 50); y += 56;
  ids.forEach(([id, s], i) => { const colour = COLOURS[i % COLOURS.length]; paint(s.picture, y, stem, colour); barLines(y, stem); g.fillStyle = colour; g.fillText(id, 8, y + 12); g.fillStyle = '#8f8b9c'; g.fillText(s.heard != null ? `${s.heard} LUFS` : `→ ${s.into || '-'}`.slice(0, 15), 8, y + 28); if (s.covered > 20) g.fillText(`${s.covered}% covered`, 8, y + 43); y += stem + 6; });
  g.fillStyle = '#8f8b9c'; for (let b = 0; b * o.bar < long; b += long / o.bar > 24 ? 4 : 1) g.fillText(b + 1, X(b * o.bar) + 2, H - 9); return c;
}
export { PC };
