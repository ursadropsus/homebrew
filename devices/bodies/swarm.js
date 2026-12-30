// SWARM by AntiStar Techlogiq: its window is a pane with the night behind it. Every crack you hear is one you see, at its place, with whatever it started from; the number in the corner
// counts them. A click on the pane is a crack there. At the end the pane is gone at once, or falls in pieces. The worklet says what cracks (dev.log), this only draws it when it is heard.
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), WIDE = 3.2;
export default await makeBody('swarm', [24, 14], {
  extra: (L, n) => { const [b, m] = L.buttons; return `<hb-screen class="swarmpane" title="click the pane: it cracks there" style="${place(L.town)}"></hb-screen>
    <button class="cap tsahold swsmash" title="all of it breaks, now · two bars later there is a new pane" style="${place(b)};${raised(L, b.lift)}">break</button>
    <button class="cap tsamaness swagain" title="a new pane, from the next bar on" style="${place(m)};${raised(L, m.lift)}">new pane</button>${number('SWARM', n, 'left:626px;top:378px')}`; },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), pane = $('.swarmpane'), T = L.town, still = matchMedia('(prefers-reduced-motion: reduce)'), ready = () => { if (host.running && inst.dev) { if (inst.p.on.value) return true; host.say('it is off', 'the footswitch starts it', 2200); } else host.say('press space', 'to start'); return false; };
    $('.swsmash').addEventListener('click', () => { if (ready()) inst.dev.smash(); }); $('.swagain').addEventListener('click', () => { if (ready()) inst.dev.again(); });
    pane.addEventListener('pointerdown', e => { if (e.button || !ready()) return; e.preventDefault(); const r = pane.getBoundingClientRect(); inst.dev.say({ at: inst.dev.ac.currentTime, crack: 1, where: (e.clientX - r.left) / r.width * WIDE, high: (e.clientY - r.top) / r.height }); });
    const hit = new Image(); hit.src = new URL('swarm/pane.webp', import.meta.url).href;
    const sky = Array.from({ length: 70 }, (_, i) => { const r = k => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }; return [r(1) * T.w, r(2) * T.h, .4 + r(3) ** 4 * 1.1, .15 + r(4) * .5]; });
    const lines = new Map(); let glass = null, g = null, fresh = [], pieces = null, fell = 0, shown = 0, dev = null, z = 0;
    const wipe = () => { if (g) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, glass.width, glass.height); g.setTransform(z, 0, 0, z, 0, 0); } fresh = []; shown = 0; lines.clear(); };
    // a crack's line: straight, with a sharp bend now and then, starting on the crack it came from; always the same for the same crack
    const line = c => { const k = T.h, many = 3 + Math.round(c.len * 9), mum = c.from && lines.get(c.from), out = [mum ? mum[clamp(Math.round(c.u * (mum.length - 1)), 0, mum.length - 1)] : [c.x * T.w / WIDE, c.y * k]]; let a = c.dir, [x, y] = out[0], s = c.id * 9301 % 233280; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280 - .5; for (let i = 0; i < many; i++) { const kink = r(); a += Math.abs(kink) > .36 ? kink * 1.5 : r() * .16; const d = c.len * k / many * (1 + r()); x += Math.cos(a) * d; y += Math.sin(a) * d; out.push([x, y]); } lines.set(c.id, out); if (lines.size > 500) lines.delete(lines.keys().next().value); return out; };
    const stroke = (cx, l, wide, ink) => { cx.strokeStyle = ink; cx.lineWidth = wide; cx.beginPath(); l.forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y))); cx.stroke(); };
    // the pane in pieces: crooked cells of its own picture
    const shatter = now => { const nx = 13, ny = 5, at = (i, j) => { const v = Math.sin(i * 12.9 + j * 78.2) * 43758.5, w = Math.sin(i * 39.3 + j * 11.1) * 24634.6; return [(i + (i && i < nx ? (v - Math.floor(v) - .5) * .8 : 0)) * T.w / nx, (j + (j && j < ny ? (w - Math.floor(w) - .5) * .8 : 0)) * T.h / ny]; }; const c = document.createElement('canvas'); c.width = glass.width; c.height = glass.height; c.getContext('2d').drawImage(glass, 0, 0); pieces = { c, all: [] }; fell = now;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], half = (i + j) % 2; for (const t of half ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) { const p = t.map(k => q[k]), m = [0, 1].map(k => (p[0][k] + p[1][k] + p[2][k]) / 3), r = Math.sin(m[0] * 3.7 + m[1] * 1.9); pieces.all.push({ p, m, wait: .22 * Math.abs(Math.sin(m[0] * .7 + m[1])), vx: (m[0] - T.w / 2) * .12 + r * 20, spin: r * 3.4 }); } } };
    pane.paint = (cx, w, h, u, now) => {
      const s = w / T.w; if (!glass || Math.abs(z - s) > .01) { const old = glass; glass = document.createElement('canvas'); glass.width = w; glass.height = h; g = glass.getContext('2d'); if (old) g.drawImage(old, 0, 0, w, h); z = s; g.setTransform(z, 0, 0, z, 0, 0); g.lineCap = g.lineJoin = 'round'; }
      if (inst.dev !== dev) { dev = inst.dev; wipe(); }
      while (dev?.log.length && host.heardAt(dev.log[0].t) <= now + 8) { const c = dev.log.shift(); if (c.fresh) { wipe(); pieces = null; } else if (c.end) { if (c.end === 'break' && !still.matches) shatter(now); const n = shown; wipe(); shown = n; } else { shown++; if (c.mute) continue; const l = line(c); stroke(g, l, 2.4, 'rgba(120, 160, 215, .07)'); stroke(g, l, .5 + .35 * c.size, `rgba(205, 224, 245, ${(.2 + .25 * c.size).toFixed(2)})`); if (!still.matches) fresh.push({ l, now, size: c.size }); } }
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#030305'; cx.fillRect(0, 0, w, h); cx.setTransform(s, 0, 0, s, 0, 0); cx.lineCap = cx.lineJoin = 'round';
      const live = host.running && inst.on(), x = live ? dev?.seen.x ?? 0 : 0, drift = still.matches ? 0 : now / 1000 * .7; cx.fillStyle = '#cfdcf2'; for (const [a, b, r, l] of sky) { cx.globalAlpha = l; const v = (a + drift * r) % T.w; cx.fillRect(v, b, r, r); } cx.globalAlpha = 1;
      if (!dev) { if (hit.naturalWidth) { cx.globalAlpha = .55; cx.drawImage(hit, 0, 0, T.w, T.h); cx.globalAlpha = 1; } return; }
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(glass, 0, 0); cx.setTransform(s, 0, 0, s, 0, 0);
      cx.globalCompositeOperation = 'lighter'; fresh = fresh.filter(f => now - f.now < 260); for (const f of fresh) { const v = (1 - (now - f.now) / 260) ** 2, dim = 1 - .55 * x; stroke(cx, f.l, 4 * f.size, `rgba(120, 165, 230, ${(.2 * v * dim).toFixed(3)})`); stroke(cx, f.l, 1.2, `rgba(240, 247, 255, ${(.9 * v * dim).toFixed(3)})`); } cx.globalCompositeOperation = 'source-over';
      if (pieces) { const t = (now - fell) / 1000; if (t > 2.2) pieces = null; else for (const q of pieces.all) { const k = Math.max(0, t - q.wait), y = 330 * k * k; if (q.m[1] + y > T.h + 60) continue; cx.save(); cx.translate(q.m[0] + q.vx * k, q.m[1] + y); cx.rotate(q.spin * k * k); cx.beginPath(); q.p.forEach(([a, b], i) => (i ? cx.lineTo(a - q.m[0], b - q.m[1]) : cx.moveTo(a - q.m[0], b - q.m[1]))); cx.closePath(); cx.fillStyle = 'rgba(150, 180, 220, .07)'; cx.fill(); cx.strokeStyle = 'rgba(220, 234, 250, .5)'; cx.lineWidth = .8; cx.stroke(); cx.clip(); cx.drawImage(pieces.c, -q.m[0], -q.m[1], T.w, T.h); cx.restore(); } }
      if (shown) { cx.font = '11px "antistar label", monospace'; cx.textAlign = 'right'; cx.fillStyle = 'rgba(3, 3, 5, .75)'; const n = String(shown), tw = cx.measureText(n).width; cx.fillRect(T.w - tw - 16, T.h - 22, tw + 12, 17); cx.fillStyle = '#e9e6df'; cx.fillText(n, T.w - 10, T.h - 9); }
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
