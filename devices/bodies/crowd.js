// BARN CROWD by Levee & Daughters: a boot, two hands, two mugs and a hat, each a key. They move when they're heard: the boot comes down, the hands meet, the mugs clink, and the hat goes up with a holler (what it hides is worth a look).
import { raf, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { around, number, pick } from './names.js';
import { BEATS, GROUPS, KNOBS } from '../crowd.js';

const SAYS = { stomp: 'boot: click to stomp', clap: 'hands: click to clap', mug: 'mugs: click to clink them', holler: 'hat: click it and somebody hollers' }, FILES = { stomp: ['boot'], clap: ['handl', 'handr'], mug: ['mugl', 'mugr'], holler: ['hat'] };
export default await makeBody('crowd', [20, 14], {
  extra: (L, n) => {
    const art = f => new URL(`crowd/${f}.webp`, import.meta.url).href, rect = f => L.extras.find(e => e.file === f).rect;
    return `${GROUPS.map(k => { const all = FILES[k].map(rect), x0 = Math.min(...all.map(r => r[0])), y0 = Math.min(...all.map(r => r[1])), x1 = Math.max(...all.map(r => r[2])), y1 = Math.max(...all.map(r => r[3])); return `<button class="bcthing" data-hit="${k}" aria-label="${SAYS[k].split(':')[0]}" title="${SAYS[k]}" style="left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px">${FILES[k].map((f, i) => `<img alt="" draggable="false" src="${art(f)}" style="left:${all[i][0] - x0}px;top:${all[i][1] - y0}px;width:${all[i][2] - all[i][0]}px;height:${all[i][3] - all[i][1]}px">`).join('')}</button>`; }).join('')}
    ${around(L, 'beat', Object.keys(BEATS), 25)}${number('BARN CROWD', n, 'left:250px;top:40px')}`;
  },
  mount(el, inst, host) {
    const { p } = inst, calm = matchMedia('(prefers-reduced-motion: reduce)'), keys = Object.fromEntries(GROUPS.map(k => [k, el.querySelector(`[data-hit="${k}"]`)])), img = Object.fromEntries(GROUPS.map(k => [k, [...keys[k].querySelectorAll('img')]])); pick(el, inst, 'beat');
    const play = k => { if (!host.running || !inst.dev) { host.say('press space', 'to start'); return; } if (p[KNOBS[k]].value < 0.01) { host.say(KNOBS[k], 'turned down'); return; } inst.dev.hit(k, 0, 0.92); };
    for (const k of GROUPS) { keys[k].addEventListener('pointerdown', e => { if (!e.button) play(k); }); keys[k].addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat) play(k); }); }
    img.stomp[0].style.transformOrigin = '20% 88%'; for (const i of [0, 1]) { img.clap[i].style.transformOrigin = '50% 90%'; img.mug[i].style.transformOrigin = '50% 92%'; } img.holler[0].style.transformOrigin = '50% 80%';

    // since = how long ago each was heard, force = how hard; waiting = the next one is on its way
    let frame = 0; const last = {}, force = {}, drawn = {}, put = (id, e, v) => { if (drawn[id] !== v) { drawn[id] = v; e.style.transform = v; } };
    const paint = () => {
      frame = raf(paint); const d = inst.on() && host.running ? inst.dev : null, now = d ? d.ac.currentTime - (d.ac.outputLatency || 0) : 0, next = {}; if (!d) for (const k of GROUPS) delete last[k];
      for (const h of d?.log ?? []) if (h.t <= now) { if (!(last[h.k] >= h.t)) { last[h.k] = h.t; force[h.k] = h.loud; } } else next[h.k] = Math.min(next[h.k] ?? Infinity, h.t);
      // from the hit, how far away it is again: 0 = just now, 1 = at rest; it swings out before the next one
      const away = (k, back, before) => { const s = now - (last[k] ?? -9), to = (next[k] ?? Infinity) - now, rest = 1 - Math.exp(-s / back); return calm.matches ? 1 : to < before ? rest * (0.35 + 0.65 * Math.min(1, to / before)) + 0.5 * Math.sin(Math.PI * Math.min(1, to / before)) : rest; }, live = k => !!d && now - (last[k] ?? -9) < 4;
      const b = live('stomp') ? away('stomp', 0.09, 0.12) * 11 : 0, c = away('clap', 0.08, 0.1), m = away('mug', 0.12, 0.14), s = now - (last.holler ?? -9), f = 0.6 + 0.5 * (force.holler ?? 0), fly = d && !calm.matches && s < 1.3 ? Math.max(0, Math.sin(Math.PI * Math.min(1, s / 1.05))) : 0, sway = s > 1.05 && s < 1.3 ? Math.sin((s - 1.05) / 0.25 * Math.PI) * 3 : 0;
      put('b', img.stomp[0], `rotate(${(-b).toFixed(1)}deg)`); for (const i of [0, 1]) { const w = i ? -1 : 1; put('c' + i, img.clap[i], `translateX(${((1 - c) * 13 * w).toFixed(1)}px) rotate(${((1 - c) * 5 * w).toFixed(1)}deg)`); put('m' + i, img.mug[i], `translate(${((1 - m) * 9 * w).toFixed(1)}px,${(-(1 - m) * 5).toFixed(1)}px) rotate(${((1 - m) * 9 * w).toFixed(1)}deg)`); }
      put('h', img.holler[0], `translate(${(fly * 10 * f).toFixed(1)}px,${(-fly * 92 * f).toFixed(1)}px) rotate(${(fly * 24 * f - sway).toFixed(1)}deg)`);
    };
    frame = raf(paint); inst.unsubs.push(() => caf(frame));
  },
});
