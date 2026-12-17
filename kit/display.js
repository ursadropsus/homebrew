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
    const show = p => { this.current = p; this.until = performance.now() + HOLD_MS; };
    bus.addEventListener('change', e => show(e.detail));
    document.addEventListener('hb-touch', e => show(e.detail));
    new ResizeObserver(() => this.size()).observe(this);
    this.size();
    const loop = () => { this.draw(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  size() {
    const r = this.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    this.cv.width = Math.max(1, Math.round(r.width * d));
    this.cv.height = Math.max(1, Math.round(r.height * d));
  }

  draw() {
    const { cv, cx } = this, w = cv.width, h = cv.height, u = h / 100;
    const css = getComputedStyle(this);
    const fg = css.getPropertyValue('--oled-fg').trim() || '#f2f2ee';
    const acc = css.getPropertyValue('--oled-acc').trim() || '#ff5f1f';
    const dim = css.getPropertyValue('--oled-dim').trim() || '#555';
    const now = performance.now();
    const dragging = document.querySelector('hb-knob.active');
    if (dragging) this.until = now + HOLD_MS;
    cx.clearRect(0, 0, w, h);
    cx.textBaseline = 'alphabetic';

    if (this.current && now < this.until) {
      const p = this.current, pad = 10 * u;
      cx.fillStyle = dim;
      cx.font = `600 ${15 * u}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
      cx.fillText(p.label.toUpperCase(), pad, 26 * u);
      cx.fillStyle = fg;
      cx.font = `600 ${34 * u}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
      cx.fillText(p.format(), pad, 64 * u);
      // position bar: bipolar params fill from the centre
      const y = 80 * u, bw = w - pad * 2, bh = 6 * u, n = p.norm;
      cx.fillStyle = dim;
      cx.fillRect(pad, y, bw, bh);
      cx.fillStyle = acc;
      if (p.bipolar) { const c = pad + bw / 2, x = pad + bw * n; cx.fillRect(Math.min(c, x), y, Math.abs(x - c) || 2 * u, bh); }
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
