// <hb-screen> — a small screen for bespoke module visuals.
// Set `paint = (cx, w, h, u, now, colors) => {...}` on the element; u = h / 100.
// px="2": an LED panel. paint() draws into a grid of cells (one canvas pixel = one LED,
// px CSS pixels wide); each frame the grid is shown as square LEDs with gaps, unlit
// LEDs faintly visible and lit ones glowing. Without px it is a plain hi-res canvas.
// All screens share one animation loop. Colours come from CSS vars (--oled-*).

const screens = new Set();
let running = false;
function loop(now) {
  for (const s of screens) s.frame(now);
  requestAnimationFrame(loop);
}

class Screen extends HTMLElement {
  connectedCallback() {
    if (this.cv) return;
    this.innerHTML = '<canvas></canvas>';
    this.cv = this.firstElementChild;
    this.cx = this.cv.getContext('2d');
    this.paint = this.paint || null;
    new ResizeObserver(() => this.size()).observe(this);
    this.size();
    screens.add(this);
    if (!running) { running = true; requestAnimationFrame(loop); }
  }
  size() {
    const w = this.offsetWidth, h = this.offsetHeight, px = +this.getAttribute('px') || 0;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (px) {
      this.cols = Math.max(1, Math.floor(w / px));
      this.rows = Math.max(1, Math.floor(h / px));
      this.k = Math.max(2, Math.round(px * dpr * 1.5));   // device pixels per LED (canvas is stretched to fit)
      this.lo ??= document.createElement('canvas');
      this.lo.width = this.cols;
      this.lo.height = this.rows;
      this.lx = this.lo.getContext('2d');
      this.cv.width = this.cols * this.k;
      this.cv.height = this.rows * this.k;
      this.mask = ledMask(this.cx, this.k);
    } else {
      this.lo = this.lx = null;
      this.cv.width = Math.max(1, Math.round(w * dpr));
      this.cv.height = Math.max(1, Math.round(h * dpr));
    }
    const css = getComputedStyle(this);
    this.colors = {
      fg: css.getPropertyValue('--oled-fg').trim() || '#f2f2ee',
      acc: css.getPropertyValue('--oled-acc').trim() || '#ff5f1f',
      dim: css.getPropertyValue('--oled-dim').trim() || '#4a4a47',
      alt: css.getPropertyValue('--oled-alt').trim() || '#ff8fc7',
      grid: '#1d1d1b',
    };
  }
  frame(now) {
    if (!this.paint || !this.isConnected) return;
    const { cv, cx } = this;
    if (!this.lo) {
      cx.clearRect(0, 0, cv.width, cv.height);
      this.paint(cx, cv.width, cv.height, cv.height / 100, now, this.colors);
      return;
    }
    const { lx, lo, cols, rows } = this;
    lx.imageSmoothingEnabled = false;
    lx.clearRect(0, 0, cols, rows);
    this.paint(lx, cols, rows, rows / 100, now, this.colors);
    composeLeds(cx, lo, this.k, this.mask);
  }
}

// draw a low-res LED grid `lo` onto canvas `cx` (cells of k device px): unlit, halo, LEDs, gaps
export function composeLeds(cx, lo, k, mask) {
  const w = lo.width * k, h = lo.height * k;
  cx.fillStyle = '#17161c';
  cx.fillRect(0, 0, w, h);
  cx.imageSmoothingEnabled = true;
  cx.globalAlpha = 0.6;
  cx.drawImage(lo, -k * 0.8, -k * 0.8, w + k * 1.6, h + k * 1.6);
  cx.globalAlpha = 1;
  cx.imageSmoothingEnabled = false;
  cx.drawImage(lo, 0, 0, w, h);
  cx.fillStyle = mask;
  cx.fillRect(0, 0, w, h);
}
export function ledMask(cx, k) {
  const t = document.createElement('canvas');
  t.width = t.height = k;
  const g = t.getContext('2d'), gap = Math.max(1, Math.round(k * 0.22));
  g.fillStyle = '#08080a';
  g.fillRect(0, 0, k, k);
  g.clearRect(0, 0, k - gap, k - gap);
  return cx.createPattern(t, 'repeat');
}

export const MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';
export const defineScreen = () => customElements.get('hb-screen') || customElements.define('hb-screen', Screen);
