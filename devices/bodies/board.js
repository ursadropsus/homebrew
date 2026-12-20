// Pieces the player puts on a board and drags about (MARBLES, RIPPLES, PINBALL): mouse, tray and keyboard.
// Every piece is a few params: k1 kind (0 = none), x1, y1 (0..1) and, if pieces turn, t1 (degrees). So saving and undo come by themselves.
import { place } from './names.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// one piece out of a module's sheet of pictures, as an element. at: [x, y] of its middle in the layout
export const cutout = (L, sheet, rect, [x, y], w, h) => `<i style="width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;background:url(${sheet}) ${-(x - rect.x - w / 2 - 1)}px ${-(y - rect.y - h / 2 + 1)}px / ${rect.w}px ${rect.h}px"></i>`;
export const fromTray = (kind, name, rect, picture) => `<button class="piece" data-kind="${kind}" aria-label="add a ${name}" title="drag a ${name} onto the board" style="${place(rect)}">${picture}</button>`;

// max: how many pieces · far(n, dx, dy): px from the mouse to the piece's edge, or [px, which end is held] · edge: [left, top, right, bottom] px
// empty(x, y, e): pressed where there's nothing · enter(): Enter on the board · hear(n): a piece was clicked · look(): draw again
// keys(e): first go at a key, true = done
export function pieces({ el, inst, host, board, W, H, max, far, edge = [4, 12, 4, 6], turns = false, empty, enter, hear = () => {}, look, keys }) {
  const { p } = inst, of = (k, n) => p[k + n], numbers = Array.from({ length: max }, (_, i) => i + 1), [left, top, right, bottom] = edge;
  const all = () => numbers.filter(n => of('k', n).base);
  const spot = n => [of('x', n).base * W, of('y', n).base * H], turn = n => (turns ? of('t', n).base * Math.PI / 180 : 0);
  const at = e => { const b = board.getBoundingClientRect(); return [(e.clientX - b.x) / b.width * W, (e.clientY - b.y) / b.height * H]; };
  const me = { drag: null, over: null, chosen: null, all, spot, turn, at };            // chosen: by the keyboard
  const inside = (x, y) => [clamp(x, left, W - right), clamp(y, top, H - bottom)];
  // the piece under a point. Nearest wins
  function under(x, y) {
    let best = null, near = 8;
    for (const n of all()) { const [px, py] = spot(n), [d, end = 0] = [far(n, x - px, y - py)].flat(); if (d < near) { near = d; best = { n, end }; } }
    return best;
  }
  const move = (n, x, y) => { const [a, b] = inside(x, y); of('x', n).set(a / W, 'ui'); of('y', n).set(b / H, 'ui'); };
  const add = (kind, x, y) => {
    const n = numbers.find(n => !of('k', n).base);
    if (!n) { host.say('the board is full', `${max} pieces`, 2000); return null; }
    move(n, x, y); if (turns) of('t', n).set(0, 'ui'); of('k', n).set(kind, 'ui');
    return n;
  };
  const gone = n => { of('k', n).set(0, 'ui'); host.say('piece removed', 'ctrl+z brings it back', 1600); };
  const cursor = () => { const { drag, over } = me, on = (c, v) => board.classList.toggle(c, !!v); on('onpiece', over && !over.end); on('onend', over?.end); on('moving', drag?.moved); on('away', drag?.out); };
  const start = (e, n, end, grip, kind) => { me.drag = { id: e.pointerId, n, end, grip, kind, x: e.clientX, y: e.clientY, moved: false, out: false }; };
  function pull(e) {
    const { drag } = me;
    if (!drag || e.pointerId !== drag.id || (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4)) return;
    drag.moved = true;
    const [x, y] = at(e), { n } = drag;
    if (n == null) { if (x > 0 && x < W && y > 0 && y < H) { drag.n = add(drag.kind, x, y); drag.grip = [0, 0]; if (drag.n == null) me.drag = null; } cursor(); return; }
    if (drag.end) { const [px, py] = spot(n), a = Math.atan2((y - py) * drag.end, (x - px) * drag.end) * 180 / Math.PI; of('t', n).set(a > 90 ? a - 180 : a < -90 ? a + 180 : a, 'ui'); }
    else { drag.out = x < -18 || x > W + 18 || y < -18 || y > H + 18; move(n, x - drag.grip[0], y - drag.grip[1]); }
    cursor(); look();
  }
  // a piece clicked in the tray goes where there's room
  const room = () => [0.5, 0.3, 0.7, 0.2, 0.8, 0.4, 0.6].flatMap(y => [0.5, 0.3, 0.7, 0.15, 0.85].map(x => inside(x * W, y * H))).find(([x, y]) => all().every(k => Math.hypot(spot(k)[0] - x, spot(k)[1] - y) > 50)) ?? [W / 2, H / 2];
  function letGo(e) {
    const { drag } = me;
    if (!drag || e.pointerId !== drag.id) return;
    const { n, kind, moved, out } = drag; me.drag = null;
    if (e.type === 'pointerup') {
      if (n == null && !moved) me.chosen = add(kind, ...room());
      else if (n != null && out) gone(n);
      else if (n != null && !moved) hear(n);
    }
    cursor(); look();
  }
  board.addEventListener('pointerdown', e => {
    if (e.button) return;
    const [x, y] = at(e), q = under(x, y); me.chosen = null;
    if (!q) { empty(x, y, e); return; }
    board.setPointerCapture(e.pointerId);
    const [px, py] = spot(q.n); start(e, q.n, q.end, [x - px, y - py]);
  });
  board.addEventListener('pointermove', e => { if (me.drag) { pull(e); return; } const q = under(...at(e)); if (q?.n !== me.over?.n || q?.end !== me.over?.end) { me.over = q; cursor(); look(); } });
  board.addEventListener('pointerleave', () => { if (!me.drag) { me.over = null; cursor(); look(); } });
  for (const b of el.querySelectorAll('.piece')) {
    const kind = +b.dataset.kind;
    b.addEventListener('pointerdown', e => { if (e.button) return; b.setPointerCapture(e.pointerId); start(e, null, 0, [0, 0], kind); });
    b.addEventListener('pointermove', pull);
    for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, letGo);
    b.addEventListener('click', e => { if (!e.detail) { me.chosen = add(kind, ...room()); look(); } });      // by the keyboard
  }
  for (const ev of ['pointerup', 'pointercancel']) board.addEventListener(ev, letGo);
  if (turns) board.addEventListener('wheel', e => { const q = under(...at(e)); if (!q || turns[of('k', q.n).base] === false) return; e.preventDefault(); e.stopPropagation(); of('t', q.n).set(of('t', q.n).base + (e.deltaY > 0 ? 5 : -5), 'ui'); }, { passive: false });
  board.addEventListener('keydown', e => {
    const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code], list = all().sort((a, b) => spot(a)[0] - spot(b)[0]), { chosen } = me;
    if (keys?.(e)) { /* taken */ }
    else if (e.code === 'Enter' || e.code === 'Space') { if (!e.repeat) enter(); }
    else if (go && e.shiftKey && chosen) move(chosen, spot(chosen)[0] + go[0] * 6, spot(chosen)[1] + go[1] * 6);
    else if (go && list.length) { const i = list.indexOf(chosen), d = go[0] + go[1]; me.chosen = list[i < 0 ? (d > 0 ? 0 : list.length - 1) : (i + d + list.length) % list.length]; hear(me.chosen); }
    else if (turns && (e.code === 'PageUp' || e.code === 'PageDown') && chosen) of('t', chosen).set(of('t', chosen).base + (e.code === 'PageUp' ? -5 : 5), 'ui');
    else if ((e.code === 'Delete' || e.code === 'Backspace') && chosen) { gone(chosen); me.chosen = null; }
    else return;
    e.preventDefault(); e.stopPropagation(); look();
  });
  board.addEventListener('blur', () => { me.chosen = null; look(); });
  inst.unsubs.push(...numbers.flatMap(n => [...(turns ? 'kxyt' : 'kxy')].map(k => of(k, n).on(look))));
  // a whole board at once: [kind, x, y, turn] each
  me.lay = list => { for (const n of numbers) { const [kind = 0, x, y, t = 0] = list[n - 1] ?? []; if (kind) { of('x', n).set(x, 'ui'); of('y', n).set(y, 'ui'); if (turns) of('t', n).set(t, 'ui'); } of('k', n).set(kind, 'ui'); } };
  me.marked = n => me.drag?.n === n || me.over?.n === n || me.chosen === n;
  return me;
}
