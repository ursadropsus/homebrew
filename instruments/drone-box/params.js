// Drone box parameters. Every control on the panel is declared here, once.
import { define, fmt } from '../../kit/params.js';
import { LIBRARY, TEXTURE_NAMES } from './textures.js';
import { LEADS, LEAD_NAMES } from './leads.js';
import { FX, FX_NAMES } from './fx.js';

const WAVES = ['sine', 'triangle', 'sawtooth', 'square'];
const WAVE_LABELS = ['sine', 'tri', 'saw', 'sqr'];
const waveFmt = v => WAVE_LABELS[v];
const pitchFmt = hz => fmt.note(hz);

export const SCALES = {
  'free': null,
  'minor pent': [0, 3, 5, 7, 10],
  'major pent': [0, 2, 4, 7, 9],
  'dorian': [0, 2, 3, 5, 7, 9, 10],
  'minor': [0, 2, 3, 5, 7, 8, 10],
  'major': [0, 2, 4, 5, 7, 9, 11],
};

const VOICE_DEFAULTS = [
  { on: 1, hz: 55, level: 0.7, wave: 2 },
  { on: 1, hz: 82.5, level: 0.55, wave: 1 },
  { on: 0, hz: 110.4, level: 0.45, wave: 0 },
  { on: 0, hz: 164.6, level: 0.35, wave: 1 },
];

export const P = {};
const add = spec => (P[spec.id] = define(spec));

VOICE_DEFAULTS.forEach((d, i) => {
  const n = i + 1;
  add({ id: `v${n}.on`, label: `voice ${n}`, options: ['off', 'on'], default: d.on });
  // 4 octaves: one arrow/wheel step = 1 semitone, Shift = 1 cent
  add({ id: `v${n}.pitch`, label: `pitch ${n}`, min: 30, max: 480, curve: 'log', default: d.hz,
        coarse: 1 / 48, fine: 1 / 4800, fmt: pitchFmt,
        detail() { return `${fmt.note(this.value)} · ${fmt.hz(this.value)}`; } });
  add({ id: `v${n}.level`, label: `level ${n}`, min: 0, max: 1, default: d.level, fmt: fmt.pct });
  add({ id: `v${n}.wave`, label: `wave ${n}`, options: WAVES, default: d.wave, fmt: waveFmt });
});

// shape
add({ id: 'spread', label: 'spread', min: 0, max: 40, default: 9, fmt: v => v.toFixed(1) + ' ct' });
add({ id: 'drift', label: 'drift', min: 0, max: 1, default: 0.5, fmt: fmt.pct });
add({ id: 'width', label: 'width', min: 0, max: 1, default: 0.6, fmt: fmt.pct });
// colour: string-machine ensemble chorus, and an airy noise layer
add({ id: 'ensemble', label: 'ensemble', min: 0, max: 1, default: 0.35, fmt: fmt.pct });
add({ id: 'air', label: 'air', min: 0, max: 1, default: 0, fmt: fmt.pct });
// filter + breathing LFO
add({ id: 'cutoff', label: 'cutoff', min: 80, max: 10240, curve: 'log', default: 900, fmt: fmt.hz });
add({ id: 'res', label: 'reso', min: 0.5, max: 18, default: 5, fmt: fmt.num(1) });
add({ id: 'fmode', label: 'mode', options: ['lowpass', 'bandpass', 'highpass'], default: 0,
      fmt: v => ['lp', 'bp', 'hp'][v], detail() { return this.option; } });
add({ id: 'breath', label: 'breath', min: 0.01, max: 1.28, curve: 'log', default: 0.07,
      fmt: v => (v < 1 ? (1 / v).toFixed(1) + ' s' : v.toFixed(2) + ' Hz') });
add({ id: 'depth', label: 'depth', min: 0, max: 1, default: 0.55, fmt: fmt.pct });
// space
add({ id: 'reverb', label: 'reverb', min: 0, max: 1, default: 0.6, fmt: fmt.pct });
add({ id: 'decay', label: 'decay', min: 1.5, max: 20, curve: 'log', default: 7, fmt: v => v.toFixed(1) + ' s' });
// octave-up pitch shift fed back through the reverb: the tail rises into a halo
add({ id: 'shimmer', label: 'shimmer', min: 0, max: 1, default: 0.2, fmt: fmt.pct });
add({ id: 'echo', label: 'echo', min: 0, max: 0.8, default: 0.25, fmt: fmt.pct });
add({ id: 'time', label: 'time', min: 0.08, max: 1.6, curve: 'log', default: 0.62, fmt: fmt.sec });
// out: tilt EQ pivots around ~1 kHz, dark ↔ bright
add({ id: 'tone', label: 'tone', min: -1, max: 1, bipolar: true, default: 0,
      fmt: v => (v > 0 ? 'bright ' : v < 0 ? 'dark ' : '') + Math.round(Math.abs(v) * 100) + '%' });
add({ id: 'volume', label: 'volume', min: 0, max: 1, default: 0.75, fmt: fmt.pct });
// what kind of sound Surprise reaches for
add({ id: 'mood', label: 'mood', options: ['dark', 'warm', 'bright', 'space'], default: 2 });
// lead
add({ id: 'lead.patch', label: 'sound', options: LEAD_NAMES, default: 0,
      detail() { return `${this.option} · ${LEADS[this.option][1]}`; } });
add({ id: 'lead.colour', label: 'colour', min: 0, max: 1, default: 0.5, fmt: fmt.pct });
add({ id: 'lead.scale', label: 'scale', options: Object.keys(SCALES), default: 1 });
add({ id: 'lead.oct', label: 'octave', min: -2, max: 2, step: 1, bipolar: true, default: 0,
      fmt: v => (v > 0 ? '+' : '') + v });
add({ id: 'lead.glide', label: 'glide', min: 0, max: 1, default: 0.08, fmt: fmt.sec });
add({ id: 'lead.attack', label: 'attack', min: 0.003, max: 3, curve: 'log', default: 0.04, fmt: fmt.sec });
add({ id: 'lead.release', label: 'release', min: 0.03, max: 6, curve: 'log', default: 0.8, fmt: fmt.sec });
add({ id: 'lead.wave', label: 'wave', options: WAVES, default: 1, fmt: waveFmt });
add({ id: 'lead.level', label: 'level', min: 0, max: 1, default: 0.6, fmt: fmt.pct });
add({ id: 'lead.hold', label: 'hold', options: ['off', 'on'], default: 0 });

// texture layers: three slots, each loads one texture from the library
[['glass', 0.35], ['waves', 0.3], ['choir', 0.3]].forEach(([tex, motion], i) => {
  const n = i + 1;
  add({ id: `L${n}.on`, label: `layer ${n}`, options: ['off', 'on'], default: 0 });
  add({ id: `L${n}.tex`, label: `texture ${n}`, options: TEXTURE_NAMES, default: TEXTURE_NAMES.indexOf(tex),
        detail() { return `${this.option} · ${LIBRARY[this.option][1]}`; } });
  add({ id: `L${n}.level`, label: `level`, min: 0, max: 1, default: 0.6, fmt: fmt.pct });
  add({ id: `L${n}.motion`, label: `motion`, min: 0, max: 1, default: motion, fmt: fmt.pct });
  add({ id: `L${n}.tone`, label: `tone`, min: 0, max: 1, default: 0.5, fmt: fmt.pct });
});

// global FX: two slots in series on the master output
[['phaser', 0.4], ['tape', 0.5]].forEach(([type, mix], i) => {
  const n = i + 1;
  add({ id: `FX${n}.on`, label: `fx ${n}`, options: ['off', 'on'], default: 0 });
  add({ id: `FX${n}.type`, label: `effect ${n}`, options: FX_NAMES, default: FX_NAMES.indexOf(type),
        detail() { return `${this.option} · ${FX[this.option][1]}`; } });
  add({ id: `FX${n}.mix`, label: 'mix', min: 0, max: 1, default: mix, fmt: fmt.pct });
  add({ id: `FX${n}.motion`, label: 'motion', min: 0, max: 1, default: 0.3, fmt: fmt.pct });
  add({ id: `FX${n}.tone`, label: 'tone', min: 0, max: 1, default: 0.5, fmt: fmt.pct });
});

// macros: one big knob steers a group of params. They move targets RELATIVELY (turning
// by +x nudges each target by x × weight in normalized space), so hand-tweaks survive and
// several macros stack. Double-click recentres a macro without touching the sound.
export const MACROS = {
  'macro.bloom': { label: 'bloom', hint: 'bigger, longer, shimmering space',
    targets: { reverb: 0.6, decay: 0.55, shimmer: 0.6, echo: 0.3, air: 0.15 } },
  'macro.shine': { label: 'shine', hint: 'brighter and airier · back for darker and closer',
    targets: { cutoff: 0.55, tone: 0.45, air: 0.35, ensemble: 0.25, res: -0.15 } },
  'macro.wobble': { label: 'wobble', hint: 'everything breathes, drifts and moves more',
    targets: { breath: 0.4, depth: 0.45, drift: 0.5, spread: 0.3,
               'L1.motion': 0.5, 'L2.motion': 0.5, 'L3.motion': 0.5, 'FX1.motion': 0.4, 'FX2.motion': 0.4 } },
  'macro.fuzz': { label: 'fuzz', hint: 'more resonance, detune and effect · back for clean',
    targets: { res: 0.45, spread: 0.4, 'FX1.mix': 0.45, 'FX2.mix': 0.45, ensemble: 0.2 } },
};
Object.entries(MACROS).forEach(([id, m]) => add({
  id, label: m.label, min: -1, max: 1, bipolar: true, default: 0, coarse: 0.04,
  fmt: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.round(Math.abs(v) * 100) + '%',
  detail() { return `${this.format()} · ${m.hint}`; },
}));

// not saved in memory slots (performance state, not sound)
export const VOLATILE = ['lead.hold', 'mood'];
