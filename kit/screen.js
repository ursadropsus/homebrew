// <hb-screen> — a small OLED-style canvas for bespoke module visuals.
// Set `paint = (cx, w, h, u, now) => {...}` on the element; u = h / 100.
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
    // px="3": chunky 8-bit mode, one canvas pixel per 3 CSS pixels, scaled up unsmoothed
    const r = { width: this.offsetWidth, height: this.offsetHeight }, px = +this.getAttribute('px') || 0;
    const d = px ? 1 / px : Math.min(2, devicePixelRatio || 1);
    this.cv.width = Math.max(1, Math.round(r.width * d));
    this.cv.height = Math.max(1, Math.round(r.height * d));
    this.cv.style.imageRendering = px ? 'pixelated' : '';
    this.t0 ??= performance.now();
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
    cx.imageSmoothingEnabled = false;
    if (!this.trail) cx.clearRect(0, 0, cv.width, cv.height);
    else { cx.fillStyle = `rgba(10,10,10,${this.trail})`; cx.fillRect(0, 0, cv.width, cv.height); }
    this.paint(cx, cv.width, cv.height, cv.height / 100, now, this.colors);
  }
}

export const MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';
export const defineScreen = () => customElements.get('hb-screen') || customElements.define('hb-screen', Screen);
