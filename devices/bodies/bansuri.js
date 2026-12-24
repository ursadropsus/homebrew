// BANSURI: a bamboo flute on a board of tun wood by Saaz Ghar. Drawn live over the picture: fingertips on the holes the note
// being played closes (Sa = all six, each note up the scale lifts one more, from the far end; a note between two is a half-hole),
// and a faint breath at the mouth hole while it sounds.
import { raf as nextFrame, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { number } from './names.js';

// semitones above Sa → holes closed, counted from the mouth end. Halves: a finger half off its hole
const CLOSED = [6, 5.5, 5, 4.5, 4, 3, 2.5, 2, 1.5, 1, 0.5, 0];

export default await makeBody('bansuri', [24, 8], {
  extra: (L, n) => `<canvas class="fingers" width="${L.size[0]}" height="${L.size[1]}" style="left:0;top:0;width:${L.size[0]}px;height:${L.size[1]}px"></canvas>
    ${number('BANSURI', n, 'left:112px;top:146px')}`,
  mount(el, inst, host, L) { fingers(el.querySelector('canvas.fingers'), inst, host, L); },
});

function fingers(canvas, inst, host, L) {
  const cx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)'), F = L.flute;
  const top = F.r * 2 + 1, at = (x, y, z) => [x - L.view.side * z, y + L.view.top * z];
  const shut = L.holes.map(() => 1), puffs = [];
  let raf = 0, dpr = 0, last = performance.now();
  const frame = now => {
    raf = nextFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const d = devicePixelRatio || 1;
    if (d !== dpr) { dpr = d; canvas.width = L.size[0] * d; canvas.height = L.size[1] * d; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, L.size[0], L.size[1]);
    const seen = inst.on() ? inst.dev?.seen : null, amp = seen ? Math.min(1, seen.amp * 4) : 0;
    // which holes the note closes; fingers move there quickly (at once with reduced motion)
    const semis = seen ? ((Math.round(12 * Math.log2(seen.hz / host.home())) % 12) + 12) % 12 : 0, n = CLOSED[semis];
    const k = calm.matches ? 1 : 1 - Math.exp(-dt * 30);
    L.holes.forEach((x, i) => { const want = Math.max(0, Math.min(1, n - i)); shut[i] += (want - shut[i]) * k; });
    L.holes.forEach((x, i) => {
      if (shut[i] < 0.02) return;
      const [hx, hy] = at(x, F.y, top), off = (1 - shut[i]) * 9;           // a lifting finger slides off towards you
      cx.save();
      cx.globalAlpha = Math.min(1, shut[i] * 1.6);
      cx.shadowColor = 'rgba(30, 10, 0, .55)'; cx.shadowBlur = 5; cx.shadowOffsetY = 2;
      const g = cx.createRadialGradient(hx - 1.5, hy + off - 2, 1, hx, hy + off, 8);
      g.addColorStop(0, '#e2ae86'); g.addColorStop(0.7, '#b97c55'); g.addColorStop(1, '#8d5636');
      cx.fillStyle = g;
      cx.beginPath(); cx.ellipse(hx, hy + off, 7.2, 6.2, 0, 0, Math.PI * 2); cx.fill();
      cx.shadowColor = 'transparent';
      cx.fillStyle = 'rgba(255, 236, 214, .55)';                              // the nail
      cx.beginPath(); cx.ellipse(hx - 0.5, hy + off - 2.6, 3, 1.9, 0, 0, Math.PI * 2); cx.fill();
      cx.restore();
    });
    // breath: a few faint puffs drifting off the mouth hole while it sounds
    if (!calm.matches && amp > 0.03 && Math.random() < amp * 0.9) { const [mx, my] = at(L.mouth.x, F.y, top); puffs.push({ x: mx - 6, y: my - 3, life: 1, a: amp }); }
    for (const p of puffs) { p.life -= dt * 1.4; p.x -= dt * 22; p.y -= dt * 14; }
    while (puffs.length && puffs[0].life <= 0) puffs.shift();
    for (const p of puffs) {
      cx.fillStyle = `rgba(255, 246, 228, ${0.22 * p.life * p.a})`;
      cx.beginPath(); cx.arc(p.x, p.y, 3 + (1 - p.life) * 7, 0, Math.PI * 2); cx.fill();
    }
  };
  raf = nextFrame(frame);
  inst.unsubs.push(() => caf(raf));
}
