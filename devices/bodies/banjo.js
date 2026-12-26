// BANJO by Levee & Daughters: its strings are drawn live, with a fingertip wherever one is pressed down, and the skin shivers under the bridge. Over the skin the mouse strums: drag across the strings, and what sounds
// is the chord that is held or that the rack plays. On the neck it presses a string.
import { raf, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { around, number, pick, raised } from './names.js';
import { HANDS, OPEN, PLAYS } from '../banjo.js';

export default await makeBody('banjo', [22, 14], {
  extra: (L, n) => {
    const K = L.neck, P = L.pot, end = P.x - P.r + 4, up = raised(L, K.top);
    return `<i class="bjskin" style="left:${P.x - P.r + 10}px;top:${K.y - P.r + 10}px;width:${2 * P.r - 20}px;height:${2 * P.r - 20}px;${raised(L, 15)}"></i>
    <svg class="wires" aria-hidden="true" viewBox="0 0 ${L.size[0]} ${L.size[1]}" style="${up}">${[1.1, 1.3, 1.6, 2, 1.1].map(w => `<path stroke-width="${w}"/>`).join('')}${OPEN.map(() => '<circle r="4.8" cx="0" cy="0"/>').join('')}</svg>
    <button class="fretneck" aria-label="neck: arrow keys choose a string and a fret, enter plays it" title="press on a string to play that note" style="left:${K.nut}px;top:${K.y - 23}px;width:${end - K.nut}px;height:46px;${up}"></button>
    <button class="fretneck strumhere" aria-label="strings: enter strums down, shift and enter up" title="strum it: hold the mouse down and drag across the strings. It plays the chord that is held, or the one the rack is on" style="left:${end + 6}px;top:${K.y - 62}px;width:${K.nut + K.scale - end - 10}px;height:124px;${up}"></button>
    ${around(L, 'tune', ['as sent', ...PLAYS.slice(1)], 25)}${around(L, 'hand', Object.keys(HANDS), 25)}${number('BANJO', n, 'left:148px;top:44px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, calm = matchMedia('(prefers-reduced-motion: reduce)'), K = L.neck, paths = [...el.querySelectorAll('.wires path')], tips = [...el.querySelectorAll('.wires circle')], neck = $('.fretneck'), body = $('.strumhere'), skin = $('.bjskin');
    pick(el, inst, 'tune'); pick(el, inst, 'hand'); const awake = () => { if (host.running && inst.dev) return true; host.say('press space', 'to start'); return false; };
    const x = fret => K.nut + K.scale * (1 - 2 ** (-fret / 12)), row = s => K.y + (s - 2) * K.gap, bridge = K.nut + K.scale, begin = s => (s === 4 ? x(K.fifth) - 1 : K.nut), fretAt = px => -12 * Math.log2(1 - Math.max(0, Math.min(K.scale * 0.72, px - K.nut)) / K.scale);
    const spot = (b, e) => { const r = b.getBoundingClientRect(), z = b.offsetWidth / r.width; return [b.offsetLeft + (e.clientX - r.left) * z, b.offsetTop + (e.clientY - r.top) * z]; }, string = (y, px) => Math.max(0, Math.min(px < x(K.fifth) ? 3 : 4, Math.round(2 + (y - K.y) / K.gap)));
    const follow = (b, e, on, off = () => {}) => { b.setPointerCapture(e.pointerId); const ends = ['pointerup', 'pointercancel', 'lostpointercapture'], done = () => { b.removeEventListener('pointermove', on); for (const k of ends) b.removeEventListener(k, done); off(); }; b.addEventListener('pointermove', on); for (const k of ends) b.addEventListener(k, done); };
    const under = e => { const [px, y] = spot(neck, e); return [string(y, px), Math.ceil(fretAt(px) - 0.05)]; };
    neck.addEventListener('pointerdown', e => { if (e.button || !awake()) return; let was = under(e); inst.dev.press(...was); follow(neck, e, m => { const now = under(m); if (now.join() !== was.join()) { was = now; inst.dev?.press(...now); } }, () => inst.dev?.lifted()); });
    body.addEventListener('pointerdown', e => {
      if (e.button || !awake()) return; let [, y] = spot(body, e), then = e.timeStamp; const near = 2 + (y - K.y) / K.gap; if (near > -0.7 && near < 4.7) inst.dev.touch(string(y, 999), 0.8);
      follow(body, e, m => {
        const [, b] = spot(body, m), fast = Math.abs(b - y) / Math.max(4, m.timeStamp - then), loud = Math.min(1, 0.55 + fast * 0.28), crossed = OPEN.map((_, s) => s).filter(s => (row(s) - y) * (row(s) - b) < 0 || row(s) === b).sort((i, j) => (row(i) - row(j)) * (b > y ? 1 : -1)), gap = Math.min(0.012, (m.timeStamp - then) / 1000 / Math.max(1, crossed.length));
        crossed.forEach((s, i) => inst.dev?.touch(s, loud, i * gap)); y = b; then = m.timeStamp;      // several in one move of the mouse still come one after the other
      });
    });
    let fret = 0, on = 0; neck.addEventListener('keydown', e => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key], down = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (way || down) { e.preventDefault(); e.stopPropagation(); fret = Math.max(0, Math.min(19, fret + (way || 0))); on = Math.max(0, Math.min(4, on + (down || 0))); }
      else if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat && awake()) inst.dev.press(on, fret); }
    });
    neck.addEventListener('keyup', e => { if (e.key === 'Enter') inst.dev?.lifted(); }); neck.addEventListener('blur', () => inst.dev?.lifted());
    body.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); if (e.repeat || !awake()) return; const g = inst.dev.under(); if (g) inst.dev.brush(g, inst.dev.ac.currentTime + 0.01, 0.85, null, e.shiftKey); });

    let frame = 0, then = 0, shake = 0; const wave = Array(5).fill(0), drawn = {}, put = (k, v, f) => { if (drawn[k] !== v) { drawn[k] = v; f(v); } };
    const paint = ms => {
      frame = raf(paint); const d = inst.on() && host.running ? inst.dev : null, dt = Math.max(0, Math.min(0.1, (ms - then) / 1000)); let all = 0; then = ms;
      paths.forEach((path, s) => {
        const [hz, top, since] = d?.seen[s] ?? [0, 0, 9], f = hz > 20 && top > 0.002 ? 69 + 12 * Math.log2(hz / 440) - OPEN[s] + (s === 4 ? K.fifth : 0) : 0, y = row(s), down = f > (s === 4 ? K.fifth : 0) + 0.4, from = down ? x(f) : begin(s); wave[s] += (Math.min(1, top * 4) - wave[s]) * (1 - Math.exp(-dt * 25)); all += wave[s];
        const v = calm.matches || wave[s] < 0.012 ? 0 : Math.sin(ms * 0.12 + s * 1.9) * wave[s] * 3; put('w' + s, `M${begin(s).toFixed(1)} ${y.toFixed(1)}H${from.toFixed(1)}Q${((from + bridge) / 2).toFixed(1)} ${(y + v).toFixed(1)} ${bridge} ${y.toFixed(1)}L${bridge + 32} ${(K.y + (s - 2) * 4).toFixed(1)}`, q => path.setAttribute('d', q));
        put('l' + s, d && since < 1 && top > 0.003 ? `rgb(255 ${220 + 20 * since | 0} ${140 + 80 * since | 0})` : '', q => path.style.setProperty('stroke', q)); put('t' + s, down ? `translate(${(x(f) - (x(f) - x(f - 1)) * 0.36).toFixed(1)} ${y.toFixed(1)})` : 'translate(-99 -99)', q => tips[s].setAttribute('transform', q));
      });
      shake += (Math.min(1, all * 0.5) - shake) * (1 - Math.exp(-dt / 0.03)); put('skin', calm.matches ? 0 : Math.round(shake * 12) / 12, v => { skin.style.opacity = v; });
    };
    frame = raf(paint); inst.unsubs.push(() => caf(frame));
  },
});
