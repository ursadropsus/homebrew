// UPRIGHT BASS by Levee & Daughters: four thick strings drawn live, with a fingertip where one is pressed down. By hand: press on a string to pluck it, move along it to slide.
import { raf, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { around, number, pick, raised } from './names.js';
import { LINES, OPEN, PLAYS, stringOf } from '../upright.js';

export default await makeBody('upright', [16, 22], {
  extra: (L, n) => {
    const S = L.string, X = L.bass.x, up = raised(L, S.z);
    return `<svg class="wires" aria-hidden="true" viewBox="0 0 ${L.size[0]} ${L.size[1]}" style="${up}">${OPEN.map((_, i) => `<path stroke-width="${(3 - i * 0.45).toFixed(1)}"/>`).join('')}<circle r="6.4"/></svg>
    <button class="fretneck" aria-label="strings: arrow keys choose a string and a note, enter plucks it" title="press on a string to pluck it, move along it to slide" style="left:${X - 28}px;top:${S.nut}px;width:56px;height:${S.bridge - S.nut - 8}px;${up}"></button>
    ${around(L, 'tune', ['as sent', ...PLAYS.slice(1)], 25)}${around(L, 'line', Object.keys(LINES), 25)}${number('UPRIGHT BASS', n, 'left:414px;top:66px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), S = L.string, X = L.bass.x, calm = matchMedia('(prefers-reduced-motion: reduce)'), paths = [...el.querySelectorAll('.wires path')], tip = $('.wires circle'), neck = $('.fretneck'), long = S.bridge - S.nut;
    pick(el, inst, 'tune'); pick(el, inst, 'line'); const awake = () => { if (host.running && inst.dev) return true; host.say('press space', 'to start'); return false; };
    const yOf = n => S.nut + long * (1 - 2 ** (-n / 12)), nOf = y => -12 * Math.log2(1 - Math.max(0, Math.min(long * 0.75, y - S.nut)) / long), xOf = (s, y) => X + (s - 1.5) * (S.gap[0] + (S.gap[1] - S.gap[0]) * (y - S.nut) / long);
    const spot = e => { const r = neck.getBoundingClientRect(), z = neck.offsetHeight / r.height; return [X - 28 + (e.clientX - r.left) * z, S.nut + (e.clientY - r.top) * z]; }, near = ([x, y]) => { let s = 0; for (let k = 1; k < 4; k++) if (Math.abs(xOf(k, y) - x) < Math.abs(xOf(s, y) - x)) s = k; return s; };
    neck.addEventListener('pointerdown', e => {
      if (e.button || !awake()) return; const at = spot(e), s = near(at), open = at[1] > S.board; inst.dev.press(s, open ? 0 : nOf(at[1])); neck.setPointerCapture(e.pointerId);      // below the board there is nothing to press on: the open string
      const go = m => { if (!open) inst.dev?.press(s, nOf(spot(m)[1])); }, ends = ['pointerup', 'pointercancel', 'lostpointercapture'], done = () => { neck.removeEventListener('pointermove', go); for (const k of ends) neck.removeEventListener(k, done); inst.dev?.lifted(); }; neck.addEventListener('pointermove', go); for (const k of ends) neck.addEventListener(k, done);
    });
    let on = 1, up = 0; neck.addEventListener('keydown', e => {
      const way = { ArrowUp: -1, ArrowDown: 1 }[e.key], side = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (way || side) { e.preventDefault(); e.stopPropagation(); up = Math.max(0, Math.min(18, up + (way || 0))); on = Math.max(0, Math.min(3, on + (side || 0))); if (inst.dev?.finger) inst.dev.press(on, up); } else if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat && awake()) inst.dev.press(on, up); }
    });
    neck.addEventListener('keyup', e => { if (e.key === 'Enter') inst.dev?.lifted(); }); neck.addEventListener('blur', () => inst.dev?.lifted());

    let frame = 0, then = 0, seen = -1, line = 0, note = 0, fy = S.nut, shown = 0; const swing = [0, 0, 0, 0], drawn = {}, put = (k, v, f) => { if (drawn[k] !== v) { drawn[k] = v; f(v); } };
    const paint = ms => {
      frame = raf(paint); const d = inst.on() && host.running ? inst.dev : null, dt = Math.max(0, Math.min(0.1, (ms - then) / 1000)), now = d ? d.ac.currentTime - (d.ac.outputLatency || 0) : 0; then = ms;
      for (const h of d?.log ?? []) if (h.t <= now && h.t > seen) { seen = h.t; note = h.m; line = d.finger ? d.finger.s : stringOf(h.m); if (!h.tied) { swing.forEach((v, i) => { swing[i] = v * (i === line ? 0 : 0.3); }); swing[line] = h.loud * (h.mute ? 0.5 : 1); } } if (!d) seen = -1;
      const live = d?.ringing.some(x => x.t <= now && !(x.stop < now)), up = note - OPEN[line], down = up > 0.4 && swing[line] > 0.03 && !!d; if (down) { fy += (yOf(Math.min(up, 28)) - fy) * (shown > 0.05 ? 1 - Math.exp(-dt / 0.03) : 1); shown = 1; } else shown = Math.max(0, shown - dt * 5);
      paths.forEach((path, s) => {
        swing[s] *= Math.exp(-dt / (s === line && live ? 0.9 - s * 0.12 : 0.07)); const y0 = s === line && down ? fy : S.nut, a = calm.matches || swing[s] < 0.015 ? 0 : Math.sin(ms * (0.06 + s * 0.013)) * 4.4 * swing[s], mid = (y0 + S.bridge) / 2;
        put('w' + s, `M${xOf(s, S.nut).toFixed(1)} ${S.nut}L${xOf(s, y0).toFixed(1)} ${y0.toFixed(1)}Q${(xOf(s, mid) + a * 2).toFixed(1)} ${mid.toFixed(1)} ${xOf(s, S.bridge).toFixed(1)} ${S.bridge}L${(X + (s - 1.5) * 8).toFixed(1)} ${S.tail}`, v => path.setAttribute('d', v)); put('l' + s, swing[s] > 0.05 ? Math.round(swing[s] * 6) : 0, v => { path.style.stroke = v ? `rgb(255 ${232 - v * 3} ${186 - v * 11})` : ''; });
      });
      put('tip', shown > 0.02 ? `translate(${xOf(line, fy).toFixed(1)} ${(fy - 4).toFixed(1)})` : 'translate(-99 -99)', v => tip.setAttribute('transform', v));
    };
    frame = raf(paint); inst.unsubs.push(() => caf(frame));
  },
});
