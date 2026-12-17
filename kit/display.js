// <hb-display idle="KN-1"> — the panel's black screen.
// Shows the last touched parameter (name, value, position bar). After a moment of
// no changes it falls back to idle: a scope if `analyser` is set, otherwise the idle text.

import { bus } from './params.js';

const HOLD_MS = 1600;

class Display extends HTMLElement {
  connectedCallback() {
    if (this.cv) return;
    this.innerHTML = `<canvas></canvas>`;
    this.cv = this.firstElementChild;
    this.cx = this.cv.getContext('2d');
    this.analyser = null;
    this.current = null;
    this.until = 0;
    const fromParam = p => { if (!p.quiet) this.hold(p); };
    bus.addEventListener('change', e => fromParam(e.detail));
    document.addEventListener('hb-touch', e => fromParam(e.detail));
    // hover: knobs announce themselves; any element with data-tip="label|text" does too
    this.hover = null;
    document.addEventListener('hb-hover', e => { this.hover = e.detail; });
    document.addEventListener('pointerover', e => {
      const el = e.target.closest?.('[data-tip]');
      if (el) { const [label, text] = el.dataset.tip.split('|'); this.hover = { label, text, tip: true }; }
    });
    document.addEventListener('pointerout', e => {
      const el = e.target.closest?.('[data-tip]');
      if (el && !el.contains(e.relatedTarget) && this.hover?.tip) this.hover = null;
    });
    new ResizeObserver(() => this.size()).observe(this);
    this.size();
    const loop = () => { this.draw(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  hold(item, ms = HOLD_MS) { this.current = item; this.until = performance.now() + ms; }
  // show an arbitrary message: show('LEAD', 'A3'), optional norm 0..1 draws the bar
  show(label, text, norm = null, ms = HOLD_MS) { this.hold({ label, text, norm }, ms); }

  size() {
    const r = this.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    this.cv.width = Math.max(1, Math.round(r.width * d));
    this.cv.height = Math.max(1, Math.round(r.height * d));
    const css = getComputedStyle(this);
    this.fg = css.getPropertyValue('--oled-fg').trim() || '#f2f2ee';
    this.acc = css.getPropertyValue('--oled-acc').trim() || '#ff5f1f';
    this.dim = css.getPropertyValue('--oled-dim').trim() || '#555';
  }

  // `badge` (e.g. '● REC 00:12') sits in the top-right corner over everything
  draw() {
    this.drawMain();
    if (!this.badge) return;
    const { cv, cx } = this, u = cv.height / 100;
    cx.font = `700 ${13 * u}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
    cx.textAlign = 'right';
    cx.fillStyle = performance.now() % 1000 < 600 ? '#ff3b30' : '#7a1d18';
    cx.fillText(this.badge, cv.width - 8 * u, 18 * u);
    cx.textAlign = 'left';
  }

  drawMain() {
    const { cv, cx, fg, acc, dim } = this, w = cv.width, h = cv.height, u = h / 100;
    const now = performance.now();
    const dragging = document.querySelector('hb-knob.active');
    if (dragging && this.current?.format) this.until = now + HOLD_MS;
    // scope leaves a short phosphor trail; text screens clear fully
    const scopeMode = this.analyser && !(this.current && now < this.until) && !this.hover;
    if (scopeMode) { cx.fillStyle = 'rgba(10,10,10,0.38)'; cx.fillRect(0, 0, w, h); }
    else cx.clearRect(0, 0, w, h);
    cx.textBaseline = 'alphabetic';

    const showing = this.current && now < this.until ? this.current : this.hover;
    if (showing) {
      const c = showing, pad = 10 * u, isParam = !!c.format;
      const text = isParam ? (c.detail ? c.detail() : c.format()) : c.text;
      cx.fillStyle = dim;
      cx.font = `600 ${15 * u}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
      cx.fillText(c.label.toUpperCase(), pad, 26 * u);
      cx.fillStyle = fg;
      let size = 34;
      cx.font = `600 ${size * u}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
      while (size > 16 && cx.measureText(text).width > w - pad * 2) {
        size -= 2;
        cx.font = `600 ${size * u}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
      }
      cx.fillText(text, pad, 64 * u);
      if (c.norm == null) return;
      // position bar: bipolar params fill from the centre
      const y = 80 * u, bw = w - pad * 2, bh = 6 * u, n = c.norm;
      cx.fillStyle = dim;
      cx.fillRect(pad, y, bw, bh);
      cx.fillStyle = acc;
      if (c.bipolar) { const m = pad + bw / 2, x = pad + bw * n; cx.fillRect(Math.min(m, x), y, Math.abs(x - m) || 2 * u, bh); }
      else cx.fillRect(pad, y, Math.max(2 * u, bw * n), bh);
      return;
    }

    if (this.analyser) {
      const a = this.analyser;
      this.buf ??= new Float32Array(a.fftSize);
      a.getFloatTimeDomainData(this.buf);
      // crude trigger: start at an upward zero crossing so the wave stands still
      let s = 0;
      for (let i = 1; i < this.buf.length / 2; i++) if (this.buf[i - 1] < 0 && this.buf[i] >= 0) { s = i; break; }
      const n = this.buf.length / 2;
      cx.strokeStyle = acc;
      cx.lineWidth = Math.max(1.5, 2.5 * u / 2);
      cx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * w, y = h / 2 - this.buf[s + i] * h * 0.42;
        i ? cx.lineTo(x, y) : cx.moveTo(x, y);
      }
      cx.stroke();
      return;
    }

    cx.fillStyle = dim;
    cx.font = `600 ${22 * u}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
    cx.textAlign = 'center';
    cx.fillText(this.getAttribute('idle') || '', w / 2, h / 2 + 8 * u);
    cx.textAlign = 'left';
  }
}

export const defineDisplay = () => customElements.get('hb-display') || customElements.define('hb-display', Display);
