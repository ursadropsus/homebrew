// MULTI-FX: black glass by Vantis Orbital. Drag across the screen: sideways for SPEED, up and down for MIX.
import { makeBody } from './body.js';
import { number, place } from './names.js';
import { fxPainter } from '../painters.js';

export default await makeBody('zap', [12, 9], {
  extra: (L, n, q) => `<hb-screen class="pad2d" px="2" title="drag: sideways for speed, up and down for mix" style="${place(L.screen)}"></hb-screen>
    <button class="slim" data-toggle="${q('on')}" title="switches the effect on and off" style="left:136px;top:22px;width:62px"><span class="led"></span>on</button>${number('MULTI-FX', n, 'right:24px;top:226px')}`,
  mount(el, inst) {
    const { p } = inst, screen = el.querySelector('hb-screen'), paint = fxPainter(p);
    let held = false;
    const put = e => { const r = screen.getBoundingClientRect(); p.motion.setNorm((e.clientX - r.x) / r.width, 'ui'); p.mix.setNorm(1 - (e.clientY - r.y) / r.height, 'ui'); };
    screen.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); screen.setPointerCapture(e.pointerId); held = true; put(e); });
    screen.addEventListener('pointermove', e => { if (held) put(e); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) screen.addEventListener(ev, () => { held = false; });
    screen.paint = (cx, w, h, ...a) => {
      paint(cx, w, h, ...a);
      const x = Math.round(p.motion.norm * (w - 1)), y = Math.round((1 - p.mix.norm) * (h - 1));      // where the finger is
      cx.globalAlpha = held ? 0.8 : 0.35; cx.fillStyle = '#39d7ff'; cx.fillRect(x, 0, 1, h); cx.fillRect(0, y, w, 1);
      cx.globalAlpha = 1; cx.fillStyle = '#ffffff'; cx.fillRect(x - 1, y - 1, 3, 3);
    };
  },
});
