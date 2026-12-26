// <hb-screen> — a small screen for bespoke module visuals.
// Set `paint = (cx, w, h, u, now, colors) => {...}` on the element; u = h / 100.
// px="2": an LED panel. paint() draws into a grid of cells (one canvas pixel = one LED,
// px CSS pixels wide); each frame the grid is shown as square LEDs with gaps, unlit
// LEDs faintly visible and lit ones glowing. Without px it is a plain hi-res canvas.
// All screens share one animation loop. Colours come from CSS vars (--oled-*).

import { raf, sight } from './frames.js';

const screens = new Set();
let running = false;
let resting = false;
// nothing is drawn while something else covers the whole page (RIDE)
export const restScreens = on => { resting = on; };
function loop(now) {
  if (!resting) for (const s of screens) s.frame(now);
  raf(loop);
}

class Screen extends HTMLElement {
  connectedCallback() {
    if (this.cv) { screens.add(this); return; }
    this.innerHTML = '<canvas></canvas>';
    this.cv = this.firstElementChild;
    this.cx = this.cv.getContext('2d');
    this.paint = this.paint || null;
    new ResizeObserver(() => this.size()).observe(this);
    this.size();
    // don't draw while scrolled out of view
    this.onScreen = true; this.drawn = 0;
    new IntersectionObserver(([e]) => { this.onScreen = e.isIntersecting; }).observe(this);
    screens.add(this);
    if (!running) { running = true; raf(loop); }
  }
  disconnectedCallback() { screens.delete(this); }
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
      const css = getComputedStyle(this), shape = this.getAttribute('led') || 'square';
      this.look = {
        back: css.getPropertyValue('--led-back').trim() || '#17161c',
        halo: LOOKS[shape] ?? 0.6,
        mask: ledMask(this.cx, this.k, shape, css.getPropertyValue('--led-gap').trim() || '#08080a'),
      };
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
    if (!this.paint || !this.isConnected || (!this.onScreen && this.drawn >= sight.since)) return;      // out of sight: only once, before the camera moves away
    this.drawn = performance.now();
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
    composeLeds(cx, lo, this.k, this.look);
  }
}

// draw a low-res LED grid `lo` onto canvas `cx` (cells of k device px): unlit, halo, LEDs, gaps.
// look = { back: unlit cell colour, halo: 0..1, mask: pattern from ledMask() }
export function composeLeds(cx, lo, k, look) {
  const w = lo.width * k, h = lo.height * k;
  cx.fillStyle = look.back;
  cx.fillRect(0, 0, w, h);
  cx.imageSmoothingEnabled = true;
  cx.globalAlpha = look.halo;
  cx.drawImage(lo, -k * 0.9, -k * 0.9, w + k * 1.8, h + k * 1.8);
  cx.globalAlpha = 1;
  cx.imageSmoothingEnabled = false;
  cx.drawImage(lo, 0, 0, w, h);
  cx.fillStyle = look.mask;
  cx.fillRect(0, 0, w, h);
}
// one LED cell as a repeating tile. shape: square | round | vfd (fine mesh) | crt (scanlines)
export function ledMask(cx, k, shape = 'square', gapColor = '#08080a') {
  const t = document.createElement('canvas');
  t.width = t.height = k;
  const g = t.getContext('2d'), gap = Math.max(1, Math.round(k * 0.22));
  g.fillStyle = gapColor;
  if (shape === 'round') {
    g.fillRect(0, 0, k, k);
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(k / 2, k / 2, k * 0.42, 0, Math.PI * 2); g.fill();
  } else if (shape === 'crt') {
    g.globalAlpha = 0.75; g.fillRect(0, k - gap, k, gap);              // scanline gap only
  } else if (shape === 'lcd') {
    g.globalAlpha = 0.3; g.fillRect(0, k - 1, k, 1); g.fillRect(k - 1, 0, 1, k);    // dark on pale, as on an old handheld game
  } else if (shape === 'vfd') {
    g.globalAlpha = 0.55; g.fillRect(0, k - 1, k, 1); g.fillRect(k - 1, 0, 1, k);   // thin grid wire
  } else {
    g.fillRect(0, 0, k, k);
    g.clearRect(0, 0, k - gap, k - gap);
  }
  return cx.createPattern(t, 'repeat');
}
const LOOKS = { lcd: 0.1, square: 0.6, round: 0.7, vfd: 0.95, crt: 0.85 };

export const MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';
export const defineScreen = () => customElements.get('hb-screen') || customElements.define('hb-screen', Screen);
