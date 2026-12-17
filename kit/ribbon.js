// <hb-ribbon> — a mouse-played strip (like a synth ribbon controller).
// Press and drag: x = pitch position, y = expression (0 bottom .. 1 top).
// Emits 'hb-ribbon' events: detail { x, y, gate } (gate false on release).
// setMarks([{ x, major }]) draws note guides.

class Ribbon extends HTMLElement {
  connectedCallback() {
    if (this.puck) return;
    this.innerHTML = `<svg class="marks" aria-hidden="true"></svg><div class="puck"></div>`;
    this.svg = this.firstElementChild;
    this.puck = this.lastElementChild;
    this.setAttribute('role', 'slider');
    this.setAttribute('aria-label', this.getAttribute('label') || 'ribbon');
    let down = false;
    const emit = (e, gate) => {
      const r = this.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const y = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
      this.puck.style.left = x * 100 + '%';
      this.puck.style.top = (1 - y) * 100 + '%';
      this.dispatchEvent(new CustomEvent('hb-ribbon', { bubbles: true, detail: { x, y, gate } }));
    };
    this.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      this.setPointerCapture(e.pointerId);
      down = true;
      this.classList.add('active');
      emit(e, true);
    });
    this.addEventListener('pointermove', e => down && emit(e, true));
    const up = e => {
      if (!down) return;
      down = false;
      this.classList.remove('active');
      emit(e, false);
    };
    this.addEventListener('pointerup', up);
    this.addEventListener('pointercancel', up);
  }

  // marks: [{ x, major, label }] — guide lines, optional note names along the bottom
  setMarks(marks) {
    this.svg.innerHTML = marks
      .map(m => `<line class="${m.major ? 'major' : ''}" x1="${m.x * 100}%" x2="${m.x * 100}%" y1="0" y2="100%"/>` +
        (m.label ? `<text class="${m.major ? 'major' : ''}" x="${m.x * 100}%" y="92%">${m.label}</text>` : ''))
      .join('') + '<g class="glows"></g>';
  }
  // glowing positions, e.g. notes held on the computer keyboard
  setGlow(xs) {
    const g = this.svg.querySelector('.glows');
    if (g) g.innerHTML = xs.map(x => `<circle cx="${x * 100}%" cy="45%" r="9"/>`).join('');
  }
}

export const defineRibbon = () => customElements.get('hb-ribbon') || customElements.define('hb-ribbon', Ribbon);
