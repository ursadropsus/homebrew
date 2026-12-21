// EVENING IN BHUPALI, a demo (see ../demo.js): Saaz Ghar's four instruments, slowly, in raag Bhupali (Sa Re Ga Pa Dha: no note can clash).
// The TANPURA starts alone, the SITAR plays a free opening (an alap, with pulled notes), the BANSURI answers it, the TABLA comes in
// softly in Keherwa and the two play a small tune in turn and then together, in thirds and fourths; a tihai brings it home to sam.
// The melodies are played on the instruments directly (notes), so a long note rings and is pulled instead of plucked again.
// An original piece: nothing transcribed, sampled or modelled on someone's performance.
import { SCALES } from '../../../devices/melody.js';
import { TAALS } from '../../../devices/tabla.js';

const D = 146.8324, BHUPALI = Object.keys(SCALES).indexOf('bhupali'), KEHERWA = Object.keys(TAALS).indexOf('keherwa');
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = name => { const [, l, sharp, o] = name.match(/^([A-G])(#?)(\d)$/); return 12 * (+o + 1) + NAMES[l] + (sharp ? 1 : 0); };
// a phrase from a bar on: 'D3:8 r:4 E3:4' = name and length in 16ths, r = a rest; up = scale steps higher (Bhupali, 5 to the octave)
const UP = [2, 4, 6, 9, 11];
const lift = (m, by) => { if (!by) return m; const pc = ((m % 12) + 12) % 12, i = UP.indexOf(pc), k = i + by; return m - pc + UP[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5); };
const notes = [];
function play(who, bar, text, { loud = 0.8, up = 0, oct = 0 } = {}) {
  let s = bar * 16;
  for (const t of text.trim().split(/\s+/)) {
    const [name, long] = t.split(':'), n = +long;
    if (name !== 'r') notes.push([s, who, lift(midi(name), up) + 12 * oct, n, loud * (s % 8 ? 0.88 : 1)]);
    s += n;
  }
}

// ---------- the alap: the sitar alone, slow, with room between the phrases ----------
play('sitar1', 4, 'D3:8 E3:4 F#3:4 E3:6 D3:10');
play('sitar1', 6, 'r:4 A2:4 B2:4 D3:20 r:16');
play('sitar1', 8, 'F#3:4 A3:8 B3:4 A3:6 F#3:4 E3:6 D3:12 r:20');
// ---------- the flute answers ----------
play('sitar1', 12, 'A3:4 B3:4 D4:8 B3:4 A3:4 F#3:8');
play('bansuri1', 14, 'A4:8 B4:4 A4:4 F#4:6 E4:4 D4:6', { loud: 0.7 });
play('sitar1', 16, 'E3:4 F#3:4 A3:4 F#3:4 E3:8 D3:8');
play('bansuri1', 18, 'D5:12 B4:4 A4:16', { loud: 0.7 });
// ---------- the tune (a gat), four bars of eighths ----------
const GAT = 'D3:2 r:2 E3:2 F#3:2 A3:4 F#3:2 E3:2  D3:4 E3:2 D3:2 B2:4 A2:4  A2:2 B2:2 D3:2 E3:2 F#3:4 E3:2 F#3:2  A3:6 F#3:2 E3:4 D3:4';
play('sitar1', 20, GAT); play('sitar1', 24, GAT);
play('bansuri1', 24, 'F#4:16 E4:16 D4:8 E4:8 A4:16', { loud: 0.45 });                  // long notes under it, quietly
play('bansuri1', 28, GAT, { oct: 1, loud: 0.65 }); play('bansuri1', 32, GAT, { oct: 1, loud: 0.65 });
play('sitar1', 28, 'D3:16 r:16 A2:16 r:16 B2:16 r:16 D3:16 r:16', { loud: 0.7 });       // the sitar under the flute: a pluck a bar, chikari between
// ---------- together: the flute two scale steps above the sitar (thirds and fourths) ----------
play('sitar1', 36, GAT); play('bansuri1', 36, GAT, { oct: 1, up: 2, loud: 0.6 });
play('sitar1', 40, GAT); play('bansuri1', 40, 'F#4:16 A4:16 B4:16 D5:16', { loud: 0.5 });
// ---------- home ----------
play('sitar1', 44, 'D3:32', { loud: 0.75 }); play('bansuri1', 44, 'D5:24', { loud: 0.4 });

const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'tanpura1', type: 'tanpura', n: 1, params: { on: 1, first: 0, pace: 5, jawari: 0.6, tone: 0.55, level: 0.7 } },
    { id: 'sitar1', type: 'sitar', n: 1, params: { scale: BHUPALI, pull: 0.55, buzz: 0.6, taraf: 0.65, chikari: 0, tone: 0.5, level: 0.7 } },
    { id: 'bansuri1', type: 'bansuri', n: 1, params: { scale: BHUPALI, breath: 0.4, meend: 0.4, kan: 0.35, andolan: 0.3, tone: 0.45, level: 0.62 } },
    { id: 'tabla1', type: 'tabla', n: 1, params: { on: 0, taal: KEHERWA, density: 0.3, fills: 0.15, tihai: 0, bend: 0.55, tone: 0.45, level: 0.55 } },
    { id: 'nebula1', type: 'nebula', n: 1, opts: { wetOnly: true }, params: { reverb: 0.55, decay: 5, shimmer: 0.05, echo: 0.1 } },
  ],
  channels: [
    { id: 'ch1', params: { level: 1.1, pan: 0, send: 0.35 } },
    { id: 'ch2', params: { level: 1.15, pan: 0.2, send: 0.3 } },
    { id: 'ch3', params: { level: 1.05, pan: -0.25, send: 0.4 } },
    { id: 'ch4', params: { level: 1, pan: 0.05, send: 0.2 } },
  ],
  wires: [['tanpura1', 'ch1'], ['sitar1', 'ch2'], ['bansuri1', 'ch3'], ['tabla1', 'ch4']],
  spaceFx: ['nebula1'], masterFx: [],
  master: { volume: 0.8, tone: 0 }, panel: { key: D, tempo: 70, swing: 0 },
};

const SCORE = [
  { at: 0, name: 'the tanpura', show: 'tanpura1', set: {}, turn: {} },
  { at: 4, name: 'alap: the sitar, slowly', show: 'sitar1', set: {}, turn: {} },
  { at: 14, name: 'the flute answers', show: 'bansuri1', set: {}, turn: {} },
  { at: 20, name: 'tabla, softly', show: 'tabla1', set: { 'tabla1.on': 1, 'sitar1.pull': 0.35 }, turn: { 'tanpura1.level': [0.55, 8] } },
  { at: 28, name: 'the flute takes the tune', show: 'bansuri1', set: { 'sitar1.chikari': 0.4 }, turn: { 'tabla1.density': [0.45, 8] } },
  { at: 36, name: 'together', show: 'sitar1', set: { 'sitar1.chikari': 0.2 }, turn: {} },
  { at: 42, name: 'tihai', show: 'tabla1', set: { 'tabla1.tihai': 1, 'tabla1.fills': 0 }, turn: {} },
  { at: 44, name: 'sam', show: 'sitar1', set: { 'tabla1.density': 0, 'sitar1.chikari': 0 }, turn: {} },
  { at: 45, name: 'sam', show: 'tanpura1', set: { 'tabla1.on': 0 }, turn: { 'tanpura1.level': [0, 4] } },
];
const BARS = 49;
const page = () => ({ set: {} });
export default { title: 'Evening in Bhupali', about: 'tanpura, sitar, bansuri and tabla, slowly, in one raag', rack: RACK, score: SCORE, bars: BARS, page, notes };
