// SPLITTER by Kleinkram: the sound comes in at the top and runs down the line, past a lamp, a knob and an OUT for each way it can leave
import { makeBody } from './body.js';
import { number } from './names.js';
import { lampKeys, lightKeys } from './kleinkram.js';
import { OUTS } from '../splitter.js';

export default await makeBody('split', [6, 11], {
  extra: (L, n, q) => lampKeys(L, q, i => `out ${OUTS[i].toUpperCase()}`, 'a click shuts it, another opens it') + number('SPLITTER', n, 'left:88px;top:77px'),
  mount: (el, inst) => lightKeys(el, inst, i => inst.dev?.ways[i].tap),
});
