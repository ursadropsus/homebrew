// <hb-display idle="KN-1"> — the panel's black screen.
// Shows the last touched parameter (name, value, position bar). After a moment of
// no changes it falls back to idle: a scope if `analyser` is set, otherwise the idle text.

import { bus } from './params.js';
import { pixelText } from './pixel.js';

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

    this.drawFace(cx, w, h, now);
  }

  // Idle mascot: a little robot. Eyes blink and wander; the mouth is the oscilloscope.
  // `face()` (set by the instrument) returns { awake, happy, ouch }.
  drawFace(cx, w, h, now) {
    const st = this.face?.() ?? { awake: !!this.analyser }, g = Math.max(2, Math.round(h / 24));
    const snap = v => Math.round(v / g) * g;
    const eyeY = snap(h * 0.22), eyeH = 5 * g, eyeW = 3 * g;
    const look = st.awake ? Math.round(Math.sin(now / 2900) * 1.4) * g : 0;
    const eyes = [snap(w * 0.3) + look, snap(w * 0.7) - eyeW + look];
    this.nextBlink ??= now + 2500;
    if (now > this.nextBlink + 140) this.nextBlink = now + 2000 + Math.random() * 3500;
    const blink = now > this.nextBlink;
    cx.fillStyle = this.fg;
    for (const [i, x] of eyes.entries()) {
      if (!st.awake) cx.fillRect(x, eyeY + 3 * g, eyeW, g);                       // asleep: — —
      else if (st.ouch) {                                                           // > <
        for (let k = 0; k < 5; k++) cx.fillRect(x + (i ? (k < 3 ? 2 - k : k - 2) : (k < 3 ? k : 4 - k)) * g, eyeY + k * g, g, g);
      } else if (st.happy) {                                                        // ^ ^
        cx.fillRect(x + g, eyeY + g, g, g);
        cx.fillRect(x, eyeY + 2 * g, g, g);
        cx.fillRect(x + 2 * g, eyeY + 2 * g, g, g);
      } else if (blink) cx.fillRect(x, eyeY + 3 * g, eyeW, g);
      else {
        cx.fillRect(x, eyeY, eyeW, eyeH);
        cx.fillStyle = '#0a0a0a';
        cx.fillRect(x + g, eyeY + g, g, g);                                         // shine
        cx.fillStyle = this.fg;
      }
    }
    // blush
    cx.fillStyle = st.awake ? 'rgba(255,143,199,0.75)' : 'rgba(255,143,199,0.3)';
    cx.fillRect(eyes[0] - 3 * g, eyeY + 6 * g, 3 * g, g);
    cx.fillRect(eyes[1] + eyeW, eyeY + 6 * g, 3 * g, g);

    const mx0 = snap(w * 0.38), mx1 = snap(w * 0.62), my = snap(h * 0.74);
    if (!st.awake) {
      cx.fillStyle = this.dim;
      cx.fillRect(snap(w / 2) - g, my, 2 * g, g);
      const z = (now / 1400) % 1;                                                    // floating z's
      for (let k = 0; k < 3; k++) {
        const f = (z + k / 3) % 1;
        cx.globalAlpha = 1 - f;
        pixelText(cx, 'z', snap(w * 0.8 + f * g * 6), snap(h * 0.55 - f * h * 0.45), Math.max(1, g * 0.5 * (1 + k * 0.3)), this.dim);
      }
      cx.globalAlpha = 1;
      const idle = this.getAttribute('idle');
      if (idle) pixelText(cx, idle, Math.round(g * 1.5), h - Math.round(g * 4), Math.max(1, Math.round(g / 2)), this.dim);
      return;
    }
    // mouth = scope, quantized into chunky steps
    let y = new Array(Math.round((mx1 - mx0) / g)).fill(0);
    if (this.analyser) {
      const a = this.analyser;
      this.buf ??= new Float32Array(a.fftSize);
      a.getFloatTimeDomainData(this.buf);
      let s = 0;
      for (let i = 1; i < this.buf.length / 2; i++) if (this.buf[i - 1] < 0 && this.buf[i] >= 0) { s = i; break; }
      const n = this.buf.length / 2;
      y = y.map((_, k) => this.buf[s + Math.floor(k / y.length * n)]);
    }
    cx.fillStyle = this.acc;
    const amp = h * 0.42;
    y.forEach((v, k) => {
      const dy = Math.max(-4 * g, Math.min(4 * g, snap(-v * amp)));
      cx.fillRect(mx0 + k * g, my + Math.min(0, dy), g, Math.abs(dy) + g);
    });
  }
}

export const defineDisplay = () => customElements.get('hb-display') || customElements.define('hb-display', Display);
