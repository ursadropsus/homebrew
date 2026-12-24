// TANPURA: a gourd and a long neck on a board of tun wood by Saaz Ghar. The four strings are drawn live: a plucked one
// glows for a moment and blurs as wide as it swings, the way a string looks when you watch it ring. A thin fifth string beside them
// shows the notes played on it (the worklet's three note strings, as one).
import { raf as nextFrame, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { around, number, pick } from './names.js';
import { FIRST } from '../tanpura.js';

export default await makeBody('tanpura', [24, 9], {
  extra: (L, n) => `<canvas class="strings" width="${L.size[0]}" height="${L.size[1]}" style="left:0;top:0;width:${L.size[0]}px;height:${L.size[1]}px"></canvas>
    ${around(L, 'first', Object.keys(FIRST), 30)}${number('TANPURA', n, 'left:300px;top:66px')}`,
  mount(el, inst, host, L) {
    pick(el, inst, 'first');
    strings(el.querySelector('canvas.strings'), inst, L);
  },
});

function strings(canvas, inst, L) {
  const cx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)'), S = L.strings;
  const at = (x, y, z) => [x - L.view.side * z, y + L.view.top * z];         // a point this high above the board, as the picture shows it
  const lie = [...S.bridge, S.melody[0]], top = [...S.nut, S.melody[1]];
  const tail = i => at(L.tail.x, L.gourd.y + (i - 1.5) * 3, L.tail.z), bridge = i => at(L.bridge.x, lie[i], L.bridge.z), nut = i => at(L.nut.x, top[i], L.nut.z);
  let raf = 0, dpr = 0;
  const frame = now => {
    raf = nextFrame(frame);
    const d = devicePixelRatio || 1;
    if (d !== dpr) { dpr = d; canvas.width = L.size[0] * d; canvas.height = L.size[1] * d; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, L.size[0], L.size[1]);
    const seen = inst.on() ? inst.dev?.seen : null, t = now / 1000;
    for (let i = 0; i < 5; i++) {
      const of = i < 4 ? [i] : [4, 5, 6], took = k => seen?.amp[k] ?? 0;
      const amp = Math.min(1, Math.max(...of.map(took)) * 6), since = seen ? Math.min(...of.map(k => seen.pluck[k] ?? 9)) : 9, fresh = Math.max(0, 1 - since / 1.2);
      const [tx, ty] = tail(i), [bx, by] = bridge(i), [nx, ny] = nut(i), thick = i === 3 ? 1.5 : i === 0 ? 1.25 : i === 4 ? 0.75 : 1;
      // behind the bridge: still
      cx.strokeStyle = '#d9d2c2'; cx.lineWidth = thick; cx.beginPath(); cx.moveTo(tx, ty); cx.lineTo(bx, by); cx.stroke();
      // the part that rings: a blurred band as wide as it swings, with a bright core
      const swing = amp * 3.2, wob = calm.matches ? 0 : Math.sin(t * 31 + i * 1.7) * 0.25;
      if (swing > 0.15) {
        cx.fillStyle = `rgba(255, ${190 + 40 * fresh | 0}, ${120 * (1 - fresh) + 60 | 0}, ${0.18 + 0.3 * fresh})`;
        cx.beginPath();
        for (let k = 0; k <= 24; k++) { const u = k / 24, y = by + (ny - by) * u - Math.sin(Math.PI * u) * swing * (1 + wob); cx.lineTo(bx + (nx - bx) * u, y); }
        for (let k = 24; k >= 0; k--) { const u = k / 24, y = by + (ny - by) * u + Math.sin(Math.PI * u) * swing * (1 - wob); cx.lineTo(bx + (nx - bx) * u, y); }
        cx.fill();
      }
      cx.strokeStyle = fresh > 0.02 ? `rgb(255, ${214 + 30 * (1 - fresh) | 0}, ${150 + 90 * (1 - fresh) | 0})` : '#e6dfcf';
      cx.lineWidth = thick;
      cx.shadowColor = '#f2a31b'; cx.shadowBlur = 10 * fresh;
      cx.beginPath(); cx.moveTo(bx, by); cx.lineTo(nx, ny); cx.stroke();
      cx.shadowBlur = 0;
    }
  };
  raf = nextFrame(frame);
  inst.unsubs.push(() => caf(raf));
}
