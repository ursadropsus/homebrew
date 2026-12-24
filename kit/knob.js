// <hb-knob param="cutoff" size="s|m|l" color="orange|blue|white|dark|green">
//
// Feel (Reason-style, all deliberate):
//   drag up/down      fixed travel: TRAVEL px = full range, no acceleration
//   Shift while drag  10x finer, can be pressed/released mid-drag
//   double-click      reset to default (Ctrl/Cmd-click too)
//   mouse wheel       2% per notch, Shift = 0.2%; stepped knobs move one step
//   arrow keys        same as wheel; PageUp/Down x5; Home/End = min/max
// slide="78" cap="22": a slider instead. The cap (22 px long) travels 78 px up and down, exactly with the mouse.
// across (with slide): it lies on its side, the cap travels from left to right.
// The cursor hides while dragging so the eye stays on the knob and its readout.

import { raf } from './frames.js';
import { getParam } from './params.js';

const TRAVEL = 220, FINE = 10, A0 = -135, SWEEP = 270;
const R_ARC = 43, R_T0 = 46.5, R_T1 = 50;

const pt = (a, r) => {
  const t = (a * Math.PI) / 180;
  return [50 + r * Math.sin(t), 50 - r * Math.cos(t)];
};
const f2 = n => n.toFixed(2);
function arc(a0, a1, r) {
  if (a1 < a0) [a0, a1] = [a1, a0];
  if (a1 - a0 < 0.5) return '';
  const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r);
  return `M${f2(x0)} ${f2(y0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${f2(x1)} ${f2(y1)}`;
}
function ticks(p) {
  const n = p.steps || 11, out = [];
  for (let i = 0; i < n; i++) {
    const a = A0 + (SWEEP * i) / (n - 1), [x0, y0] = pt(a, R_T0), [x1, y1] = pt(a, R_T1);
    const major = !p.steps && (i === 0 || i === n - 1 || i === (n - 1) / 2);
    out.push(`<line class="tick${major ? ' major' : ''}" x1="${f2(x0)}" y1="${f2(y0)}" x2="${f2(x1)}" y2="${f2(y1)}"/>`);
  }
  return out.join('');
}

class Knob extends HTMLElement {
  connectedCallback() {
    if (this.p) return;
    this.slide = +this.getAttribute('slide') || 0; this.long = +this.getAttribute('cap') || 0; this.across = this.hasAttribute('across');
    const p = (this.p = getParam(this.getAttribute('param')));
    if (!p) { this.textContent = `?${this.getAttribute('param')}`; return; }
    this.innerHTML = `
      <div class="knob" tabindex="0" role="slider" aria-label="${p.label}">
        <svg class="ring" viewBox="0 0 ${this.across ? `${this.slide + this.long} 30` : this.slide ? `30 ${this.slide + this.long}` : '100 100'}" aria-hidden="true">
          ${this.slide ? '<path class="track"/>' : `${ticks(p)}<path class="track" d="${arc(A0, A0 + SWEEP, R_ARC)}"/>`}<path class="glow"/><path class="fill"/><path class="span"/><circle class="moving" r="5"/>
        </svg>
        <div class="cap"><div class="rot"><span class="ind"></span></div></div>
      </div>
      <div class="lbl">${p.label}</div><div class="val"></div>`;
    this.el = this.firstElementChild;
    this.fill = this.querySelector('.fill');
    this.glow = this.querySelector('.glow');
    this.rot = this.querySelector('.rot');
    this.valEl = this.querySelector('.val');
    this.el.setAttribute('aria-valuemin', p.min);
    this.el.setAttribute('aria-valuemax', p.max);
    this.span = this.querySelector('.span');
    this.moving = this.querySelector('.moving');
    p.on((v, _, src) => {
      if (src === 'mod') { this.moved ??= raf(() => { this.moved = null; this.move(); }); return; }      // up to 50 times a second: drawn with everything else
      this.render();
      // a stepped knob under someone's hand passes a notch
      if (p.steps && (!src || src === 'ui') && (this.classList.contains('active') || this.matches(':hover, :focus-within'))) this.dispatchEvent(new CustomEvent('hb-notch', { bubbles: true }));
    });
    this.render();
    this.bind();
  }

  // a slider: how far down the middle of the cap is at n (0..1)
  along(n) { return this.long / 2 + this.slide * n; }
  down(n) { return this.long / 2 + this.slide * (1 - n); }
  render() {
    const p = this.p, a = A0 + SWEEP * p.norm;
    if (this.across) this.el.style.setProperty('--x', `${this.slide * p.norm}px`);
    else if (this.slide) this.el.style.setProperty('--y', `${this.slide * (1 - p.norm)}px`);
    else {
      if (!this.turned) this.rot.style.transform = `rotate(${a}deg)`;
      const d = p.bipolar ? arc(0, a, R_ARC) : arc(A0, a, R_ARC);
      this.fill.setAttribute('d', d);
      this.glow.setAttribute('d', d);
    }
    this.valEl.textContent = p.format();
    this.el.setAttribute('aria-valuenow', p.base);
    this.el.setAttribute('aria-valuetext', p.format());
    if (p.span || this.cabled) this.move(true);
  }
  turn(n) { this.rot.style.transform = `rotate(${A0 + SWEEP * n}deg)`; }
  // moved by a cable: the knob stays where it was set; the ring shows the reach and a dot travels along it
  move(reach = false) {
    const p = this.p, n = p.norm, at = k => Math.min(1, Math.max(0, k));
    if (!!p.span !== !!this.cabled) { this.cabled = !!p.span; this.classList.toggle('cabled', this.cabled); reach = true; }
    if (!p.span) { if (this.turned) { this.turned = false; this.turn(n); } return; }
    // the cap turns with what moves it; the lit arc stays where it's set
    if (!this.slide) { this.turned = true; this.turn(at(n + p.offset)); }
    if (reach || p.span !== this.reach) { this.reach = p.span; this.span.setAttribute('d', this.across ? `M${f2(this.along(at(n - p.down)))} 27H${f2(this.along(at(n + p.up)))}` : this.slide ? `M27 ${f2(this.down(at(n - p.down)))}V${f2(this.down(at(n + p.up)))}` : arc(A0 + SWEEP * at(n - p.down), A0 + SWEEP * at(n + p.up), R_ARC)); }
    const [x, y] = this.across ? [this.along(at(n + p.offset)), 27] : this.slide ? [27, this.down(at(n + p.offset))] : pt(A0 + SWEEP * at(n + p.offset), R_ARC);
    this.moving.setAttribute('cx', f2(x)); this.moving.setAttribute('cy', f2(y));
  }

  bind() {
    const p = this.p, el = this.el, travel = this.slide || TRAVEL;
    let drag = null;
    const end = () => {
      if (!drag) return;
      drag = null;
      this.classList.remove('active');
      document.documentElement.classList.remove('hb-dragging');
    };
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      // focus for arrow keys, but no keyboard focus ring on a mouse grab
      el.focus({ preventScroll: true, focusVisible: false });
      if (e.ctrlKey || e.metaKey) return p.reset();
      el.setPointerCapture(e.pointerId);
      // keep a continuous position so stepped knobs need real travel between detents
      drag = { y: e.clientY, x: e.clientX, n: p.norm, moved: false };
      this.classList.add('active');
      this.dispatchEvent(new CustomEvent('hb-touch', { bubbles: true, detail: p }));
    });
    el.addEventListener('pointermove', e => {
      if (!drag) return;
      const dy = this.across ? drag.x - e.clientX : e.clientY - drag.y;
      if (!dy) return;
      drag.y = e.clientY; drag.x = e.clientX;
      if (!drag.moved) { drag.moved = true; document.documentElement.classList.add('hb-dragging'); }
      drag.n = Math.min(1, Math.max(0, drag.n - dy / (e.shiftKey ? travel * FINE : travel)));
      // params with a detent (pitches) settle on it while dragging; Shift drags freely
      if (p.detent && !e.shiftKey) p.set(p.detent(p.fromNorm(drag.n)), 'ui');
      else p.setNorm(drag.n, 'ui');
    });
    // hovering shows the knob on the panel display (name, full value)
    el.addEventListener('pointerenter', () => this.dispatchEvent(new CustomEvent('hb-hover', { bubbles: true, detail: p })));
    el.addEventListener('pointerleave', () => this.dispatchEvent(new CustomEvent('hb-hover', { bubbles: true, detail: null })));
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    el.addEventListener('dblclick', () => p.reset());
    el.addEventListener('wheel', e => {
      e.preventDefault();
      // Shift+wheel arrives as deltaX on Windows
      const d = e.deltaY || e.deltaX;
      if (d) p.nudge(d < 0 ? 1 : -1, e.shiftKey);
      this.flash();
    }, { passive: false });
    el.addEventListener('keydown', e => {
      const k = e.key;
      let handled = true;
      if (k === 'ArrowUp' || k === 'ArrowRight') p.nudge(1, e.shiftKey);
      else if (k === 'ArrowDown' || k === 'ArrowLeft') p.nudge(-1, e.shiftKey);
      else if (k === 'PageUp') for (let i = 0; i < 5; i++) p.nudge(1);
      else if (k === 'PageDown') for (let i = 0; i < 5; i++) p.nudge(-1);
      else if (k === 'Home') p.set(p.min);
      else if (k === 'End') p.set(p.max);
      else if (k === 'Delete' || k === 'Backspace') p.reset();
      else handled = false;
      if (handled) { e.preventDefault(); this.flash(); }
    });
  }

  // brief "touched" highlight for wheel/keyboard changes
  flash() {
    this.classList.add('touched');
    clearTimeout(this._t);
    this._t = setTimeout(() => this.classList.remove('touched'), 700);
  }
}

export const defineKnob = () => customElements.get('hb-knob') || customElements.define('hb-knob', Knob);
