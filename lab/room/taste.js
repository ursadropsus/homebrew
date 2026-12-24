// What the project's author has said about sounds, with those sounds measured: taste.json. An aid for whoever can't hear: it says how a new
// sound lies next to the ones that were liked. It is not a score, and never something to steer towards by itself: new things lie outside.
// Entries with `text` can be measured again (measure()); the others are words only, for things that can't be rebuilt.
const book = await fetch(new URL('./taste.json', import.meta.url)).then(r => r.json());
export const taste = book;

// the few numbers that describe a sound's character, whatever its length
const SAYS = { bright: ['darker', 'brighter', ' Hz'], punch: ['denser', 'spikier', ' dB'], hits: ['calmer', 'busier', ' attacks a second'], rub: ['cleaner', 'rougher', ''], width: ['narrower', 'wider', ''], contrast: ['steadier', 'more up and down', ' dB'], low: ['with less bass', 'with more bass', ' dB'], air: ['with less air', 'with more air', ' dB'] };
export const weighs = h => ({ lufs: h.lufs, bright: h.bright, punch: h.punch, hits: h.hits, rub: h.rub, width: h.width, contrast: h.contrast, low: h.bands[0], air: h.bands[4] });
// how far apart two of them are, by what the ear would call a clear step
const STEP = { bright: 0.35, punch: 3, hits: 1.5, rub: 0.15, width: 0.2, contrast: 4, low: 4, air: 6 };
const apart = (k, a, b) => (k === 'bright' ? Math.log2(a / b) : a - b) / STEP[k];

export function against(w) {
  const liked = book.sounds.filter(s => s.w && s.verdict !== 'rejected'); if (!liked.length) return '';
  const [first] = liked.map(s => ({ s, d: Math.hypot(...Object.keys(STEP).map(k => apart(k, w[k], s.w[k]))) })).sort((a, b) => a.d - b.d);
  const ways = Object.keys(STEP).map(k => [k, apart(k, w[k], first.s.w[k])]).filter(x => Math.abs(x[1]) > 1).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(([k, v]) => SAYS[k][v > 0 ? 1 : 0]);
  const out = Object.keys(STEP).filter(k => liked.every(s => apart(k, w[k], s.w[k]) > 0.5) || liked.every(s => apart(k, w[k], s.w[k]) < -0.5)).map(k => `${SAYS[k][w[k] > liked[0].w[k] ? 1 : 0]} than all of them (${w[k]}${SAYS[k][2]})`);
  return `Next to what the author liked: closest to ${first.s.what}${ways.length ? ', but ' + ways.join(', ') : ''}.${out.length ? ' ' + out.join('; ') + '.' : ''}`;
}
// measure every entry that has a rack again → the book, to put into taste.json
export async function measure(render, listen, toDoc) { const out = structuredClone(book); for (const s of out.sounds) if (s.text) { let doc; try { doc = toDoc(s.text); } catch { continue; } s.w = weighs(listen(await render(doc, { bars: s.bars ?? 8, lead: 1, stems: false }))); } return out; }      // a module still wrapped here (devices/wrapped.js) keeps its old numbers
