// BEAT REPEAT: a signal box by Sundvakt. The porthole is one bar, like a clock: the hand goes round with the beat and
// draws how loud it was. Repeated slices are orange; the faint arc outside is where it will repeat by itself.
// The big key repeats for as long as it's held; a short click keeps it on.
import { makeBody } from './body.js';
import { number, place } from './names.js';
import { trackLevel, clamp } from '../painters.js';
import { pixelText } from '../../kit/pixel.js';
import { fill } from '../repeat.js';

const PARTS = 96, TAU = Math.PI * 2;
function clock(inst, host, level, caught) {
  const { p } = inst, calm = matchMedia('(prefers-reduced-motion: reduce)'), bar = Array.from({ length: PARTS }, () => ({ v: 0, n: 0, at: -1e9 }));
  let last = null;
  return (cx, w, h, u, now) => {
    const mx = (w - 1) / 2, my = (h - 1) / 2, R = Math.min(w, h) / 2, on = inst.on();
    const at = (a, r) => [Math.round(mx + r * Math.sin(a)), Math.round(my - r * Math.cos(a))], dot = (a, r) => cx.fillRect(...at(a, r), 1, 1);
    cx.fillStyle = '#04100f'; cx.fillRect(0, 0, w, h);
    const t = on ? inst.dev.ac.currentTime : 0, pos = on ? host.position(t) : 0, here = Math.floor((((pos % 16) + 16) % 16) / 16 * PARTS);
    if (on) {
      const n = caught(t), v = level();
      for (let i = last == null || calm.matches ? here : (last + 1) % PARTS, k = 0; k < 12; k++, i = (i + 1) % PARTS) { bar[i] = { v, n, at: now }; if (i === here) break; }
      last = here;
    } else last = null;
    const f = fill(p);
    cx.fillStyle = '#6b4a1c';
    if (f && !p.hold.value) for (let i = 0; i < PARTS * 2; i++) { const s = i / PARTS / 2 * 16, left = f.every - s % f.every; if (f.every > 16 ? s >= 16 - f.length : left <= f.length) dot(i / PARTS / 2 * TAU, R - 2); }
    cx.fillStyle = '#1d4a48';
    for (let s = 0; s < 16; s++) dot(s / 16 * TAU, R - (s % 4 ? 5 : 6));
    for (let i = 0; i < PARTS; i++) {
      const b = bar[i], age = (now - b.at) / 1000 * host.tempo.value / 240;         // in bars
      if (age > 1.05) continue;
      cx.globalAlpha = 1 - 0.75 * clamp(age, 0, 1);
      cx.fillStyle = b.n ? (b.n % 2 ? '#ffb13d' : '#ff7a2e') : '#4fd6bd';
      for (let r = 0; r <= b.v * 13; r++) dot((i + 0.5) / PARTS * TAU, 14.5 + r);
    }
    cx.globalAlpha = 1;
    if (on) { cx.fillStyle = '#fff6e0'; for (let r = 13; r < R - 6; r++) dot((here + 0.5) / PARTS * TAU, r); }
    const [size, kind] = p.size.option.split(' ');
    pixelText(cx, size, mx + 1, my - (kind ? 5 : 2), 1, '#fff3e0', 'center');
    if (kind) pixelText(cx, '3', mx + 1, my + 2, 1, '#ffb13d', 'center');
  };
}
export default await makeBody('repeat', [19, 9], {
  extra: (L, n) => `<hb-screen class="sonar" px="2" led="round" style="${place(L.screen)}"></hb-screen>${number('BEAT REPEAT', n, 'left:440px;top:215px')}`,
  mount(el, inst, host) {
    const { hold } = inst.p, key = el.querySelector('.stomp'), lit = el.querySelector('.lit');
    // held: repeats until you let go. A short click: stays on until the next click
    let since = null, done = false;
    key.addEventListener('pointerdown', e => { done = false; if (!e.button && !hold.value) { since = performance.now(); done = true; hold.set(1, 'ui'); } });
    const up = () => { if (since != null && performance.now() - since > 280) hold.set(0, 'ui'); since = null; };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    inst.unsubs.push(() => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
    key.addEventListener('click', e => { if (done && e.detail) { done = false; e.stopImmediatePropagation(); } }, true);
    const caught = t => { const h = inst.dev.heard.findLast(x => (x.t ?? x.end) <= t); return h?.n ?? 0; };
    const level = trackLevel(() => (inst.on() ? inst.dev.tap : null)), paint = clock(inst, host, level, caught);
    inst.unsubs.push(() => level.stop());
    let shown = null;
    el.querySelector('hb-screen').paint = (...a) => {
      paint(...a);
      const s = (inst.on() && caught(inst.dev.ac.currentTime) ? 1 : hold.value ? 0.6 : 0.12).toFixed(2);
      if (s !== shown) { shown = s; lit.style.opacity = s; }
    };
  },
});
