// DRAWPAD: black glass by Vantis Orbital. A big square you play with the mouse: hold the button and draw, the wheel turns
// WHEEL, the arrow keys nudge the spot. The spot leaves a fading trail of light; with LOOP on, what was drawn shows faintly
// with a dot running along it in time.
import { makeBody } from './body.js';
import { around, number, pick, place } from './names.js';
import { RES } from '../drawpad.js';

const NAMES = ['across', 'up', 'wheel', 'press'];
const TRAIL = 700;                                            // ms of light behind the spot
const key = (q, id, html, tip, extra = '') => `<button class="slim" ${extra} title="${tip}" style="${place(q)}">${html}</button>`;

export default await makeBody('drawpad', [16, 18], {
  extra: (L, n, q) => `<hb-screen class="drawpad" tabindex="0" aria-label="drawing pad: drag with the mouse, wheel for WHEEL, arrow keys to nudge" title="hold the button and draw · wheel: WHEEL · arrows: nudge" style="${place(L.screen)}"></hb-screen>
    ${around(L, 'loop', ['off', '1', '2', '4'], 25)}
    ${key(L.keys.on, 'on', '<span class="led"></span>on', 'switches the movement on and off', `data-toggle="${q('on')}"`)}
    ${key(L.keys.back, 'back', '<span class="led"></span>returns', 'on: the spot goes back to the middle when you let go · off: it stays where you leave it', `data-toggle="${q('back')}"`)}
    ${key(L.keys.clear, 'clear', 'clear loop', 'forget what the loop recorded', 'data-clear')}
    ${number('DRAWPAD', n, 'right:24px;top:486px')}`,
  mount(el, inst, host) {
    const { p } = inst, pad = el.querySelector('.drawpad'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    pick(el, inst, 'loop');
    el.querySelectorAll('.out i').forEach((i, k) => { i.textContent = NAMES[k]; });
    const dev = () => (inst.on() && p.on.value ? inst.dev : null);
    const saved = () => host.dispatchEvent(new Event('links'));      // the loop's drawing is part of the rack: undo and saving see it

    // ---------- the hand ----------
    let held = false, drew = false;
    const put = e => { const r = pad.getBoundingClientRect(); p.x.set(Math.min(1, Math.max(0, (e.clientX - r.x) / r.width)), 'ui'); p.y.set(Math.min(1, Math.max(0, 1 - (e.clientY - r.y) / r.height)), 'ui'); };
    pad.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault(); pad.focus({ preventScroll: true }); pad.setPointerCapture(e.pointerId);
      held = true; drew = !!p.loop.value; put(e); inst.dev?.hold(true);
    });
    pad.addEventListener('pointermove', e => { if (held) put(e); });
    const lift = () => {
      if (!held) return;
      held = false; inst.dev?.hold(false);
      if (p.back.value) { p.x.set(0.5, 'ui'); p.y.set(0.5, 'ui'); }
      if (drew && inst.opts.path) saved();
    };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, lift);
    pad.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); const by = Math.max(-0.1, Math.min(0.1, e.deltaY * (e.deltaMode ? 0.03 : 0.0008)));      // a notch of a mouse wheel ≈ 8%, a trackpad glides
    p.z.set(Math.min(1, Math.max(0, p.z.value - by)), 'ui'); }, { passive: false });
    // keys: arrows nudge (shift: further), space holds the button down
    pad.addEventListener('keydown', e => {
      const step = e.shiftKey ? 0.1 : 0.02, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
      if (d) { e.preventDefault(); e.stopPropagation(); p.x.set(Math.min(1, Math.max(0, p.x.value + d[0])), 'ui'); p.y.set(Math.min(1, Math.max(0, p.y.value + d[1])), 'ui'); }
      else if (e.key === ' ' && !e.repeat) { e.preventDefault(); e.stopPropagation(); held = true; drew = !!p.loop.value; inst.dev?.hold(true); }
    });
    pad.addEventListener('keyup', e => { if (e.key === ' ') { e.preventDefault(); lift(); } });
    el.querySelector('[data-clear]').addEventListener('click', () => { if (!inst.opts.path) return; inst.dev?.clear(); delete inst.opts.path; saved(); });

    // ---------- the picture ----------
    const trail = [];                                         // [time, x, y, press]
    let shown = { x: p.x.value, y: p.y.value };
    pad.paint = (cx, w, h, u, now) => {
      const d = dev(), m = Math.min(w, h) * 0.05, X = v => m + v * (w - 2 * m), Y = v => h - m - v * (h - 2 * m);
      // where the spot is drawn: the device's, carried on by its speed since it was last worked out (it runs 50 times a second)
      if (d) { const a = Math.min(0.03, (performance.now() - (d.when ?? 0)) / 1000); shown = { x: d.pos.x + d.vel.x * a, y: d.pos.y + d.vel.y * a }; }
      else shown = { x: shown.x + (p.x.value - shown.x) * 0.3, y: shown.y + (p.y.value - shown.y) * 0.3 };
      const press = d ? d.press : held ? 1 : 0, sx = X(shown.x), sy = Y(shown.y);
      // the glass: deep blue at the middle, a hairline grid, the middle cross a little brighter
      const bg = cx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.75);
      bg.addColorStop(0, '#0d1a2a'); bg.addColorStop(1, '#05080e'); cx.fillStyle = bg; cx.fillRect(0, 0, w, h);
      cx.lineWidth = u * 0.25; cx.strokeStyle = '#13283b'; cx.beginPath();
      for (let i = 1; i < 8; i++) { cx.moveTo(X(i / 8), m); cx.lineTo(X(i / 8), h - m); cx.moveTo(m, Y(i / 8)); cx.lineTo(w - m, Y(i / 8)); }
      cx.stroke(); cx.strokeStyle = '#1e4460'; cx.beginPath(); cx.moveTo(X(0.5), m); cx.lineTo(X(0.5), h - m); cx.moveTo(m, Y(0.5)); cx.lineTo(w - m, Y(0.5)); cx.stroke();
      cx.font = `${Math.round(u * 2.6)}px "vantis label"`; cx.fillStyle = '#2f6d92'; cx.textAlign = 'right'; cx.fillText('ACROSS ▸', w - m, h - m * 0.35);
      cx.save(); cx.translate(m * 0.6, m); cx.rotate(Math.PI / 2); cx.textAlign = 'left'; cx.fillText('◂ UP', 0, 0); cx.restore();
      cx.globalCompositeOperation = 'lighter';
      // the loop: what was drawn, faint, and a dot where the loop is now
      const n = d?.span ?? 0;
      if (n && inst.opts.path) {
        cx.lineWidth = u * 0.6; cx.strokeStyle = 'rgba(57, 215, 255, .28)'; cx.beginPath();
        let on = false;
        for (let i = 0; i <= n; i++) { const q = d.point(i % n); if (!q) { on = false; continue; } if (on) cx.lineTo(X(q.x), Y(q.y)); else cx.moveTo(X(q.x), Y(q.y)); on = true; }
        cx.stroke();
        const q = d.point(d.at);
        if (q && !held) { cx.fillStyle = 'rgba(160, 235, 255, .6)'; cx.beginPath(); cx.arc(X(q.x), Y(q.y), u * 0.9, 0, 7); cx.fill(); }
        // the bar line marks: where each 16th of the loop is, along the bottom edge
        cx.fillStyle = 'rgba(57, 215, 255, .5)'; cx.fillRect(m + (w - 2 * m) * (d.at / n), h - m * 0.55, u * 0.6, m * 0.3);
        for (let s = 0; s < n / RES; s += 4) cx.fillRect(m + (w - 2 * m) * (s * RES / n), h - m * 0.42, u * 0.25, m * 0.12);
      }
      // the trail: light behind the spot, wider and brighter while the button is down
      trail.push([now, sx, sy, press]);
      while (trail.length && now - trail[0][0] > (calm.matches ? 120 : TRAIL)) trail.shift();
      cx.lineCap = 'round';
      for (let i = 1; i < trail.length; i++) {
        const [t, x, y, pr] = trail[i], [, x0, y0] = trail[i - 1], age = 1 - (now - t) / TRAIL;
        cx.strokeStyle = `rgba(57, 215, 255, ${(age * age * (0.25 + 0.5 * pr)).toFixed(3)})`; cx.lineWidth = u * (0.8 + 2.4 * pr) * age;
        cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x, y); cx.stroke();
      }
      // with a spring, a thin cross marks the hand, so the lag shows
      if (p.spring.value > 0.01 && d) { const hx = X(p.x.value), hy = Y(p.y.value); cx.strokeStyle = 'rgba(200, 240, 255, .35)'; cx.lineWidth = u * 0.3; cx.beginPath(); cx.moveTo(hx - u * 2, hy); cx.lineTo(hx + u * 2, hy); cx.moveTo(hx, hy - u * 2); cx.lineTo(hx, hy + u * 2); cx.stroke(); }
      // the spot, and round it how far WHEEL is turned
      const r = u * (3.2 + 2.6 * press), g = cx.createRadialGradient(sx, sy, 0, sx, sy, r * 2.4);
      g.addColorStop(0, d ? '#ffffff' : '#7a8ea0'); g.addColorStop(0.2, d ? 'rgba(170, 238, 255, .9)' : 'rgba(80, 110, 130, .6)'); g.addColorStop(1, 'rgba(57, 215, 255, 0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(sx, sy, r * 2.4, 0, 7); cx.fill();
      cx.strokeStyle = 'rgba(57, 215, 255, .2)'; cx.lineWidth = u * 0.5; cx.beginPath(); cx.arc(sx, sy, r * 1.9, 0, 7); cx.stroke();
      if (p.z.value > 0.005) { cx.strokeStyle = 'rgba(255, 210, 63, .85)'; cx.lineWidth = u * 0.7; cx.beginPath(); cx.arc(sx, sy, r * 1.9, -Math.PI / 2, -Math.PI / 2 + p.z.value * Math.PI * 2); cx.stroke(); }
      cx.globalCompositeOperation = 'source-over';
      if (held && p.loop.value) { cx.fillStyle = '#ff4a5a'; cx.beginPath(); cx.arc(w - m * 1.2, m * 1.2, u * 1.1, 0, 7); cx.fill(); cx.textAlign = 'right'; cx.fillStyle = '#ff8090'; cx.fillText('REC', w - m * 1.8, m * 1.2 + u); }
    };
  },
});
