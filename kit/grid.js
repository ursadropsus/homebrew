// <hb-grid>: step buttons for patterns. Click a step to switch it, drag to paint several.
// Keyboard: tab into it, arrows move, Enter or Space switches.
// setup({ cols, rows: [label], value(r, c) → bool, set(r, c, on), playhead() → col or -1,
//         active(c) → is this column in use, hit(r) → optional: clicking a row's label,
//         heard() → optional: the row that really sounds now, -1 = none (a SEQUENCER that follows another one bends its notes),
//         feel(r, c) → 0 | 1 hard | 2 soft and shade(r, c) → optional: a right click (or H) changes how a step is played })
// Call render() after the data changes.
class Grid extends HTMLElement {
  setup(o) {
    this.o = o;
    this.style.setProperty('--cols', o.cols);
    this.innerHTML = o.rows.map((name, r) => `<button class="name" tabindex="${o.hit ? 0 : -1}" data-r="${r}"${o.hit ? ` title="hear the ${name}"` : ''}></button>`
      + Array.from({ length: o.cols }, (_, c) => `<button class="cell${c % 4 === 0 ? ' beat' : ''}" data-r="${r}" data-c="${c}" tabindex="${r || c ? -1 : 0}"></button>`).join('')).join('');
    this.names = [...this.querySelectorAll('.name')];
    this.cells = [...this.querySelectorAll('.cell')];
    this.bind();
    this.render();
    const tick = () => {
      if (!this.isConnected) return;
      const c = o.playhead?.() ?? -1;
      if (c !== this.col) {
        this.cells.forEach(el => el.classList.toggle('now', +el.dataset.c === c));
        this.col = c;
      }
      const r = o.heard && c >= 0 ? o.heard() : -1, lit = r >= 0 ? this.at(r, c) : null;
      if (lit !== this.lit) { this.lit?.classList.remove('heard'); lit?.classList.add('heard'); this.lit = lit; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  at(r, c) { return this.cells[r * this.o.cols + c]; }
  label(rows) { this.o.rows = rows; this.render(); }
  render() {
    const { o } = this;
    this.names.forEach((el, r) => { el.textContent = o.rows[r]; });
    for (const el of this.cells) {
      const r = +el.dataset.r, c = +el.dataset.c, on = !!o.value(r, c);
      const feel = on && o.feel ? o.feel(r, c) : 0;
      el.setAttribute('aria-pressed', on);
      el.setAttribute('aria-label', `${o.rows[r]}, step ${c + 1}${['', ', hard', ', soft'][feel]}`);
      el.classList.toggle('hard', feel === 1); el.classList.toggle('soft', feel === 2);
      el.classList.toggle('unused', o.active ? !o.active(c) : false);
    }
  }
  bind() {
    let paint = null, last = null;
    // a fast drag skips cells between two events: fill in the line between them
    const put = el => {
      if (el === last) return;
      const r1 = +el.dataset.r, c1 = +el.dataset.c, r0 = last ? +last.dataset.r : r1, c0 = last ? +last.dataset.c : c1;
      const n = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
      for (let i = n ? 1 : 0; i <= n; i++) this.o.set(Math.round(r0 + (r1 - r0) * (n ? i / n : 0)), Math.round(c0 + (c1 - c0) * (n ? i / n : 0)), paint);
      last = el;
    };
    this.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();                       // keep focus off the grid, so Space still starts and stops
      const name = e.target.closest('.name'), cell = e.target.closest('.cell');
      if (name) this.o.hit?.(+name.dataset.r);
      if (!cell) return;
      paint = cell.getAttribute('aria-pressed') !== 'true';
      last = null;
      this.setPointerCapture(e.pointerId);
      put(cell);
    });
    this.addEventListener('mousedown', e => e.preventDefault());
    this.addEventListener('contextmenu', e => {
      const cell = this.o.shade && e.target.closest('.cell');
      if (cell) { e.preventDefault(); this.o.shade(+cell.dataset.r, +cell.dataset.c); }
    });
    this.addEventListener('pointermove', e => {
      if (paint == null) return;
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.cell');
      if (el && this.contains(el)) put(el);
    });
    const end = () => { paint = null; };
    this.addEventListener('pointerup', end);
    this.addEventListener('pointercancel', end);
    this.addEventListener('click', e => {       // keyboard presses only: the mouse is handled above
      const el = e.detail === 0 && e.target.closest('.cell');
      if (el) this.o.set(+el.dataset.r, +el.dataset.c, el.getAttribute('aria-pressed') !== 'true');
      const name = e.detail === 0 && e.target.closest('.name');
      if (name) this.o.hit?.(+name.dataset.r);
    });
    this.addEventListener('keydown', e => {
      const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key], el = e.target.closest('.cell');
      if (e.code === 'KeyH' && el && this.o.shade && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopPropagation(); this.o.shade(+el.dataset.r, +el.dataset.c); return; }
      if (!move || !el) return;
      e.preventDefault();
      const to = this.at(+el.dataset.r + move[0], +el.dataset.c + move[1]);
      if (!to || (move[1] && to.dataset.r !== el.dataset.r)) return;
      el.tabIndex = -1; to.tabIndex = 0; to.focus();
    });
  }
}
export const defineGrid = () => customElements.get('hb-grid') || customElements.define('hb-grid', Grid);
