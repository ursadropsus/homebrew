// TEXTURE: a mended cassette player by Rattle & Son. The screen is the cassette's label, and its reels turn while it plays.
import { makeBody } from './body.js';
import { number, place } from './names.js';
import { trackLevel, layerPainter } from '../painters.js';

const REEL = '<svg viewBox="-16 -16 32 32" aria-hidden="true"><circle r="15.500" fill="#33221a"/><circle r="11" fill="none" stroke="#46302480"/><circle r="8.500" fill="#e9e2cf"/><circle r="5.500" fill="#15120f"/><path d="M0-6V-3M5.200-3 2.600-1.500M5.200 3 2.600 1.500M0 6V3M-5.200 3-2.600 1.500M-5.200-3-2.600-1.500" stroke="#e9e2cf" stroke-width="1.800"/></svg>';
export default await makeBody('sprout', [13, 9], {
  extra: (L, n) => `<hb-screen px="2" led="crt" style="${place(L.screen)}"></hb-screen>
    ${L.reels.x.map(x => `<span class="reel" style="left:${x - 16}px;top:${L.reels.y - 16}px">${REEL}</span>`).join('')}${number('TEXTURE', n, 'left:124px;top:216px')}`,
  mount(el, inst) {
    const { p } = inst, level = inst.level = trackLevel(() => inst.on() && inst.dev?.layer.tex ? inst.dev.meter : null), paint = layerPainter(p, level);
    const turns = [...el.querySelectorAll('.reel')].map((r, i) => { const a = r.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: i ? 4200 : 5200, iterations: Infinity }); a.pause(); return a; });
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let going = false;
    el.querySelector('hb-screen').paint = (...a) => {
      paint(...a);
      const go = inst.on() && !!p.on.value && !calm.matches;
      if (go !== going) { going = go; turns.forEach(t => (go ? t.play() : t.pause())); }
    };
  },
});
