// Patch cables: from the sockets of an LFO or ENVELOPE to knobs, drawn over the whole page.
//   drag from a socket to a knob    plug in
//   drag off a plugged socket       move the cable, or drop it on nothing to unplug
//   click a socket, then a knob     the same without dragging (works with Enter too); Esc cancels
import { getParam } from '../../kit/params.js';
import { SLOTS } from '../../devices/lfo.js';
import { isMover } from './studio.js';

const COLORS = ['#ff8a3d', '#6fe3ff', '#ffd23f', '#ff8fc7'];
const NS = 'http://www.w3.org/2000/svg';
export const cableColor = (inst, slot) => COLORS[(slot + inst.n - 1 + ({ env: 2, follow: 1 }[inst.type] ?? 0)) % COLORS.length];

export function createCables({ studio, els, say, describe, save }) {
  const svg = document.createElementNS(NS, 'svg');
  svg.classList.add('cables');
  svg.setAttribute('aria-hidden', 'true');
  document.body.append(svg);
  const drawn = new Map();              // key → { g, d }
  let drag = null;                      // { inst, slot, x, y, moved, armed }

  const movers = () => [...studio.inst.values()].filter(i => isMover(i.type));
  const jackOf = (inst, slot) => els.get(inst.id)?.querySelector(`.jack[data-slot="${slot}"]`);
  const knobOf = id => document.querySelector(`hb-knob[param="${id}"] .knob`);
  const target = el => {
    const knob = el?.closest?.('hb-knob');
    return knob ? { knob, id: knob.getAttribute('param'), p: getParam(knob.getAttribute('param')) } : null;
  };
  const ok = t => !!t?.p?.canMod && t.id.split('.')[0] !== drag?.inst.prefix;

  // ---------- plugging ----------
  function begin(inst, slot, e) {
    drag = { inst, slot, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, armed: false };
    document.body.classList.add('patching');
    for (const k of document.querySelectorAll('hb-knob')) k.classList.toggle('canplug', ok(target(k)));
  }
  function finish() {
    drag = null;
    document.body.classList.remove('patching');
    document.querySelectorAll('.canplug, .plughere').forEach(k => k.classList.remove('canplug', 'plughere'));
    render();
  }
  function plug(t) {
    const { inst, slot } = drag;
    if (!ok(t)) { say("can't plug here", t.p?.step ? 'this knob has fixed steps' : 'try another knob', 2000); return false; }
    studio.link(inst.id, slot, t.id);
    say('cable plugged in', describe(t.id), 2000);
    save();
    return true;
  }
  document.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    if (drag?.armed) {                  // second click of click-click patching
      const t = target(e.target);
      if (t) { e.preventDefault(); e.stopPropagation(); if (plug(t)) finish(); return; }
      finish();
      if (!e.target.closest?.('.jack')) return;
    }
    const jack = e.target.closest?.('.jack');
    if (!jack) return;
    e.preventDefault(); e.stopPropagation();
    begin(studio.inst.get(jack.closest('.dev').dataset.id), +jack.dataset.slot, e);
  }, true);
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    Object.assign(drag, { x: e.clientX, y: e.clientY });
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.moved = true;
    const t = target(document.elementFromPoint(e.clientX, e.clientY));
    document.querySelectorAll('.plughere').forEach(k => k !== t?.knob && k.classList.remove('plughere'));
    if (ok(t)) t.knob.classList.add('plughere');
  });
  document.addEventListener('pointerup', e => {
    if (!drag || drag.armed) return;
    if (!drag.moved) { arm(); return; }
    const t = target(document.elementFromPoint(e.clientX, e.clientY));
    if (t) plug(t);
    else if (drag.inst.opts.links?.[drag.slot]) { studio.link(drag.inst.id, drag.slot, null); say('cable unplugged', '', 1200); save(); }
    finish();
  });
  document.addEventListener('pointercancel', () => drag && finish());
  // carrying a cable: the wheel scrolls the page, it doesn't turn the knob underneath
  document.addEventListener('wheel', e => { if (drag) e.stopPropagation(); }, { capture: true, passive: true });
  function arm() { drag.armed = true; say('now click a knob', 'esc to cancel', 4000); }
  document.addEventListener('keydown', e => {
    if (drag && e.code === 'Escape') { finish(); e.stopImmediatePropagation(); return; }
    if (e.code !== 'Enter') return;
    const jack = e.target.closest?.('.jack'), t = drag?.armed && target(e.target);
    if (t) { e.preventDefault(); e.stopImmediatePropagation(); if (plug(t)) finish(); }
    else if (jack) {
      e.preventDefault();
      const r = jack.getBoundingClientRect();
      begin(studio.inst.get(jack.closest('.dev').dataset.id), +jack.dataset.slot, { clientX: r.x + 40, clientY: r.y + 40 });
      arm();
    }
  }, true);

  // ---------- panels: what each socket is plugged into ----------
  function render() {
    for (const inst of movers()) for (let s = 0; s < SLOTS; s++) {
      const id = inst.opts.links?.[s], row = jackOf(inst, s)?.closest('.out');
      if (!row) continue;
      row.classList.toggle('plugged', !!id);
      row.style.setProperty('--cable', cableColor(inst, s));
      row.querySelector('.to').textContent = id ? describe(id) : 'drag to a knob';
    }
  }
  studio.addEventListener('links', render);
  studio.addEventListener('change', render);

  // ---------- drawing ----------
  const path = (a, b) => {              // hangs like a real cable: longer spans sag more
    const sag = 26 + Math.hypot(b.x - a.x, b.y - a.y) * 0.22;
    const bow = Math.max(0, 70 - Math.abs(b.x - a.x));      // straight up or down: curve out to the side, clear of the sockets
    return `M${a.x} ${a.y}C${a.x - bow} ${a.y + sag} ${b.x - bow} ${b.y + sag} ${b.x} ${b.y}`;
  };
  const centre = el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; };
  const foot = el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.bottom + 1) }; };
  function put(key, a, b, col) {
    let c = drawn.get(key);
    if (!c) {
      const g = document.createElementNS(NS, 'g');
      g.innerHTML = '<path class="shade"/><path class="wire"/><path class="shine"/><circle class="plug" r="6"/><circle class="plug" r="6"/>';
      svg.append(g);
      drawn.set(key, (c = { g, d: '' }));
    }
    const d = path(a, b);
    if (c.d === d && c.col === col) return;
    Object.assign(c, { d, col });
    c.g.style.color = col;
    const [shade, wire, shine, p0, p1] = c.g.children;
    wire.setAttribute('d', d); shine.setAttribute('d', d); shade.setAttribute('d', d);
    p0.setAttribute('cx', a.x); p0.setAttribute('cy', a.y); p1.setAttribute('cx', b.x); p1.setAttribute('cy', b.y);
  }
  function frame() {
    requestAnimationFrame(frame);
    const seen = new Set();
    for (const inst of movers()) for (let s = 0; s < SLOTS; s++) {
      const id = inst.opts.links?.[s], mine = drag?.inst === inst && drag.slot === s;
      if (!id && !mine) continue;
      const jack = jackOf(inst, s), end = !mine && knobOf(id);
      if (!jack || (!mine && !end)) continue;
      const key = `${inst.id}.${s}`;
      seen.add(key);
      put(key, centre(jack), mine ? { x: drag.x, y: drag.y } : foot(end), cableColor(inst, s));
    }
    for (const [k, c] of drawn) if (!seen.has(k)) { c.g.remove(); drawn.delete(k); }
  }
  requestAnimationFrame(frame);
  render();
  return { render };
}
