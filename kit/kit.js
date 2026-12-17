// Kit entry point. Define your params first, then call mountKit() so the custom
// elements find their params when they upgrade.
import { defineKnob } from './knob.js';
import { defineDisplay } from './display.js';
import { defineRibbon } from './ribbon.js';
import { getParam } from './params.js';
export * from './params.js';

export function mountKit() {
  defineKnob();
  defineDisplay();
  defineRibbon();
  // <button class="key" data-toggle="paramId"> flips a 0/1 param; its LED follows
  document.querySelectorAll('[data-toggle]').forEach(b => bindToggle(b, getParam(b.dataset.toggle)));
}

export function bindToggle(button, p) {
  const render = () => button.setAttribute('aria-pressed', p.value ? 'true' : 'false');
  button.addEventListener('click', () => p.set(p.value ? 0 : 1, 'ui'));
  p.on(render);
  render();
}

// Scale a fixed-size panel to fit the window, like a hardware faceplate:
// layout never reflows, it just gets bigger or smaller.
export function fitPanel(panel, { margin = 48, maxScale = 1.6 } = {}) {
  const w = panel.offsetWidth, h = panel.offsetHeight;
  const fit = () => {
    const s = Math.min(maxScale, (innerWidth - margin) / w, (innerHeight - margin) / h);
    panel.style.zoom = Math.max(0.5, s).toFixed(3);
  };
  addEventListener('resize', fit);
  fit();
}
