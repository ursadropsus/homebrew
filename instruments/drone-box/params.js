// Drone box parameters. DB-4 is a fixed rack of devices (devices/*.js); each device
// declares its own params under a prefix. Bare prefixes ('') keep the ids DB-4 has
// always saved (`cutoff`, `reverb`), so old memory slots still load.
import { define } from '../../kit/params.js';
import { declare, rackDoc, isRackDoc, docToSnapshot, snapshotToDoc, fullId } from '../../kit/device.js';
import { Blip, VoiceShape } from '../../devices/blip.js';
import { Puff } from '../../devices/puff.js';
import { Air } from '../../devices/air.js';
import { Ensemble } from '../../devices/ensemble.js';
import { Nebula } from '../../devices/nebula.js';
import { PipOut } from '../../devices/pipout.js';
import { Melody, SCALES } from '../../devices/melody.js';
import { Sprout } from '../../devices/sprout.js';
import { Zap } from '../../devices/zap.js';

export { SCALES };

// The rack, in panel order. The engine builds one device per entry; `id` names the
// instance in saves (format v2), `prefix` namespaces its params.
const VOICE_DEFAULTS = [
  { on: 1, hz: 55, level: 0.7, wave: 2 },
  { on: 1, hz: 82.5, level: 0.55, wave: 1 },
  { on: 0, hz: 110.4, level: 0.45, wave: 0 },
  { on: 0, hz: 164.6, level: 0.35, wave: 1 },
];
const entry = (id, cls, prefix, opts = {}) => ({ id, type: cls.type, cls, prefix, opts, p: declare(cls, prefix, opts) });
const shape = entry('shape', VoiceShape, '');
export const RACK = [
  ...VOICE_DEFAULTS.map((d, i) => entry(`blip${i + 1}`, Blip, `v${i + 1}`, { n: i + 1, ...d, index: i, shape: shape.p })),
  shape,
  entry('ensemble', Ensemble, ''),
  entry('air', Air, ''),
  entry('puff', Puff, ''),
  entry('nebula', Nebula, ''),
  entry('pipout', PipOut, ''),
  entry('melody', Melody, 'lead'),
  ...[['glass', 0.35], ['waves', 0.3], ['choir', 0.3]].map(([tex, motion], i) =>
    entry(`sprout${i + 1}`, Sprout, `L${i + 1}`, { n: i + 1, tex, motion })),
  ...[['phaser', 0.4], ['tape', 0.5]].map(([type, mix], i) =>
    entry(`zap${i + 1}`, Zap, `FX${i + 1}`, { n: i + 1, type, mix })),
];
// how DB-4's devices are patched: [fromId, out, toId, in]
export const CABLES = [
  ...[1, 2, 3, 4].map(n => [`blip${n}`, 'out', 'puff', 'in']),
  ['puff', 'out', 'ensemble', 'in'],
  ['melody', 'out', 'ensemble', 'in'],
  ['air', 'out', 'ensemble', 'in'],
  ...[1, 2, 3].map(n => [`sprout${n}`, 'out', 'ensemble', 'in']),
  ['ensemble', 'out', 'nebula', 'in'],
  ['nebula', 'out', 'pipout', 'in'],
  ['pipout', 'send', 'zap1', 'in'],
  ['zap1', 'out', 'zap2', 'in'],
  ['zap2', 'out', 'pipout', 'return'],
];

// flat view by full id: P['v1.pitch'], P.cutoff (what the panel and main.js use)
export const P = {};
for (const d of RACK) for (const param of Object.values(d.p)) P[param.id] = param;
const add = spec => (P[spec.id] = define(spec));

// what kind of sound Surprise reaches for
add({ id: 'mood', label: 'mood', options: ['dark', 'warm', 'bright', 'space'], default: 2 });

// macros: one big knob steers a group of params. They move targets RELATIVELY (turning
// by +x nudges each target by x × weight in normalized space), so hand-tweaks survive and
// several macros stack. Double-click recentres a macro without touching the sound.
export const MACROS = {
  'macro.bloom': { label: 'space', hint: 'bigger, longer, shimmering space',
    targets: { reverb: 0.6, decay: 0.55, shimmer: 0.6, echo: 0.3, air: 0.15 } },
  'macro.shine': { label: 'brightness', hint: 'brighter and airier · back for darker and closer',
    targets: { cutoff: 0.55, tone: 0.45, air: 0.35, ensemble: 0.25, res: -0.15 } },
  'macro.wobble': { label: 'movement', hint: 'everything breathes, drifts and moves more',
    targets: { breath: 0.4, depth: 0.45, drift: 0.5, spread: 0.3,
               'L1.motion': 0.5, 'L2.motion': 0.5, 'L3.motion': 0.5, 'FX1.motion': 0.4, 'FX2.motion': 0.4 } },
  'macro.fuzz': { label: 'grit', hint: 'more resonance, detune and effect · back for clean',
    targets: { res: 0.45, spread: 0.4, 'FX1.mix': 0.45, 'FX2.mix': 0.45, ensemble: 0.2 } },
};
Object.entries(MACROS).forEach(([id, m]) => add({
  id, label: m.label, min: -1, max: 1, bipolar: true, default: 0, coarse: 0.04,
  fmt: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.round(Math.abs(v) * 100) + '%',
  detail() { return `${this.format()} · ${m.hint}`; },
}));

// not saved in memory slots (performance state, not sound)
export const VOLATILE = ['lead.hold', 'mood'];

// ---------- saves (format v2: a rack document) ----------
// Devices save their own params by local id; panel-level params (macros, mood) go in
// `panel`. Old saves were a flat { fullId: value } map: loadable as-is (ids never change).
const devicePids = new Set(RACK.flatMap(d => Object.values(d.p).map(p => p.id)));
export function saveDoc(exclude = VOLATILE) {
  const doc = rackDoc(RACK, CABLES.map(([a, o, b, i]) => ({ from: [a, o], to: [b, i] })));
  doc.instrument = 'DB-4';
  for (const d of doc.devices) for (const k of Object.keys(d.params)) if (exclude.includes(fullId(d.prefix, k))) delete d.params[k];
  doc.panel = Object.fromEntries(Object.values(P).filter(p => !devicePids.has(p.id) && !exclude.includes(p.id)).map(p => [p.id, p.value]));
  return doc;
}
// any save (v2 doc or legacy flat map) → flat { fullId: value } for restore()
export const toSnapshot = x => (isRackDoc(x) ? { ...docToSnapshot(x), ...x.panel } : { ...x });
// a legacy flat slot → v2 doc, without touching the live params. Ids it lacks stay out
// (they load as defaults, as before); volatile ones are dropped.
export function legacyToDoc(snap) {
  const flat = Object.fromEntries(Object.entries(snap).filter(([id]) => !VOLATILE.includes(id)));
  const doc = snapshotToDoc(flat, RACK, CABLES.map(([a, o, b, i]) => ({ from: [a, o], to: [b, i] })));
  doc.instrument = 'DB-4';
  doc.panel = Object.fromEntries(Object.entries(flat).filter(([id]) => !devicePids.has(id) && P[id]));
  return doc;
}
