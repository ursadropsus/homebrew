// The live parts of modules with a body (knobs, footswitch, lamp, plugs): the page's side. The drawing
// happens in live-worker.js, straight into each module's own canvas, so the page moves, scrolls, dims and
// stacks a module as one thing and never waits for the graphics chip.
import { raf as nextFrame, onWake } from '../../kit/frames.js';
const items = new Set(), bodies = new Map();
let worker = null, alive = true, queued = false, count = 0, all = false, sharp = 0;      // all: also those out of sight, once

function start() {
  if (worker) return;
  worker = new Worker(new URL('live-worker.js', import.meta.url), { type: 'module' });      // throws when there are no workers
  worker.onmessage = ({ data: m }) => {
    if (m.ready) { const b = bodies.get(m.ready); if (m.error) bodies.delete(m.ready); b.done(m.error); }      // failed: asked for again next time
    else { alive = m.alive; items.forEach(i => i.status()); }        // the graphics driver restarted: plain knobs meanwhile
  };
  worker.onerror = e => { for (const b of bodies.values()) b.done(e.message || 'the worker did not start'); };
  sharp = devicePixelRatio; addEventListener('resize', () => { if (sharp === devicePixelRatio) return; sharp = devicePixelRatio; for (const i of items) i.dirty = true; queue(); });      // zoom or display scaling changed
  onWake(() => { all = true; queue(); });
}
// get a body ready; resolves to whether it can be drawn live
export function prepare(name, layout, shapes, box) {
  let b = bodies.get(name);
  if (!b) {
    bodies.set(name, b = {});
    b.ready = new Promise(ok => { b.done = error => { if (error) console.warn('no live 3D:', error); ok(!error); }; });
    try { start(); worker.postMessage({ prepare: { name, layout, shapes, box }, dpr: devicePixelRatio }); } catch (err) { b.done(err.message); }
  }
  return b.ready;
}
// changes are sent once per frame, and only for modules in view
function queue() { if (!queued) { queued = true; nextFrame(send); } }
function send() {
  queued = false;
  for (const i of items) if (i.dirty && (i.seen || all) && i.ok) { i.dirty = false; worker.postMessage({ draw: i.id, state: i.state, dpr: devicePixelRatio }); }
  all = false;
}
// The live parts of one module on the rack. canvas covers its box, lamp the square around its lamp, if it has one.
// tell('live' | 'flat') says whether the page has to draw plain knobs itself.
export function attach(name, canvas, lamp, tell) {
  const i = { id: ++count, state: { knobs: {}, plugs: {}, toggles: {}, down: false }, dirty: true, seen: true, ok: false, status: () => tell(alive && i.ok ? 'live' : 'flat') };
  const eye = new IntersectionObserver(es => { i.seen = es.at(-1).isIntersecting; if (i.seen && i.dirty) queue(); });
  eye.observe(canvas);
  items.add(i);
  bodies.get(name).ready.then(ok => {
    if (!items.has(i)) return;
    i.ok = ok;
    if (ok) {
      const [c, l] = [canvas, lamp].map(x => x?.transferControlToOffscreen());
      worker.postMessage({ attach: i.id, name, canvas: c, lamp: l, state: i.state, paint: i.paint }, [c, l].filter(Boolean));
    }
    i.status();
  });
  const change = (o, k, v) => { if (o[k] === v) return; o[k] = v; i.dirty = true; queue(); };
  return {
    knob: (id, norm) => change(i.state.knobs, id, norm),
    plug: (id, on) => change(i.state.plugs, id, on),
    toggle: (id, on) => change(i.state.toggles, id, on),
    paint(more) { i.paint = { ...i.paint, ...more }; if (i.ok) worker.postMessage({ paint: i.id, more }); },      // { part: { size: px, w, data } or null }
    press: down => change(i.state, 'down', down),
    dispose() { eye.disconnect(); items.delete(i); if (i.ok) worker.postMessage({ detach: i.id }); },
  };
}
export const test = what => worker.postMessage({ test: what });      // 'loseContext' (as when a graphics driver crashes) and 'restoreContext'
