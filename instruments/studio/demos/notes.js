// How the demos write their notes: steps of the scale, 0 = the key note. A dot is a rest, - goes on, ! an accent, ~ slides into the next note
import { SEQ_STEPS, REST } from '../../../devices/sequencer.js';

export const tokens = text => text.split(/\s+/);
export function steps(seq, text) {
  let last = REST;
  const x = tokens(text).map(c => (last = c === '.' ? REST : c.startsWith('-') ? last : parseInt(c)));
  return Object.fromEntries(Array.from({ length: SEQ_STEPS }, (_, i) => [`${seq}.s${i + 1}`, x[i] ?? REST]));
}
export const SILENT = '. . . . . . . . . . . . . . . .';
// a module's settings by their short names: 'seq1.rate' → rate
export const local = (id, set) => Object.fromEntries(Object.entries(set).map(([k, v]) => [k.slice(id.length + 1), v]));
