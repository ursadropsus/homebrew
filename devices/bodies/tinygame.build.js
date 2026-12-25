// TINY GAME puts itself together: the five TINY boxes throw out its pieces, they fly over and slam into place on the beat, screws spin in, and the cartridge starts the screen.
// When the row breaks, the pieces go home again. Only pictures and sound: the module itself is on the rack all the while (hidden), so nothing waits for this.
// The pieces are one sheet, tinygame/pieces.webp + pieces.json (make.py -- tinygame --only pieces). Time is counted in units: 28 from the first spark to the cartridge, 4 to a beat;
// a unit is a 16th of the rack, or half or two of them, so it takes 3 to 5 seconds at any tempo. All movement is worked out from the time alone; only the sand has a life of its own.
import { COLORS } from '../tinygame.js';

const SAND = [['#a06bff', '#c49dff'], ['#2fc4ee', '#86e2fb'], ['#7fd63a', '#b2ef7c'], ['#ff3d62', '#ff8399'], ['#ffb224', '#ffd47e']], END = 28, OPEN = 0.42, FADE = 0.2, HOME = 1.05;
const DRUMS = 0, TUNE = 1, BASS = 2, FX = 3, NOISE = 4, ids = ['drums', 'tune', 'bass', 'fx', 'noise'], paints = ['purple', 'teal', 'green', 'red', 'orange'];
// in the order they lie on each other. land: when (units), fly: how long it is on its way, of: the box it comes from, how: slam, screw, pop, wipe; big: how hard it lands (0..1); deep: slides in behind what lies above it
const PIECES = [
  { id: 'tray', of: DRUMS, land: 4, fly: 3, big: 1 }, { id: 'shoulder_l', of: NOISE, land: 10, fly: 3, big: 0.35, deep: true }, { id: 'shoulder_r', of: NOISE, land: 11, fly: 3, big: 0.35, deep: true }, { id: 'cart', of: BASS, land: END, fly: 5, big: 1.4, deep: true },
  { id: 'shell', of: TUNE, land: 8, fly: 3, big: 1 }, ...[['drums', DRUMS], ['tune', TUNE], ['fx', FX], ['noise', NOISE]].map(([id, of], k) => ({ id: 'grip_' + id, of, land: 14 + k, fly: 3, big: 0.7 })),
  { id: 'bezel', of: FX, land: 12, fly: 3.4, big: 1 }, { id: 'window', of: BASS, land: 6, fly: 3, big: 0.4 }, { id: 'strip', of: BASS, land: 18, fly: 2.6, big: 0.35 }, ...ids.map((id, k) => ({ id: 'gem_' + id, of: k, land: 19 + k / 2, fly: 2, big: 0.12 })),
  { id: 'stripes', of: NOISE, land: 24, fly: 2.4, big: 0, how: 'wipe' }, ...paints.map((c, k) => ({ id: 'mark_' + c, of: k, land: 22 + k * 0.4, fly: 1, big: 0.08, how: 'pop' })),
  ...[0, 1, 2, 3, 5, 6, 7, 8].map((c, k) => ({ id: 'title' + c, of: c % 5, land: 21.6 + k * 0.35, fly: 1.2, big: 0.08, how: 'pop' })), ...['drums', 'fx', 'tune', 'noise'].map((id, k) => ({ id: 'bolt_' + id, of: [DRUMS, FX, TUNE, NOISE][k], land: 25 + k * 0.5, fly: 3, big: 0.15, how: 'screw' })),
].map((q, z) => ({ how: 'slam', ...q, z, turn: (z % 2 ? 1 : -1) * (q.big >= 1 ? 0.5 : 2.4 + (z % 3)), side: (z % 2 ? 1 : -1) * (60 + (z * 37) % 90) }));
const clamp = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k, luck = Math.random;

export function createBuild({ studio, caseEl, els, G, clicks }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let sheet = null, loading = null, show = null;
  // the pictures; asked for when a third box joins, so they are there when the fifth does
  const ready = () => (loading ??= (async () => {
    const at = f => new URL('./tinygame/' + f, import.meta.url), text = await (await fetch(at('pieces.json'))).text(), rects = JSON.parse(text), img = new Image();
    img.src = at('pieces.webp') + '?' + [...text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36); await img.decode();
    const parts = {}, bitmap = await createImageBitmap(img), warm = document.createElement('canvas').getContext('2d'); warm.canvas.width = warm.canvas.height = 64; warm.drawImage(bitmap, 0, 0, 64, 64); warm.getImageData(0, 0, 1, 1);      // unpacked now, not in the first frame of the show
    for (const q of [...PIECES, { id: 'cart_ride' }]) {      // each with a small dark copy of itself: drawn large again it is a soft shadow
      const { at: [x0, y0, x1, y1], sheet: s } = rects[q.id], c = document.createElement('canvas'), k = 1 / 10, pad = 3; c.width = Math.ceil((x1 - x0) * k) + pad * 2; c.height = Math.ceil((y1 - y0) * k) + pad * 2;
      const cx = c.getContext('2d'); cx.drawImage(bitmap, ...s, pad, pad, (x1 - x0) * k, (y1 - y0) * k); cx.globalCompositeOperation = 'source-in'; cx.fillStyle = '#000'; cx.fillRect(0, 0, c.width, c.height);
      parts[q.id] = { s, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0, dark: c, dw: c.width / k, dh: c.height / k };
    }
    return (sheet = { img: bitmap, parts });
  })().catch(() => { loading = null; return null; }));
  const boxes = () => COLORS.map(type => { const i = [...studio.inst.values()].find(i => i.type === type && i.x != null), el = i && els.get(i.id); return el ? { i, el, x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + 90 } : null; });
  // a box gives a kick when something leaves it, and hops when something heavy lands beside it
  const hops = new WeakMap(), kick = (b, y, ms = 220) => { if (!b) return; hops.get(b.el)?.cancel(); hops.set(b.el, b.el.animate([{ transform: 'none' }, { transform: `translateY(${y}px) scale(${1 + y * 0.002}, ${1 - y * 0.004})`, offset: 0.25 }, { transform: `translateY(${-y * 0.35}px)`, offset: 0.6 }, { transform: 'none' }], { duration: ms, composite: 'add', easing: 'ease-out' })); };

  function stage(gx, gy) {
    const all = boxes().filter(Boolean), M = 130, x0 = Math.max(-60, Math.min(gx, ...all.map(b => b.el.offsetLeft)) - M), y0 = Math.max(-40, Math.min(gy, ...all.map(b => b.el.offsetTop)) - M);
    const x1 = Math.min(caseEl.offsetWidth + 60, Math.max(gx + 714, ...all.map(b => b.el.offsetLeft + b.el.offsetWidth)) + M), y1 = Math.min(caseEl.offsetHeight, Math.max(gy + 414, ...all.map(b => b.el.offsetTop + b.el.offsetHeight)) + M);
    const cv = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1); cv.className = 'gamebuild'; cv.setAttribute('aria-hidden', 'true'); cv.width = Math.round((x1 - x0) * k); cv.height = Math.round((y1 - y0) * k);
    Object.assign(cv.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' }); caseEl.append(cv);
    return { cv, cx: cv.getContext('2d'), k, x0, y0, w: x1 - x0, h: y1 - y0 };
  }
  // ---------- sand ----------
  function sand(floor) {
    const list = [], put = (x, y, vx, vy, c, t, size = 4) => { if (list.length < 1100) list.push({ x, y, vx, vy, c, t, size }); };
    return {
      put, get n() { return list.length; },
      burst(x, y, w, h, colors, n, v) { for (let i = 0; i < n; i++) { const a = luck() * Math.PI * 2, s = v * (0.25 + luck()), e = luck() * 2 * (w + h), px = e < 2 * w ? e % w : e % 2 < 1 ? 0 : w, py = e < 2 * w ? (e < w ? 0 : h) : luck() * h; put(x + px, y + py, Math.cos(a) * s, Math.sin(a) * s - v * 0.35, colors[i % colors.length][i & 1], 0.4 + luck() * 0.6, [4, 3, 6, 4, 3][i % 5]); } },
      step(dt) { let n = 0; for (const p of list) { p.t -= dt; if (p.t <= 0) continue; p.vy += 900 * dt; p.vx *= 1 - 1.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > floor && p.vy > 0) { p.y = floor; p.vy *= -0.35; p.vx *= 0.6; } list[n++] = p; } list.length = n; },
      draw(cx) { for (const p of list) { cx.globalAlpha = Math.min(1, p.t * 5); cx.fillStyle = p.c; cx.fillRect(Math.round(p.x / 3) * 3, Math.round(p.y / 3) * 3, p.size, p.size); } cx.globalAlpha = 1; },
    };
  }
  // where a piece is when it is `p` of the way (0 = in its box, 1 = in place): { x, y, s, r, up }
  function path(q, a, from, p) {
    const e = ease(p / 0.74), down = clamp((p - 0.74) / 0.26) ** 3, big = q.big >= 1, over = big ? 0.1 : 0.32, hx = a.x, hy = a.y - (big ? 16 : 34), i = 1 - e, mx = (from.x + hx) / 2 + q.side, my = Math.min(from.y, hy) - 70 - Math.abs(q.side) * 0.5;
    const screw = q.how === 'screw', r = screw ? -(1 - clamp((p - 0.4) / 0.6)) * 22 : q.turn * (1 - ease(p / 0.8));
    return { x: i * i * from.x + 2 * i * e * mx + e * e * hx, y: i * i * from.y + 2 * i * e * my + e * e * hy + (a.y - hy) * (screw ? clamp((p - 0.6) / 0.4) : down), s: mix(big ? 0.1 : 0.35, 1 + over, e) - over * (screw ? clamp((p - 0.6) / 0.4) : down), r, up: e * (1 - down) };
  }
  function piece(cx, a, x, y, sx, sy, r, up, glow = 0) {
    if (up > 0.02) { cx.save(); cx.globalAlpha = 0.34 * Math.min(1, up * 2); cx.translate(x + 26 * up, y + 40 * up); cx.rotate(r); cx.scale(sx, sy); cx.drawImage(a.dark, -a.dw / 2, -a.dh / 2, a.dw, a.dh); cx.restore(); }
    cx.save(); cx.translate(x, y); if (r) cx.rotate(r); cx.scale(sx, sy); cx.drawImage(sheet.img, ...a.s, -a.w / 2, -a.h / 2, a.w, a.h);
    if (glow > 0.02) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = glow; cx.drawImage(sheet.img, ...a.s, -a.w / 2, -a.h / 2, a.w, a.h); } cx.restore();
  }
  const stop = () => { const s = show; show = null; if (!s) return; cancelAnimationFrame(s.raf); clearTimeout(s.late); s.cv.remove(); s.el?.classList.remove('building', 'shown'); s.off?.(); };
  // run paint(seconds since start) until it says it's over; `late` ends it even in a tab nobody looks at
  function run(s, start, long, paint, over) {
    const end = () => { if (show !== s) return; stop(); over?.(); }, frame = ms => { if (show !== s) return; s.raf = requestAnimationFrame(frame); if (paint((ms - start) / 1000)) end(); };
    show = s; s.end = end; s.paint = paint; s.raf = requestAnimationFrame(frame); s.late = setTimeout(end, start - performance.now() + long * 1000 + 1200);
  }

  // ---------- together ----------
  // → false when it can't be shown (then the module is simply there)
  async function come(inst, done) {
    stop(); const el = els.get(inst.id); if (calm.matches || !el) return false; el.classList.add('building');
    const got = await Promise.race([ready(), new Promise(r => setTimeout(r, 2500))]); if (!got || studio.inst.get(inst.id) !== inst || !el.isConnected) { el.classList.remove('building'); return false; }
    const ox = el.offsetLeft + 4, oy = el.offsetTop + 11, st = stage(ox - 4, oy - 11), { cx } = st, from = boxes(), grains = sand(oy + 396), { parts } = sheet, on = studio.running && !!studio.ac, ac = studio.ac;
    // the clock: on the rack's next beat if it runs, else at once
    let unit = 15 / studio.tempo.value, step = 1; while (unit > 0.19) { unit /= 2; step /= 2; } while (unit < 0.095) { unit *= 2; step *= 2; }
    const now = performance.now(), pos = on ? studio.position(ac.currentTime) : 0, s0 = Math.ceil((pos + 0.3 / (15 / studio.tempo.value)) / 4) * 4, t0 = on ? ac.currentTime + (s0 - pos) * 15 / studio.tempo.value : 0, start = on ? studio.heardAt(t0) : now + 120;
    const box = c => { const d = from[c]?.i.dev; return on && studio.running && d && from[c].i.p.on.value ? d : null; }, beat = k => (((s0 + Math.floor(k * step)) % 16) + 16) % 16, screenX = x => { const r = caseEl.getBoundingClientRect(); return r.x + x * r.width / caseEl.offsetWidth; };
    const drum = (k, u, loud) => box(DRUMS)?.hit(k, t0 + u * unit, loud), tone = (d, u, loud = 0.5, len = 0.8) => { const b = box(TUNE); if (b) { const r = b.root((b.now ?? 0) + 1, beat(u) >> 3); b.note((r % 7) + d, t0 + u * unit, len * unit, loud, beat(u)); } }, blip = (k, u, loud) => box(NOISE)?.hit(k, t0 + u * unit, loud);
    // every landing is heard: as the hardware knocking (always), and by the boxes themselves while the rack plays
    const heard = q => { const u = q.land, n = +(q.id.split('_')[0] === 'gem') && ids.indexOf(q.id.slice(4));
      if (q.id === 'tray') { drum(0, u, 1); tone(0, u, 0.5, 3); } else if (q.id === 'shell' || q.id === 'bezel') { drum(0, u, 0.9); drum(1, u, 0.6); tone(q.id === 'shell' ? 2 : 4, u, 0.5, 3); } else if (q.id === 'window' || q.id === 'strip') { drum(2, u, 0.8); tone(q.id === 'window' ? 4 : 7, u, 0.4); }
      else if (q.deep && q.big < 1) drum(2, u, 0.7); else if (q.id.startsWith('grip')) { drum(q.land % 2 ? 1 : 0, u, 0.85); tone([0, 2, 4, 7][q.land - 14], u, 0.55, 1.4); } else if (q.id.startsWith('gem')) tone([7, 9, 11, 14, 16][n], u, 0.5, 0.5); else if (q.how === 'screw') drum(3, u, 0.7);
      else if (q.id === 'cart') { drum(0, u, 1); drum(1, u, 0.9); blip(5, u, 0.6); for (const d of [0, 4, 7, 9]) tone(d, u, 0.5, 6); } };
    const knock = q => { const x = screenX(ox + parts[q.id].x), c = clicks(); if (!c) return; if (q.id === 'cart') { c.play('stamp', x, 0.8); c.play('plug', x, 0.8); } else if (q.big >= 1) c.play('stamp', x, 0.95 + q.land * 0.02); else if (q.big > 0.5) c.play('stomp', x, 0.9 + (q.land - 14) * 0.12); else if (q.big > 0.3) c.play('plug', x, 1.1); else if (q.id.startsWith('gem')) c.play('coin', x, [1, 1.122, 1.26, 1.498, 1.682][ids.indexOf(q.id.slice(4))]); else if (q.how === 'screw') c.play('lever', x, 1.3); else if (q.how === 'pop') c.play('notch', x, 1 + (q.land - 21) * 0.15); };
    const plan = PIECES.map(q => ({ ...q, a: parts[q.id === 'cart' && inst.opts.game ? 'cart_ride' : q.id], fired: 0, last: null })), hits = [], order = [...from.keys()].filter(c => from[c]).sort((a, b) => from[a].y - from[b].y || from[a].x - from[b].x);
    let before = null, jolt = 0, jx = 0, opened = false, screwed = 0; const home = { x: ox + 347, y: oy + 197 };
    const s = { cv: st.cv, el, plan }, skip = e => { if (e.button) return; const r = caseEl.getBoundingClientRect(), z = r.width / caseEl.offsetWidth, x = (e.clientX - r.x) / z, y = (e.clientY - r.y) / z; if (x > ox && x < ox + 694 && y > oy && y < oy + 394) { e.preventDefault(); e.stopPropagation(); s.end(); } };      // a click on it: enough, let me play
    caseEl.addEventListener('pointerdown', skip, true); s.off = () => caseEl.removeEventListener('pointerdown', skip, true);
    function land(q) {
      const { a } = q, x = ox + a.x - a.w / 2, y = oy + a.y - a.h / 2; knock(q); jolt = Math.max(jolt, q.big); jx = q.id.endsWith('fx') || q.id.endsWith('noise') || q.id.endsWith('_r') ? 1 : -1;
      const n = q.how === 'pop' ? 5 : Math.round(10 + q.big * 50); if (q.how !== 'wipe') grains.burst(x, y, a.w, a.h, q.how === 'screw' ? [['#fff2c0', '#ffd46b']] : [SAND[q.of]], n, 80 + q.big * 210);
      if (q.big >= 0.7) { hits.push({ x: ox + a.x, y: oy + a.y, w: a.w, h: a.h, c: SAND[q.of][1], t: q.land, big: q.big }); for (const b of from) kick(b, 3 * q.big, 200); }
      if (q.id === 'cart') { grains.burst(ox + 40, oy + 2, 610, 4, SAND, 420, 560); hits.push({ x: home.x, y: home.y, w: 694, h: 394, c: '#fff3c4', t: END, big: 2.2 }, { x: home.x, y: home.y, w: 694, h: 394, c: SAND[TUNE][0], t: END + 0.6, big: 1.6 }); for (const b of from) kick(b, 9, 420); }
    }
    function paint(t) {
      const u = t / unit, dt = before == null ? 0 : Math.max(0, Math.min(0.05, t - before)); before = t; grains.step(dt); jolt *= Math.exp(-dt * 13);
      cx.setTransform(st.k, 0, 0, st.k, -st.x0 * st.k, -st.y0 * st.k); cx.clearRect(st.x0, st.y0, st.w, st.h); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'medium';
      // sounds go out a little ahead, with their exact time; too late for the beat (the page was busy): better none
      for (const q of plan) { if (!q.sent && (q.land - u) * unit < 0.2) { q.sent = true; if ((q.land - u) * unit > 0.005) heard(q); } }
      // 1: the row charges. A spark runs from box to box and collects a colour from each, then jumps over
      if (u > -1 && u < 5) {
        const way = [...order.map(c => from[c]), home], at = clamp((u + 0.4) / 4) * (way.length - 1), k = Math.min(way.length - 2, Math.floor(at)), f = ease(at - k), a = way[k], b = way[k + 1], x = mix(a.x, b.x, f), y = mix(a.y, b.y, f) - Math.sin(f * Math.PI) * 34;
        if (u < 3.7) { for (let i = 0; i < Math.round(dt * 420); i++) { const c = order[Math.floor(luck() * (k + 1))], w = luck() * 6.28; grains.put(x + Math.cos(w) * 9, y + Math.sin(w) * 9, Math.cos(w) * 40, Math.sin(w) * 40 - 60, SAND[c][i & 1], 0.3 + luck() * 0.35); } cx.fillStyle = '#fff6d8'; cx.fillRect(Math.round(x / 3) * 3 - 6, Math.round(y / 3) * 3 - 6, 12, 12); }
        if (k !== s.at && u > -0.4) { s.at = k; if (k < order.length) { kick(from[order[k]], -7, 260); clicks()?.play('notch', screenX(a.x), 0.8 + k * 0.2); if (on) tone([0, 2, 4, 7, 9][k], u + 0.6, 0.3, 0.4); } }
      }
      // 2: its outline appears where it will stand, drawn piece by piece; each line goes when the real thing lands
      const line = (x, y, w, h, r, a, n) => { const len = 2 * (w + h), k = clamp((u - 0.6 - n * 0.35) / 2.6), gone = 1 - clamp((u - a) / 0.5); if (k <= 0 || gone <= 0) return; cx.globalAlpha = 0.75 * gone; cx.setLineDash([len * k, len]); cx.beginPath(); cx.roundRect(ox + x, oy + y, w, h, r); cx.stroke(); };
      if (u > 0.5 && u < 20) {
        const g = clamp((u - 0.6) / 2) * (1 - clamp((u - 4) / 0.4)); if (g > 0) { cx.globalAlpha = g * 0.5; cx.fillStyle = 'rgba(12, 26, 66, .8)'; cx.beginPath(); cx.roundRect(ox, oy, 694, 394, 34); cx.fill(); cx.globalAlpha = g * 0.22; cx.fillStyle = '#7ad3ff'; for (let x = 24; x < 690; x += 24) cx.fillRect(ox + x, oy + 6, 1, 382); for (let y = 24; y < 390; y += 24) cx.fillRect(ox + 6, oy + y, 682, 1); }
        cx.strokeStyle = '#8fe0ff'; cx.lineWidth = 1.6; line(2, 2, 690, 390, 34, 4, 0); line(67, 34, 560, 324, 10, 12, 1); for (const [k, x, y] of [[14, 0, 0], [15, 0, 252], [16, 636, 0], [17, 636, 252]]) line(x, y, 58, 142, 16, k, 2 + (k - 14) * 0.4); line(8, 150, 43, 94, 6, 6, 3); line(649, 148, 32, 98, 16, 18, 3.4); cx.setLineDash([]); cx.globalAlpha = 1;
      }
      // 3: the pieces. What is in place shakes and is squeezed as one when something lands on it
      const after = (u - END) * unit, wob = after > 0 ? Math.exp(-after * 9) * Math.cos(after * 34) * 0.05 : 0, sway = jolt * Math.sin(t * 95) * 3.2 * jx, fall = jolt * 3.4, flying = [];
      const settled = q => { const s = Math.max(0, (u - q.land) * unit), w = Math.exp(-s * 12) * Math.cos(s * 42) * (q.big >= 1 ? 0.022 : 0.13); return { x: ox + q.a.x, y: oy + q.a.y, sx: 1 + w, sy: 1 - w, glow: Math.exp(-s * 8) * (q.big >= 1 ? 0.08 : 0.3) }; };
      cx.save(); cx.translate(ox + 347 + sway, oy + 394 + fall); cx.scale(1 + wob, 1 - wob * 1.3); cx.translate(-ox - 347, -oy - 394);
      for (const q of plan) {
        if (u >= q.land && !q.fired) { q.fired = 1; land(q); }
        if (q.how === 'wipe') { const k = clamp((u - q.land + q.fly) / q.fly); if (k <= 0) continue; const x = ox + q.a.x - q.a.w / 2; cx.save(); cx.beginPath(); cx.rect(x, oy, q.a.w * k, 40); cx.clip(); piece(cx, q.a, ox + q.a.x, oy + q.a.y, 1, 1, 0, 0); cx.restore(); if (k < 1) for (let i = 0; i < Math.round(dt * 260); i++) grains.put(x + q.a.w * k, oy + 8 + luck() * 16, 60 + luck() * 120, -40 - luck() * 90, SAND[i % 5][1], 0.3 + luck() * 0.3); continue; }
        if (u >= q.land) { const p = settled(q); piece(cx, q.a, p.x, p.y, p.sx, p.sy, 0, 0, p.glow); continue; }
        const p = (u - q.land + q.fly) / q.fly; if (p <= 0) continue; if (!q.left && q.how !== 'pop') { q.left = true; kick(from[q.of], 6 + q.big * 3); }
        if (q.how === 'pop') { const k = clamp(p), y = -46 * (1 - k * k); piece(cx, q.a, ox + q.a.x, oy + q.a.y + y, mix(1.9, 1, k), mix(1.9, 1, k), (1 - k) * q.turn * 0.3, 1 - k); continue; }
        if (q.deep) { const k = clamp(p), d = q.id === 'cart' ? clamp((p - 0.8) / 0.2) ** 3 : clamp((p - 0.74) / 0.26) ** 3, f = from[q.of] ?? home, e = ease(p / 0.6), up = q.id === 'cart' ? 74 : 40; piece(cx, q.a, mix(f.x, ox + q.a.x, e), mix(f.y, oy + q.a.y - up, e) - Math.sin(e * Math.PI) * 60 + up * d - (e === 1 && !d ? Math.sin(k * 30) * 3 : 0), mix(0.3, 1.12, e) - 0.12 * d, mix(0.3, 1.12, e) - 0.12 * d, (1 - e) * q.turn, (1 - d) * e); continue; }
        flying.push([q, p]);
      }
      cx.restore();
      for (const [q, p] of flying) {
        const w = path(q, { x: ox + q.a.x, y: oy + q.a.y }, from[q.of] ?? home, p), squeeze = p > 0.74 ? 0 : 0.1 * Math.sin(p * 4); piece(cx, q.a, w.x, w.y, w.s * (1 - squeeze), w.s * (1 + squeeze), w.r, w.up);
        // a trail of the box's own sand; screws throw sparks while they turn
        if (p < 0.8) for (let i = 0; i < Math.round(dt * (130 + q.big * 260)); i++) grains.put(w.x + (luck() - 0.5) * q.a.w * w.s * 0.6, w.y + (luck() - 0.5) * q.a.h * w.s * 0.6, (luck() - 0.5) * 60, luck() * 60 - 50, SAND[q.of][i & 1], 0.25 + luck() * 0.4);
        if (q.how === 'screw' && p > 0.6) { for (let i = 0; i < Math.round(dt * 160); i++) { const a = luck() * 6.28; grains.put(w.x, w.y, Math.cos(a) * 190, Math.sin(a) * 190, i & 1 ? '#ffd46b' : '#fff6d8', 0.2 + luck() * 0.15, 2); } if (t - screwed > 0.045) { screwed = t; clicks()?.play('notch', screenX(w.x), 1.2 + p); } }
      }
      // 4: rings run outwards from every heavy landing
      for (const h of hits) { const k = clamp((u - h.t) * unit / 0.42); if (k >= 1 || k <= 0) continue; const o = (1 - (1 - k) ** 3) * 46 * h.big; cx.globalAlpha = (1 - k) * 0.7; cx.strokeStyle = h.c; cx.lineWidth = 5 * (1 - k) + 0.5; cx.beginPath(); cx.roundRect(h.x - h.w / 2 - o, h.y - h.h / 2 - o, h.w + o * 2, h.h + o * 2, 20 + o); cx.stroke(); } cx.globalAlpha = 1;
      grains.draw(cx);
      // 5: the real module comes up underneath, the same to the dot, and its screen starts
      if (after > OPEN && !opened) { opened = true; el.classList.add('shown'); inst.boot?.(); }
      return after > OPEN + FADE && grains.n === 0 || after > OPEN + FADE + 0.9;
    }
    run(s, start, END * unit + OPEN + FADE + 0.9, paint, () => { if (!opened) inst.boot?.(); done?.(); });
    return true;
  }

  // ---------- and home again ----------
  // x, y: where the module stood, in px. Halfway through coming together only what had landed goes back. A piece whose box is gone falls
  async function go(x, y) {
    const half = show?.plan?.filter(q => q.fired).map(q => q.id); stop(); if (calm.matches || !sheet) return; const ox = x + 4, oy = y + 11, st = stage(x, y), { cx } = st, from = boxes(), grains = sand(oy + 420), { parts } = sheet; let before = 0;
    const list = PIECES.filter(q => !half || half.includes(q.id)).reverse().map((q, k) => ({ ...q, a: parts[q.id], wait: 0.1 + k * 0.011, long: 0.5 + (k % 5) * 0.04, z: q.z }));
    clicks()?.play('unplug'); clicks()?.play('stomp', undefined, 0.8);
    run({ cv: st.cv }, performance.now(), HOME, t => {
      const dt = Math.max(0, Math.min(0.05, t - before)); before = t; grains.step(dt); cx.setTransform(st.k, 0, 0, st.k, -st.x0 * st.k, -st.y0 * st.k); cx.clearRect(st.x0, st.y0, st.w, st.h);
      const shake = t < 0.12 ? Math.sin(t * 160) * 3 : 0;
      for (const q of [...list].sort((a, b) => a.z - b.z)) {
        const k = (t - q.wait) / q.long, { a } = q; if (k <= 0) { piece(cx, a, ox + a.x + shake, oy + a.y, 1, 1, 0, 0); continue; } if (!q.fired) { q.fired = 1; if (q.big > 0.3 || q.z % 4 === 0) { grains.burst(ox + a.x - a.w / 2, oy + a.y - a.h / 2, a.w, a.h, [SAND[q.of]], 6 + q.big * 14, 160); clicks()?.play('notch', undefined, 0.7 + (q.z % 7) * 0.12); } }
        const b = from[q.of]; if (!b) { const s = t - q.wait; if (s < 0.9) { cx.globalAlpha = 1 - clamp((s - 0.4) / 0.5); piece(cx, a, ox + a.x + q.side * 2 * s, oy + a.y - 260 * s + 1100 * s * s, 1, 1, q.turn * s, 0.3); cx.globalAlpha = 1; } continue; }
        if (k >= 1) { if (!q.in) { q.in = true; if (q.big > 0.3) { kick(b, 6); grains.burst(b.x - 20, b.y - 20, 40, 40, [SAND[q.of]], 8, 130); } } continue; }
        const w = path({ ...q, how: 'slam' }, { x: ox + a.x, y: oy + a.y }, b, 1 - k ** 1.35 * 0.999); piece(cx, a, w.x, w.y, w.s, w.s, w.r, w.up);
        if (luck() < dt * 40) grains.put(w.x, w.y, (luck() - 0.5) * 80, -40, SAND[q.of][1], 0.35);
      }
      grains.draw(cx); return t > HOME && grains.n === 0 || t > HOME + 0.7;
    });
  }
  return { ready, come, go, stop, get show() { return show; } };
}
