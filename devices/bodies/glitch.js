// GLITCHER by Pokko: a pixel cat lives on its screen and does what the glitches do: it sings the PIXELS, slips with the SCRATCH and hops with the CRUMBS. The heart is held: all of it at once.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { pixelText } from '../../kit/pixel.js';
import { NAMES } from '../glitcher.js';

const CAT = ['.##........##...', '.###......###...', '.############...', '.############...', '##############..', '##############..', '##############..', '##############..', '.############...', '..##########..##', '.############.##', '.#############..', '.############...', '.##..##..##.....'];
const RGB = ['#ff8fc4', '#6ff0c4', '#ffd95c', '#6cc4ff'], [PINK, MINT, SUN, SKY] = RGB, BACK = '#1c0d24', FLOOR = '#3a1c46', DARK = '#2a1030';
const NOTE = ['.##', '.#.', '##.', '##.'], HEART = ['##.##', '#####', '.###.', '..#..'], dice = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const art = (cx, rows, x, y, z, color) => { cx.fillStyle = color; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') cx.fillRect(Math.round(x + i * z), Math.round(y + j * z), z, z); }); };
export default await makeBody('glitch', [20, 11], {
  extra: (L, n) => {
    const [x0, y0, x1, y1] = L.extras[0].rect, H = L.heart, w = H.cell * 9, h = H.cell * 8, b = L.buttons[0];
    return `<hb-screen class="petscreen" px="2" style="${place(L.screen)}"></hb-screen>
    <span class="heartcap" style="left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px"></span>
    <button class="heartkey" aria-label="hold: everything glitches" title="hold it: all three layers at once, as often as they can, and the whole place glitches along" style="${place({ x: H.x - w / 2, y: H.y - h / 2, w, h })};${raised(L, H.h)}"></button>
    <button class="pill" data-do="shuffle" title="another pattern: the glitches fall in other places" style="${place(b)};${raised(L, 7)}">${b.label}</button>
    ${around(L, 'loop', ['1 bar', '2 bars', '4 bars', 'never'], 26)}${number('GLITCHER', n, 'left:239px;top:285px')}`;
  },
  mount(el, inst, host) {
    const $ = s => el.querySelector(s), { p } = inst, cap = $('.heartcap'), key = $('.heartkey'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    cap.style.backgroundImage = `url(${new URL('./glitch/heart.webp', import.meta.url).href})`; pick(el, inst, 'loop');
    let down = false;
    const press = () => { if (down) return; if (!host.running || !inst.dev) { host.say('press space', 'to start'); return; } down = true; inst.dev.hold(true); cap.classList.add('down'); }, lift = () => { if (!down) return; down = false; inst.dev?.hold(false); cap.classList.remove('down'); };
    key.addEventListener('pointerdown', e => { if (e.button) return; key.setPointerCapture(e.pointerId); press(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) key.addEventListener(k, lift);
    key.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } }); key.addEventListener('keyup', e => { if (e.key === 'Enter') lift(); });
    $('[data-do="shuffle"]').addEventListener('click', () => { p.seed.set((Math.round(p.seed.base) + 1 + Math.floor(Math.random() * 98)) % 100, 'ui'); host.say('new pattern', 'it glitches in other places now', 1600); });

    let last = -1, hit = [-9, -9, -9], who = 0, bits = [], then = 0, count = 0;
    $('.petscreen').paint = (cx, w, h, u, now) => {
      const d = inst.on() && host.running ? inst.dev : null, on = d && (p.on.value || d.held), t = d ? d.ac.currentTime - (d.ac.outputLatency || 0) : 0, dt = Math.min(0.05, (now - then) / 1000), still = calm.matches, sec = now / 1000; then = now;
      if (last > t + 1) last = -1;
      if (d) for (const g of d.log) if (g.t > last && g.t <= t) { last = g.t; hit[g.kind] = sec; who = g.kind; count++; if (!still && bits.length < 26 && (g.kind !== 1 || count % 2)) bits.push({ x: 54 + g.side * 60, y: g.kind === 2 ? 46 : 26, vx: g.side * 26, vy: g.kind === 2 ? -52 : -18 - 10 * dice(count), g: g.kind === 2 ? 110 : 0, t: 0, kind: d.held ? 3 : g.kind, c: RGB[(g.note + count) % 4] }); }
      cx.fillStyle = BACK; cx.fillRect(0, 0, w, h); cx.fillStyle = FLOOR; for (let i = 0; i < w; i += 4) cx.fillRect(i + (i % 8 ? 1 : 0), h - 11, 3, 1);
      // the three layers, lit as they sound
      ['pixels', 'scratch', 'crumbs'].forEach((k, i) => { const n = Math.round(p[k].value * 6), lit = on && sec - hit[i] < 0.12; for (let q = 0; q < 6; q++) { cx.fillStyle = q < n ? (lit ? '#fff' : [MINT, SUN, SKY][i]) : FLOOR; cx.fillRect(4 + i * 5, 24 - q * 3, 3, 2); } });
      // the notes it plays, and where it has them from: CHORD = somebody in the rack knows it, EAR = found by listening, SCALE = the rack's
      const s = d?.seen, heard = on && s?.loud > 2e-4 ? s.notes.slice(0, 3) : []; if (heard.length) heard.forEach((n, i) => pixelText(cx, NAMES[n], 4 + i * 14, h - 8, 1, RGB[i])); else pixelText(cx, !d ? 'SLEEPING' : on ? 'LISTENING' : 'OFF', 4, h - 8, 1, '#8a5c96');
      if (heard.length) pixelText(cx, { told: 'CHORD', ear: 'EAR' }[s.from] ?? 'SCALE', w - 4, h - 8, 1, '#8a5c96', 'right');
      // the cat
      const [a, b, c] = hit.map(v => (still ? 9 : sec - v)), beat = on ? host.position(t) / 4 : 0, bob = on && !still ? Math.round(1.4 * Math.max(0, 1 - (((beat % 1) + 1) % 1) * 3)) : 0, hop = on && c < 0.3 ? Math.round(10 * Math.sin(Math.PI * c / 0.3)) : 0, slip = on && b < 0.35 ? (1 - b / 0.35) : 0, X = 39, Y = h - 11 - 28 - hop + bob;
      const cat = (dx, color, jag) => CAT.forEach((r, j) => { const off = dx + (jag ? Math.round(jag * Math.sin(j * 1.9 + count) * 3) : 0); cx.fillStyle = color; for (let i = 0; i < 16; i++) if (r[i] === '#') cx.fillRect(X + i * 2 + off, Y + j * 2, 2, 2); });
      if (slip > 0.05) { const k = Math.round(slip * 5); cx.globalAlpha = 0.75; cat(-k, MINT, slip); cat(k, SUN, slip); cx.globalAlpha = 1; } cat(Math.round(Math.sin(b * 40) * slip * 4), !on ? '#a8688c' : PINK, slip);
      const ex = X + Math.round(Math.sin(b * 40) * slip * 4), shut = !on || (!still && sec % 3.7 < 0.13), eye = (x, y) => { if (d?.held) art(cx, HEART, x - 1, y - 1, 1, '#ff2f6e'); else { cx.fillStyle = DARK; cx.fillRect(x, shut ? y + 2 : y, 4, shut ? 1 : 4); if (!shut) { cx.fillStyle = '#fff'; cx.fillRect(x + (slip > 0.1 ? Math.round(1 + Math.sin(b * 50)) : 0), y, 2, 2); } } };
      eye(ex + 5, Y + 9); eye(ex + 19, Y + 9); cx.fillStyle = '#ff4f94'; cx.fillRect(ex + 2, Y + 14, 3, 1); cx.fillRect(ex + 23, Y + 14, 3, 1); cx.fillStyle = DARK; if (on && a < 0.16) cx.fillRect(ex + 12, Y + 13, 4, 4); else { cx.fillRect(ex + 11, Y + 14, 2, 1); cx.fillRect(ex + 13, Y + 13, 2, 1); cx.fillRect(ex + 15, Y + 14, 2, 1); }
      if (!d) { const z = still ? 0 : Math.floor(sec * 1.2) % 3; for (let i = 0; i <= z; i++) pixelText(cx, 'Z', 76 + i * 6, 20 - i * 5, 1, '#b48ad0'); }
      bits = bits.filter(q => q.t < 1.1); for (const q of bits) { q.t += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.t > 0.8 && Math.floor(q.t * 14) % 2) continue; if (q.kind === 2) { cx.fillStyle = q.c; cx.fillRect(Math.round(q.x), Math.round(q.y), 3, 3); } else art(cx, q.kind === 3 ? HEART : q.kind === 1 ? ['.#.', '###', '.#.'] : NOTE, q.x, q.y, 1, q.c); }
    };
  },
});
