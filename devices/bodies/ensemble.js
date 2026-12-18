// CHORUS: a small cabinet by Casa Lumen. Three copies of the sound sway in its window, further with more chorus.
import { makeBody } from './body.js';
import { number, place } from './names.js';

export default await makeBody('ensemble', [6, 9], {
  extra: (L, n) => `<hb-screen class="sway" px="2" style="${place(L.screen)}"></hb-screen>${number('CHORUS', n, 'right:22px;top:223px')}`,
  mount(el, inst) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    el.querySelector('hb-screen').paint = (cx, w, h, u, now) => {
      const e = inst.p.ensemble.value, t = calm.matches ? 0 : now / 1000;
      ['#ff7d5c', '#ffe9b8', '#f0a83a'].forEach((col, i) => {
        cx.fillStyle = col;
        for (let x = 0; x < w; x++) cx.fillRect(x, Math.round(h / 2 + Math.sin(x * 0.35 + t * 0.55 * 6.28 + i * 2.09) * (0.5 + e * (h / 2 - 4))), 1, 1);
      });
    };
  },
});
