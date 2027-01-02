// SAVE CODE: the whole rack as one line of text, to keep, paste and send. HB1.<rack>.<check>
// The rack doc without everything that is at its default, as JSON, deflated, in letters that survive chats and mails.
// So a param's default may never change: codes (like older racks) leave it out.
// Recordings and clips don't fit in text. Their ids go along: on the computer where they are, they come back.
// A code can come from anyone, so nothing in it is trusted: fromCode() builds a new doc from the parts it knows.
import { isPaint } from '../../devices/paintwork.js';
import { isLook } from '../../devices/bodies/label.js';
import { TYPES, splitId, isSource, isEffect, noBus, otherSocket } from './studio.js';
import { Channel } from '../../devices/mixer.js';
import { recordingsOf } from '../../devices/jar.js';

const VERSION = 1, LONGEST = 600_000, BIGGEST = 2_000_000;
const round = v => (typeof v === 'number' && !Number.isInteger(v) ? +v.toPrecision(7) : v);      // whole numbers in full: some are patterns, a bit a step
const changed = (vals, p) => Object.fromEntries(Object.entries(vals).filter(([k, v]) => v !== p[k].default).map(([k, v]) => [k, round(v)]));
const check = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36).slice(-4).padStart(4, '0'); };
const pipe = (bytes, how) => new Blob([bytes]).stream().pipeThrough(how);

// `art` = with the brush's paint: files have it, codes don't (it made them many times as long). How much of a module is painted (`cover`)
// stays in a code while PAINT is turned up, since then it is part of the sound.
// shelf: the jars of the jar shelf, each with its rack ([{ name, sample, bars, bpm, phase, look, paint, recipe }], jars.js): they go along, in their order.
export function slim(studio, art = true, shelf = null) {
  const doc = studio.doc();
  return {
    d: doc.devices.map(({ id, type, n, opts, params, x, y }) => {
      const { n: _, index, ...rest } = opts; if (!art) { delete rest.paint; delete rest.labelPaint; if (!doc.panel.heard) delete rest.cover; }
      const inst = studio.inst.get(id), wants = type === 'video' && (inst.dev?.clip?.name ?? opts.wants);
      return { id, t: type, n, x, y, o: JSON.parse(JSON.stringify({ ...rest, ...(wants ? { wants } : {}), ...(rest.recipe ? { recipe: slimOf(rest.recipe, art) } : {}) }, (k, v) => round(v))), p: changed(params, inst.p) };
    }),
    c: studio.channels.map(c => [c.id, changed(doc.channels.find(x => x.id === c.id).params, c.p)]),
    w: doc.wires, s: doc.spaceFx, m: doc.masterFx, o: changed(doc.master, studio.master.p), ...(doc.mixes && { x: [doc.mixes.at, doc.mixes.kept.map(k => k && Object.fromEntries(Object.entries(k).map(([id, v]) => [id, Object.fromEntries(Object.entries(v).map(([q, n]) => [q, round(n)]))])))] }),
    k: [doc.panel.key, doc.panel.tempo, doc.panel.swing, ...(doc.panel.heard ? [doc.panel.heard] : [])].map(round), ...(art && doc.paint && { b: doc.paint }),
    ...(shelf?.length && { j: shelf.map(j => ({ n: j.name, s: j.sample, b: j.bars, t: round(j.bpm), f: j.phase, ...(j.look && { l: j.look }), ...(art && { e: j.tail, a: j.paint }), r: slimOf(j.recipe, art) })) }),
  };
}
export async function toCode(studio, shelf) {
  const packed = new Uint8Array(await new Response(pipe(JSON.stringify(slim(studio, false, shelf)), new CompressionStream('deflate-raw'))).arrayBuffer());
  let raw = ''; for (const b of packed) raw += String.fromCharCode(b);
  const body = btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `HB${VERSION}.${body}.${check(body)}`;
}

// a JAR's rack, the same way but with every knob (it has no modules of its own to say what their defaults are)
function slimOf(doc, art) {
  return {
    d: (doc.devices ?? []).map(({ id, type, n, opts = {}, params, x, y }) => {
      const { n: _, index, ...rest } = opts; if (!art) { delete rest.paint; delete rest.labelPaint; }
      return { id, t: type, n, x, y, o: rest.recipe ? { ...rest, recipe: slimOf(rest.recipe, art) } : rest, p: params };
    }),
    c: (doc.channels ?? []).map(c => [c.id, c.params]), w: doc.wires ?? [], s: doc.spaceFx ?? [], m: doc.masterFx ?? [], o: doc.master ?? {},
    k: [doc.panel?.key, doc.panel?.tempo, doc.panel?.swing],
  };
}

export const looksLikeCode = text => /^\s*HB\d+\./.test(text);

// → a rack doc, or an Error whose message can be shown
export async function fromCode(text, studio) {
  const clean = text.replace(/\s+/g, ''), [, version, body, sum] = clean.match(/^HB(\d+)\.([\w-]+)(?:\.(\w{4}))?$/) ?? [];
  if (!body || clean.length > LONGEST) throw new Error('a save code starts with HB1.');
  if (+version > VERSION) throw new Error('this code is from a newer version');
  if (sum !== check(body)) throw new Error('part of the code is missing');
  let s;
  try { s = JSON.parse(await unpack(Uint8Array.from(atob(body.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch { throw new Error('this code is damaged'); }
  if (!Array.isArray(s?.d)) throw new Error('this code is damaged');
  return whole(s, studio);
}
// → a rack doc, with `shelf` beside it if there was one
export function whole(s, studio) {
  const doc = rebuild(s, studio), jars = [];
  for (const j of list(s.j, 200)) { const r = j && recipe(j.r, studio, 0); if (!r?.devices.length || !OPTS.name(j.n) || !j.n.trim() || !OPTS.sample(j.s) || !num(j.b) || !num(j.t)) continue;
    jars.push({ name: j.n, sample: j.s, bars: Math.max(1, Math.min(16, Math.round(j.b))), bpm: Math.max(10, Math.min(400, j.t)), phase: num(j.f) ? Math.max(0, Math.round(j.f)) : 0, ...(isLook(j.l) && { look: j.l }), ...(isPaint(j.a) && { paint: j.a }), ...((j.e === '' || OPTS.sample(j.e)) && { tail: j.e }), recipe: r }); }
  return jars.length ? { ...doc, shelf: jars } : doc;
}
async function unpack(bytes) {
  const reader = pipe(bytes, new DecompressionStream('deflate-raw')).getReader(), parts = [];
  for (let size = 0; ;) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.length) > BIGGEST) { reader.cancel(); throw new Error('too big'); }
    parts.push(value);
  }
  return new Blob(parts).text();
}

const list = (x, max = 300) => (Array.isArray(x) ? x.slice(0, max) : []);
const num = x => typeof x === 'number' && Number.isFinite(x);
const ID = /^[a-z]{1,12}\d{1,4}$/, PART = /^[a-z]{1,12}\d{1,4}(:[a-z]{1,12})?$/, ROW = /^ch\d{1,3}$/;
const numbers = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => /^\w{1,24}$/.test(k) && num(v)));
// what a module may remember besides its knobs
const OPTS = {
  sample: v => typeof v === 'string' && /^[\w]{1,40}$/.test(v),
  wants: v => typeof v === 'string' && v.length <= 120,
  name: v => typeof v === 'string' && v.length <= 24 && !/[<>&"'`]/.test(v),        // what a player calls a JAR; no letters that mean something in HTML, since names are shown all over the page
  label: isLook,        // a JAR's label: [shape, paper] (bodies/label.js), and what was painted on it: in files only
  labelPaint: isPaint,
  target: v => v === 'none' || PART.test(v),
  also: v => Array.isArray(v) && v.length <= 60 && v.every(x => typeof x === 'string' && PART.test(x)),
  links: v => Array.isArray(v) && v.length <= 64 && v.every(x => x == null || /^[a-z]{1,12}\d{0,4}\.\w{1,24}$/.test(x)),
  fan: v => Array.isArray(v) && v.length <= 200 && v.every(x => Array.isArray(x) && x.length === 2 && Number.isInteger(x[0]) && x[0] >= 0 && x[0] < 64 && typeof x[1] === 'string' && /^[a-z]{1,12}\d{0,4}\.\w{1,24}$/.test(x[1])),      // the further knobs one socket turns
  presses: v => Array.isArray(v) && v.length <= 200 && v.every(x => Array.isArray(x) && x.length === 2 && /^[a-z]{1,12}$/.test(x[0]) && typeof x[1] === 'string' && /^[a-z]{1,12}\d{1,4}[.:]\w{1,24}$/.test(x[1])),      // wires from a box to buttons and other boxes
  hands: v => Array.isArray(v) && v.length <= 200 && v.every(x => Array.isArray(x) && x.length === 2 && Number.isInteger(x[0]) && x[0] >= 0 && x[0] < 64 && typeof x[1] === 'string' && PART.test(x[1])),        // which socket of a GAMEPAD plays whom
  hears: v => v === null || (Array.isArray(v) && v.length === 2 && PART.test(v[0]) && num(v[1])),
  cues: v => Array.isArray(v) && v.length <= 8 && v.every(x => x === null || (num(x) && x >= 0)),
  beat: v => v && num(v.bpm) && v.bpm > 1 && v.bpm < 2000 && num(v.at),
  locked: v => Array.isArray(v) && v.length <= 60 && v.every(x => Array.isArray(x) && x.length === 5 && /^[a-z]{1,14}$/.test(x[0]) && /^[a-z]{1,14}$/.test(x[2]) && [x[1], x[3], x[4]].every(n => Number.isInteger(n) && n >= 0 && n < 64)),
  takes: v => Array.isArray(v) && v.length <= 6 && v.every(x => x === null || (Array.isArray(x) && x.length > 0 && x.length <= 8 && x.every(id => typeof id === 'string' && /^\w{1,40}$/.test(id)))),
  // TINY GAME: its bottles (it checks them itself), what is covered, and the player's own patterns
  sand: v => Array.isArray(v) && v.length < 9 && v.every(b => Array.isArray(b) && b.length <= 4 && b.every(c => Number.isInteger(c) && c >= 0 && c < 5)),
  veil: v => Array.isArray(v) && v.length < 9 && v.every(n => Number.isInteger(n) && n >= 0 && n < 4),
  mine: v => v && typeof v === 'object' && Object.entries(v).every(([t, p]) => /^tiny[a-z]{2,8}$/.test(t) && p && typeof p === 'object' && Object.entries(p).every(([k, x]) => /^\w{1,24}$/.test(k) && num(x))),
  words: v => typeof v === 'string' && v.length <= 400,        // what a SINGER sings: only ever shown as text
  paper: v => Array.isArray(v) && v.length <= 2560 && v.every(x => Number.isInteger(x) && x >= 0 && x < 2560),        // holes punched by the player
  paint: isPaint,        // strokes of the brush: in files, and in codes from before 2026-12-27
  tex: v => typeof v === 'string' && /^\w{1,20}$/.test(v),
  path: v => Array.isArray(v) && v.length <= 768 && v.every(x => x === null || (Number.isInteger(x) && x >= 0 && x <= 100)),
};
// a JAR's rack is a code of its own, checked the same way (jars in jars: only so deep)
const recipe = (v, studio, depth) => { if (depth > 16 || !v || typeof v !== 'object' || !Array.isArray(v.d)) return null; try { return rebuild(v, studio, depth + 1); } catch { return null; } };
const options = (o, studio, depth) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).map(([k, v]) => [k, k === 'recipe' ? recipe(v, studio, depth) : v])
  .filter(([k, v]) => (k === 'recipe' ? v : Object.hasOwn(OPTS, k) ? OPTS[k](v) : /^\w{1,20}$/.test(k) && (num(v) || typeof v === 'boolean'))));

export function rebuild(s, studio, depth = 0) {
  const devices = [], known = new Map();
  for (const d of list(s.d)) {
    if (!d || !Object.hasOwn(TYPES, d.t) || !ID.test(d.id) || known.has(d.id)) continue;
    const spot = num(d.x) && num(d.y) ? { x: Math.max(0, Math.min(100, Math.round(d.x))), y: Math.max(0, Math.min(5000, Math.round(d.y))) } : {};
    known.set(d.id, d.t);
    devices.push({ id: d.id, type: d.t, n: Math.max(1, Math.min(9999, Math.round(num(d.n) ? d.n : 1))), opts: options(d.o, studio, depth), params: numbers(d.p), ...spot });
  }
  if (!devices.length && s.d.length) throw new Error('this code is damaged');
  const base = p => Object.fromEntries(Object.entries(p).map(([k, q]) => [k, q.default])), row = Object.fromEntries(Channel.params().map(q => [q.id, q.default ?? q.min ?? 0]));
  const channels = []; for (const c of list(s.c)) if (Array.isArray(c) && ROW.test(c[0]) && !channels.some(x => x.id === c[0])) channels.push({ id: c[0], params: { ...row, ...numbers(c[1]) } });
  const bus = new Set(), onBus = x => list(x).filter(id => isEffect(known.get(id) ?? 'lfo') && !noBus(known.get(id)) && !bus.has(id) && bus.add(id)), spaceFx = onBus(s.s), masterFx = onBus(s.m);
  // cables: from a sound or effect to an effect or row, never round in a circle
  const wires = [], leads = (a, b) => a === b || wires.some(w => splitId(w[0])[0] === a && leads(w[1], b)), sounds = t => t && (isSource(t) || isEffect(t));
  for (const w of list(s.w, 1000)) {
    const [a, b, port] = list(w), [whole, part] = splitId(a), type = known.get(whole), to = channels.some(c => c.id === b) || (known.has(b) && isEffect(known.get(b)) && !bus.has(b));
    if (sounds(type) && (!part || Object.hasOwn(TYPES[type].parts ?? {}, part)) && to && !bus.has(a) && !wires.some(x => x[0] === a && x[1] === b) && !leads(b, whole)) wires.push(otherSocket(known.get(b), port) ? [a, b, port] : [a, b]);
  }
  const [key, tempo, swing, heard] = list(s.k), or = (v, p) => (num(v) ? v : p.default);
  const paint = Object.fromEntries(Object.entries(s.b && typeof s.b === 'object' ? s.b : {}).slice(0, 120).filter(([k, v]) => /^[a-z]{2,8}[\w]{0,30}$/.test(k) && isPaint(v)));
  // the other mixes of the MIXING DESK
  const [at, kept] = list(s.x), mixes = [0, 1, 2, 3].includes(at) && Array.isArray(kept) && { at, kept: [0, 1, 2, 3].map(i => (i !== at && kept[i] && typeof kept[i] === 'object' ? Object.fromEntries(Object.entries(kept[i]).slice(0, 300).filter(([id]) => id === 'master' || channels.some(c => c.id === id)).map(([id, v]) => [id, numbers(v)])) : null)) };
  return { devices, channels, wires, spaceFx, masterFx, ...(mixes && { mixes }), ...(Object.keys(paint).length && { paint }), master: { ...base(studio.master.p), ...numbers(s.o) },
    panel: { key: or(key, studio.keyHz), tempo: or(tempo, studio.tempo), swing: or(swing, studio.swing), ...(num(heard) && { heard: Math.max(0, Math.min(1, heard)) }) } };
}

// modules whose recording or clip isn't on this computer: [{ id, wants: the file's name, if known }]
export async function missing(studio) {
  const out = [];
  for (const i of studio.inst.values()) for (const s of recordingsOf(i.opts)) if (!(await studio.samples.has(s).catch(() => true))) { out.push({ id: i.id, wants: i.opts.wants }); break; }
  return out;
}
