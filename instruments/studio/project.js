// PROJECT FILES: a rack with everything it needs, recordings and clips too, as one file to keep, move and send (<name>.homebrew).
// "HBPROJ1\n" · how long the head is (4 bytes) · head: JSON { rack: as in a save code, held: [[id, { key: value }]] } · the sounds and pictures, deflated.
// In `held` a long row of numbers is { is: its kind, n: how many }; they follow each other in the last part in the same order.
// A file can come from anyone, like a save code: the rack goes through the same checks, and a recording only gets in if it is one.
import { slim, whole } from './code.js';
import { samplesOf } from '../../devices/jar.js';

export const ENDING = '.homebrew';
const MAGIC = 'HBPROJ1\n', KINDS = { f32: Float32Array, u8: Uint8Array, u8c: Uint8ClampedArray }, HEAD = 30_000_000, MOST = 2_000_000_000;
const kindOf = v => Object.keys(KINDS).find(k => v instanceof KINDS[k]);

const ofShelf = (jars = []) => jars.flatMap(j => [j.sample, j.tail, ...samplesOf(j.recipe)]).filter(Boolean);
// → { blob, lost: how many recordings weren't on this computer any more }
export async function toFile(studio, shelf = []) {
  const held = [], parts = []; let lost = 0;
  for (const id of new Set([...samplesOf(studio.doc()), ...ofShelf(shelf)])) {
    const s = await studio.samples.get(id).catch(() => null);
    if (!s) { lost++; continue; }
    held.push([id, Object.fromEntries(Object.entries(s).map(([k, v]) => { const is = kindOf(v); if (is) parts.push(v); return [k, is ? { is, n: v.length } : v]; }))]);
  }
  const head = new TextEncoder().encode(JSON.stringify({ rack: slim(studio, true, shelf), held }));
  const body = await new Response(new Blob(parts).stream().pipeThrough(new CompressionStream('deflate-raw'))).blob();
  return { blob: new Blob([MAGIC, new Uint32Array([head.length]), head, body], { type: 'application/octet-stream' }), lost };
}

// puts the recordings into the store → a rack doc, or an Error whose message can be shown
export async function fromFile(file, studio) {
  const damaged = () => new Error('this file is damaged');
  if (await file.slice(0, MAGIC.length).text() !== MAGIC) throw new Error('this is not a Homebrew file');
  const at = MAGIC.length + 4, size = new DataView(await file.slice(MAGIC.length, at).arrayBuffer()).getUint32(0, true);
  if (size > HEAD || at + size > file.size) throw damaged();
  let head; try { head = JSON.parse(await file.slice(at, at + size).text()); } catch { throw damaged(); }
  if (!Array.isArray(head?.rack?.d)) throw damaged();
  const doc = whole(head.rack, studio), wanted = new Set([...samplesOf(doc), ...ofShelf(doc.shelf)]), next = reader(file.slice(at + size));
  let all = 0;
  try {
    for (const entry of Array.isArray(head.held) ? head.held : []) {
      const [id, told] = entry, s = {};
      for (const [k, v] of Object.entries(told)) {
        if (!v || !Object.hasOwn(KINDS, v.is ?? '')) { s[k] = v; continue; }
        const bytes = v.n * KINDS[v.is].BYTES_PER_ELEMENT;
        if (!Number.isInteger(v.n) || v.n < 0 || (all += bytes) > MOST) throw damaged();
        s[k] = new KINDS[v.is](await next(bytes));
      }
      const good = checked(s);
      if (good && wanted.has(id) && !(await studio.samples.has(id))) await studio.samples.put(id, good);      // one that is here already stays as it is
    }
  } catch (err) { throw err.name === 'QuotaExceededError' ? new Error('the browser has no room left for its recordings') : damaged(); }
  return doc;
}
// the packed part, a piece at a time → next(n) = the next n bytes
function reader(blob) {
  const from = blob.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  let rest = new Uint8Array(0);
  return async n => {
    const out = new Uint8Array(n);
    for (let have = 0; have < n;) {
      if (!rest.length) { const { done, value } = await from.read(); if (done) throw new Error('too short'); rest = value; }
      const take = rest.subarray(0, n - have); out.set(take, have); have += take.length; rest = rest.subarray(take.length);
    }
    return out.buffer;
  };
}
// only what a recording (samples.js) or a clip (clips.js) is made of, and only if it fits together
function checked({ l, r, rate, body, hits, name, w, h, fps, n, data, marks, silent, cut }) {
  const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, sound = l instanceof Float32Array && r instanceof Float32Array && l.length === r.length && l.length > 0 && num(rate, 3000, 400_000) && num(body, 0, 36_000);
  if (!sound) return null;
  for (const x of [l, r]) for (let i = 0; i < x.length; i++) if (!(Math.abs(x[i]) < 100)) x[i] = 0;      // one NaN would silence the whole rack
  const s = { l, r, rate, body };
  if (Array.isArray(hits) && hits.length < 5000 && hits.every(q => q && typeof q === 'object')) s.hits = hits;
  if (data === undefined) return s;
  if (!(data instanceof Uint8ClampedArray) || ![w, h, n].every(v => Number.isInteger(v) && v > 0) || data.length !== w * h * 4 * n || !num(fps, 1, 240)) return null;
  return { ...s, name: String(name ?? 'clip').slice(0, 120), w, h, fps, n, data, marks: Array.isArray(marks) ? marks.filter(v => num(v, 0, 36_000)).slice(0, 8) : [], silent: !!silent, cut: !!cut };
}

// hand something to the browser's downloads
export function download(blob, ending) {
  const d = new Date(), z = n => String(n).padStart(2, '0'), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `homebrew-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}${ending}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  return a.download;
}
