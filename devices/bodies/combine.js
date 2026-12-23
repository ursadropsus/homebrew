// COMBINER by Kleinkram: four sockets, four knobs, and under each a lamp that glows as loud as its sound. A click on a lamp keeps that sound out.
import { makeBody } from './body.js';
import { number } from './names.js';
import { lampKeys, lightKeys } from './kleinkram.js';
import { INS } from '../combiner.js';

export default await makeBody('combine', [9, 10], {
  extra: (L, n, q) => lampKeys(L, q, i => `sound ${INS[i].toUpperCase()}`, 'a click keeps it out, another lets it in') + number('COMBINER', n, 'left:30px;top:226px'),
  mount: (el, inst) => lightKeys(el, inst, i => inst.dev?.ways[i].tap),
});
