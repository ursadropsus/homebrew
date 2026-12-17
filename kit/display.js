// <hb-display idle="KN-1"> — the panel's main screen, drawn as an LED dot-matrix.
// Shows the last touched parameter (name, value, position bar) or a hovered tip. When idle
// it shows a little robot face (if `face` is set) whose mouth is a scope of `analyser`.
// Everything is drawn into a low-res cell grid, then each cell is lit as a glowing LED.

import { bus } from './params.js';
import { pixelText, textWidth } from './pixel.js';
import { composeLeds, ledMask } from './screen.js';

const HOLD_MS = 1600;
const CELL = 3.4; // CSS px per LED

const COL = { label: '#ff8fc7', value: '#fff3e0', bar: '#ffb347', barDim: '#3a2a1c', eye: '#d8fbff', blush: '#ff6fae', mouth: '#ffb347', dim: '#5a5a66', rec: '#ff3b30' };

class Display extends HTMLElement {
  connectedCallback() {
    if (this.cv) return;
    this.innerHTML = `<canvas></canvas>`;
    this.cv = this.firstElementChild;
    this.cx = this.cv.getContext('2d');
    this.lo = document.createElement('canvas');
    this.lx = this.lo.getContext('2d');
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
      if (el) { const [label, text] = el.dataset.tip.split('|'); this.hover = { label, text, tip: true, since: performance.now() }; }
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
    const w = this.offsetWidth, h = this.offsetHeight, d = Math.min(2, devicePixelRatio || 1);
    this.lo.width = this.cols = Math.max(8, Math.floor(w / CELL));
    this.lo.height = this.rows = Math.max(8, Math.floor(h / CELL));
    this.k = Math.max(3, Math.round(CELL * d * 1.3));   // device px per LED; the canvas is stretched to fit
    this.cv.width = this.cols * this.k;
    this.cv.height = this.rows * this.k;
    this.look = { back: '#17161c', halo: 0.65, mask: ledMask(this.cx, this.k, 'square') };
  }

  draw() {
    const { lx, cols, rows } = this, now = performance.now();
    if (document.querySelector('hb-knob.active') && this.current?.format) this.until = now + HOLD_MS;
    const showing = this.current && now < this.until ? this.current : this.hover;
    // the face leaves a short phosphor trail; text clears fully
    if (showing) lx.clearRect(0, 0, cols, rows);
    else {
      lx.globalCompositeOperation = 'destination-out';
      lx.fillStyle = 'rgba(0,0,0,0.45)';
      lx.fillRect(0, 0, cols, rows);
      lx.globalCompositeOperation = 'source-over';
    }
    if (showing) this.drawText(showing, now);
    else this.drawFace(now);
    if (this.badge && now % 1000 < 600) pixelText(lx, this.badge.replace('●', '').trim(), cols - 2, 2, 1, COL.rec, 'right');
    this.paintLeds();
  }

  paintLeds() { composeLeds(this.cx, this.lo, this.k, this.look); }

  drawText(c, now) {
    const { lx, cols, rows } = this, isParam = !!c.format;
    const text = String(isParam ? (c.detail ? c.detail() : c.format()) : c.text);
    pixelText(lx, c.label, 2, 2, 1, COL.label);
    // biggest scale that fits on one line; otherwise wrap small, paging if it's long
    const scale = [3, 2].find(s => textWidth(text, s) <= cols - 4);
    if (scale) pixelText(lx, text, 2, scale === 3 ? 10 : 11, scale, COL.value);
    else {
      const per = Math.floor((cols - 3) / 4), lines = [];
      for (const word of text.split(' ')) {
        const last = lines.at(-1);
        if (last != null && (last + ' ' + word).length <= per) lines[lines.length - 1] = last + ' ' + word;
        else lines.push(word);
      }
      const fit = Math.max(1, Math.floor((rows - 14) / 6)), pages = Math.ceil(lines.length / fit);
      const page = pages > 1 ? Math.floor((now - (c.since ?? 0)) / 2400) % pages : 0;
      lines.slice(page * fit, page * fit + fit).forEach((l, i) => pixelText(lx, l, 2, 10 + i * 6, 1, COL.value));
    }
    if (c.norm == null) return;
    const n = c.norm, y = rows - 4, bw = cols - 4;
    lx.fillStyle = COL.barDim;
    lx.fillRect(2, y, bw, 2);
    lx.fillStyle = COL.bar;
    if (c.bipolar) { const m = 2 + Math.round(bw / 2), x = 2 + Math.round(bw * n); lx.fillRect(Math.min(m, x), y, Math.max(1, Math.abs(x - m)), 2); }
    else lx.fillRect(2, y, Math.max(1, Math.round(bw * n)), 2);
  }

  // Idle mascot: a little robot. Eyes blink and wander; the mouth is the oscilloscope.
  // `face()` (set by the instrument) returns { awake, happy, ouch }.
  drawFace(now) {
    const { lx, cols, rows } = this, st = this.face?.() ?? { awake: !!this.analyser }, g = 2;
    const eyeY = Math.round(rows * 0.16), eyeW = 3 * g, eyeH = 5 * g;
    const look = st.awake ? Math.round(Math.sin(now / 2900) * 1.4) * g : 0;
    const eyes = [Math.round(cols * 0.3) + look, Math.round(cols * 0.7) - eyeW + look];
    this.nextBlink ??= now + 2500;
    if (now > this.nextBlink + 140) this.nextBlink = now + 2000 + Math.random() * 3500;
    const blink = now > this.nextBlink;
    const block = (x, y, w = g, h = g) => lx.fillRect(x, y, w, h);
    lx.fillStyle = st.awake ? COL.eye : COL.dim;
    for (const [i, x] of eyes.entries()) {
      if (!st.awake || (blink && !st.happy && !st.ouch)) block(x, eyeY + 3 * g, eyeW);
      else if (st.ouch) for (let k = 0; k < 5; k++) block(x + (i ? Math.abs(2 - k) : 2 - Math.abs(2 - k)) * g, eyeY + k * g);
      else if (st.happy) { block(x + g, eyeY + g); block(x, eyeY + 2 * g); block(x + 2 * g, eyeY + 2 * g); }
      else { block(x, eyeY, eyeW, eyeH); lx.clearRect(x + g, eyeY + g, g, g); }
    }
    lx.fillStyle = st.awake ? COL.blush : '#4a2a3a';
    block(eyes[0] - 3 * g, eyeY + 6 * g, 3 * g, 1);
    block(eyes[1] + eyeW, eyeY + 6 * g, 3 * g, 1);

    const my = Math.round(rows * 0.76), mx0 = Math.round(cols * 0.36), mx1 = Math.round(cols * 0.64);
    if (!st.awake) {
      lx.fillStyle = COL.dim;
      block(Math.round(cols / 2) - 2, my, 4, 1);
      const z = (now / 1400) % 1;
      for (let k = 0; k < 3; k++) {
        const f = (z + k / 3) % 1;
        lx.globalAlpha = 1 - f;
        pixelText(lx, 'z', Math.round(cols * 0.8 + f * 6), Math.round(rows * 0.5 - f * rows * 0.4), 1, COL.dim);
      }
      lx.globalAlpha = 1;
      const idle = this.getAttribute('idle');
      if (idle) pixelText(lx, idle, 2, rows - 6, 1, COL.dim);
      return;
    }
    let ys = new Array(mx1 - mx0).fill(0);
    if (this.analyser) {
      const a = this.analyser;
      this.buf ??= new Float32Array(a.fftSize);
      a.getFloatTimeDomainData(this.buf);
      let s = 0;
      for (let i = 1; i < this.buf.length / 2; i++) if (this.buf[i - 1] < 0 && this.buf[i] >= 0) { s = i; break; }
      const n = this.buf.length / 2;
      ys = ys.map((_, k) => this.buf[s + Math.floor(k / ys.length * n)]);
    }
    lx.fillStyle = COL.mouth;
    ys.forEach((v, k) => {
      const dy = Math.max(-5, Math.min(5, Math.round(-v * rows * 0.4)));
      block(mx0 + k, my + Math.min(0, dy), 1, Math.abs(dy) + 1);
    });
  }
}

export const defineDisplay = () => customElements.get('hb-display') || customElements.define('hb-display', Display);
