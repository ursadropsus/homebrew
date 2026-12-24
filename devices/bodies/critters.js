// The page's side of drawing creatures (critter-worker.js draws them). One loop for all of them: each frame, every creature
// in view says what it is doing (state()) and the worker draws it, at most ~40 times a second, never two frames queued.
// Nothing here waits for the graphics chip: a slow frame only means the next state is sent a little later.
import { raf as nextFrame } from '../../kit/frames.js';
const items = new Map();
let worker = null, count = 0, raf = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function start() {
  if (worker) return;
  worker = new Worker(new URL('critter-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data: m }) => {
    const i = items.get(m.drawn ?? m.broken);
    if (!i) return;
    if (m.broken) { i.broken = true; i.el.parentElement.dataset.critter = 'broken'; i.el.parentElement.dataset.why = m.error; console.warn('creature not drawn:', m.error); }
    else { i.busy = false; if (m.error) i.el.parentElement.dataset.why = m.error; }
  };
}
function loop(now) {
  raf = items.size ? nextFrame(loop) : 0;
  for (const [id, i] of items) {
    if (!i.seen || i.busy || i.broken || now - i.at < 24) continue;
    const dt = Math.min(0.1, (now - (i.at || now)) / 1000);
    i.at = now;
    const s = i.state(dt * (calm.matches ? 0.35 : 1), now / 1000);
    if (!s) continue;
    s.scale = Math.min(1.5, devicePixelRatio || 1);
    i.busy = true;
    worker.postMessage({ draw: id, s });
  }
}
// canvas: where it is drawn; species: the folder with look.js; state(dt, now) → what the shader gets (critter-worker.js), or null
export function critter(canvas, species, state) {
  start();
  const id = ++count, i = { el: canvas, state, seen: true, busy: false, broken: false, at: 0 };
  const eye = new IntersectionObserver(es => { i.seen = es.at(-1).isIntersecting; });
  eye.observe(canvas);
  items.set(id, i);
  const off = canvas.transferControlToOffscreen();
  worker.postMessage({ attach: id, canvas: off, species }, [off]);
  if (!raf) raf = nextFrame(loop);
  return () => { eye.disconnect(); items.delete(id); worker.postMessage({ detach: id }); };
}
