// HORSEHEAD FIDDLE by Tenger: a fiddle standing on an orange chest. The switch swaps the front of its box; the two strings are drawn live, with a fingertip on the note; the bow goes to and fro as
// the sound does, and the horse nods at every stroke. By hand: press on the neck and move along it (the bow goes by itself), or take the bow and draw it across: how fast is how loud.
import { raf, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { FIDDLES } from '../khuur.js';

const TIPS = { herder: 'a skin over the box and a heavy, grainy bow: raw, a little nasal', concert: 'a wooden box and a lighter bow: round and singing' };
export default await makeBody('khuur', [12, 16], {
  extra: (L, n) => {
    const rect = ([x0, y0, x1, y1]) => `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`, art = f => new URL(`khuur/${f}.webp`, import.meta.url).href, at = f => rect(L.extras.find(e => e.file === f).rect), S = L.string, F = L.fiddle, up = raised(L, S.z);
    return `${FIDDLES.map(f => `<img class="khfront kh-${f}" alt="" draggable="false" src="${art('front-' + f)}" style="${at('front-' + f)}">`).join('')}
    <svg class="khstrings" aria-hidden="true" viewBox="0 0 ${L.size[0]} ${L.size[1]}" style="${up}"><path/><path/><circle r="5.5"/></svg>
    <img class="khhead" alt="" draggable="false" src="${art('head')}" style="${at('head')}"><img class="khbow" alt="" draggable="false" src="${art('bow')}" style="${at('bow')}">
    <button class="khneck" aria-label="neck: up and down arrows choose a note, enter plays it" title="press on the neck to play, move along it to slide from note to note" style="left:${F.x - 24}px;top:${S.nut}px;width:48px;height:${F.top + 24 - S.nut}px;${up}"></button>
    <button class="khdraw" aria-label="bow: hold enter to bow" title="take the bow and draw it across the strings: how fast is how loud. It plays the note that is held, or the last one" style="left:${F.x - 76}px;top:${L.bow.y - 26}px;width:152px;height:50px;${raised(L, L.bow.z)}"></button>
    ${L.buttons.map(b => `<button class="loomkey" data-do="${b.id}" title="${TIPS[b.id]}" style="${place(b)};${raised(L, b.lift)}"><span>${b.label}</span></button>`).join('')}${number('HORSEHEAD FIDDLE', n, 'left:250px;top:14px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, S = L.string, X = L.fiddle.x, calm = matchMedia('(prefers-reduced-motion: reduce)'), [one, two] = el.querySelectorAll('.khstrings path'), tip = $('.khstrings circle'), head = $('.khhead'), bow = $('.khbow'), neck = $('.khneck'), draw = $('.khdraw');
    const swap = () => { el.dataset.fiddle = p.kind.option; FIDDLES.forEach((f, i) => $(`[data-do="${f}"]`).setAttribute('aria-pressed', p.kind.base === i)); }; inst.unsubs.push(p.kind.on(swap)); swap();
    FIDDLES.forEach((f, i) => $(`[data-do="${f}"]`).addEventListener('click', () => p.kind.set(i, 'ui')));
    const awake = () => { if (host.running && inst.dev) return true; host.say('press space', 'to start'); return false; };
    // the neck: from the open string (the KEY) up over two octaves, on the notes of the scale. y in px of the front ↔ half-tones above the open string
    const long = S.bridge - S.nut, yOf = n => S.nut + long * (1 - 2 ** (-n / 12)), nOf = y => -12 * Math.log2(1 - Math.max(0, Math.min(long * 0.68, y - S.nut)) / long), open = () => host.home() * 2 ** p.oct.value;
    const tones = () => { const s = inst.dev.steps(); return [0, 1].flatMap(o => s.map(x => x + 12 * o)); }, note = y => { const n = nOf(y); return tones().reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a)); };
    const follow = (b, e, on, off) => { b.setPointerCapture(e.pointerId); const ends = ['pointerup', 'pointercancel', 'lostpointercapture'], done = () => { b.removeEventListener('pointermove', on); for (const k of ends) b.removeEventListener(k, done); off(); }; b.addEventListener('pointermove', on); for (const k of ends) b.addEventListener(k, done); };
    const yAt = e => { const r = neck.getBoundingClientRect(); return S.nut + (e.clientY - r.top) / r.height * neck.offsetHeight; };
    neck.addEventListener('pointerdown', e => { if (e.button || !awake()) return; const go = m => inst.dev?.finger(open() * 2 ** (note(yAt(m)) / 12)); go(e); follow(neck, e, go, () => inst.dev?.lifted()); });
    let place = 0; const press = () => { if (awake()) { const t = tones(); inst.dev.finger(open() * 2 ** (t[Math.min(place, t.length - 1)] / 12)); } };
    neck.addEventListener('keydown', e => { const way = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (way && inst.dev) { e.preventDefault(); e.stopPropagation(); place = Math.max(0, Math.min(tones().length - 1, place + way)); if (inst.dev.held.includes('hand')) press(); } else if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } });
    neck.addEventListener('keyup', e => { if (e.key === 'Enter') inst.dev?.lifted(); }); neck.addEventListener('blur', () => inst.dev?.lifted());

    // the bow in the player's hand: its speed, smoothed; a hand that stands still stops it
    let own = null;
    draw.addEventListener('pointerdown', e => {
      if (e.button || !awake()) return; const z = draw.offsetWidth / draw.getBoundingClientRect().width; own = { x: e.clientX * z, from: e.clientX * z, at: bowX, then: e.timeStamp, v: 0 }; inst.dev.bow(0);
      follow(draw, e, m => { const x = m.clientX * z, dt = Math.max(4, m.timeStamp - own.then) / 1000; own.v = Math.max(-1, Math.min(1, own.v + ((x - own.x) / dt / 420 - own.v) * Math.min(1, dt / 0.03))); own.x = x; own.then = m.timeStamp; inst.dev?.bow(own.v); }, () => { own = null; inst.dev?.bow(null); });
    });
    draw.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat && awake()) inst.dev.bow(0.6); }); const still = () => { if (!own) inst.dev?.bow(null); }; draw.addEventListener('keyup', still); draw.addEventListener('blur', still);

    let frame = 0, then = 0, bowX = 0, was = 0, nod = 0, turns = 0, swing = 0, hum = 0, fy = S.nut, shown = 0; const drawn = {}, put = (k, v, f) => { if (drawn[k] !== v) { drawn[k] = v; f(v); } };
    const paint = ms => {
      frame = raf(paint); const d = inst.on() && host.running ? inst.dev : null, q = d?.seen, dt = Math.max(0, Math.min(0.1, (ms - then) / 1000)), go = q ? Math.min(1, q.amp * 5) : 0; then = ms;
      // the bow: where its travel has taken it, folded so that it never leaves the strings
      if (own) { if (Math.abs(own.v) > 0.01 && performance.now() - own.then > 60) { own.v *= 0.6; d?.bow(Math.abs(own.v) < 0.02 ? 0 : own.v); } bowX = Math.max(-46, Math.min(46, own.at + own.x - own.from)); was = q?.bow ?? 0; }
      else if (q) { const step = (q.bow - was) * 340; was = q.bow; bowX = Math.max(-46, Math.min(46, bowX + step)); if (Math.sign(step) === Math.sign(bowX) && Math.abs(bowX) > 24) bowX -= step * (Math.abs(bowX) - 24) / 24; if (go < 0.02) bowX *= Math.exp(-dt / 0.5); }
      put('bow', bowX.toFixed(1), v => { bow.style.transform = `translate(${v}px, 0)`; });
      // the horse nods at a stroke
      if (q && q.turns !== turns) { turns = q.turns; nod = 1; } nod *= Math.exp(-dt / 0.13); swing += ((q && !calm.matches ? nod * 4.5 * Math.min(1, go * 2) : 0) - swing) * (1 - Math.exp(-dt / 0.035)); put('nod', swing.toFixed(1), v => { head.style.transform = +v ? `rotate(${v}deg)` : ''; });
      const n = q && go > 0.01 ? 12 * Math.log2(q.hz / open()) : 0, stopped = n > 0.4; if (stopped) { fy += (yOf(Math.min(n, 27)) - fy) * (shown > 0.05 ? 1 - Math.exp(-dt / 0.03) : 1); shown = 1; } else shown = Math.max(0, shown - dt * 5);
      hum += (go - hum) * (1 - Math.exp(-dt / 0.05)); const a = calm.matches ? 0 : hum < 0.02 ? 0 : Math.sin(ms * 0.13) * 2.6 * hum, b = calm.matches || !q?.low || hum < 0.02 ? 0 : Math.sin(ms * 0.09 + 1) * 2.8 * hum * q.low, y0 = stopped ? fy : S.nut, [g0, g1] = S.gap, xr = y => X + g0 + (g1 - g0) * (y - S.nut) / long;
      put('one', `M${X + g0} ${S.nut}L${xr(y0).toFixed(1)} ${y0.toFixed(1)}Q${(xr((y0 + S.bridge) / 2) + a * 2).toFixed(1)} ${((y0 + S.bridge) / 2).toFixed(1)} ${X + g1} ${S.bridge}L${X + 3} ${S.tail}`, v => one.setAttribute('d', v));
      put('two', `M${X - g0} ${S.nut}Q${(X - (g0 + g1) / 2 + b * 2).toFixed(1)} ${(S.nut + S.bridge) / 2} ${X - g1} ${S.bridge}L${X - 3} ${S.tail}`, v => two.setAttribute('d', v));
      put('tip', shown > 0.02 ? `translate(${(X + g0 + 4).toFixed(1)} ${(fy - 3).toFixed(1)})` : 'translate(-99 -99)', v => tip.setAttribute('transform', v)); put('glow', hum > 0.03 ? Math.round(hum * 8) : 0, v => { one.style.stroke = v ? `rgb(255 ${236 - v * 2} ${200 - v * 9})` : ''; });
    };
    frame = raf(paint); inst.unsubs.push(() => caf(frame));
  },
});
