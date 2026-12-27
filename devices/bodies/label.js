// THE LABEL ON A JAR: homemade jam. Its name large, under it what it's made of, on paper of a shape and a colour, with whatever was painted on it.
//   { name, holds: { of: [names], more: is there anything else in it }, look: [shape, paper], paint: [strokes of the brush, as text] } → a picture
// Everything is drawn from those few things, so labels go along in codes (not their paint) and files. SHAPES and PAPERS grow at the END: jars keep the number.
import { Coat, ground, read, canPaint } from '../paintwork.js';

export const WIDE = 360, HIGH = 230, SHARP = 2;      // px: a label's own size (strokes are in these) · how many dots per px
const TAU = Math.PI * 2, dice = n => { const h = Math.sin(n * 127.1) * 43758.5453; return h - Math.floor(h); };

// name, and its outline
const round = (x, l, t, w, h, r) => x.roundRect(l, t, w, h, r);
const wavy = (x, l, t, w, h, nx, ny) => {      // bows all the way round
  const a = w / nx, b = h / ny; x.moveTo(l, t);
  for (let i = 0; i < nx; i++) x.arc(l + a * (i + .5), t, a / 2, Math.PI, 0); for (let i = 0; i < ny; i++) x.arc(l + w, t + b * (i + .5), b / 2, -Math.PI / 2, Math.PI / 2);
  for (let i = nx; i--;) x.arc(l + a * (i + .5), t + h, a / 2, 0, Math.PI); for (let i = ny; i--;) x.arc(l, t + b * (i + .5), b / 2, Math.PI / 2, Math.PI * 1.5);
};
export const SHAPES = [
  { name: 'scalloped', edge: x => wavy(x, 18, 18, 324, 194, 16, 10), rim: x => round(x, 26, 26, 308, 178, 10) },
  { name: 'torn', edge(x) { const n = 46; for (let i = 0; i <= n; i++) x.lineTo(14 + i / n * 332, 16 + dice(i) * 11 + (i % 2) * 3); for (let i = n; i >= 0; i--) x.lineTo(14 + i / n * 332, 214 - dice(i + 90) * 11 - (i % 2) * 3); } },
  { name: 'tag', edge(x) { x.moveTo(62, 12); x.lineTo(336, 12); x.quadraticCurveTo(348, 12, 348, 24); x.lineTo(348, 206); x.quadraticCurveTo(348, 218, 336, 218); x.lineTo(62, 218); x.lineTo(10, 168); x.lineTo(10, 62); x.closePath(); }, hole: [30, 115, 9], shift: 12, rim(x) { x.moveTo(68, 22); x.lineTo(338, 22); x.lineTo(338, 208); x.lineTo(68, 208); x.lineTo(20, 162); x.lineTo(20, 68); x.closePath(); } },
  { name: 'gingham', edge: x => round(x, 10, 10, 340, 210, 12), checks: true, inner: x => round(x, 34, 32, 292, 166, 26) },
  { name: 'arch', edge(x) { x.moveTo(14, 218); x.lineTo(14, 84); x.quadraticCurveTo(14, 58, 42, 56); x.quadraticCurveTo(90, 8, 180, 8); x.quadraticCurveTo(270, 8, 318, 56); x.quadraticCurveTo(346, 58, 346, 84); x.lineTo(346, 218); x.closePath(); }, rim(x) { x.moveTo(24, 208); x.lineTo(24, 88); x.quadraticCurveTo(24, 68, 47, 66); x.quadraticCurveTo(94, 18, 180, 18); x.quadraticCurveTo(266, 18, 313, 66); x.quadraticCurveTo(336, 68, 336, 88); x.lineTo(336, 208); x.closePath(); }, down: 8 },
  { name: 'oval', edge: x => x.ellipse(180, 115, 174, 107, 0, 0, TAU), rim: x => x.ellipse(180, 115, 162, 95, 0, 0, TAU), tight: 28 },
];
// paper, what is printed on it (rims, checks, the small words) and the ink of the name
export const PAPERS = [
  { name: 'cream', paper: '#f6ebcf', print: '#b5452c', ink: '#3a1a10' }, { name: 'strawberry', paper: '#f7c9c4', print: '#c0303c', ink: '#5c0f1d' },
  { name: 'brown paper', paper: '#cfa673', print: '#6d3f1c', ink: '#2e1708' }, { name: 'mint', paper: '#cbe6cf', print: '#2f7d5b', ink: '#123c2c' },
  { name: 'lemon', paper: '#f8e17c', print: '#c7791a', ink: '#4a2b05' }, { name: 'blueberry', paper: '#bcd0ee', print: '#36509c', ink: '#17224f' },
  { name: 'plum', paper: '#dcc3e6', print: '#7a3b8f', ink: '#37123f' }, { name: 'apricot', paper: '#f8bf8b', print: '#c24a1c', ink: '#511a08' },
];
const ok = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
export const isLook = v => Array.isArray(v) && v.length === 2 && ok(v[0], 64) && ok(v[1], 64);
// "jam 3 b" → { word: 'jam', no: '3 b' }
const parts = name => { const m = /^(.*?\S)(?:\s+(\d{1,4}))?(?:\s+([b-z]))?$/.exec(name) ?? []; return { word: m[1] ?? name, no: [m[2], m[3]].filter(Boolean).join(' '), n: +(m[2] ?? 0), copy: m[3] ? m[3].charCodeAt(0) - 97 : 0 }; };
// a jar nobody chose a label for has one all the same, by its name: the next number is another shape and paper, a copy the same shape in another colour
export function lookOf(look, name) {
  if (isLook(look)) return [look[0] % SHAPES.length, look[1] % PAPERS.length];
  const { word, n, copy } = parts(name); let h = n ? n - 1 : 0; if (!n) for (const c of word) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return [h % SHAPES.length, (h + copy * 3) % PAPERS.length];
}

// ---------- what is in it ----------
let nameFor = t => t, sounds = () => true;
export const tellKitchen = k => { ({ nameFor, sounds } = k); };
// from the rack a jar holds: who can be heard, the loudest knobs first; whoever is off, muted or turned all the way down is not in it
export function holdsOf(doc) {
  const rows = new Map((doc?.channels ?? []).map(c => [c.id, c.params ?? {}])), solo = [...rows.values()].some(p => p.solo), base = id => String(id).split(':')[0];
  const open = p => (solo ? p.solo : !p.mute) && (p.level ?? 1) > 0.001, loud = (id, seen = new Set()) => { let most = 0; for (const [a, b] of doc.wires ?? []) if (base(a) === base(id) && !seen.has(b)) { seen.add(b); const row = rows.get(b); most = Math.max(most, row ? (open(row) ? row.level ?? 1 : 0) : loud(b, seen)); } return most; };
  const all = (doc?.devices ?? []).filter(d => sounds(d.type) && d.params?.on !== 0).map(d => ({ name: d.type === 'jar' ? d.opts?.name ?? 'jam' : nameFor(d.type), k: loud(d.id) * (d.params?.level ?? d.params?.volume ?? 1) })).filter(q => q.k > 0.001).sort((a, b) => b.k - a.k);
  const of = [...new Set(all.map(q => q.name))]; return { of: of.slice(0, 12), more: of.length > 12 || (doc?.devices ?? []).some(d => !sounds(d.type)) };
}
const pretty = s => s.toLowerCase().replace(/(^|[\s-])\p{L}/gu, c => c.toUpperCase());
export function words({ of = [], more } = {}) {
  if (!of.length) return more ? 'Contains: secret ingredients' : 'Contains: nothing yet';
  let n = Math.min(3, of.length); while (n > 1 && of.slice(0, n).join(', ').length > 34) n--; const said = of.slice(0, n).map(pretty), rest = more || n < of.length;
  return 'Contains: ' + (rest ? said.join(', ') + ' and other ingredients' : said.length > 1 ? said.slice(0, -1).join(', ') + ' and ' + said.at(-1) : said[0]);
}

// ---------- drawing ----------
const canvas = () => { const c = document.createElement('canvas'); c.width = WIDE * SHARP; c.height = HIGH * SHARP; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(SHARP, SHARP); return [c, x]; };
const path = (x, f) => { x.beginPath(); f(x); };
// paper is nearly one colour, so what little there is in it would decide between a paint's darkest and lightest: here a paint is as light as it looks on the palette
// (and beside the label there is more paper as far as the brush knows, or it would pick up black along the edge)
const clear = (c, paper) => { const [all, x] = canvas(); x.fillStyle = paper; x.fillRect(0, 0, WIDE, HIGH); x.drawImage(c, 0, 0, WIDE, HIGH); const g = ground(all, WIDE, HIGH), m = [1, 3, 5].reduce((a, i) => a + parseInt(paper.slice(i, i + 2), 16) / 765, 0); return Object.assign(g, { mask: ground(c, WIDE, HIGH).mask, lo: Math.sqrt(m) - .6, span: .78 }); };
const bases = new Map();
// paper and print, without words → { canvas, g: what the brush needs to know of it }
export function base([s, p]) {
  const key = s + ' ' + p; if (bases.has(key)) return bases.get(key);
  const [c, x] = canvas(), S = SHAPES[s], P = PAPERS[p]; x.save(); path(x, S.edge); if (S.hole) x.arc(...S.hole, 0, TAU); x.clip('evenodd'); x.fillStyle = P.paper; x.fillRect(0, 0, WIDE, HIGH);
  if (S.checks) { x.fillStyle = P.print; for (const across of [0, 1]) { x.globalAlpha = .42; for (let i = 0; i < 20; i++) across ? x.fillRect(0, i * 24 + 4, WIDE, 12) : x.fillRect(i * 24 + 4, 0, 12, HIGH); } x.globalAlpha = 1; path(x, S.inner); x.fillStyle = P.paper; x.fill(); x.strokeStyle = P.print; x.lineWidth = 2.5; x.stroke(); }
  // the paper: fibres, and a little darker towards its edge
  for (let i = 0; i < 900; i++) { const a = dice(i) * WIDE, b = dice(i + 1000) * HIGH, w = dice(i + 2000) * TAU, l = 2 + dice(i + 3000) * 7; x.strokeStyle = i % 2 ? '#fff' : '#5a3010'; x.globalAlpha = .05 + .07 * dice(i + 4000); x.lineWidth = .7; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(w) * l, b + Math.sin(w) * l); x.stroke(); }
  x.globalAlpha = .16; x.strokeStyle = '#6b3510'; x.lineWidth = 7; path(x, S.edge); x.stroke(); x.globalAlpha = 1;
  if (S.rim) { x.strokeStyle = P.print; x.lineWidth = 2.5; path(x, S.rim); x.stroke(); }
  if (S.hole) { x.strokeStyle = P.print; x.lineWidth = 4; x.beginPath(); x.arc(S.hole[0], S.hole[1], S.hole[2] + 4, 0, TAU); x.stroke(); }
  x.restore(); const out = { canvas: c, get g() { return (this.ground ??= clear(c, P.paper)); } }; bases.set(key, out); return out;
}
let ready = null;
const letters = () => (ready ??= Promise.all([['Bold', '700'], ['Italic', 'italic 400']].map(([f, w]) => new FontFace('jam ' + f, `url(${new URL(`../../instruments/studio/fonts/Bainsley_${f}.otf`, import.meta.url).href})`).load().then(q => document.fonts.add(q)))).catch(() => {}));
// the words, over paper and paint; under = what they lie on, so they stay readable
export function write(x, { name, holds, look: [s, p] }, under, painted) {
  const S = SHAPES[s], P = PAPERS[p], cx = 180 + (S.shift ?? 0), dy = S.down ?? 0, room = (S.checks ? 264 : 296) - (S.tight ?? 0) - (S.shift ?? 0), { word, no } = parts(name);
  const pen = (t, y, h, font, color, w = room) => {
    let dark = true; if (painted) { const d = under.getContext('2d').getImageData((cx - w / 2) * SHARP, (y - h) * SHARP, w * SHARP, h * 1.2 * SHARP).data; let l = 0, n = 0; for (let i = 0; i < d.length; i += 44) if (d[i + 3] > 200) { l += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; n++; } dark = !n || l / n > 118; }
    x.font = font; x.fillStyle = dark ? color : '#fff6dc'; if (painted) { x.save(); x.shadowColor = dark ? '#fff4d8' : '#1d0a10'; x.shadowBlur = 9 * SHARP; for (let i = 0; i < 3; i++) x.fillText(t, cx, y); x.restore(); } x.fillText(t, cx, y);
  };
  x.save(); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fontKerning = 'normal';
  x.letterSpacing = '3px'; pen(no ? `HOMEBREW · No. ${no}` : 'HOMEBREW', 60 + dy, 16, '20px "jam Bold", serif', P.print, 210); x.letterSpacing = '0px';
  const font = '25px "jam Italic", serif', list = words(holds).split(' '), lines = ['']; x.font = font; for (const w of list) { const t = (lines.at(-1) + ' ' + w).trim(); if (x.measureText(t).width > room - (lines.length > 1 ? 24 : 0) && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; }
  const many = lines.length, top = many > 2 ? 90 : 94, big = word.toUpperCase(); let size = many > 2 ? 64 : many > 1 ? 76 : 84; x.font = `${size}px "jam Bold", serif`; const size0 = size, wide = x.measureText(big).width; size = Math.min(size, size * room / wide);
  // a long name goes on two lines, if that makes it larger
  const cut = big.split(' '), two = []; if (size < 46 && cut.length > 1) { let best = 1e9, at = 1; for (let i = 1; i < cut.length; i++) { const m = Math.max(x.measureText(cut.slice(0, i).join(' ')).width, x.measureText(cut.slice(i).join(' ')).width); if (m < best) { best = m; at = i; } } two.push(cut.slice(0, at).join(' '), cut.slice(at).join(' ')); size = Math.min(many > 2 ? 36 : 40, size0 * room / best); }
  if (two.length) two.forEach((t, i) => pen(t, 92 + dy + i * 36, size * .7, `${size}px "jam Bold", serif`, P.ink)); else pen(big, top + dy + size * .33, size * .7, `${size}px "jam Bold", serif`, P.ink);
  const small = lines.length > 2 ? 20 : 25; lines.slice(0, 3).forEach((t, i) => pen(t, (lines.length > 2 ? 152 : lines.length > 1 ? 158 : 168) + dy * .6 + i * (small + 1), small * .7, font.replace('25', small), P.ink)); x.restore();
}
export function lay(coat, text) { const s = read(text); coat.start(s.paint, s.size, s.dice, ...s.places[0], false); for (const q of s.places.slice(1)) coat.go(...q); coat.end(); }
const pictures = new Map(), KEEP = 90;
// → the address of its picture (made once for the same label)
export function picture({ name, holds, look, paint = [] }) {
  const key = JSON.stringify([name, words(holds), look, paint]), had = pictures.get(key); if (had) { pictures.delete(key); pictures.set(key, had); return had; }
  const made = (async () => {
    await letters(); const b = base(look), [c, x] = canvas(); x.drawImage(b.canvas, 0, 0, WIDE, HIGH); const wet = paint.length && canPaint();
    if (wet) { const coat = new Coat(b.g); for (const t of paint) lay(coat, t); x.drawImage(coat.canvas, 0, 0, WIDE, HIGH); }
    write(x, { name, holds, look }, c, wet); return URL.createObjectURL(await new Promise(r => c.toBlob(r, 'image/webp', .93)));
  })();
  pictures.set(key, made); made.catch(() => pictures.delete(key));
  if (pictures.size > KEEP) { const [k, old] = pictures.entries().next().value; pictures.delete(k); old.then(u => setTimeout(() => URL.revokeObjectURL(u), 30000)).catch(() => {}); }
  return made;
}
export { letters, canvas };
