// Kit entry point. Define your params first, then call mountKit() so the custom
// elements find their params when they upgrade.
import { defineKnob } from './knob.js';
import { defineDisplay } from './display.js';
import { defineRibbon } from './ribbon.js';
import { defineScreen } from './screen.js';
import { defineGrid } from './grid.js';
export { MONO } from './screen.js';
export { pixelText, drawSprite, spriteCanvas, textWidth } from './pixel.js';
export { createHistory } from './history.js';
import { getParam } from './params.js';
export * from './params.js';

export function mountKit() {
  defineKnob();
  defineDisplay();
  defineRibbon();
  defineScreen();
  defineGrid();
  // <button class="key" data-toggle="paramId"> flips a 0/1 param; its LED follows
  document.querySelectorAll('[data-toggle]').forEach(b => bindToggle(b, getParam(b.dataset.toggle)));
}

export function bindToggle(button, p) {
  const render = () => button.setAttribute('aria-pressed', p.value ? 'true' : 'false');
  button.addEventListener('click', () => p.set(p.value ? 0 : 1, 'ui'));
  p.on((v, q, by) => (by === 'auto' && p.lag ? setTimeout(render, p.lag) : render()));      // pressed by a wire: as it's heard
  render();
}

// Scale a fixed-size panel to fit the window, like a hardware faceplate:
// layout never reflows, it just gets bigger or smaller. It always fits the width; it
// shrinks to fit the height only down to minScale, then the page scrolls (like a rack).
export function fitPanel(panel, { margin = 48, maxScale = 1.6, minScale = 0.5 } = {}) {
  const w = panel.offsetWidth, h = panel.offsetHeight;
  const fit = () => {
    const byW = (innerWidth - margin) / w, byH = (innerHeight - margin) / h;
    const s = Math.min(maxScale, byW, Math.max(byH, Math.min(minScale, byW)));
    panel.style.zoom = Math.max(0.4, s).toFixed(3);
  };
  addEventListener('resize', fit);
  fit();
}
