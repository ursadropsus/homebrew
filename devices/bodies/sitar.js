// SITAR: a gourd, a long fretted neck and a second small gourd on a board of tun wood by Saaz Ghar. The strings are drawn live:
// the main string with a fingertip on the fret of the note (behind the fret, towards the head); a pulled note bends the string sideways
// across its fret, as far as it is pulled. The part that rings blurs and glows when plucked. The two chikari strings flash when struck,
// and the eleven sympathetic strings (from their low bridge to pegs along the neck, under the frets) glow as much as they ring.
import { raf as nextFrame, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { number } from './names.js';

export default await makeBody('sitar', [28, 9], {
  extra: (L, n) => `<canvas class="strings" width="${L.size[0]}" height="${L.size[1]}" style="left:0;top:0;width:${L.size[0]}px;height:${L.size[1]}px"></canvas>
    ${number('SITAR', n, 'left:300px;top:66px')}`,
  mount(el, inst, host, L) { strings(el.querySelector('canvas.strings'), inst, host, L); },
});

function strings(canvas, inst, host, L) {
  const cx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const at = (x, y, z) => [x - L.view.side * z, y + L.view.top * z];         // a point this high above the board, as the picture shows it
  const top = L.neck.h + 6.5, bz = L.bridge.z, span = L.nut.x - L.bridge.x, T = L.tarafs;
  // where the finger goes for a pitch: just behind the fret for that many semitones above the open string (Ma below Sa)
  const fretX = n => L.nut.x - span * (1 - 2 ** (-n / 12));
  let raf = 0, dpr = 0, bend = 0, fx = L.nut.x, shown = 0;
  const line = (pts, width, style) => { cx.strokeStyle = style; cx.lineWidth = width; cx.beginPath(); pts.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke(); };
  // a ringing stretch: a blurred band as wide as it swings, then the string itself
  const ringing = (a, b, swing, fresh, width, now, k) => {
    const wob = calm.matches ? 0 : Math.sin(now * 33 + k) * 0.25;
    if (swing > 0.15) {
      cx.fillStyle = `rgba(255, ${190 + 40 * fresh | 0}, ${120 * (1 - fresh) + 60 | 0}, ${0.16 + 0.3 * fresh})`;
      cx.beginPath();
      for (let i = 0; i <= 20; i++) { const u = i / 20; cx.lineTo(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(Math.PI * u) * swing * (1 + wob)); }
      for (let i = 20; i >= 0; i--) { const u = i / 20; cx.lineTo(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(Math.PI * u) * swing * (1 - wob)); }
      cx.fill();
    }
    cx.shadowColor = '#f2a31b'; cx.shadowBlur = 10 * fresh;
    line([a, b], width, fresh > 0.02 ? `rgb(255, ${214 + 30 * (1 - fresh) | 0}, ${150 + 90 * (1 - fresh) | 0})` : '#e6dfcf');
    cx.shadowBlur = 0;
  };
  const frame = ms => {
    raf = nextFrame(frame);
    const d = devicePixelRatio || 1, now = ms / 1000;
    if (d !== dpr) { dpr = d; canvas.width = L.size[0] * d; canvas.height = L.size[1] * d; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, L.size[0], L.size[1]);
    const seen = inst.on() ? inst.dev?.seen : null;
    const amp = seen ? Math.min(1, seen.amp * 6) : 0, fresh = seen ? Math.max(0, 1 - seen.since / 1.2) : 0;
    // the sympathetic strings: under everything, broken where the frets stand over them
    T.pins.forEach((px, i) => {
      const glow = Math.min(1, (seen?.tarafs?.[i] ?? 0) * 40);
      const a = at(L.tbridge.x, T.bridge[0] + (T.bridge[1] - T.bridge[0]) * i / (T.pins.length - 1), L.tbridge.z + 2), b = at(px, T.pin_y, L.neck.h + 1.5), c = at(px, T.peg_y, L.neck.h * 0.5);
      const style = glow > 0.05 ? `rgba(255, ${200 + 40 * glow | 0}, ${140 + 60 * glow | 0}, ${0.35 + 0.6 * glow})` : 'rgba(210, 200, 180, .35)';
      cx.shadowColor = '#f2a31b'; cx.shadowBlur = 6 * glow;
      let last = a;
      for (const x of [...L.fret_x].reverse().filter(x => x < px)) {
        const u = (x - a[0]) / (b[0] - a[0]), m = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
        line([last, [m[0] - 2.2, m[1]]], 0.5, style); last = [m[0] + 2.2, m[1]];
      }
      line([last, b, c], 0.5, style);
      cx.shadowBlur = 0;
    });
    // the chikari strings: from the bridge to their pins on the neck
    const chik = seen ? Math.max(0, 1 - seen.chik[1] / 0.35) : 0, camp = seen ? Math.min(1, seen.chik[0] * 8) : 0;
    L.chikari.forEach((c, i) => {
      const a = at(L.bridge.x, c.bridge, bz), b = at(c.pin[0], c.pin[1], L.neck.h + 2.5), t = at(L.tail.x, L.gourd.y - 6 + i * 2, L.tail.z);
      line([t, a], 0.6, '#d9d2c2');
      ringing(a, b, camp * 1.6, chik, 0.6, now, i + 3);
    });
    // the main string: the finger's fret, the pull, the part that rings from the bridge to the finger
    if (seen && amp > 0.01) {
      const open = host.home() * 2 ** ((inst.p.oct?.value ?? 0) - 5 / 12), n = 12 * Math.log2(seen.base / open);
      const want = n > 0.3 ? Math.min(...L.fret_x.filter((x, k) => L.frets[k] <= n + 0.3)) + 5 : L.nut.x;
      const cents = Math.max(0, 1200 * Math.log2(seen.hz / seen.base));
      const k = calm.matches ? 1 : 0.35;
      fx += (want - fx) * k; bend += (Math.min(26, cents / 100 * 6.5) - bend) * k; shown = 1;
    } else shown = Math.max(0, shown - 0.08);
    const tail = at(L.tail.x, L.gourd.y, L.tail.z), br = at(L.bridge.x, L.main.bridge, bz), nut = at(L.nut.x, L.main.nut, top);
    const y0 = L.main.bridge + (L.main.nut - L.main.bridge) * (fx - L.bridge.x) / span;
    const finger = shown > 0.01 ? at(fx, y0 + bend * shown, top) : null;
    line([tail, br], 1.2, '#d9d2c2');
    if (finger) {
      ringing(br, finger, amp * 3, fresh, 1.2, now, 0);
      line([finger, nut], 1.2, '#cfc6b4');
      // the fingertip, pressing the string behind its fret
      cx.save();
      cx.globalAlpha = Math.min(1, shown * 1.5);
      cx.shadowColor = 'rgba(30, 10, 0, .55)'; cx.shadowBlur = 5; cx.shadowOffsetY = 2;
      const [hx, hy] = [finger[0] + 6, finger[1] + 1];
      const g = cx.createRadialGradient(hx - 1.5, hy - 2, 1, hx, hy, 8);
      g.addColorStop(0, '#e2ae86'); g.addColorStop(0.7, '#b97c55'); g.addColorStop(1, '#8d5636');
      cx.fillStyle = g; cx.beginPath(); cx.ellipse(hx, hy, 7.5, 6.4, 0, 0, Math.PI * 2); cx.fill();
      cx.shadowColor = 'transparent'; cx.fillStyle = 'rgba(255, 236, 214, .55)';
      cx.beginPath(); cx.ellipse(hx + 1.5, hy - 2.4, 3, 1.9, 0, 0, Math.PI * 2); cx.fill();
      cx.restore();
    } else ringing(br, nut, amp * 3, fresh, 1.2, now, 0);
  };
  raf = nextFrame(frame);
  inst.unsubs.push(() => caf(raf));
}
