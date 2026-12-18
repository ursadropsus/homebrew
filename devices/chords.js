// Chords built on one note, shared by SAMPLER and ARPEGGIATOR.
// Steps of the scale ('d') or semitones ('s'). New entries go at the END (params store the index).
import { keyOf } from './melody.js';

export const CHORDS = {
  'one note': ['s', 0], octave: ['s', 0, 12], fifth: ['s', 0, 7],
  'scale chord': ['d', 0, 2, 4], 'scale chord +': ['d', 0, 2, 4, 6],
  major: ['s', 0, 4, 7], minor: ['s', 0, 3, 7], 'sus 4': ['s', 0, 5, 7], 'minor 7': ['s', 0, 3, 7, 10], 'major 7': ['s', 0, 4, 7, 11],
};
// p: the params of the device being played (its scale and octave decide the scale chords)
export function chordHz(name, hz, home, p) {
  const [kind, ...steps] = CHORDS[name];
  if (kind === 's') return steps.map(s => hz * 2 ** (s / 12));
  const K = keyOf(home, p);                        // which step of the scale is this note?
  let best = 0, miss = Infinity;
  for (let d = -21; d < 42; d++) { const e = Math.abs(Math.log2(K.degreeHz(d) / hz)); if (e < miss) { miss = e; best = d; } }
  return steps.map(s => K.degreeHz(best + s));
}
