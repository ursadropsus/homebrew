// MARBLES: a pachinko board by Pokko. Drag the pegs and bars about, pull a bar's end to turn it, drag one off the board to throw it
// away, take new ones from the tray. Click where there's nothing and a marble falls from there.
// The pieces and marbles are cut from one picture (pieces.webp, "sheet" in the layout says where each one is).
import { makeBody } from './body.js';
import { number, place } from './names.js';
import { frames } from './grundwerk.js';
import { fmt } from '../../kit/params.js';
import { BOARD, PIECES, KINDS, randomBoard } from '../marbles.js';

const PEG = 1, BAR = 2, TIPS = { drop: 'let a marble fall now', new: 'make up a random board (ctrl+z to undo)', clear: 'take every piece off the board (ctrl+z to undo)' };
const SHEET = new URL('marbles/pieces.webp', import.meta.url).href, sheet = new Image();
sheet.src = SHEET;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export default await makeBody('marbles', [20, 20], {
  extra: (L, n) => {
    const up = `--up:${-L.view.side * 7}px,${L.view.top * 7}px`, t = L.tray;
    const cut = (kind, i, w, h) => { const [x, y] = L.sheet[kind][i]; return `<i style="width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;background:url(${SHEET}) ${-(x - L.board.x - w / 2 - 1)}px ${-(y - L.board.y - h / 2 + 1)}px / ${L.board.w}px ${L.board.h}px"></i>`; };
    return `<button class="board" style="${place(L.board)}" aria-label="board: enter drops a marble, left and right pick a piece, shift and arrows move it, page up and down turn it, delete removes it" title="click: a marble falls from there · drag the pieces · pull the end of a bar to turn it · drag a piece off the board to remove it"><canvas></canvas></button>
    <button class="piece" data-kind="${PEG}" aria-label="add a peg" title="drag a peg onto the board" style="${place({ x: t.x + 4, y: t.y + 3, w: 38, h: t.h - 6 })}">${cut('peg', 4, 32, 32)}</button>
    <button class="piece" data-kind="${BAR}" aria-label="add a bar" title="drag a bar onto the board" style="${place({ x: t.x + 43, y: t.y + 3, w: 77, h: t.h - 6 })}">${cut('bar', 1, 74, 24)}</button>
    ${L.buttons.map(b => `<button class="pill" data-${b.id} title="${TIPS[b.id]}" style="${place(b)};${up}">${b.label}</button>`).join('')}
    <div class="plays" style="left:424px;top:516px;width:132px"></div>${number('MARBLES', n, 'left:272px;top:542px')}`;
  },
  mount(el, inst, host, L) {
    const { p } = inst, board = el.querySelector('.board'), canvas = board.firstChild, c = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    const { w: W, h: H } = L.board, COL = L.rows, hue = x => Math.min(5, Math.floor(clamp(x) * 6)), of = (k, n) => p[k + n];
    let dirty = true;
    const look = () => { dirty = true; };

    // ---------- what it plays ----------
    const plays = el.querySelector('.plays'); let names = [], offs = [], following = null;
    const relabel = () => {
      const to = host.seqTarget(inst.id), R = p.range.value;
      names = Array.from({ length: R }, (_, d) => (to ? fmt.note(host.noteOf(to, d)).split(' ')[0] : ''));
      look();
    };
    const follow = () => {
      const to = host.seqTarget(inst.id);
      plays.textContent = to ? `plays ${host.nameOf(to)}` : 'plug it into a STRIKE or a synth';
      plays.classList.toggle('lost', !to);
      if (to !== following) { offs.forEach(f => f()); offs = to ? ['scale', 'oct'].map(k => host.tuning(to)[k].on?.(relabel)).filter(Boolean) : []; following = to; }
      relabel();
    };
    host.addEventListener('change', follow);
    inst.unsubs.push(() => { host.removeEventListener('change', follow); offs.forEach(f => f()); }, host.onKey(relabel), p.range.on(relabel), p.start.on(look), p.on.on(look),
      ...Array.from({ length: PIECES }, (_, i) => [...'kxyt'].map(k => of(k, i + 1).on(look))).flat());
    follow();

    // ---------- pieces ----------
    const all = () => Array.from({ length: PIECES }, (_, i) => i + 1).filter(n => of('k', n).base);
    const spot = n => [of('x', n).base * W, of('y', n).base * H], turn = n => of('t', n).base * Math.PI / 180;
    const at = e => { const b = board.getBoundingClientRect(); return [(e.clientX - b.x) / b.width * W, (e.clientY - b.y) / b.height * H]; };
    // the piece under a point, and whether it's held by its end. Nearest wins
    function under(x, y) {
      let best = null, far = 8;
      for (const n of all()) {
        const [px, py] = spot(n), dx = x - px, dy = y - py; let d, end = 0;
        if (of('k', n).base === PEG) d = Math.hypot(dx, dy) - BOARD.peg;
        else { const a = turn(n), u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); d = Math.hypot(Math.max(0, Math.abs(u) - BOARD.bar), v) - BOARD.thick; end = Math.abs(u) > BOARD.bar * 0.62 ? Math.sign(u) : 0; }
        if (d < far) { far = d; best = { n, end }; }
      }
      return best;
    }
    const full = () => host.say('the board is full', `${PIECES} pieces`, 2000);
    const add = (kind, x, y) => { const n = Array.from({ length: PIECES }, (_, i) => i + 1).find(n => !of('k', n).base); if (!n) { full(); return null; } move(n, x, y); of('t', n).set(0, 'ui'); of('k', n).set(kind, 'ui'); return n; };
    const move = (n, x, y) => { of('x', n).set(clamp(x / W), 'ui'); of('y', n).set(clamp(y / H), 'ui'); };
    const gone = n => { of('k', n).set(0, 'ui'); host.say('piece removed', 'ctrl+z brings it back', 1600); };
    const hear = n => { if (inst.on()) inst.dev.hear(spot(n)[0], n); };
    const drop = (...where) => { if (!inst.on()) { host.say('press space', 'to start'); return; } inst.dev.letFall(inst.dev.ac.currentTime + 0.03, ...where); };
    let drag = null, over = null, chosen = null;            // chosen: by the keyboard
    const cursor = () => { board.classList.toggle('onpiece', !!over && !over.end); board.classList.toggle('onend', !!over?.end); board.classList.toggle('moving', !!drag?.moved); board.classList.toggle('away', !!drag?.out); };
    function start(e, n, end, grip) { drag = { id: e.pointerId, n, end, grip, x: e.clientX, y: e.clientY, moved: false, out: false }; }
    function pull(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
      drag.moved = true;
      const [x, y] = at(e), { n } = drag;
      if (n == null) { if (x > 0 && x < W && y > 0 && y < H) { drag.n = add(drag.kind, x, y); drag.grip = [0, 0]; if (drag.n == null) drag = null; } cursor(); return; }
      if (drag.end) { const [px, py] = spot(n), a = Math.atan2((y - py) * drag.end, (x - px) * drag.end) * 180 / Math.PI; of('t', n).set(a > 90 ? a - 180 : a < -90 ? a + 180 : a, 'ui'); }
      else { drag.out = x < -18 || x > W + 18 || y < -18 || y > H + 18; move(n, clamp(x - drag.grip[0], 4, W - 4), clamp(y - drag.grip[1], 12, H - 6)); }
      cursor(); look();
    }
    function letGo(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const { n, kind, moved, out } = drag; drag = null;
      if (e.type === 'pointerup') {
        if (n == null && !moved) { const spotFor = [0.5, 0.3, 0.7, 0.2, 0.8, 0.4, 0.6].flatMap(y => [0.5, 0.3, 0.7, 0.15, 0.85].map(x => [x * W, y * H])).find(([x, y]) => all().every(k => Math.hypot(spot(k)[0] - x, spot(k)[1] - y) > 50)) ?? [W / 2, H / 2]; chosen = add(kind, ...spotFor); }
        else if (n != null && out) gone(n);
        else if (n != null && !moved) hear(n);
      }
      cursor(); look();
    }
    board.addEventListener('pointerdown', e => {
      if (e.button) return;
      const [x, y] = at(e), q = under(x, y); chosen = null;
      if (!q) { drop(x, y); return; }
      board.setPointerCapture(e.pointerId);
      const [px, py] = spot(q.n); start(e, q.n, q.end, [x - px, y - py]);
    });
    board.addEventListener('pointermove', e => { if (drag) { pull(e); return; } const q = under(...at(e)); if (q?.n !== over?.n || q?.end !== over?.end) { over = q; cursor(); look(); } });
    board.addEventListener('pointerleave', () => { if (!drag) { over = null; cursor(); look(); } });
    for (const b of el.querySelectorAll('.piece')) {
      b.addEventListener('pointerdown', e => { if (e.button) return; b.setPointerCapture(e.pointerId); start(e, null, 0, [0, 0]); drag.kind = +b.dataset.kind; });
      b.addEventListener('pointermove', pull);
      for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, letGo);
      b.addEventListener('click', e => { if (!e.detail) { start({ pointerId: -1, clientX: 0, clientY: 0 }, null, 0, [0, 0]); drag.kind = +b.dataset.kind; letGo({ pointerId: -1, type: 'pointerup' }); } });      // by the keyboard
    }
    for (const ev of ['pointerup', 'pointercancel']) board.addEventListener(ev, letGo);
    board.addEventListener('wheel', e => { const q = under(...at(e)); if (!q || of('k', q.n).base !== BAR) return; e.preventDefault(); e.stopPropagation(); of('t', q.n).set(of('t', q.n).base + (e.deltaY > 0 ? 5 : -5), 'ui'); }, { passive: false });
    board.addEventListener('keydown', e => {
      const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code], list = all().sort((a, b) => spot(a)[0] - spot(b)[0]);
      if (e.code === 'Enter' || e.code === 'Space') { if (!e.repeat) drop(); }
      else if (go && e.shiftKey && chosen) move(chosen, clamp(spot(chosen)[0] + go[0] * 6, 4, W - 4), clamp(spot(chosen)[1] + go[1] * 6, 12, H - 6));
      else if (go && list.length) { const i = list.indexOf(chosen), d = go[0] + go[1]; chosen = list[i < 0 ? (d > 0 ? 0 : list.length - 1) : (i + d + list.length) % list.length]; hear(chosen); }
      else if ((e.code === 'PageUp' || e.code === 'PageDown') && chosen) of('t', chosen).set(of('t', chosen).base + (e.code === 'PageUp' ? -5 : 5), 'ui');
      else if ((e.code === 'Delete' || e.code === 'Backspace') && chosen) { gone(chosen); chosen = null; }
      else return;
      e.preventDefault(); e.stopPropagation(); look();
    });
    board.addEventListener('blur', () => { chosen = null; look(); });
    const lay = list => { for (let n = 1; n <= PIECES; n++) { const [kind = 0, x, y, t] = list[n - 1] ?? []; if (kind) { of('x', n).set(x, 'ui'); of('y', n).set(y, 'ui'); of('t', n).set(t, 'ui'); } of('k', n).set(kind, 'ui'); } };
    el.querySelector('[data-drop]').addEventListener('click', () => drop());
    el.querySelector('[data-new]').addEventListener('click', () => lay(randomBoard(p.start.value, p.gravity.value, p.bounce.value)));
    el.querySelector('[data-clear]').addEventListener('click', () => lay([]));

    // ---------- the picture ----------
    let seen = true, light = 0; const sparks = new Map();    // piece → how brightly it glows
    inst.level = () => light;                                // every hit throws a little light on the modules around it
    const eye = new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; look(); }); eye.observe(board); inst.unsubs.push(() => eye.disconnect());
    if (!sheet.complete) sheet.addEventListener('load', look, { once: true });
    const stamp = (kind, i, w, h) => { const [x, y] = L.sheet[kind][i]; c.drawImage(sheet, (x - L.board.x - w / 2) * 2, (y - L.board.y - h / 2) * 2, w * 2, h * 2, -w / 2, -h / 2, w, h); };
    const glow = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
    const shade = (x, y, w, h, a) => { c.save(); c.translate(x + 5, y + 7); c.rotate(a); c.fillStyle = 'rgba(8,2,8,.42)'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, h / 2); c.fill(); c.restore(); };
    let heard = 0;                                           // hits up to this moment have been shown
    frames(inst, dt => {
      const dev = inst.on() ? inst.dev : null, now = dev ? dev.ac.currentTime : 0, marbles = dev?.marbles ?? [];
      light = Math.max(0, light - dt * 2.6);
      for (const q of dev?.hits ?? []) if (q.t > heard && q.t <= now) { sparks.set(q.n, Math.max(sparks.get(q.n) ?? 0, 0.35 + 0.65 * q.loud)); light = Math.max(light, 0.3 + 0.7 * q.loud); }
      heard = now;
      for (const [n, v] of sparks) { const to = v * Math.exp(-dt * 5); if (to < 0.02) sparks.delete(n); else sparks.set(n, to); }
      // marbles run between their hits so that each one lands when it sounds
      for (const m of marbles) {
        const passed = now - m.t0; if (passed < 0) continue;
        m.seen ??= passed;
        const next = m.hits.find(q => q.at != null && q.at > now), last = m.hits.findLast(q => q.at != null && q.at <= now);
        m.seen = next ? m.seen + (next.raw - m.seen) * Math.min(1, dt / Math.max(dt, next.at - now + dt)) : m.seen + dt + (passed - m.seen) * Math.min(1, dt * 8);
        if (last) m.seen = Math.max(m.seen, last.raw);
      }
      if (!seen || !(dirty || marbles.length || sparks.size)) return;
      dirty = marbles.length > 0 || sparks.size > 0;
      const ratio = Math.min(3, Math.max(1, devicePixelRatio || 1));
      if (canvas.width !== Math.round(W * ratio)) { canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); }
      c.setTransform(ratio, 0, 0, ratio, 0, 0); c.clearRect(0, 0, W, H);
      if (!sheet.complete) { dirty = true; return; }
      // a lane per note, its name at the bottom
      const R = names.length, lane = W / R;
      c.font = '9px "pokko label"'; c.textAlign = 'center';
      for (let i = 0; i < R; i++) { const col = COL[hue((i + 0.5) / R)]; c.globalAlpha = i % 2 ? 0.035 : 0.085; c.fillStyle = col; c.fillRect(i * lane, 0, lane, H); if (lane > 23 || i % 2 === 0) { c.globalAlpha = 0.75; c.fillText(names[i], (i + 0.5) * lane, H - 8); } }
      c.globalAlpha = 1;
      const sx = BOARD.ball + p.start.value * (W - 2 * BOARD.ball);      // where the next one comes from
      c.strokeStyle = `rgba(255,244,228,${p.on.value ? 0.35 : 0.15})`; c.setLineDash([2, 6]); c.beginPath(); c.moveTo(sx, 0); c.lineTo(sx, 26); c.stroke(); c.setLineDash([]);
      const list = all(), long = BOARD.bar * 2;
      for (const n of list) { const [x, y] = spot(n); of('k', n).base === PEG ? shade(x, y, 20, 20, 0) : shade(x, y, long, 10, turn(n)); }
      for (const n of list) {
        const [x, y] = spot(n), k = of('k', n).base, i = hue(of('x', n).base), s = sparks.get(n) ?? 0, held = drag?.n === n, marked = held || over?.n === n || chosen === n;
        if (s) glow(x, y, 26 + 34 * s, COL[i], 0.75 * s);
        c.save(); c.translate(x, y); if (k === BAR) c.rotate(turn(n));
        if (!calm.matches && s > 0.05) c.scale(1 + s * 0.12, 1 + s * 0.12);
        if (held && drag.out) c.globalAlpha = 0.3;
        if (k === PEG) stamp('peg', i, 32, 32); else stamp('bar', i, 76, 24);
        if (s) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = s * 0.6; if (k === PEG) stamp('peg', i, 32, 32); else stamp('bar', i, 76, 24); c.globalCompositeOperation = 'source-over'; }
        c.globalAlpha = 1;
        if (marked) { c.strokeStyle = '#fff4e4'; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); if (k === PEG) c.arc(0, 0, 15, 0, 7); else c.roundRect(-BOARD.bar - 5, -10, long + 10, 20, 10); c.stroke(); c.setLineDash([]); }
        c.restore();
      }
      for (const m of marbles) {
        if (m.seen == null) continue;
        const [x, y] = dev.where(m, m.seen), i = m.id % 6;
        if (y > H + 12) continue;
        if (!calm.matches) { c.strokeStyle = COL[i]; c.lineCap = 'round'; let [ax, ay] = [x, y]; for (let k = 1; k < 9; k++) { const back = m.seen - k * 0.016; if (back < 0) break; const [bx, by] = dev.where(m, back); c.globalAlpha = 0.34 * (1 - k / 9); c.lineWidth = 11 * (1 - k / 10); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); [ax, ay] = [bx, by]; } c.globalAlpha = 1; }
        shade(x, y, 14, 14, 0); glow(x, y, 20, COL[i], 0.45);
        c.save(); c.translate(x, y); stamp('ball', i, 20, 20); c.restore();
      }
    });
  },
});
