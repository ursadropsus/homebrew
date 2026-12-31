// RIPPLES: a tray of water by Sundvakt. Click the water and a drop falls in; drag the stones, new ones lie in the dish, one dragged off the
// tray is gone. The orange buoy is where rings start when nobody says where a hit landed. The water is a small field of heights: every
// ring that can be heard is added to it and lit from the side. A ring reaches a stone at the moment that stone sounds.
import { makeBody } from './body.js';
import { number, place } from './names.js';
import { frames } from './grundwerk.js';
import { clamp, cutout, fromTray, pieces } from './board.js';
import { WATER, STONES } from '../ripples.js';

const SHEET = new URL('ripples/pieces.webp', import.meta.url).href, sheet = new Image();
sheet.src = SHEET;
const CELL = 3, GW = Math.ceil(WATER.w / CELL), GH = Math.ceil(WATER.h / CELL), WIDE = 13;      // px per cell of the field, px a ring is wide
// a ring seen from the side: a crest with a trough before and behind it
const CREST = Float32Array.from({ length: 129 }, (_, i) => { const d = (i / 64 - 1) * 2.2; return Math.cos(d * 2.1) * Math.exp(-d * d * 1.1); });

export default await makeBody('ripples', [20, 21], {
  extra: (L, n) => `<button class="board water" data-stones style="${place(L.board)}" aria-label="water: enter lets a drop fall at the buoy, left and right pick a stone, shift and arrows move it, delete removes it" title="click: a drop falls in · drag the stones · the orange buoy is where rings start · drag a stone off the tray to remove it"><canvas></canvas></button>
    ${fromTray(1, 'stone', L.nest, cutout(L, SHEET, L.board, L.sheet.stone[4], 44, 40))}${number('RIPPLES', n, 'left:223px;top:458px')}<span class="says" style="left:112px;top:496px"></span>`,
  mount(el, inst, host, L) {
    const { p } = inst, board = el.querySelector('.board'), canvas = board.firstChild, c = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    const { w: W, h: H } = L.board;
    let dirty = true;
    const look = () => { dirty = true; };
    const buoy = () => [p.x.base * W, p.y.base * H], drop = (x, y) => { if (!inst.on()) { host.say('press space', 'to start'); return; } inst.dev.plop(x, y); };
    const set = pieces({ el, inst, host, board, W, H, max: STONES, edge: [14, 14, 14, 14], far: (n, dx, dy) => Math.hypot(dx, dy) - WATER.stone, look, enter: () => drop(...buoy()),
      hear: n => drop(...set.spot(n)), empty: (x, y, e) => (Math.hypot(x - buoy()[0], y - buoy()[1]) < 20 ? hold(e, x, y) : drop(x, y)) });
    inst.unsubs.push(...[p.x, p.y, p.on, p.follow].map(q => q.on(look)));
    // which sound a drop has; turning one of its knobs lets a drop fall, so you hear what you do (unless drops fall already)
    const says = el.querySelector('.says'), name = () => { says.textContent = p.sound.option; };
    name(); inst.unsubs.push(p.sound.on(name), ...['sound', 'pitch', 'bend', 'length', 'bright'].map(k => p[k].on((v, q, src) => {
      const { dev } = inst; if (src === 'ui' && inst.on() && !p.drops.value && dev.ac.currentTime > (dev.fell ?? 0) + 0.22) dev.plop(...buoy());
    })));
    // the buoy floats: dragged by itself
    let held = null;
    function hold(e, x, y) { const [bx, by] = buoy(); held = { id: e.pointerId, dx: x - bx, dy: y - by, moved: false, x: e.clientX, y: e.clientY }; board.setPointerCapture(e.pointerId); }
    board.addEventListener('pointermove', e => {
      const [x, y] = set.at(e); if (!held) { board.classList.toggle('onpiece', !!set.over || Math.hypot(x - buoy()[0], y - buoy()[1]) < 20); return; }
      if (e.pointerId !== held.id || (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 4)) return;
      held.moved = true; board.classList.add('moving');
      p.x.set(clamp((x - held.dx) / W, 0.03, 0.97), 'ui'); p.y.set(clamp((y - held.dy) / H, 0.05, 0.95), 'ui');
    });
    for (const ev of ['pointerup', 'pointercancel']) board.addEventListener(ev, e => { if (held?.id !== e.pointerId) return; const { moved } = held; held = null; board.classList.remove('moving'); if (!moved && ev === 'pointerup') drop(...buoy()); look(); });

    // ---------- the picture ----------
    let seen = true, light = 0;
    inst.level = () => light;
    const eye = new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; look(); }); eye.observe(board); inst.unsubs.push(() => eye.disconnect());
    if (!sheet.complete) sheet.addEventListener('load', look, { once: true });
    const field = new Float32Array(GW * GH), pond = document.createElement('canvas'); pond.width = GW; pond.height = GH;
    const pc = pond.getContext('2d'), img = pc.createImageData(GW, GH), px = new Uint32Array(img.data.buffer);
    // how far a ring has come after s seconds: exactly at each stone when it sounds
    function radius(ring, s) {
      const speed = W / p.time.value; let s0 = 0, r0 = 0;
      for (const [, at, far] of ring.reach) { if (at > s) return r0 + (far - r0) * (s - s0) / Math.max(1e-3, at - s0); s0 = at; r0 = far; }
      return r0 + (s - s0) * speed;
    }
    function wave(x, y, r, a) {
      if (a < 0.004) return;
      const cx = x / CELL, cy = y / CELL, R = r / CELL, B = WIDE / CELL, out = R + B, inn = Math.max(0, R - B), y0 = Math.max(0, Math.ceil(cy - out)), y1 = Math.min(GH - 1, Math.floor(cy + out));
      for (let j = y0; j <= y1; j++) {
        const dy = j - cy, far = Math.sqrt(Math.max(0, out * out - dy * dy)), near = Math.abs(dy) < inn ? Math.sqrt(inn * inn - dy * dy) : 0, row = j * GW;
        const span = (from, to) => { for (let i = Math.max(0, Math.ceil(from)), e = Math.min(GW - 1, Math.floor(to)); i <= e; i++) { const dx = i - cx, k = (Math.sqrt(dx * dx + dy * dy) - R) / B; if (k > -1 && k < 1) field[row + i] += a * CREST[(k + 1) * 64 | 0]; } };
        if (near) { span(cx - far, cx - near); span(cx + near + 1e-4, cx + far); } else span(cx - far, cx + far);
      }
    }
    const shade = (x, y, r, a) => { c.fillStyle = `rgba(2,16,22,${a})`; c.beginPath(); c.ellipse(x + 5, y + 7, r, r * 0.92, 0, 0, 7); c.fill(); };
    const stamp = (kind, i, x, y, s = 1) => { const [sx, sy] = L.sheet[kind][i], w = 44; c.drawImage(sheet, (sx - L.board.x - w / 2) * 2, (sy - L.board.y - w / 2) * 2, w * 2, w * 2, x - w / 2 * s, y - w / 2 * s, w * s, w * s); };
    const SOFT = 46;                                          // px over which a ring starts out
    frames(inst, dt => {
      const dev = inst.on() ? inst.dev : null, now = dev ? dev.ac.currentTime : 0, rings = dev?.rings ?? [];
      light = Math.max(0, light - dt * 2.4);
      const life = r => Math.max(1.2, (r.sounds.at(-1)?.[1] ?? 0) + p.time.value * 0.8);
      while (rings.length && now - rings[0].t > life(rings[0])) rings.shift();
      const lit = new Float32Array(STONES);
      for (const r of rings) for (const [i, at, loud] of r.sounds) { const s = now - r.t - at; if (s >= 0 && s < 1) { const v = loud * Math.exp(-s * 5); lit[i] = Math.max(lit[i], v); if (s < 0.05) light = Math.max(light, v * p.mix.value * 1.4); } }
      if (!seen || !(dirty || rings.length)) return;
      dirty = rings.length > 0;
      const ratio = Math.min(3, Math.max(1, devicePixelRatio || 1));
      if (canvas.width !== Math.round(W * ratio)) { canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); }
      field.fill(0);
      const spots = Array.from({ length: STONES }, (_, i) => [p[`x${i + 1}`].value * W, p[`y${i + 1}`].value * H]), speed = W / p.time.value, gentle = calm.matches ? 0.5 : 1;
      for (const r of rings) {
        const s = now - r.t; if (s < 0) continue;
        const R = radius(r, s), out = 1 / (1 + R / 190) * clamp(2.2 - R / 330), end = clamp((life(r) - s) / 0.5);
        wave(r.x, r.y, R, r.level * gentle * out * end * Math.min(1, 0.35 + R / SOFT));
        if (R < 26) wave(r.x, r.y, 0, -r.level * gentle * (1 - R / 26) * 0.9);                 // the dent where it fell in
        // what each stone sends on
        for (const [i, at, loud] of r.sounds) { const q = s - at; if (q > 0) { const Q = q * speed + WATER.stone * 0.6; wave(...spots[i], Q, loud * gentle * end * (0.12 + 0.5 * p.back.value) * Math.exp(-q / p.time.value * 2.2) / (1 + Q / 120)); } }
      }
      // light falls in from the top left: slopes towards it shine, slopes away are dark. Deeper in the middle
      for (let j = 0, k = 0; j < GH; j++) for (let i = 0; i < GW; i++, k++) {
        const h = field[k], sx = (i ? h - field[k - 1] : 0), sy = (j ? h - field[k - GW] : 0), v = (sx + sy) * -2.3, u = i / GW - 0.5, w = j / GH - 0.5, deep = 1 - 0.55 * (u * u + w * w) * 2;
        let a = v * 0.9 + h * 0.16, g = v > 0.3 ? (v - 0.3) * 1.3 : 0; if (g > 1) g = 1;
        const R = 12 + 16 * (1 - deep) + a * 70 + g * 200, G = 62 + 34 * (0.5 - w) + a * 120 + g * 130, B = 78 + 34 * (0.5 - w) + a * 122 + g * 100;
        px[k] = 0xff000000 | (B < 0 ? 0 : B > 255 ? 255 : B) << 16 | (G < 0 ? 0 : G > 255 ? 255 : G) << 8 | (R < 0 ? 0 : R > 255 ? 255 : R);
      }
      pc.putImageData(img, 0, 0);
      c.setTransform(ratio, 0, 0, ratio, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(pond, 0, 0, GW * CELL, GH * CELL);
      if (!sheet.complete) { dirty = true; return; }
      for (const n of set.all()) {
        const [x, y] = spots[n - 1], s = lit[n - 1];
        if (s > 0.03) { const g = c.createRadialGradient(x, y, 4, x, y, 24 + 34 * s); g.addColorStop(0, `rgba(255,196,120,${0.85 * s})`); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(x - 60, y - 60, 120, 120); }
        shade(x, y, 15, 0.45);
        if (set.drag?.n === n && set.drag.out) c.globalAlpha = 0.3;
        stamp('stone', n - 1, x, y);
        if (s > 0.03) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = s * 0.7; stamp('stone', n - 1, x, y); c.globalCompositeOperation = 'source-over'; }
        c.globalAlpha = 1;
        if (set.marked(n)) { c.strokeStyle = '#f2eee0'; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.arc(x, y, 22, 0, 7); c.stroke(); c.setLineDash([]); }
      }
      // the buoy rides on the water
      const bx = p.x.value * W, by = p.y.value * H, at = clamp(Math.round(by / CELL), 1, GH - 2) * GW + clamp(Math.round(bx / CELL), 1, GW - 2), up = clamp(field[at], -1, 1);
      shade(bx + up * 2, by + up * 3, 13, 0.4); c.globalAlpha = p.on.value ? 1 : 0.5; stamp('buoy', 0, bx, by - up * 3, 1 + up * 0.08); c.globalAlpha = 1;
    });
  },
});
