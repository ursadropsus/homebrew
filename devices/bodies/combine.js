// COMBINER by Kleinkram: four sockets, four knobs, and under each a lamp that glows as loud as its sound. A click on a lamp keeps that sound out.
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { frames } from './grundwerk.js';
import { trackLevel } from '../painters.js';
import { INS } from '../combiner.js';

export default await makeBody('combine', [9, 10], {
  extra: (L, n, q) => L.keys.map((k, i) => `<button class="glowkey" data-toggle="${q(k.id)}" aria-label="sound ${INS[i]}" title="sound ${INS[i].toUpperCase()}: a click keeps it out, another lets it in" style="${place(k)};${raised(L, L.keylift)}"></button>`).join('') + number('COMBINER', n, 'left:30px;top:226px'),
  mount(el, inst) {
    const keys = [...el.querySelectorAll('.glowkey')], levels = INS.map((_, i) => trackLevel(() => (inst.on() ? inst.dev?.ways[i].tap : null))), shown = [];
    inst.unsubs.push(() => levels.forEach(l => l.stop()));
    frames(inst, () => keys.forEach((b, i) => { const v = (inst.on() ? Math.min(1, levels[i]() * 1.3) : 0).toFixed(2); if (v !== shown[i]) { shown[i] = v; b.style.setProperty('--loud', v); } }));
  },
});
