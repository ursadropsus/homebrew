// ACOUSTIC GUITAR by Levee & Daughters: a guitar on a porch board, nylon or steel (a switch swaps them). Its strings are drawn live, with a fingertip wherever one is
// pressed down. Over its body the mouse strums: drag across the strings, and what sounds is the chord that is held or that the rack plays. On the neck it presses a string.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { HANDS, KINDS, OPEN, RATES } from '../guitar.js';

export default await makeBody('guitar', [30, 14], {
  extra: (L, n) => {
    const K = L.neck, rect = ([x0, y0, x1, y1]) => `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`, art = f => new URL(`guitar/${f}.webp`, import.meta.url).href, end = K.nut + K.scale * (1 - 2 ** (-K.frets / 12)), up = raised(L, K.top);
    return `<hb-screen class="count" style="${place(L.screen)}"></hb-screen>
    ${KINDS.map(g => `<img class="guitar g-${g}" alt="" draggable="false" src="${art('guitar-' + g)}" style="${rect(L.extras.find(e => e.file === 'guitar-' + g).rect)}">`).join('')}
    <svg class="wires" aria-hidden="true" viewBox="0 0 ${L.size[0]} ${L.size[1]}" style="${up}">${OPEN.map((_, i) => `<path stroke-width="${(2.3 - i * 0.26).toFixed(2)}"/>`).join('')}${OPEN.map(() => '<circle r="5" cx="0" cy="0"/>').join('')}</svg>
    <i class="plectrum" style="${raised(L, K.top + 5)}"></i>
    <button class="fretneck" aria-label="neck: arrow keys choose a string and a fret, enter plays it" title="press on a string to play that note" style="left:${K.nut}px;top:${K.y - 27}px;width:${end - K.nut}px;height:54px;${up}"></button>
    <button class="fretneck strumhere" aria-label="strings: enter strums down, shift and enter up" title="strum it: hold the mouse down and drag across the strings. It plays the chord that is held, or the one the rack is on" style="left:${end + 4}px;top:${K.y - 60}px;width:${K.nut + K.scale - end - 8}px;height:120px;${up}"></button>
    ${around(L, 'hand', Object.keys(HANDS), 25)}${around(L, 'rate', Object.keys(RATES), 25)}${number('ACOUSTIC GUITAR', n, 'left:180px;top:56px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, still = matchMedia('(prefers-reduced-motion: reduce)'), K = L.neck, paths = [...el.querySelectorAll('.wires path')], tips = [...el.querySelectorAll('.wires circle')], neck = $('.fretneck'), body = $('.strumhere'), plectrum = $('.plectrum');
    pick(el, inst, 'hand'); pick(el, inst, 'rate'); const swap = () => { el.dataset.guitar = p.kind.option; }; inst.unsubs.push(p.kind.on(swap)); swap();
    const drawn = {}, put = (k, f, v) => { if (drawn[k] !== v) { drawn[k] = v; f(v); } }, awake = () => { if (host.running && inst.dev) return true; host.say('press space', 'to start'); return false; };
    const x = fret => K.nut + K.scale * (1 - 2 ** (-fret / 12)), row = s => K.y + (2.5 - s) * K.gap, bridge = K.nut + K.scale, fretAt = px => -12 * Math.log2(1 - Math.max(0, Math.min(K.scale * 0.72, px - K.nut)) / K.scale);
    // a place on one of the two buttons, in px of the front
    const spot = (b, e) => { const r = b.getBoundingClientRect(), z = b.offsetWidth / r.width; return [b.offsetLeft + (e.clientX - r.left) * z, b.offsetTop + (e.clientY - r.top) * z]; }, string = y => Math.max(0, Math.min(5, Math.round(2.5 - (y - K.y) / K.gap)));
    const follow = (b, e, on, off = () => {}) => { b.setPointerCapture(e.pointerId); const ends = ['pointerup', 'pointercancel', 'lostpointercapture'], done = () => { b.removeEventListener('pointermove', on); for (const k of ends) b.removeEventListener(k, done); off(); }; b.addEventListener('pointermove', on); for (const k of ends) b.addEventListener(k, done); };

    neck.addEventListener('pointerdown', e => {
      if (e.button || !awake()) return; let [px, y] = spot(neck, e), was = `${string(y)}:${Math.ceil(fretAt(px))}`; inst.dev.press(string(y), Math.ceil(fretAt(px) - 0.05));
      follow(neck, e, m => { const [a, b] = spot(neck, m), now = `${string(b)}:${Math.ceil(fretAt(a))}`; if (now !== was) { was = now; inst.dev?.press(string(b), Math.ceil(fretAt(a) - 0.05)); } }, () => inst.dev?.lifted());
    });
    let own = null;                                // the pick in the player's hand: [x, y]
    body.addEventListener('pointerdown', e => {
      if (e.button || !awake()) return; let [px, y] = spot(body, e), then = e.timeStamp; own = [px, y]; const near = 2.5 - (y - K.y) / K.gap; if (near > -0.7 && near < 5.7) inst.dev.touch(string(y), 0.7);
      follow(body, e, m => {
        const [a, b] = spot(body, m), fast = Math.abs(b - y) / Math.max(4, m.timeStamp - then), loud = Math.min(1, 0.5 + fast * 0.28); own = [a, b];
        const crossed = OPEN.map((_, s) => s).filter(s => (row(s) - y) * (row(s) - b) < 0 || row(s) === b).sort((i, j) => (row(i) - row(j)) * (b > y ? 1 : -1)), gap = Math.min(0.012, (m.timeStamp - then) / 1000 / Math.max(1, crossed.length));
        crossed.forEach((s, i) => inst.dev?.touch(s, loud, i * gap)); y = b;      // several in one move of the mouse still come one after the other
        then = m.timeStamp;
      }, () => { own = null; });
    });
    let fret = 0, on = 5;
    neck.addEventListener('keydown', e => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key], up = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (way || up) { e.preventDefault(); e.stopPropagation(); fret = Math.max(0, Math.min(K.frets, fret + (way || 0))); on = Math.max(0, Math.min(5, on + (up || 0))); }
      else if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat && awake()) inst.dev.press(on, fret); }
    });
    neck.addEventListener('keyup', e => { if (e.key === 'Enter') inst.dev?.lifted(); }); neck.addEventListener('blur', () => inst.dev?.lifted());
    body.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); if (e.repeat || !awake()) return; const shape = inst.dev.under(); if (shape) inst.dev.strum(shape, inst.dev.ac.currentTime + 0.01, 0.8, e.shiftKey, null); });

    let then = 0; const wave = Array(6).fill(0), C = L.screen;
    $('.count').paint = (cx, w, h, u, now) => {
      const d = inst.on() && host.running ? inst.dev : null, dt = Math.max(0, Math.min(0.1, (now - then) / 1000)), z = w / C.w, W = C.w, H = C.h, calm = still.matches ? 0.3 : 1; then = now; if (own && !d) own = null;
      paths.forEach((path, s) => {
        const [hz, top, since] = d?.seen[s] ?? [0, 0, 9], f = hz > 20 && top > 0.0015 ? 69 + 12 * Math.log2(hz / 440) - OPEN[s] : 0, y = row(s), from = f > 0.4 ? x(f) : K.nut; wave[s] += (Math.min(1, top * 5) - wave[s]) * (1 - Math.exp(-dt * 25));
        const v = wave[s] < 0.012 ? 0 : Math.sin(now * 0.12 + s * 1.9) * wave[s] * 3.4 * calm; put('w' + s, q => path.setAttribute('d', q), `M${K.nut} ${y}H${from.toFixed(1)}Q${((from + bridge) / 2).toFixed(1)} ${(y + v).toFixed(1)} ${bridge} ${y}`);
        put('l' + s, q => path.style.setProperty('stroke', q), d && since < 1.2 && top > 0.002 ? `rgb(255 ${220 + 20 * Math.min(1, since) | 0} ${150 + 60 * Math.min(1, since) | 0})` : '');
        put('t' + s, q => tips[s].setAttribute('transform', q), f > 0.4 ? `translate(${(x(f) - (x(f) - x(f - 1)) * 0.36).toFixed(1)} ${y})` : 'translate(-99 -99)');
      });
      // the pick: in the player's hand, or where RIGHT HAND strums
      const t = d?.ac.currentTime ?? 0, q = d?.log.findLast(q => q.t <= t + 0.03 && t < q.t + q.long + 0.16), at = q && Math.max(0, Math.min(1, (t - q.t) / Math.max(0.02, q.long))), px = own ? own[0] : 690 - 60 + 120 * p.pick.value, py = own ? own[1] : q ? K.y + (q.up ? 1 - 2 * at : 2 * at - 1) * 24 : K.y;
      put('p', v => { plectrum.style.left = `${v[0]}px`; plectrum.style.top = `${v[1]}px`; }, own || q ? [px.toFixed(0), py.toFixed(1)] : drawn.p ?? ['690', '150']); put('po', v => { plectrum.style.opacity = v; }, own || q ? '1' : '0');

      // what the left hand holds: its name and the grip, nut on the left
      cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#16120e'; cx.fillRect(0, 0, W, H); const shape = d?.shape, name = d?.called, going = d?.picked || (shape && name && d.lines.some((l, s) => l.at > t - 4 && shape[s] >= 0));
      cx.textBaseline = 'middle'; cx.textAlign = 'left'; cx.font = '9px "levee label"'; cx.fillStyle = '#d8963a'; cx.fillText(d?.loading ? 'TUNING UP' : p.kind.option.toUpperCase(), 7, 10); cx.font = '19px "levee label"'; cx.fillStyle = going ? '#f1e4c4' : '#6d6250'; cx.fillText(name || '-', 7, 29);
      const gx = 100, gw = 68, gy = 8, gh = 28, down = shape?.filter(f => f > 0) ?? [], high = Math.max(0, ...down), base = high > 5 ? Math.min(...down) - 1 : 0, lit = going ? '#5fa8d4' : '#5d5342';
      cx.fillStyle = '#5a4e3c'; for (let s = 0; s < 6; s++) cx.fillRect(gx, gy + s * gh / 5 - 0.4, gw, 0.8); for (let f = 0; f <= 5; f++) cx.fillRect(gx + f * gw / 5, gy, f || base ? 0.8 : 2.4, gh); if (base) { cx.font = '8px "levee label"'; cx.fillStyle = '#8f8064'; cx.textAlign = 'right'; cx.fillText(String(base + 1), gx - 4, gy + gh / 2); }
      if (shape && name) shape.forEach((f, s) => { const y = gy + (5 - s) * gh / 5; if (f < 0) { cx.fillStyle = '#8f4030'; cx.fillRect(gx - 5, y - 0.8, 4, 1.6); } else if (f > 0) { cx.fillStyle = lit; cx.beginPath(); cx.arc(gx + (f - base - 0.5) * gw / 5, y, 2.7, 0, 7); cx.fill(); } });
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
