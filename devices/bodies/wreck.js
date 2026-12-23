// WRECKER by Dead Shift: a press, and in it a small boombox that goes through what the sound goes through. PRESS: the ram comes down on it as it does in the sound.
// SHREDDER: it stands there in strips. MELTDOWN: its picture hangs, turns to blocks and runs. Every new cycle a whole one stands on the anvil.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { GROWS } from '../wrecker.js';

const art = f => new URL(`wreck/${f}.webp`, import.meta.url).href, load = f => { const i = new Image(); i.src = art(f); return i; }, dice = (a, b = 0) => { const x = Math.sin(a * 91.7 + b * 47.3 + 4.3) * 24634.6; return x - Math.floor(x); }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export default await makeBody('wreck', [22, 14], {
  extra: (L, n) => {
    const key = id => { const b = L.buttons.find(x => x.id === id); return `${place(b)};${raised(L, b.lift + 2)}`; }, [x0, y0, x1, y1] = L.extras.find(e => e.file === 'ram').rect, B = L.bay;
    return `<hb-screen class="count" style="${place(L.screen)}"></hb-screen>
    <button class="wreckbay" aria-label="wreck it" title="press and hold: everything is wrecked for as long as you do" style="${place(B, 10)}"><hb-screen class="victim"></hb-screen><span class="ram" style="left:${x0 - B.x - 10}px;top:${y0 - B.y - 10}px;width:${x1 - x0}px;height:${y1 - y0}px"><i></i><i></i><img alt="" draggable="false" src="${art('ram')}"></span></button>
    <button class="cap k-wreck" title="hold it: full damage, right away, whatever the knobs say" style="${key('wreck')}">wreck it</button><button class="cap" data-do="shuffle" title="another pattern: it breaks in other places" style="${key('shuffle')}">new pattern</button>
    ${around(L, 'way', ['press', 'shredder', 'meltdown'], 25)}${around(L, 'grow', ['off', '2 bars', '4 bars', '8 bars', '16 bars'], 25)}${around(L, 'loop', ['1 bar', '2 bars', '4 bars', 'never'], 25)}${number('WRECKER', n, 'left:228px;top:368px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, still = matchMedia('(prefers-reduced-motion: reduce)'), keys = [$('.k-wreck'), $('.wreckbay')], ram = $('.ram'), whole = load('radio');
    for (const k of ['way', 'grow', 'loop']) pick(el, inst, k);
    const ready = () => { if (!host.running || !inst.dev) { host.say('press space', 'to start'); return false; } if (p.on.value) return true; host.say('the wrecker is off', 'the footswitch starts it', 2200); return false; };
    let down = false; const press = () => { if (down || !ready()) return; down = true; inst.dev.hold(true); keys[0].classList.add('busy'); }, lift = () => { if (!down) return; down = false; inst.dev?.hold(false); keys[0].classList.remove('busy'); };
    for (const b of keys) { b.addEventListener('pointerdown', e => { if (e.button) return; b.setPointerCapture(e.pointerId); press(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(k, lift); b.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } }); b.addEventListener('keyup', e => { if (e.key === 'Enter') lift(); }); }
    $('[data-do="shuffle"]').addEventListener('click', () => { p.seed.set((Math.round(p.seed.base) + 1 + Math.floor(Math.random() * 98)) % 100, 'ui'); host.say('new pattern', 'it breaks in other places now', 1600); });

    // the boombox. All of it is one picture, drawn again in pieces
    const B = L.bay, [rx, ry, rx1, ry1] = L.extras.find(e => e.file === 'radio').rect, X = rx - B.x - 10, W = rx1 - rx, H = ry1 - ry, FLOOR = L.anvil - B.y - 10 + 2, REST = L.ram.y + L.ram.h - B.y - 10, small = document.createElement('canvas'), sx = small.getContext('2d'); let then = 0, y = 0, squash = 0, speed = 0, hits = 0, bits = [], moved = '', shake = 0, piece = 0;
    $('.victim').paint = (cx, w, h, u, now) => {
      const d = inst.on() && host.running ? inst.dev : null, s = d?.seen, dt = clamp((now - then) / 1000, 0, 0.05), calm = still.matches, z = w / (B.w - 20), way = p.way.value, D = s ? s.d : 0, un = s?.u ?? 0; then = now; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, w, h); if (!whole.complete || !whole.naturalWidth) return;
      const hit = !!s && s.hits !== hits; if (hit) { hits = s.hits; piece++; }
      // how far down it is: the ram first falls onto it, then takes it along
      const bent = way === 0 ? 0.3 * D : 0, touch = 0.22, crush = way === 0 && un > touch ? (un - touch) / (1 - touch) * (0.35 + 0.3 * D) : 0, want = calm ? bent : bent + crush; speed += ((want - squash) * (want > squash ? 900 : 420) - speed * 22) * dt; squash = clamp(calm ? want : squash + speed * dt, -0.12, 0.8);
      const tall = H * (1 - squash), top = FLOOR - tall, fall = way !== 0 || calm ? 0 : un <= 0 ? 0 : un < touch ? (top + 4 - REST) * (un / touch) ** 2 : top + 4 - REST; y += (fall - y) * (1 - Math.exp(-dt / (un > 0 ? 0.012 : 0.06))); if (hit && way === 0 && !calm) { shake = 1; for (let k = 0; k < 14; k++) bits.push({ x: X + W * dice(k, hits), y: FLOOR - 8, vx: (dice(k, hits + 9) - 0.5) * 420, vy: -120 - 260 * dice(k, hits + 5), t: 0 }); } shake *= Math.exp(-dt / 0.06);
      const m = `translateY(${(y + shake * 3 * Math.sin(now * 0.11)).toFixed(1)}px)`; if (m !== moved) { moved = m; ram.style.transform = m; }
      const iw = whole.naturalWidth, ih = whole.naturalHeight, dim = d ? 1 : 0.8; cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = 'rgba(0, 0, 0, .45)'; cx.beginPath(); cx.ellipse(X + W / 2 + 4, FLOOR - 1, W * (0.5 + squash * 0.16), 5, 0, 0, 7); cx.fill(); cx.globalAlpha = dim;
      if (way === 0) {      // rows, each pushed its own way
        const n = 30; for (let k = 0; k < n; k++) { const q = k / n, wide = 1 + squash * 0.55 * Math.sin(Math.PI * clamp(q * 0.9 + 0.1)), off = (dice(k >> 1, 3) - 0.5) * 34 * Math.max(0, squash) + (dice(k, 8) - 0.5) * 8 * Math.max(0, squash), rw = W * wide; cx.drawImage(whole, 0, q * ih, iw, ih / n + 1, X + (W - rw) / 2 + off, top + q * tall, rw, tall / n + 0.8); }
        if (squash > 0.05) { cx.strokeStyle = `rgba(8, 20, 20, ${clamp(squash * 1.4, 0, 0.75)})`; cx.lineWidth = 1.2; cx.beginPath(); for (let k = 0; k < 9; k++) { let a = X + W * (0.08 + 0.84 * dice(k, 1)), b = top + tall * (0.22 + 0.7 * dice(k, 2)); cx.moveTo(a, b); for (let j = 0; j < 3; j++) { a += (dice(k, j + 5) - 0.5) * 34; b += (dice(k, j + 15) - 0.4) * tall * 0.22; cx.lineTo(clamp(a, X + 4, X + W - 4), clamp(b, top + tall * 0.2, FLOOR - 3)); } } cx.stroke(); }
      } else if (way === 1) {      // strips
        const n = 12, sw = W / n, kind = s?.kind ?? 0; for (let k = 0; k < n; k++) { const mine = D > 0.02 && dice(k, calm ? 1 : piece) < 0.75, r = dice(k, 40 + (calm ? 1 : piece)) - 0.5, dy = D * (dice(k, 77) - 0.35) * 26 + (mine && kind ? r * 46 * D : 0), gone = kind === 6 && mine, flip = kind === 2 && mine; if (gone) continue; cx.save(); cx.translate(X + (k + 0.5) * sw + (k - n / 2) * D * 2.6, FLOOR - H / 2 + Math.min(dy, 0) * 1.3); cx.rotate(D * (dice(k, 5) - 0.5) * 0.16 + (mine && kind ? r * 0.16 * D : 0)); const q = kind === 4 && mine ? 0.62 : kind === 3 && mine ? 1.14 : 1; cx.scale(flip ? -1 : 1, flip ? -1 : q); cx.drawImage(whole, k / n * iw, 0, iw / n, ih, -sw / 2, -H / 2, sw + (D ? 0 : 0.6), H); cx.restore(); }
      } else {      // blocks, and it runs
        const kind = s?.kind ?? 0, cell = 1 + Math.round(D * 3) + (kind === 2 ? 4 + Math.floor(5 * dice(piece)) : 0), a = Math.max(8, Math.round(W / cell)), b = Math.max(8, Math.round(H / cell)); if (small.width !== a || small.height !== b) { small.width = a; small.height = b; } sx.clearRect(0, 0, a, b); sx.drawImage(whole, 0, 0, a, b); cx.imageSmoothingEnabled = D < 0.02;
        const n = 41, melt = D * 0.42; for (let k = 0; k < n; k++) { const q = k / n, src = kind === 1 && !calm ? (Math.floor(q * 5) % 2 ? 0.2 : 0.55) + (q * 5 % 1) * 0.2 : q, run = melt * (0.35 + 0.65 * Math.sin(q * 9 + 1) ** 2 * (0.5 + dice(k, 2))) , hh = H * (1 - run * 0.8); cx.drawImage(small, src * a, 0, Math.max(0.5, a / n), b, X + q * W, FLOOR - hh, W / n + 0.7, hh); }
        cx.imageSmoothingEnabled = true; if (D > 0.02) { cx.globalCompositeOperation = 'source-atop'; const g = cx.createLinearGradient(0, FLOOR - H, 0, FLOOR), heat = D * (0.45 + (kind && !calm ? 0.2 : 0)); g.addColorStop(0, `rgba(255, 190, 90, ${heat * 0.35})`); g.addColorStop(0.5, `rgba(255, 90, 20, ${heat * 0.55})`); g.addColorStop(1, `rgba(255, 40, 10, ${heat})`); cx.fillStyle = g; cx.fillRect(0, 0, B.w, FLOOR); cx.globalCompositeOperation = 'source-over'; cx.fillStyle = `rgba(255, 110, 30, ${heat * 0.6})`; for (let k = 0; k < 6; k++) { const r = 5 + 15 * dice(k, 3) * D; cx.beginPath(); cx.ellipse(X + W * (0.06 + 0.88 * dice(k, 6)), FLOOR - 1, r, 2.4, 0, 0, 7); cx.fill(); } }
      }
      cx.globalAlpha = 1; bits = bits.filter(q => q.t < 0.55); for (const q of bits) { q.t += dt; q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; cx.fillStyle = q.t < 0.18 ? '#ffd890' : '#e0702a'; cx.globalAlpha = 1 - q.t / 0.55; cx.fillRect(q.x, q.y, 2, 2); } cx.globalAlpha = 1; cx.setTransform(1, 0, 0, 1, 0, 0);
    };
    const C = L.screen; $('.count').paint = (cx, w) => {
      const d = inst.on() && host.running && p.on.value ? inst.dev : null, s = d?.seen, z = w / C.w, n = GROWS[p.grow.option]; cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#0d0b0a'; cx.fillRect(0, 0, C.w, C.h); cx.textBaseline = 'middle'; cx.font = '10px "deadshift label"'; cx.textAlign = 'left'; cx.fillStyle = '#ff7a4a'; cx.fillText(p.way.option.toUpperCase(), 7, 10); cx.textAlign = 'right'; const here = s && s.step >= 0; cx.fillStyle = d?.held ? '#ffffff' : '#9a8b78'; cx.fillText(!here ? 'IDLE' : d.held ? 'WRECKING' : n ? `${(Math.floor(s.step / 16) % n) + 1} OF ${n}` : `${Math.round(s.d * 100)}`, C.w - 7, 10);
      const cells = 16, on = (s?.d ?? 0) * cells, cw = (C.w - 14) / cells; for (let k = 0; k < cells; k++) { cx.fillStyle = k < on - 0.05 ? (k > 11 ? '#ff4a22' : '#d8922e') : '#2c2420'; cx.fillRect(7 + k * cw, 21, cw - 2, 11); } if (here) { cx.fillStyle = '#ffe9c8'; cx.fillRect(7 + (s.step % 16) * cw, 33.5, cw - 2, 2); } cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
