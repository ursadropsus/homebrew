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
    const r = this.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    this.cv.width = Math.max(1, Math.round(r.width * d));
    this.cv.height = Math.max(1, Math.round(r.height * d));
    const css = getComputedStyle(this);
    this.colors = {
      fg: css.getPropertyValue('--oled-fg').trim() || '#f2f2ee',
      acc: css.getPropertyValue('--oled-acc').trim() || '#ff5f1f',
      dim: css.getPropertyValue('--oled-dim').trim() || '#4a4a47',
      grid: '#1d1d1b',
    };
  }
  frame(now) {
    if (!this.paint || !this.isConnected) return;
    const { cv, cx } = this;
    cx.clearRect(0, 0, cv.width, cv.height);
    this.paint(cx, cv.width, cv.height, cv.height / 100, now, this.colors);
  }
}

export const MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';
export const defineScreen = () => customElements.get('hb-screen') || customElements.define('hb-screen', Screen);
