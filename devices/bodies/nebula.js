// REVERB: a sonar by Sundvakt. The middle of the porthole is the moment a sound goes in; further out is later. The
// glow is the reverb dying away, orange rings are the echoes, white sparks drifting outwards are the shimmer.
import { makeBody } from './body.js';
import { number, place } from './names.js';
import { clamp, hash } from '../painters.js';
import { pixelText } from '../../kit/pixel.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const rgb = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
const GLOW = [0, rgb(16, 62, 66), rgb(38, 138, 128), rgb(150, 255, 214)], ECHO = [rgb(120, 52, 20), rgb(210, 92, 30), rgb(255, 160, 80)], DRY = rgb(255, 246, 224), GRID = rgb(18, 44, 52);

function sonar(p) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), still = document.createElement('canvas');
  let far = null, drawn = '';
  return (cx, w, h, u, now) => {
    const decay = p.decay.value, wet = p.reverb.value, shine = p.shimmer.value, echo = p.echo.value, time = p.time.value;
    const T = Math.max(3, Math.min(22, decay * 1.1)), R = Math.min(w, h) / 2, mx = (w - 1) / 2, my = (h - 1) / 2, t = calm.matches ? 0 : now / 1000;
    // what stands still is drawn only when a knob moves
    const key = [w, h, decay, wet, echo, time].join();
    if (key !== drawn) {
      drawn = key;
      if (still.width !== w || still.height !== h || !far) { still.width = w; still.height = h; far = Float32Array.from({ length: w * h }, (_, i) => Math.hypot(i % w - mx, Math.floor(i / w) - my) / R); }
      const pen = still.getContext('2d'), img = pen.createImageData(w, h), dots = new Uint32Array(img.data.buffer), edge = 0.5 / R, loud = 20 * Math.log10(wet + 1e-4);
      const rings = [];
      for (let k = 1, v = echo; v > 0.004 && k * time <= T; k++, v *= 0.5) rings.push([k * time / T, ECHO[v > 0.2 ? 2 : v > 0.05 ? 1 : 0]]);
      for (let i = 0; i < dots.length; i++) {
        const d = far[i];
        if (d > 1) continue;
        const v = clamp(1 + (loud - 60 * d * T / decay) / 60, 0, 1);
        dots[i] = GLOW[Math.min(3, Math.floor(v * 3 + BAYER[(i % w) % 4 + (Math.floor(i / w) % 4) * 4]))];
        for (let s = 5; s < T; s += 5) if (!dots[i] && Math.abs(d - s / T) < edge) dots[i] = GRID;            // a faint ring every 5 seconds
        for (const [at, colour] of rings) if (Math.abs(d - at) < edge) dots[i] = colour;
        if (d < 2 / R) dots[i] = DRY;
      }
      pen.putImageData(img, 0, 0);
    }
    cx.drawImage(still, 0, 0);
    const turn = (r, n, f) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; f(Math.round(mx + r * Math.cos(a)), Math.round(my + r * Math.sin(a))); } };
    if (!calm.matches) {                                     // the ping
      const at = (t / 3.2) % 1;
      cx.globalAlpha = 0.6 * (1 - at); cx.fillStyle = '#c8fff0';
      turn(at * R, Math.ceil(at * R * 5) + 1, (x, y) => cx.fillRect(x, y, 1, 1));
    }
    if (shine > 0.01 && wet > 0.01) {
      cx.fillStyle = '#ffffff';
      for (let i = 0; i < 30; i++) {
        const go = (hash(i, 5) + t * (0.06 + 0.07 * hash(i, 6))) % 1, r = go * Math.min(1, decay / T) * R, a = hash(i) * 6.283 + go * 0.8;
        cx.globalAlpha = shine * (1 - go) * Math.min(1, go * 6);
        cx.fillRect(Math.round(mx + r * Math.cos(a)), Math.round(my + r * Math.sin(a)), 1, 1);
      }
    }
    cx.globalAlpha = 0.75; cx.fillStyle = '#04100f'; cx.fillRect(Math.round(mx) - 9, h - 13, 20, 7); cx.globalAlpha = 1;
    pixelText(cx, decay.toFixed(1) + 'S', mx + 1, h - 12, 1, '#fff3e0', 'center');
  };
}
export default await makeBody('nebula', [17, 8], {
  extra: (L, n) => `<hb-screen class="sonar" px="2" led="round" style="${place(L.screen)}"></hb-screen>${number('REVERB', n, 'left:314px;top:187px')}`,
  mount(el, inst) { el.querySelector('hb-screen').paint = sonar(inst.p); },
});
