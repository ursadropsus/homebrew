// THE LABEL DESK: a jar's label, large, to write its name, pick a shape and a paper, and paint on it with the studio's own brush (devices/paintwork.js).
// Opened by a click on a label, on the shelf or on the rack. What was done is kept when it is put away.
import { WIDE, HIGH, SHARP, SHAPES, PAPERS, base, write, lay, letters, canvas } from '../../devices/bodies/label.js';
import { Coat, Hand, SIZES, ROW, FULL, canPaint } from '../../devices/paintwork.js';
import { palette } from './paint.js';

export function createLabels({ say, longest }) {
  let desk = null, now = null, brush = { paint: 5, size: 0 };
  // label: as in label.js; save({ name, look, paint }) when it is put away changed
  async function open(label, save) {
    close(); if (!desk) build(); await letters(); const from = document.activeElement;
    now = { ...label, look: [...label.look], paint: [...label.paint ?? []], save, from, was: null }; now.was = told(); desk.hidden = false; if (pal) pal.el.hidden = false;
    $('input').value = now.name; fresh(); $('input').focus({ preventScroll: true });
  }
  const told = () => JSON.stringify([now.name, now.look, now.paint]), $ = s => desk.querySelector(s);
  let pal = null, coat = null, hand = null, paper, wet, top, ring, frame = 0;
  function build() {
    desk = document.createElement('section'); desk.className = 'labeldesk'; desk.setAttribute('role', 'dialog'); desk.setAttribute('aria-label', 'the label of this jar');
    const mini = (s, p) => { const c = document.createElement('canvas'); c.width = 108; c.height = 69; c.getContext('2d').drawImage(base([s, p]).canvas, 0, 0, 108, 69); return c; };
    desk.innerHTML = `<div class="sheetwrap"><canvas></canvas><canvas></canvas><canvas></canvas></div><div class="ways"><label>name <input maxlength="${longest}" spellcheck="false" autocomplete="off"></label>
      <div class="shapes" role="group" aria-label="shape">${SHAPES.map((s, i) => `<button data-shape="${i}" title="${s.name}" aria-label="${s.name}"></button>`).join('')}</div><div class="papers" role="group" aria-label="paper">${PAPERS.map((p, i) => `<button data-paper="${i}" title="${p.name}" aria-label="${p.name}" style="--p:${p.paper};--q:${p.print}"></button>`).join('')}</div>
      <button class="word" data-undo title="ctrl+z">undo</button><button class="word" data-clean title="takes all the paint off">wash off</button><button class="word go" data-done title="esc">done</button></div>`;
    document.body.append(desk); desk.querySelectorAll('[data-shape]').forEach((b, i) => b.append(mini(i, 0)));
    [paper, wet, top] = desk.querySelectorAll('.sheetwrap canvas'); for (const c of [paper, wet, top]) { c.width = WIDE * SHARP; c.height = HIGH * SHARP; }
    if (canPaint()) { pal = palette({ ...brush, say: () => {}, pick: p => { brush = p; }, done: () => close() }); pal.el.classList.add('forlabel'); document.body.append(pal.el); }
    ring = document.createElement('div'); ring.className = 'paintring'; ring.hidden = true; document.body.append(ring);
    $('input').addEventListener('input', e => { now.name = clean(e.target.value) || label0(); rewrite(); });
    desk.addEventListener('click', e => { const b = e.target.closest('button'); if (e.target === desk) { close(); return; } if (!b) return; const { shape, paper, undo, clean, done } = b.dataset;
      if (shape) now.look[0] = +shape; else if (paper) now.look[1] = +paper; else if (undo != null) now.paint.pop(); else if (clean != null) now.paint = []; else if (done != null) { close(); return; } fresh(); });
    const at = e => { const r = top.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * WIDE, (e.clientY - r.top) / r.height * HIGH]; }, wrap = $('.sheetwrap');
    const follow = e => { const R = SIZES[brush.size] * top.getBoundingClientRect().width / WIDE; ring.hidden = !pal; Object.assign(ring.style, { width: R * 2 + 'px', height: R * 2 + 'px', transform: `translate(${e.clientX - R}px, ${e.clientY - R}px)` }); ring.classList.toggle('wipes', brush.paint === 0 || !!(e.buttons & 2)); };
    const begin = (p, x, y) => { hand = new Hand(p, brush.size, x, y); hand.with = p; coat.start(p, brush.size, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'.indexOf(hand.text[2]), ...hand.places[0]); };
    const lift = () => { if (!hand) return; coat.end(); if (hand.with || now.paint.length) now.paint.push(hand.text); hand = null; };
    wrap.addEventListener('pointerdown', e => { if (!pal || (e.button !== 0 && e.button !== 2)) return; e.preventDefault(); $('input').blur(); if (now.paint.join('').length > FULL) { say('no room', 'this label can hold no more paint', 2400); return; } wrap.setPointerCapture(e.pointerId); begin(e.button === 2 ? 0 : brush.paint, ...at(e)); if (!frame) frame = requestAnimationFrame(tick); });
    wrap.addEventListener('pointermove', e => { follow(e); if (!hand) return; const all = e.getCoalescedEvents?.() ?? []; for (const q of all.length ? all : [e]) { const [x, y] = at(q); if (hand.full) { const p = hand.with; lift(); begin(p, x, y); } for (const s of hand.move(x, y)) coat.go(...s); } });
    const up = () => { if (!hand) return; lift(); show(); rewrite(); }; wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up); wrap.addEventListener('pointerleave', () => { if (!hand) ring.hidden = true; }); wrap.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => { if (!now) return; e.stopImmediatePropagation(); const typing = e.target === $('input');
      if (e.code === 'Escape' || (typing && /Enter$/.test(e.code))) { e.preventDefault(); close(); } else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !typing) { e.preventDefault(); now.paint.pop(); fresh(); }
      else if (!typing && /^Bracket/.test(e.code) && pal) pal.set({ size: ROW[Math.max(0, Math.min(ROW.length - 1, ROW.indexOf(brush.size) + (e.code === 'BracketRight' ? 1 : -1)))] }); }, true);
  }
  const clean = s => s.replace(/'/g, '’').replace(/[<>&"`]/g, '').trim(), label0 = () => JSON.parse(now.was)[0];      // (code.js refuses these letters)
  function tick() { frame = 0; if (!hand) return; coat.flush(); show(); frame = requestAnimationFrame(tick); }
  function show() { const x = wet.getContext('2d'); x.clearRect(0, 0, wet.width, wet.height); x.drawImage(coat.canvas, 0, 0, wet.width, wet.height); }
  // the paper is another one, or a stroke is gone: all of it is laid anew
  function fresh() {
    const b = base(now.look), x = paper.getContext('2d'); x.clearRect(0, 0, paper.width, paper.height); x.drawImage(b.canvas, 0, 0); if (canPaint()) { coat = new Coat(b.g); for (const t of now.paint) lay(coat, t); show(); } rewrite();
    for (const [k, v] of [['shape', now.look[0]], ['paper', now.look[1]]]) for (const q of desk.querySelectorAll(`[data-${k}]`)) q.setAttribute('aria-pressed', +q.dataset[k] === v);
    $('[data-undo]').disabled = $('[data-clean]').disabled = !now.paint.length;
  }
  function rewrite() {
    const x = top.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, top.width, top.height); x.scale(SHARP, SHARP); const [under, u] = canvas(); u.drawImage(paper, 0, 0, WIDE, HIGH); u.drawImage(wet, 0, 0, WIDE, HIGH); write(x, now, under, now.paint.length > 0); $('[data-undo]').disabled = $('[data-clean]').disabled = !now.paint.length;
  }
  function close() {
    if (!now) return; if (hand) { coat.end(); now.paint.push(hand.text); hand = null; } const { save, name, look, paint, was, from } = now, changed = told() !== was; now = null; desk.hidden = true; if (pal) pal.el.hidden = true; ring.hidden = true; from?.focus?.({ preventScroll: true });
    if (changed) save({ name, look, paint });
  }
  return { open, close, get on() { return !!now; } };
}
