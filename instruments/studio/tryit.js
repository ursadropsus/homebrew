// TRY IT: a demo with a few large buttons that change it while it plays (the user, 2027-01-02: "bigger UI hints when they click buttons"). Written for the first thing a newcomer
// hears, so a press answers three times: the knobs really turn, all but the module they are on goes dark with a ring round the knob, and a line in large type says what one hears.
//   tries   { name: { name: what the button says, icon, look: [{ at: module, ring: a param id (or the end of one, where a knob stands for several), says: [large, small], set: { param: value } }], back: { at, ring, says } } }
//           look goes one after the other; taken back, all of it returns at once. Later tries win where two turn the same knob, whatever was pressed first
//   order   the buttons from left to right
//   even    (the tries that are on) → knobs that keep every mixture about as loud
//   nudge   an ARPEGGIATOR that gets a chord at each press, so nobody presses into a pause and hears nothing
// A hand on a knob wins until a button needs that knob again.
import { getParam } from '../../kit/params.js';
import { raf, caf } from '../../kit/frames.js';
import { fit } from './fit.js';
const ICONS = {
  down: '<path d="M4 7h6M11 13h6M18 19h6M25 25h6"/>',
  baton: '<path d="M7 28L27 6"/><circle cx="7.5" cy="27.5" r="3.5" class="full"/><path d="M14 6q-5 2-6 7M28 17q-1 5-6 7"/>',
  moon: '<path d="M24 21.5A10.5 10.5 0 1 1 15.5 6a8.5 8.5 0 0 0 8.500 15.5Z" class="full"/><path d="M25 5v6M22 8h6"/>',
};
const STOP = 2600, LAST = 3900, GLIDE = 1100;      // ms: how long the light rests on one module, on the last one, and how long a knob takes

export function createTries(studio, { tries, order, even = () => ({}), nudge }, { els, wrap, reduced, leave }) {
  const on = new Set(), turns = new Map(), timers = new Set(), ids = [...new Set([...Object.values(tries).flatMap(t => t.look.flatMap(l => Object.keys(l.set))), ...Object.keys(even(on))])];
  const start = Object.fromEntries(ids.map(id => [id, getParam(id).base]));
  const offs = ids.map(id => getParam(id).on((v, p, src) => { if (!['demo', 'mod', 'quiet'].includes(src)) turns.delete(id); }));
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
  const put = (id, v) => { const p = getParam(id); if (!p) return; p.quiet = true; try { p.set(v, 'demo'); } finally { p.quiet = false; } };
  const goal = () => Object.assign({ ...start }, ...Object.entries(tries).filter(([k]) => on.has(k)).flatMap(([, t]) => t.look.map(l => l.set)), even(on));
  // `some` = which knobs; options jump, the others glide. What gets quieter does so quickly: the players who wake up are there at once
  function turn(some) {
    const to = goal(), now = performance.now();
    for (const id of some) {
      const p = getParam(id); if (!p || p.base === to[id]) { turns.delete(id); continue; }
      if (p.options) put(id, to[id]); else turns.set(id, { from: p.toNorm(p.base), to: p.toNorm(to[id]), at: now, long: id.endsWith('.gain') && to[id] < p.base ? 220 : GLIDE });
    }
  }
  const turning = setInterval(() => {
    const now = performance.now();
    for (const [id, { from, to, at, long }] of turns) { const p = getParam(id), k = Math.min(1, (now - at) / long), e = k * k * (3 - 2 * k); if (p) put(id, p.fromNorm(from + (to - from) * e)); if (k >= 1 || !p) turns.delete(id); }
  }, 33);

  // ---------- what one sees ----------
  const deck = document.createElement('div'), spot = document.createElement('div'), ring = document.createElement('i'), line = document.createElement('p');
  deck.className = 'tries inviting'; deck.setAttribute('role', 'group'); deck.setAttribute('aria-label', 'change what is playing'); spot.className = 'tryspot'; ring.className = 'tryring'; line.className = 'tryline'; line.setAttribute('role', 'status');
  deck.innerHTML = order.map(k => `<button data-k="${k}" aria-pressed="false"><svg viewBox="0 0 34 32" aria-hidden="true">${ICONS[tries[k].icon]}</svg><b>${tries[k].name}</b><i class="lamp"></i></button>`).join('') + '<button class="off">Go to my own rack</button>';
  document.body.append(spot, ring, line, deck);
  const middle = () => { const r = wrap.getBoundingClientRect(), x = Math.round(r.left + r.width / 2), wide = Math.round(Math.min(r.width, innerWidth) - 24); for (const el of [deck, line]) { el.style.left = `${x}px`; el.style.maxWidth = `${wide}px`; } };
  const watch = new ResizeObserver(middle); watch.observe(wrap); middle();
  let lit = null, frame = 0, step = 0;
  const knob = ({ at, ring: r }) => { const el = els.get(at); return r.includes('.') ? el?.querySelector(`hb-knob[param="${r}"], [data-toggle="${r}"]`) : el?.querySelector(`hb-knob[param^="${at}."][param$="${r}"]`); };
  function follow() {
    if (!lit) return;
    const w = wrap.getBoundingClientRect(), m = lit.el.getBoundingClientRect(), k = lit.knob?.getBoundingClientRect(), top = Math.max(w.top, m.top);
    spot.style.cssText = `left:${m.left}px;top:${top}px;width:${m.width}px;height:${Math.max(0, Math.min(innerHeight, m.bottom) - top)}px`;
    if (k) { const d = Math.max(k.width, k.height) + 22; ring.style.cssText = `left:${k.left + k.width / 2 - d / 2}px;top:${k.top + k.height / 2 - d / 2}px;width:${d}px;height:${d}px`; }
    ring.hidden = !k; frame = raf(follow);
  }
  function show(l) {
    const el = els.get(l.at); if (!el) return;
    lit = { el, knob: knob(l) }; const w = wrap.getBoundingClientRect(), room = deck.getBoundingClientRect().top - 120 - w.top, m = el.getBoundingClientRect(), k = (lit.knob ?? el).getBoundingClientRect();
    // the whole module where it fits above the buttons, else the part with the knob
    const y = m.height <= room ? m.top + m.height / 2 : Math.min(k.top + k.height / 2, m.bottom - room / 2);
    wrap.scrollBy({ top: (y - w.top - room / 2) / fit.k, behavior: reduced ? 'auto' : 'smooth' });
    line.innerHTML = `<b>${l.says[0]}</b><span>${l.says[1]}</span>`; for (const e of [spot, ring, line]) { e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
    caf(frame); follow();
  }
  function dark() { lit = null; caf(frame); for (const e of [spot, ring, line]) e.classList.remove('on'); }
  const mark = () => deck.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', on.has(b.dataset.k)));

  function chord() {
    const dev = studio.inst.get(nudge)?.dev, ac = studio.ac, pcs = studio.chordsNow()?.dev?.says(step); if (!studio.running || !dev || !pcs || dev.held(ac.currentTime).length) return;
    const t = ac.currentTime + .03, home = studio.home(); pcs.slice(0, 3).forEach((n, i) => { dev.noteOn(`try${i}`, home * 2 ** (n / 12), t, .9); dev.noteOff(`try${i}`, t + 1.1); });
  }
  function press(k) {
    timers.forEach(clearTimeout); timers.clear(); deck.classList.remove('inviting');
    const t = tries[k]; if (!on.delete(k)) on.add(k); mark(); chord();
    if (!on.has(k)) { turn(ids); show(t.back); later(dark, LAST); return; }
    turn(ids.filter(id => !t.look.slice(1).some(l => id in l.set)));      // the first stop, whatever an earlier press still had to do, and the loudness
    t.look.forEach((l, i) => later(() => { if (i) turn(Object.keys(l.set)); show(l); }, i * STOP)); later(dark, (t.look.length - 1) * STOP + LAST);
  }
  deck.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (e.detail) b.blur(); if (b.dataset.k) press(b.dataset.k); else leave(); });      // (blur: space goes on stopping and starting the rack)
  const own = () => { if (lit) dark(); }; for (const type of ['wheel', 'pointerdown']) wrap.addEventListener(type, own, { passive: true });      // whoever takes over sees everything again
  return {
    press, get on() { return [...on]; }, goal,
    step(s) { step = s; if (s === 0) later(chord, 250); },
    stop() { clearInterval(turning); timers.forEach(clearTimeout); offs.forEach(f => f()); watch.disconnect(); dark(); for (const type of ['wheel', 'pointerdown']) wrap.removeEventListener(type, own); for (const e of [deck, spot, ring, line]) e.remove(); },
  };
}
