// FOOD by Kleinkram: a bowl of pellets, how much of it, how loud, and a lamp that is its switch
import { makeBody } from './body.js';
import { number } from './names.js';
import { lampKeys, lightKeys } from './kleinkram.js';

export default await makeBody('food', [6, 9], {
  extra: (L, n, q) => lampKeys(L, q, () => 'food', 'a click stops it, another starts it') + number('FOOD', n, 'left:102px;top:53px'),
  mount: (el, inst) => lightKeys(el, inst, () => inst.dev?.outs.out.node && (inst.dev.tap ??= tapOf(inst.dev))),
});
const tapOf = dev => { const a = dev.ac.createAnalyser(); a.fftSize = 512; dev.outs.out.node.connect(a); return a; };
