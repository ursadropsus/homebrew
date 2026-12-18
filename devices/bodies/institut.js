// What the instruments by Institut K share on the page: their number's place, and a red jewel lamp.
import { number as no } from './names.js';
export { around, pick } from './names.js';
export const number = (L, name, n) => no(name, n, `right:20px;top:${L.size[1] - 46}px`);
// the lamp: off with the switch, dim while the machine is stopped, else as bright as v (0..1) says
export function jewel(el, inst) {
  const lit = el.querySelector('.lit'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  let shown = null;
  return v => {
    const s = (!inst.p.on.value ? 0 : !inst.on() ? 0.25 : calm.matches ? 0.7 : 0.2 + 0.8 * Math.min(1, Math.max(0, v))).toFixed(2);
    if (s !== shown) { shown = s; lit.style.opacity = s; }
  };
}
