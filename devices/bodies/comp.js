// COMPRESSOR: a cast iron slab by Grundwerk. The needle rests on 0 at the right and ducks to the left: how many
// decibels the sound is being turned down at this moment.
import { makeBody } from './body.js';
import { meter, swing } from './grundwerk.js';

const MOST = 20, angle = db => 46 - 92 * (Math.min(MOST * 1.04, Math.max(0, db)) / MOST) ** 0.6;      // small amounts get more room
const SCALE = { angle, arc: [10, 0], hot: [MOST, 10], marks: [0, 1, 2, 3, 5, 7, 10, 15, 20], names: [[0, '0'], [2, '2'], [5, '5'], [10, '10'], [20, '20']], unit: 'dB down', rest: 0 };
export default await makeBody('comp', [12, 8], {
  extra: (L, n) => meter(L.meter, SCALE) + `<span class="number" aria-label="COMPRESSOR ${n}" style="left:244px;top:194px">no. ${n}</span>`,
  mount(el, inst) { swing(el, inst, SCALE, () => (inst.on() ? -inst.dev.comp.reduction : 0), 0.04, 0.12); },
});
