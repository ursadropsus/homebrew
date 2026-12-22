// TREMOLO by Sundvakt: a ship's lamp that shines as loud as the sound is let through, each half for its own side.
import { makeBody } from './body.js';
import { around, number, pick } from './names.js';
import { frames } from './grundwerk.js';

// smooth, chopped, falling, rising, heartbeat, random
const ICONS = ['M1 9C4 9 4 2 7 2S10 9 13 9', 'M1 9V2H7V9H13V2', 'M1 9V2L7 9V2L13 9', 'M1 9L7 2V9L13 2V9', 'M1 9H3L4.500 2L6 9L7.500 4L9 9H13', 'M1 7H4V3H7V9H10V5H13'];
export default await makeBody('trem', [12, 10], {
  extra: (L, n) => { const { x, y, r } = L.lens; return `<div class="lens" style="left:${x - r - 4}px;top:${y - r + 3}px;width:${r * 2}px;height:${r * 2}px" aria-hidden="true"><i class="l"></i><i class="r"></i></div><div class="shine" style="left:${x - 170}px;top:${y - 170}px;width:340px;height:340px" aria-hidden="true"></div>
    ${around(L, 'shape', ICONS.map(d => `<svg viewBox="0 0 14 11" width="14" height="11" aria-hidden="true"><path d="${d}"/></svg>`), 27)}${number('TREMOLO', n, 'left:272px;top:254px')}`; },
  mount(el, inst) {
    const { p } = inst, [l, r, shine] = ['.lens .l', '.lens .r', '.shine'].map(s => el.querySelector(s)), was = [], set = (i, q, v) => { const s = v.toFixed(2); if (was[i] !== s) { was[i] = s; q.style.opacity = s; } };
    pick(el, inst, 'shape');
    const used = () => { const time = !!p.sync.value; for (const [id, idle] of [['time', !time], ['rate', time]]) el.querySelector(`hb-knob[param="${p[id].id}"]`).classList.toggle('idle', idle); };
    inst.unsubs.push(p.sync.on(used)); used();
    frames(inst, () => {
      const on = inst.on() && p.on.value, s = inst.dev?.seen, a = on ? Math.min(1, s.l * 0.72) : 0.05, b = on ? Math.min(1, s.r * 0.72) : 0.05;
      set(0, l, a); set(1, r, b); set(2, shine, (a + b) / 2 * 0.8);
    });
  },
});
