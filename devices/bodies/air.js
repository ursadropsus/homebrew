// NOISE: a pocket weather radio by Depot 44. The wind on its screen blows harder the louder it is.
import { makeBody } from './body.js';
import { number, place } from './names.js';
import { trackLevel, hash } from '../painters.js';

export default await makeBody('air', [5, 9], {
  extra: (L, n) => `<hb-screen class="wind" px="2" led="crt" style="${place(L.screen)}"></hb-screen>${number('NOISE', n, 'left:60px;top:226px')}`,
  mount(el, inst) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    inst.level = trackLevel(() => inst.on() ? inst.meter() : null);
    el.querySelector('hb-screen').paint = (cx, w, h, u, now) => {
      const a = inst.p.air.value, t = calm.matches ? 0 : now / 1000;
      for (let i = 0; i < 6 + a * 30; i++) {
        const y = hash(i) * h, x = ((hash(i, 2) * w + t * (4 + hash(i, 3) * 18)) % (w + 6)) - 3;
        cx.globalAlpha = 0.25 + 0.6 * a; cx.fillStyle = i % 4 ? '#ffc98a' : '#fff6e0';
        cx.fillRect(Math.round(x), Math.round(y + Math.sin(t + i) * 1.5), 2 + Math.round(a * 3), 1);
      }
      cx.globalAlpha = 1;
    };
  },
});
