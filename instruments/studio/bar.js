// Knobs on the page itself (top bar, scene): each [data-knob="param"] gets a modelled one, like a module's. Call before mountKit().
import { getParam } from '../../kit/params.js';
import { makeBody } from '../../devices/bodies/body.js';

const dial = await makeBody('dial', null, { box: { size: [44, 44], front: [0, 0] } });
export const preloadDials = dial.preload;
export function mountDials(root, host) {
  for (const el of root.querySelectorAll('[data-knob]')) {
    const id = el.dataset.knob;
    el.classList.add('dial', ...dial.body.split(' '));
    el.innerHTML = dial.html(() => id, 1);
    dial.mount(el, { p: { value: getParam(id) }, unsubs: [] }, host);
  }
}
