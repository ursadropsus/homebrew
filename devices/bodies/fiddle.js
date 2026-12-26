// FIDDLE by Levee & Daughters: the strings are drawn live, with a fingertip on the note; the bow goes to and fro as the strokes come. By hand: press on the fingerboard and move along it (the bow goes
// by itself), or take the bow and draw it: how fast is how loud, and each turn of the hand is a new stroke.
import { raf, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { around, number, pick, raised } from './names.js';
import { OPEN, PLAYS } from '../fiddle.js';
import { TUNES } from '../hoedown.js';

export default await makeBody('fiddle', [14, 16], {
  extra: (L, n) => {
    const S = L.string, X = L.fiddle.x, up = raised(L, S.z), [x0, y0, x1, y1] = L.extras[0].rect;
    return `<svg class="wires" aria-hidden="true" viewBox="0 0 ${L.size[0]} ${L.size[1]}" style="${up}">${OPEN.map((_, i) => `<path stroke-width="${(1.9 - i * 0.3).toFixed(1)}"/>`).join('')}<circle r="5"/></svg>
    <img class="fdbow" alt="" draggable="false" src="${new URL('fiddle/bow.webp', import.meta.url).href}" style="left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px">
    <button class="fretneck" aria-label="fingerboard: arrow keys choose a string and a note, enter plays it" title="press on the strings to play, move along them to slide from note to note" style="left:${X - 23}px;top:${S.nut}px;width:46px;height:${S.board - S.nut}px;${up}"></button>
    <button class="fretneck fdraw" aria-label="bow: hold enter to bow" title="take the bow and draw it to and fro: how fast is how loud. It plays the note that is held, or the last one" style="left:${X - 78}px;top:${L.bow.y - 16}px;width:160px;height:34px;${raised(L, L.bow.z)}"></button>
    ${around(L, 'tune', ['as sent', ...PLAYS.slice(1)], 25)}${number('FIDDLE', n, 'left:334px;top:44px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, S = L.string, X = L.fiddle.x, calm = matchMedia('(prefers-reduced-motion: reduce)'), paths = [...el.querySelectorAll('.wires path')], tip = $('.wires circle'), bow = $('.fdbow'), neck = $('.fretneck'), draw = $('.fdraw'), long = S.bridge - S.nut;
    pick(el, inst, 'tune'); inst.unsubs.push(p.tune.on((v, source) => { const T = TUNES[p.tune.option]; if (T && source === 'ui') p.style.set(T.style, 'ui'); }));      // a tune brings the style it was written in
    const awake = () => { if (host.running && inst.dev) return true; host.say('press space', 'to start'); return false; }, yOf = n => S.nut + long * (1 - 2 ** (-n / 12)), nOf = y => -12 * Math.log2(1 - Math.max(0, Math.min(long * 0.82, y - S.nut)) / long), xOf = (s, y) => X + (s - 1.5) * (S.gap[0] + (S.gap[1] - S.gap[0]) * (y - S.nut) / long);
    const follow = (b, e, on, off) => { b.setPointerCapture(e.pointerId); const ends = ['pointerup', 'pointercancel', 'lostpointercapture'], done = () => { b.removeEventListener('pointermove', on); for (const k of ends) b.removeEventListener(k, done); off(); }; b.addEventListener('pointermove', on); for (const k of ends) b.addEventListener(k, done); };
    const at = e => { const r = neck.getBoundingClientRect(), y = S.nut + (e.clientY - r.top) / r.height * neck.offsetHeight, x = X - 23 + (e.clientX - r.left) / r.width * 46; let s = 0; for (let k = 1; k < 4; k++) if (Math.abs(xOf(k, y) - x) < Math.abs(xOf(s, y) - x)) s = k; return [s, nOf(y)]; };
    neck.addEventListener('pointerdown', e => { if (e.button || !awake()) return; const go = m => inst.dev?.press(...at(m)); go(e); follow(neck, e, go, () => inst.dev?.lifted()); });
    let on = 1, up = 0; neck.addEventListener('keydown', e => {
      const way = { ArrowUp: -1, ArrowDown: 1 }[e.key], side = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (way || side) { e.preventDefault(); e.stopPropagation(); up = Math.max(0, Math.min(18, up + (way || 0))); on = Math.max(0, Math.min(3, on + (side || 0))); if (inst.dev?.held.includes('hand')) inst.dev.press(on, up); }
      else if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat && awake()) inst.dev.press(on, up); }
    });
    neck.addEventListener('keyup', e => { if (e.key === 'Enter') inst.dev?.lifted(); }); neck.addEventListener('blur', () => inst.dev?.lifted());

    let own = null, bowX = 0;                      // the bow in the player's hand: its speed, smoothed; a hand that stands still stops it
    draw.addEventListener('pointerdown', e => {
      if (e.button || !awake()) return; const z = draw.offsetWidth / draw.getBoundingClientRect().width; own = { x: e.clientX * z, from: e.clientX * z, at: bowX, then: e.timeStamp, v: 0 };
      follow(draw, e, m => { const x = m.clientX * z, dt = Math.max(4, m.timeStamp - own.then) / 1000; own.v = Math.max(-1, Math.min(1, own.v + ((x - own.x) / dt / 420 - own.v) * Math.min(1, dt / 0.03))); own.x = x; own.then = m.timeStamp; inst.dev?.bow(own.v); }, () => { own = null; inst.dev?.bow(null); });
    });
    draw.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat && awake()) inst.dev.bow(0.8); }); const still = () => { if (!own) inst.dev?.bow(null); }; draw.addEventListener('keyup', still); draw.addEventListener('blur', still);

    let frame = 0, then = 0, turns = 0, way = 1, hum = 0, fy = S.nut, shown = 0, line = 1; const drawn = {}, put = (k, v, f) => { if (drawn[k] !== v) { drawn[k] = v; f(v); } };
    const paint = ms => {
      frame = raf(paint); const d = inst.on() && host.running ? inst.dev : null, q = d?.seen, dt = Math.max(0, Math.min(0.1, (ms - then) / 1000)), go = q ? Math.min(1, q.amp * 4.5) : 0; then = ms;
      // the bow: a stroke each way in turn, always towards the side that has room
      if (own) { if (Math.abs(own.v) > 0.01 && performance.now() - own.then > 60) { own.v *= 0.6; d?.bow(Math.abs(own.v) < 0.02 ? 0 : own.v); } bowX = Math.max(-30, Math.min(30, own.at + own.x - own.from)); }
      else { if (q && q.turns !== turns) { turns = q.turns; way = Math.abs(bowX) > 9 ? -Math.sign(bowX) : -way; } if (go > 0.03) bowX += way * dt * (30 + 90 * go) * Math.max(0, 1 - Math.max(0, bowX * way) / 30); else bowX *= Math.exp(-dt / 0.6); if (calm.matches) bowX *= 0.9; }
      const m = q && q.hz > 20 ? 69 + 12 * Math.log2(q.hz / 440) : 0, o = q?.open ? 69 + 12 * Math.log2(q.open / 440) : 0; if (go > 0.03 && m) { let s = 0; for (let k = 1; k < 4; k++) if (m - OPEN[k] > -0.4) s = k; const other = o ? OPEN.findIndex(x => Math.abs(x - o) < 0.5) : -1; line = s === other ? Math.max(0, s - 1) : s; }
      const f = go > 0.03 && m ? m - OPEN[line] : 0, stopped = f > 0.4; if (stopped) { fy += (yOf(Math.min(f, 24)) - fy) * (shown > 0.05 ? 1 - Math.exp(-dt / 0.02) : 1); shown = 1; } else shown = Math.max(0, shown - dt * 6);
      hum += (go - hum) * (1 - Math.exp(-dt / 0.04)); const tilt = hum < 0.02 ? 0 : (1.5 - line) * 1.5; put('bow', `${bowX.toFixed(1)}px,${(Math.abs(bowX) * 0.03).toFixed(1)}px) rotate(${tilt.toFixed(1)}deg`, v => { bow.style.transform = `translate(${v})`; });
      paths.forEach((path, s) => {
        const mine = s === line, rings = mine ? hum : o && Math.abs(OPEN[s] - o) < 0.5 ? hum * 0.7 : 0, y0 = mine && stopped ? fy : S.nut, a = calm.matches || rings < 0.02 ? 0 : Math.sin(ms * (0.13 + s * 0.013)) * 2.2 * rings, mid = (y0 + S.bridge) / 2;
        put('w' + s, `M${xOf(s, S.nut).toFixed(1)} ${S.nut}L${xOf(s, y0).toFixed(1)} ${y0.toFixed(1)}Q${(xOf(s, mid) + a * 2).toFixed(1)} ${mid.toFixed(1)} ${xOf(s, S.bridge).toFixed(1)} ${S.bridge}L${(X + (s - 1.5) * 6.4).toFixed(1)} ${S.tail}`, v => path.setAttribute('d', v)); put('l' + s, rings > 0.03 ? Math.round(rings * 6) : 0, v => { path.style.stroke = v ? `rgb(255 ${236 - v * 3} ${196 - v * 11})` : ''; });
      });
      put('tip', shown > 0.02 ? `translate(${xOf(line, fy).toFixed(1)} ${(fy - 3).toFixed(1)})` : 'translate(-99 -99)', v => tip.setAttribute('transform', v));
    };
    frame = raf(paint); inst.unsubs.push(() => caf(frame));
  },
});
