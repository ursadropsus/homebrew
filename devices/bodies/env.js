// ENVELOPE: a monitor by Institut K. Pull its curve: the top sideways for ATTACK, the bend for DECAY and
// SUSTAIN, the end for RELEASE. The knobs below do the same.
import { makeBody } from './body.js';
import { around, number, pick, jewel } from './institut.js';
import { envPainter, envHandles } from '../painters.js';
import { TRIGGERS } from '../envelope.js';

export default await makeBody('env', [15, 13], {
  extra: (L, n) => `
    <hb-screen px="2" led="vfd" title="drag the curve: its top for attack, the bend for decay and sustain, the end for release" style="left:${L.screen.x}px;top:${L.screen.y}px;width:${L.screen.w}px;height:${L.screen.h}px"></hb-screen>
    ${around(L, 'trigger', TRIGGERS, 30)}${number(L, 'ENVELOPE', n)}`,
  mount(el, inst) {
    const { p } = inst, lamp = jewel(el, inst), screen = el.querySelector('hb-screen'), paint = envPainter(p, () => (inst.on() ? inst.dev : null));
    pick(el, inst, 'trigger');
    const dim = () => { for (const x of ['sustain', 'release']) el.querySelector(`hb-knob[param="${p[x].id}"]`).classList.toggle('inactive', p.trigger.base !== 0); };
    inst.unsubs.push(p.trigger.on(dim)); dim();
    // ---------- pulling the curve ----------
    const at = e => { const r = screen.getBoundingClientRect(), k = screen.offsetWidth / r.width / 2; return { x: (e.clientX - r.x) * k, y: (e.clientY - r.y) * k }; };
    const near = q => { const hs = envHandles(p, screen.cols, screen.rows); let best = null, d = Infinity; for (const h of hs) { const far = Math.hypot(h.x - q.x, (h.y - q.y) * 0.6); if (far < d) { d = far; best = h; } } return best; };
    let hold = null, over = null;
    screen.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault();
      const q = at(e), h = near(q);
      hold = { id: h.id, x: q.x, y: q.y }; screen.setPointerCapture(e.pointerId);
    });
    screen.addEventListener('pointermove', e => {
      const q = at(e);
      if (!hold) { over = near(q).id; return; }
      const fine = e.shiftKey ? 0.1 : 1, dx = (q.x - hold.x) / screen.cols * 1.2 * fine, dy = (q.y - hold.y) / (screen.rows - 7) * fine;
      Object.assign(hold, q);
      const side = { attack: p.attack, decay: p.decay, release: p.release }[hold.id];
      if (dx) side.setNorm(side.norm + dx, 'ui');
      if (dy && hold.id === 'decay' && p.trigger.base === 0) p.sustain.setNorm(p.sustain.norm - dy, 'ui');
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) screen.addEventListener(ev, () => { hold = null; });
    screen.addEventListener('pointerleave', () => { over = null; });
    screen.paint = (cx, w, h, u, now, c) => {
      paint(cx, w, h, u, now, c);
      for (const q of envHandles(p, w, h)) { const big = (hold?.id ?? over) === q.id; cx.fillStyle = big ? '#ffffff' : c.acc; cx.fillRect(q.x - (big ? 2 : 1), q.y - (big ? 2 : 1), big ? 5 : 3, big ? 5 : 3); }
      lamp(inst.on() ? inst.dev.value : 0);
    };
  },
});
