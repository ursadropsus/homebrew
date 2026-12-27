// BAGPIPES by Blackthorn: one bag with its drones and a chanter for each of the two pipers; the switch swaps all of it. Fingers lie on the holes a note closes, the bag swells with BAG, the ends of the drones glow
// while they sound. By hand: press on a chanter and move along it (its piper by itself: that steers it), or drag the bag up and down to squeeze it. The lit keys are switches, and a button of a GAMEPAD can be plugged into each (`data-press`).
import { raf, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { helpFor } from '../help.js';
import { PIPES, bring } from '../pipes.js';

const KINDS = Object.keys(PIPES), TIPS = { highland: 'loud and bright, three drones and quick grace notes', uilleann: 'the soft Irish ones, with slides', gaida: 'the Balkan goat: one deep drone, trills' }, DRONES = { highland: [[34, 24], [118, 62], [196, 62]], uilleann: [[26, 40], [48, 76], [76, 96]], gaida: [[76, 26]] };
export default await makeBody('pipes', [16, 16], {
  extra: (L, n, q) => {
    const rect = ([x0, y0, x1, y1]) => `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`, C = L.chanter, B = L.bag, pic = f => { const e = L.extras.find(x => x.file === f); return `<img class="ppset ${f.startsWith('bag') ? 'ppbagpic' : 'ppreeds'} pp-${f.split('-')[1]}" alt="" draggable="false" src="${new URL(`pipes/${f}.webp`, import.meta.url).href}" style="${rect(e.rect)}">`; }, key = (b, more) => `<button class="ppkey" ${more} style="${place(b)};${raised(L, b.lift)}"><span>${b.label}</span></button>`;
    const kinds = L.buttons.slice(0, 3), [a, , z] = kinds;
    return `${KINDS.map(k => pic('bag-' + k) + pic('reeds-' + k)).join('')}${[0, 1, 2].map(() => '<i class="pphum"></i>').join('')}
    <svg class="ppfingers" aria-hidden="true" viewBox="0 0 ${L.size[0]} ${L.size[1]}" style="${raised(L, C.z)}">${[0, 1].map(v => C.holes.map(y => `<ellipse cx="${C.x[v]}" cy="${y}" rx="6.6" ry="5.6"/>`).join('')).join('')}</svg>
    <button class="ppbag" aria-label="bag: up and down arrows squeeze it" title="drag up to squeeze, down to let the air out" style="${rect([B.x - 78, B.y - 40, B.x + 84, B.y + 34])}"></button>
    ${[0, 1].map(v => `<button class="ppchanter" data-v="${v}" aria-label="chanter ${v + 1}: up and down arrows choose a note, enter plays it" title="press on a hole to play piper ${v + 1}, move along to go from note to note" style="left:${C.x[v] - 20}px;top:${C.holes[0] - 14}px;width:40px;height:${C.holes.at(-1) - C.holes[0] + 26}px;${raised(L, C.z)}"></button>`).join('')}
    <div class="ppkinds" data-press="${q('kind')}" style="left:${a.x - 3}px;top:${a.y - 3}px;width:${a.w + 6}px;height:${z.y + z.h - a.y + 6}px">${kinds.map(b => key({ ...b, x: 3, y: b.y - a.y + 3 }, `data-kind="${b.id}" title="${TIPS[b.id]}"`)).join('')}</div>
    ${L.buttons.slice(3).map(b => key(b, `data-press="${q(b.id)}" data-flip="${b.id}" title="${helpFor('pipes', b.id)}"`)).join('')}${number('BAGPIPES', n, 'left:398px;top:10px')}`;
  },
  mount(el, inst, host, L) {
    const { p } = inst, C = L.chanter, $ = s => el.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)'), put = (b, on) => b.setAttribute('aria-pressed', !!on);
    const bags = Object.fromEntries(KINDS.map(k => [k, $(`.ppbagpic.pp-${k}`)])), hums = [...el.querySelectorAll('.pphum')], tips = [0, 1].map(v => [...el.querySelectorAll('.ppfingers ellipse')].slice(v * C.holes.length, (v + 1) * C.holes.length));
    const swap = () => { const k = p.kind.option; el.dataset.pipes = k; const front = $('.front'); front.dataset.relief = front.dataset.relief.replace(/relief[-\w]*\.webp/, k === KINDS[0] ? 'relief.webp' : `relief-${k}.webp`); for (const b of el.querySelectorAll('[data-kind]')) put(b, b.dataset.kind === k); hums.forEach((h, i) => { const at = DRONES[k][i]; h.hidden = !at; if (at) { h.style.left = at[0] + 'px'; h.style.top = at[1] + 'px'; } }); }; let was = p.kind.value; inst.unsubs.push(p.kind.on((v, _, by) => { if (!inst.dev) bring(p, was, by); was = v; swap(); })); swap();
    for (const b of el.querySelectorAll('[data-kind]')) b.addEventListener('click', () => p.kind.set(KINDS.indexOf(b.dataset.kind), 'ui'));
    for (const b of el.querySelectorAll('[data-flip]')) { const q = p[b.dataset.flip], show = () => put(b, q.value); inst.unsubs.push(q.on(show)); show(); b.addEventListener('click', () => q.set(q.base ? 0 : 1, 'ui')); }
    const awake = () => { if (host.running && inst.dev) return true; host.say('press space', 'to start'); return false; };
    const follow = (b, e, on, off) => { b.setPointerCapture(e.pointerId); const ends = ['pointerup', 'pointercancel', 'lostpointercapture'], done = () => { b.removeEventListener('pointermove', on); for (const k of ends) b.removeEventListener(k, done); off(); }; b.addEventListener('pointermove', on); for (const k of ends) b.addEventListener(k, done); };
    // the chanters: the lowest hole is the note under the key note, the top one an octave above it
    const N = C.holes.length, notes = () => { const d = inst.dev, out = [d.under(0)]; let n = 0; while (out.length < N + 1) { out.push(n); n = d.above(n); } return out; };
    for (const b of el.querySelectorAll('.ppchanter')) {
      const v = +b.dataset.v, id = 'hand' + v; let on = null, spot = 1; const play = i => { if (i === on || !inst.dev) return; on = i; inst.dev.noteOn(id, inst.dev.hzOf(notes()[i]), 0, .9); }, stop = () => { on = null; inst.dev?.noteOff(id); };
      const at = e => { const r = b.getBoundingClientRect(), y = (e.clientY - r.top) / r.height * b.offsetHeight + C.holes[0] - 14; return Math.max(0, Math.min(N, Math.round((C.holes.at(-1) + 8 - y) / (C.holes[1] - C.holes[0])))); };
      b.addEventListener('pointerdown', e => { if (e.button || !awake()) return; const go = m => play(at(m)); go(e); follow(b, e, go, stop); });
      b.addEventListener('keydown', e => { const way = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (way) { e.preventDefault(); e.stopPropagation(); spot = Math.max(0, Math.min(N, spot + way)); if (on != null) play(spot); } else if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat && awake()) play(spot); } });
      b.addEventListener('keyup', e => { if (e.key === 'Enter') stop(); }); b.addEventListener('blur', () => { if (on != null) stop(); });
    }
    const bag = $('.ppbag'); bag.addEventListener('pointerdown', e => { if (e.button) return; const y = e.clientY, from = p.bag.base, z = bag.offsetHeight / bag.getBoundingClientRect().height; follow(bag, e, m => p.bag.set(from + (y - m.clientY) * z / 110, 'ui'), () => {}); });
    bag.addEventListener('keydown', e => { const way = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (way) { e.preventDefault(); e.stopPropagation(); p.bag.nudge(way); } });

    let frame = 0, then = 0, full = .6, sigh = 0; const drawn = {}, set = (k, v, f) => { if (drawn[k] !== v) { drawn[k] = v; f(v); } }, down = [0, 1].map(() => C.holes.map(() => 0));
    const paint = ms => {
      frame = raf(paint); const d = inst.on() && host.running ? inst.dev : null, q = d?.seen, dt = Math.max(0, Math.min(.1, (ms - then) / 1000)); then = ms; const sounds = q ? Math.max(...q.amp, ...q.drones) : 0;
      // a full bag is round, an empty one lies flat; it breathes with whoever blows
      full += ((q && sounds > .02 ? .35 + q.bag * .75 : .22) - full) * (1 - Math.exp(-dt / .22)); sigh += dt * (sounds > .02 ? 1.5 : 0); const s = full + (calm.matches ? 0 : Math.sin(sigh) * .035), by = `scale(${(.965 + s * .045).toFixed(3)}, ${(.86 + s * .165).toFixed(3)})`; set('bag' + p.kind.value, by, x => { bags[p.kind.option].style.transform = x; });
      hums.forEach((h, i) => { if (!h.hidden) set('hum' + i, q ? Math.round(Math.max(...q.drones) * Math.min(1, p.drone.value * 2) * 10 * (.72 + .1 * Math.sin(ms / 1000 * (2 + i * .7)))) / 12 : 0, x => { h.style.opacity = x; }); });
      for (const v of [0, 1]) {
        const on = q && q.amp[v] > .05, n = on ? 12 * Math.log2(q.hz[v] / d.root()) : 0; let open = 0; if (on) { let k = 0; const s = d.steps(); while (open < N && k + .5 < n) { k = d.above(k); open++; } open = n < -.5 ? 0 : open + 1; }
        C.holes.forEach((_, i) => { const want = on && i < N - open ? 1 : 0; down[v][i] += (want - down[v][i]) * (1 - Math.exp(-dt / .022)); set(`f${v}${i}`, Math.round(down[v][i] * 5) / 5, x => { const e = tips[v][i]; e.style.fillOpacity = e.style.strokeOpacity = x; e.setAttribute('cx', C.x[v] + (1 - x) * (i % 2 ? 7 : -7)); }); });
      }
    };
    frame = raf(paint); inst.unsubs.push(() => caf(frame));
  },
});
