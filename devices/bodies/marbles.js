// MARBLES: a pachinko board by Pokko. Drag the pegs and bars about, pull a bar's end to turn it, drag one off the board to throw it
// away, take new ones from the tray. Click where there's nothing and a marble falls from there.
// The pieces and marbles are cut from one picture (pieces.webp, "sheet" in the layout says where each one is).
import { makeBody } from './body.js';
import { number, place } from './names.js';
import { frames } from './grundwerk.js';
import { clamp, cutout, fromTray, pieces } from './board.js';
import { fmt } from '../../kit/params.js';
import { BOARD, PIECES, randomBoard } from '../marbles.js';

const PEG = 1, BAR = 2, TIPS = { drop: 'let a marble fall now', new: 'make up a random board (ctrl+z to undo)', clear: 'take every piece off the board (ctrl+z to undo)' };
const SHEET = new URL('marbles/pieces.webp', import.meta.url).href, sheet = new Image();
sheet.src = SHEET;

export default await makeBody('marbles', [20, 20], {
  extra: (L, n) => {
    const up = `--up:${-L.view.side * 7}px,${L.view.top * 7}px`, t = L.tray;
    const cut = (kind, i, w, h) => cutout(L, SHEET, L.board, L.sheet[kind][i], w, h);
    return `<button class="board" style="${place(L.board)}" aria-label="board: enter drops a marble, left and right pick a piece, shift and arrows move it, page up and down turn it, delete removes it" title="click: a marble falls from there · drag the pieces · pull the end of a bar to turn it · drag a piece off the board to remove it"><canvas></canvas></button>
    ${fromTray(PEG, 'peg', { x: t.x + 4, y: t.y + 3, w: 38, h: t.h - 6 }, cut('peg', 4, 32, 32))}${fromTray(BAR, 'bar', { x: t.x + 43, y: t.y + 3, w: 77, h: t.h - 6 }, cut('bar', 1, 74, 24))}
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
    inst.unsubs.push(() => { host.removeEventListener('change', follow); offs.forEach(f => f()); }, host.onKey(relabel), p.range.on(relabel), p.start.on(look), p.on.on(look));
    follow();

    // ---------- pieces ----------
    const hear = n => { if (inst.on()) inst.dev.hear(spot(n)[0], n); };
    const drop = (...where) => { if (!inst.on()) { host.say('press space', 'to start'); return; } inst.dev.letFall(inst.dev.ac.currentTime + 0.03, ...where); };
    const set = pieces({ el, inst, host, board, W, H, max: PIECES, turns: { [PEG]: false, [BAR]: true }, hear, look, empty: (x, y) => drop(x, y), enter: () => drop(),
      far(n, dx, dy) {
        if (of('k', n).base === PEG) return Math.hypot(dx, dy) - BOARD.peg;
        const a = turn(n), u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a);
        return [Math.hypot(Math.max(0, Math.abs(u) - BOARD.bar), v) - BOARD.thick, Math.abs(u) > BOARD.bar * 0.62 ? Math.sign(u) : 0];
      } });
    const { all, spot, turn, lay } = set;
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
        const [x, y] = spot(n), k = of('k', n).base, i = hue(of('x', n).base), s = sparks.get(n) ?? 0, held = set.drag?.n === n, marked = set.marked(n);
        if (s) glow(x, y, 26 + 34 * s, COL[i], 0.75 * s);
        c.save(); c.translate(x, y); if (k === BAR) c.rotate(turn(n));
        if (!calm.matches && s > 0.05) c.scale(1 + s * 0.12, 1 + s * 0.12);
        if (held && set.drag.out) c.globalAlpha = 0.3;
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
