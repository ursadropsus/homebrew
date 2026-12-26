// What modules by Grundwerk share on the page: the needle meter. Analogue, so no screen anywhere.
// scale: { angle(v) → degrees from upright, arc: [from, to], hot: [from, to] (the red part), marks, names: [[v, text]], unit, rest }
import { raf as nextFrame, caf } from '../../kit/frames.js';
export function meter({ x, y, w, h }, { angle, arc, hot, marks, names, unit, rest }) {
  const cx = w / 2, cy = h + 26, r = h + 6, pt = (v, q) => { const a = angle(v) * Math.PI / 180; return [(cx + q * Math.sin(a)).toFixed(1), (cy - q * Math.cos(a)).toFixed(1)]; };
  const bow = ([a, b], q) => `M${pt(a, q)}A${q} ${q} 0 0 1 ${pt(b, q)}`;
  return `<svg class="meter" viewBox="0 0 ${w} ${h}" aria-hidden="true" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">
    <path d="${bow(arc, r)}" stroke="#2b2924" stroke-width="1.2"/><path d="${bow(hot, r + 1.5)}" stroke="#b3321f" stroke-width="4"/>
    <path d="${marks.map(v => `M${pt(v, r)}L${pt(v, r + 6)}`).join('')}" stroke="#2b2924" stroke-width="1.3"/>
    ${names.map(([v, text]) => { const [a, b] = pt(v, r + 9); return `<text x="${a}" y="${b}"${v > Math.min(...hot) ? ' class="hot"' : ''}>${text}</text>`; }).join('')}
    <text x="${cx}" y="${h - 12}">${unit}</text>
  </svg><canvas class="needle" aria-hidden="true" data-w="${w}" data-h="${h}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></canvas>`;
}
// It's drawn on a small canvas: turned with CSS it would make the browser sort all layers of the page again, on every frame (3 ms with twelve modules)
function draw(canvas, turn) {
  const k = Math.min(3, Math.max(2, devicePixelRatio || 1)), w = +canvas.dataset.w, h = +canvas.dataset.h, cx = w / 2, cy = h + 26, r = h + 6, W = Math.round(w * k), H = Math.round(h * k), g = canvas.getContext('2d');
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); }
  g.setTransform(k, 0, 0, k, cx * k, cy * k); g.rotate(turn * Math.PI / 180);
  for (const [color, wide, x, from, to] of [['rgba(0, 0, 0, .22)', 1.6, 2.5, 2, -r - 1], ['#1a1916', 1.5, 0, 0, -r - 4]]) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.moveTo(x, from); g.lineTo(x, to); g.stroke(); }
}
// the needle has weight: it takes a moment to swing out and falls back more slowly. read() → the value now
export function swing(el, inst, { angle, rest }, read, out = 0.07, back = 0.28) {
  const needle = el.querySelector('.needle'), calm = matchMedia('(prefers-reduced-motion: reduce)'), home = angle(rest);
  let now = home, shown = null;
  frames(inst, dt => {
    const goal = angle(read());
    now += (goal - now) * (1 - Math.exp(-dt / (calm.matches ? 0.6 : Math.abs(goal - home) > Math.abs(now - home) ? out : back)));
    const s = now.toFixed(1);
    if (s !== shown) { shown = s; draw(needle, now); }
  });
}
// f(seconds since the last one) on every picture, for as long as the module is on the rack
export function frames(inst, f) {
  let last = 0, id = nextFrame(function next(t) { id = nextFrame(next); const dt = Math.min(0.1, (t - last) / 1000); last = t; f(dt); });
  inst.unsubs.push(() => caf(id));
}
