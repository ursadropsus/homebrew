// The key HIDE ALL: a small pane of Vantis glass, like the remote it brings up. In it the place you are in, as it looks right now, and in that
// your own rack, a coloured block per module. Pointing at it plays what the key does: the camera moves away from the rack (pullback.js).
// The place is copied from the picture behind the page once in a while, so a new scene needs nothing for this. All of it is one small canvas.
import { raf } from '../../kit/frames.js';

const W = 50, H = 26, EVERY = 1200, LONG = 1100;      // its size in px · ms between two looks outside · ms the camera takes
export function createWindow({ key, studio, backdrop, sizeOf, tint, busy, calm }) {
  const canvas = key.querySelector('canvas'), k = Math.min(3, Math.max(2, devicePixelRatio || 1)), g = canvas.getContext('2d'), place = new OffscreenCanvas(W * k, H * k), p = place.getContext('2d');
  canvas.width = W * k; canvas.height = H * k;
  let start = 0, moving = false, seen = false;

  // the middle of the picture behind the page, without the module list and the mixer
  function look() {
    const from = backdrop.picture; if (!from && backdrop.scene.folder && seen) return;      // on the way to another place: the last one stays
    seen = !!from; p.fillStyle = '#0b0e16'; p.fillRect(0, 0, W * k, H * k);
    if (!from?.width) return;
    const w = Math.min(from.width, from.height * W / H), h = w * H / W;
    try { p.imageSmoothingQuality = 'medium'; p.drawImage(from, (from.width - w) / 2, (from.height - h) * .75, w, h, 0, 0, W * k, H * k); } catch {}      // it may just be changing
  }
  // the rack as blocks: tall ones in bays side by side, as out there
  function blocks() {
    const all = [...studio.inst.values()].filter(i => i.x != null).map(i => { const [w, h] = sizeOf(i); return { x: i.x, y: i.y, w, h, c: `color-mix(in oklab, ${tint(i.type)}, white 20%)` }; }), rows = Math.max(12, ...all.map(b => b.y + b.h));
    let best = null; for (let n = 1; n <= 4; n++) { const high = Math.ceil(rows / n), z = Math.min(27 / (n * 39 - 3), 17 / high); if (!best || z > best.z) best = { n, high, z }; }
    return { all, ...best };
  }
  // t: 0 = right in front of the rack, 1 = the whole place
  function draw(t) {
    g.setTransform(1, 0, 0, 1, 0, 0); const near = 1 - t, zoom = 1 + near * .35;
    g.drawImage(place, -W * k * (zoom - 1) / 2, -H * k * (zoom - 1) * .7, W * k * zoom, H * k * zoom);
    const { all, n, high, z } = blocks(), s = z * (1 + near * 2.2), step = 39 * s, left = 6 - near * 5, foot = H - 3 + near * 22;
    g.setTransform(k, 0, 0, k, 0, 0);
    for (let b = 0; b < n; b++) {
      const x = left + b * step, top = foot - high * s - 1;
      g.fillStyle = 'rgba(6, 8, 14, .45)'; g.fillRect(x, top, 36 * s, high * s);
      for (const m of all) if (Math.min(n - 1, Math.floor(m.y / high)) === b) { g.fillStyle = m.c; g.fillRect(x + m.x * s + .15, top + (m.y - b * high) * s + .15, Math.max(.8, m.w * s - .3), Math.max(.8, Math.min(m.h, high * 1.1) * s - .3)); }
      g.fillStyle = '#c4ccd6'; for (const q of [x - .7, x + 36 * s]) g.fillRect(q, top - .5, .7, high * s + 2);
    }
    const shine = g.createLinearGradient(0, 0, W * .7, H); shine.addColorStop(0, 'rgba(255, 255, 255, .26)'); shine.addColorStop(.36, 'rgba(255, 255, 255, .05)'); shine.addColorStop(.37, 'transparent'); g.fillStyle = shine; g.fillRect(0, 0, W, H);
  }
  function move(now) {
    const t = Math.min(1, (now - start) / LONG); draw(t * t * (3 - 2 * t));
    if (t < 1) raf(move); else moving = false;
  }
  const play = () => { if (moving || calm.matches || busy()) return; moving = true; look(); start = performance.now(); raf(move); };
  key.addEventListener('pointerenter', play); key.addEventListener('focus', () => key.matches(':focus-visible') && play());
  const fresh = () => { if (moving || document.hidden || busy()) return; look(); draw(1); };
  setInterval(fresh, EVERY); fresh();
  return { fresh };
}
