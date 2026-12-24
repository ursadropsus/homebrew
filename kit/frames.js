// One animation loop for everything that moves on the modules (screens, needles, strings, light on keys). Same use as the browser's own:
// raf(f) → id, caf(id). Anything that changes inside a module makes the browser sort all the page's layers again, so it should happen in
// the same frames. While the rack stands far away (pullback.js) `slower(ms)` leaves some frames to the camera alone.
let queue = new Map(), next = 1, waiting = false, last = 0, gap = 0, skipped = false;

function run(now) {
  waiting = false;
  if (gap && (now - last < gap - 6 || !skipped)) { skipped = true; ask(); return; }      // on a slow computer at least every other frame
  last = now; skipped = false;
  const list = queue; queue = new Map();
  for (const [id, f] of list) if (!gone.delete(id)) try { f(now); } catch (err) { reportError(err); }
  gone.clear();
}
const gone = new Set();                        // cancelled while the others of the same frame are running
const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(run); } };

export function raf(f) { const id = next++; queue.set(id, f); ask(); return id; }
export function caf(id) { if (id && !queue.delete(id)) gone.add(id); }
export function slower(ms) { gap = ms; }
