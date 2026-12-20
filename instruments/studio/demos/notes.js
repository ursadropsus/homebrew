// How the demos write their notes: steps of the scale, 0 = the key note. A dot is a rest, - goes on, ! an accent, ~ slides into the next note
import { SEQ_STEPS, REST } from '../../../devices/sequencer.js';
import { stepsId, feelId } from '../../../devices/drums.js';

export const tokens = text => text.split(/\s+/);
export function steps(seq, text) {
  let last = REST;
  const x = tokens(text).map(c => (last = c === '.' ? REST : c.startsWith('-') ? last : parseInt(c)));
  return Object.fromEntries(Array.from({ length: SEQ_STEPS }, (_, i) => [`${seq}.s${i + 1}`, x[i] ?? REST]));
}
export const SILENT = '. . . . . . . . . . . . . . . .';
// a module's settings by their short names: 'seq1.rate' → rate
export const local = (id, set) => Object.fromEntries(Object.entries(set).map(([k, v]) => [k.slice(id.length + 1), v]));
// a beat for DRUMS: X hard, x as it comes, o soft
const TRACKS = ['kick', 'snare', 'clap', 'hat', 'open', 'tom'];
export const beat = (b, rows) => Object.fromEntries(TRACKS.flatMap(track => {
  const s = [...(rows[track] ?? '').replace(/ /g, '')], mask = ch => s.reduce((m, c, i) => (c === ch ? m + 2 ** i : m), 0);
  return [[`drums1.${stepsId(track, b)}`, mask('X') + mask('x') + mask('o')], [`drums1.${feelId(track, b)}`, mask('X') + mask('o') * 65536]];
}));
