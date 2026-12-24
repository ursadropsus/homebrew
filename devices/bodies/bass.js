// BASS: a bed of violet velvet you play by stroking it: left to right is the note, higher up bites harder. The pile lies the way it was
// last stroked, as velvet does: dark one way, pale the other, and slowly stands up again. A light under the velvet
// follows the note that really sounds, slides included, and widens as the filter opens.
import { raf as nextFrame, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { around, number, pick, place } from './names.js';
import { keyOf, SCALES } from '../melody.js';
import { SOUNDS } from '../bass.js';
import { fmt } from '../../kit/params.js';

export default await makeBody('bass', [26, 10], {
  extra: (L, n) => `<canvas class="pile" style="${place(L.ribbon)}"></canvas>
    <hb-ribbon label="velvet strip" title="stroke it to play · slide sideways from note to note, higher up bites harder" style="${place(L.ribbon)}"></hb-ribbon>
    ${around(L, 'sound', Object.keys(SOUNDS), 32)}${number('BASS', n, 'left:200px;top:39px')}`,
  mount(el, inst, host, L) {
    const { p } = inst, ribbon = el.querySelector('hb-ribbon');
    pick(el, inst, 'sound');
    // two octaves: a zone for every note of the scale, or without zones when it's free
    const steps = () => SCALES[p.scale.option], zones = () => steps().length * 2 + 1, key = () => keyOf(host.home(), p);
    const marks = () => {
      const s = steps(), K = key(), name = hz => fmt.note(hz).split(' ')[0].replace(/-?\d+$/, '');
      if (!s) ribbon.setMarks(Array.from({ length: 25 }, (_, i) => ({ x: i / 24, major: i % 12 === 0, label: i && i < 24 && (i === 12 || i % 12 === 7) ? name(K.semiHz(i)) : '' })));
      else { const n = zones(); ribbon.setMarks(Array.from({ length: n }, (_, d) => ({ x: (d + 0.5) / n, major: d % s.length === 0, label: name(K.degreeHz(d)) }))); }
    };
    inst.unsubs.push(p.scale.on(marks), p.oct.on(marks), host.onKey(marks));
    marks();
    // where on the velvet a pitch is, 0..1
    const spot = hz => {
      const s = steps(), at = 12 * Math.log2(hz / key().root);
      if (!s) return at / 24;
      const o = Math.floor(at / 12), r = at - 12 * o, all = [...s, 12]; let i = 0;
      while (i < s.length - 1 && all[i + 1] <= r) i++;
      return (o * s.length + i + (r - all[i]) / (all[i + 1] - all[i]) + 0.5) / zones();
    };
    const pile = velvet(el.querySelector('canvas.pile'), inst, L, spot);
    let playing = 0;
    ribbon.addEventListener('hb-ribbon', e => {
      const { x, y, gate } = e.detail;
      pile.stroke(x, 1 - y, gate);
      if (!host.running || !inst.dev) { if (gate) host.say('press space', 'to start'); return; }
      if (!gate) { playing = 0; host.lift(inst, 'ribbon'); inst.dev.bite(0); return; }
      const K = key(), hz = steps() ? K.degreeHz(Math.min(zones() - 1, Math.floor(x * zones()))) : K.semiHz(x * 24);
      inst.dev.bite(y);
      if (hz !== playing) { playing = hz; host.press(inst, 'ribbon', hz); }
    });
  },
});

function velvet(canvas, inst, L, spot) {
  const { w, h } = L.ribbon, CELL = 4, C = Math.ceil(w / CELL), R = Math.ceil(h / CELL), nap = new Float32Array(C * R);     // which way the pile lies: -1 dark .. 1 pale
  const cx = canvas.getContext('2d'), small = document.createElement('canvas'), sx = small.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  small.width = C; small.height = R;
  const img = sx.createImageData(C, R);
  let last = null, way = -1, dirty = true, raf = 0, dpr = 0, amp = 0, x = 0.5, open = 0, then = performance.now(), rested = then, blank = false;
  const brush = (px, py, lie) => {
    const r = 17;
    for (let j = Math.max(0, Math.floor((py - r) / CELL)); j < Math.min(R, (py + r) / CELL); j++) for (let i = Math.max(0, Math.floor((px - r) / CELL)); i < Math.min(C, (px + r) / CELL); i++) {
      const d = Math.hypot((i + 0.5) * CELL - px, (j + 0.5) * CELL - py) / r; if (d >= 1) continue;
      const q = j * C + i; nap[q] += (lie - nap[q]) * Math.min(1, 1.4 * (1 - d * d));
    }
  };
  const stroke = (u, v, gate) => {
    const to = [u * w, v * h];
    if (!gate) { last = null; return; }
    const from = last ?? to, long = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = to[0] - from[0];
    if (Math.abs(dx) > 0.5) way = dx > 0 ? -1 : 1;
    for (let k = 0, n = Math.max(1, Math.ceil(long / 6)); k <= n; k++) brush(from[0] + (to[0] - from[0]) * k / n, from[1] + (to[1] - from[1]) * k / n, way);
    last = to; dirty = true;
  };
  const frame = now => {
    raf = nextFrame(frame);
    const dt = Math.min(0.1, (now - then) / 1000), seen = inst.on() ? inst.dev?.seen : null; then = now;
    const loud = seen ? Math.min(1, seen.amp) : 0;
    amp += (loud - amp) * (1 - Math.exp(-dt / (loud > amp ? 0.02 : 0.09)));
    if (seen && loud > 0.01) { const to = Math.min(1, Math.max(0, spot(seen.hz))); x = amp < 0.05 || calm.matches ? to : x + (to - x) * (1 - Math.exp(-dt / 0.025)); open += (seen.open - open) * (1 - Math.exp(-dt / 0.03)); }
    // the pile stands up again, over about half a minute
    if (now - rested > 250) { const k = Math.exp(-(now - rested) / 26000); rested = now; for (let i = 0; i < nap.length; i++) if (nap[i]) { nap[i] = Math.abs(nap[i]) < 0.02 ? 0 : nap[i] * k; dirty = true; } }
    const d = devicePixelRatio || 1;
    if (d !== dpr) { dpr = d; canvas.width = w * d; canvas.height = h * d; blank = false; }
    if (!dirty && amp < 0.01 && blank) return;
    if (dirty) {
      for (let i = 0; i < nap.length; i++) { const v = nap[i], q = i * 4; img.data[q] = v < 0 ? 8 : 196; img.data[q + 1] = v < 0 ? 0 : 150; img.data[q + 2] = v < 0 ? 20 : 255; img.data[q + 3] = v < 0 ? -v * 150 : v * 62; }
      sx.putImageData(img, 0, 0); dirty = false;
    }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, w, h);
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(small, 0, 0, C * CELL, R * CELL);
    blank = amp < 0.01;
    if (blank) return;
    const px = x * w, wide = 34 + 120 * open;
    cx.save(); cx.translate(px, h * 0.55); cx.scale(wide / h, 1);
    const g = cx.createRadialGradient(0, 0, 2, 0, 0, h);
    g.addColorStop(0, `rgba(255, 150, 215, ${0.85 * amp})`); g.addColorStop(0.28, `rgba(255, 79, 184, ${0.55 * amp})`); g.addColorStop(1, 'rgba(150, 40, 220, 0)');
    cx.fillStyle = g; cx.fillRect(-w * h / wide, -h, 2 * w * h / wide, 2 * h); cx.restore();
  };
  raf = nextFrame(frame);
  inst.unsubs.push(() => caf(raf));
  return { stroke };
}
