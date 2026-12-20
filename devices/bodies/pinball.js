// PINBALL: a tin table by Rattle & Son. The left half of the table is the left flipper, the right half the right one; pull the plunger down
// and let go to shoot. Bumpers are bottle caps: drag them about, take new ones from the tray, throw one off the table to lose it.
import { makeBody } from './body.js';
import { number, place } from './names.js';
import { frames } from './grundwerk.js';
import { cutout, fromTray, pieces } from './board.js';
import { fmt } from '../../kit/params.js';
import { pixelText } from '../../kit/kit.js';
import { TABLE, KINDS, PIECES, EDGE, randomTable } from '../pinball.js';

const BELL = KINDS.indexOf('bell'), SAYS = ['', 'kick', 'snare', 'hat', 'clap', 'tom', 'bell'], GLOW = ['', '#ff6a4d', '#fff2cf', '#ffcb4a', '#ff9a52', '#4fd6cd', '#ffd98a'], REST = TABLE.h - 44, PULL = 26;
const TIPS = { launch: 'shoot a ball onto the table: press again for another one', new: 'make up a random table (ctrl+z to undo)', clear: 'take every bumper off the table (ctrl+z to undo)' };
const SHEET = new URL('pinball/pieces.webp', import.meta.url).href, sheet = new Image();
sheet.src = SHEET;

export default await makeBody('pinball', [20, 24], {
  extra: (L, n) => {
    const up = `--up:${-L.view.side * 6}px,${L.view.top * 6}px`, t = L.tray;
    return `<button class="board" style="${place(L.board)}" aria-label="pinball table: left and right are the flippers, enter shoots, up and down pick a bumper, shift and arrows move it, delete removes it" title="click the left or right half: that flipper (or the arrow keys) · pull the plunger down and let go · drag the bumpers, or drag one off the table to remove it"><canvas></canvas></button>
    ${KINDS.slice(1).map((k, i) => fromTray(i + 1, `${k} bumper`, { x: t.x + 2 + i * 44, y: t.y + 2, w: 44, h: t.h - 4 }, cutout(L, SHEET, L.board, L.sheet.cap[i], 42, 42))).join('')}
    ${L.buttons.map(b => `<button class="tinkey" data-${b.id} title="${TIPS[b.id]}" style="${place(b)};${up}">${b.label}</button>`).join('')}
    <hb-screen px="2" led="crt" style="${place(L.screen)}"></hb-screen>
    <div class="plays" style="left:424px;top:550px;width:132px"></div>${number('PINBALL', n, 'left:316px;top:645px')}`;
  },
  mount(el, inst, host, L) {
    const { p } = inst, board = el.querySelector('.board'), canvas = board.firstChild, c = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    const { w: W, h: H, lane: LANE, flip: F } = TABLE, of = (k, n) => p[k + n];
    let dirty = true;
    const look = () => { dirty = true; };

    // ---------- the bells: their own, or another instrument ----------
    const plays = el.querySelector('.plays'); let offs = [], following;
    const follow = () => {
      const to = host.seqTarget(inst.id);
      plays.textContent = to ? `bells play ${host.nameOf(to)}` : '';
      if (to !== following) { offs.forEach(f => f()); offs = to ? ['scale', 'oct'].map(k => host.tuning(to)[k].on?.(look)).filter(Boolean) : []; following = to; }
      look();
    };
    host.addEventListener('change', follow);
    inst.unsubs.push(() => { host.removeEventListener('change', follow); offs.forEach(f => f()); }, host.onKey(look), p.range.on(look));
    follow();
    const noteAt = x => { const to = host.seqTarget(inst.id), d = Math.max(0, Math.min(p.range.value - 1, Math.floor(x / LANE * p.range.value))); return fmt.note(host.noteOf(to ?? inst, d) * (to ? 1 : 2)).split(' ')[0]; };

    // ---------- playing ----------
    const ready = () => inst.on() || (host.say('press space', 'to start'), false);
    const shoot = power => { if (ready()) inst.dev.launch(undefined, power); };
    const flip = (side, on) => { if (inst.on()) inst.dev.flip(side, on); look(); };
    let held = null, pulled = 0, from = 0, pulling = null;      // held: the flipper under the mouse; pulled: the plunger, 0..1
    const set = pieces({ el, inst, host, board, W, H, max: PIECES, edge: EDGE, look, hear: n => { if (inst.on()) inst.dev.hear(n); }, enter: () => shoot(0.6 + 0.4 * Math.random()), far: (n, dx, dy) => Math.hypot(dx, dy) - TABLE.bumper,
      empty(x, y, e) {
        if (!ready()) return;
        board.setPointerCapture(e.pointerId);
        if (x > LANE) { pulling = e.pointerId; from = y; pulled = 0; } else { held = { id: e.pointerId, side: x < (F.left + F.right) / 2 ? 'left' : 'right' }; flip(held.side, true); }
      },
      keys(e) {
        const side = { ArrowLeft: 'left', ArrowRight: 'right' }[e.code];
        if (!side || e.shiftKey) return false;
        if (!e.repeat && ready()) flip(side, true);
        return true;
      } });
    board.addEventListener('pointermove', e => { if (pulling === e.pointerId) { pulled = Math.max(0, Math.min(1, (set.at(e)[1] - from) / 70)); look(); } });
    for (const ev of ['pointerup', 'pointercancel']) board.addEventListener(ev, e => {
      if (held?.id === e.pointerId) { flip(held.side, false); held = null; }
      if (pulling === e.pointerId) { pulling = null; if (ev === 'pointerup') shoot(pulled < 0.05 ? 0.8 : pulled); pulled = 0; look(); }
    });
    board.addEventListener('keyup', e => { const side = { ArrowLeft: 'left', ArrowRight: 'right' }[e.code]; if (side) flip(side, false); });
    board.addEventListener('blur', () => { flip('left', false); flip('right', false); held = null; });
    el.querySelector('[data-launch]').addEventListener('click', () => shoot(0.6 + 0.4 * Math.random()));
    el.querySelector('[data-new]').addEventListener('click', () => set.lay(randomTable(p.slope.value, p.kick.value)));
    el.querySelector('[data-clear]').addEventListener('click', () => set.lay([]));

    el.querySelector('hb-screen').paint = (cx, w, h, u, now, col) => {
      const dev = inst.on() ? inst.dev : null, out = dev?.lost != null && dev.ac.currentTime - dev.lost < 1.2 && !dev.balls.length;
      pixelText(cx, out ? 'ball lost' : 'hits', 2, 3, 1, out ? col.acc : col.dim); if (!out) pixelText(cx, String(dev?.score ?? 0), w - 2, 3, 1, col.acc, 'right');
      pixelText(cx, 'best', 2, 12, 1, col.dim); pixelText(cx, String(Math.max(dev?.best ?? 0, dev?.score ?? 0)), w - 2, 12, 1, col.acc, 'right');
    };

    // ---------- the picture ----------
    let seen = true, light = 0, heard = 0; const sparks = new Map(), tilt = { left: F.down, right: F.down };
    inst.level = () => light;
    const eye = new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; look(); }); eye.observe(board); inst.unsubs.push(() => eye.disconnect());
    if (!sheet.complete) sheet.addEventListener('load', look, { once: true });
    // a piece of the sheet with its own middle at 0, 0: left, top, width, height around it
    const stamp = ([x, y], l, t, w, h) => c.drawImage(sheet, (x - L.board.x + l) * 2, (y - L.board.y + t) * 2, w * 2, h * 2, l, t, w, h);
    const glow = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
    const shade = (x, y, r) => { c.fillStyle = 'rgba(4,16,16,.42)'; c.beginPath(); c.arc(x + 5, y + 6, r, 0, 7); c.fill(); };
    frames(inst, dt => {
      const dev = inst.on() ? inst.dev : null, now = dev ? dev.ac.currentTime : 0, balls = dev?.balls.filter(m => m.nodes[0].at <= now && (m.over == null || now < m.over)) ?? [];
      light = Math.max(0, light - dt * 2.6);
      for (const q of dev?.hits ?? []) if (q.t > heard && q.t <= now) { sparks.set(q.n, Math.max(sparks.get(q.n) ?? 0, 0.4 + 0.6 * q.loud)); light = Math.max(light, 0.3 + 0.7 * q.loud); }
      heard = now;
      for (const [n, v] of sparks) { const to = v * Math.exp(-dt * 5); if (to < 0.02) sparks.delete(n); else sparks.set(n, to); }
      const at = balls.map(m => dev.seen(m, now)), was = tilt.left + tilt.right;
      for (const [i, s] of [[2, 'left'], [3, 'right']]) {       // as the balls feel them; with no ball, as the hand does
        const want = dev?.hands[s] ? F.up : F.down, own = tilt[s] + Math.max(-970 * dt, Math.min(970 * dt, want - tilt[s]));
        tilt[s] = at.length ? Math.min(...at.map(q => q[i])) : own;
      }
      if (!seen || !(dirty || balls.length || sparks.size || was !== tilt.left + tilt.right)) return;
      dirty = balls.length > 0 || sparks.size > 0;
      const ratio = Math.min(3, Math.max(1, devicePixelRatio || 1));
      if (canvas.width !== Math.round(W * ratio)) { canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); }
      c.setTransform(ratio, 0, 0, ratio, 0, 0); c.clearRect(0, 0, W, H);
      if (!sheet.complete) { dirty = true; return; }
      c.save(); c.translate(LANE + 15, REST + 15 + pulled * PULL); stamp(L.sheet.plunger[0], -13, -6, 26, 44); c.restore();
      if (!balls.some(m => !m.path.at(-1).free)) { const y = REST + pulled * PULL; shade(LANE + 15, y, 8); c.save(); c.translate(LANE + 15, y); stamp(L.sheet.ball[0], -10, -10, 20, 20); c.restore(); }
      const list = set.all();
      for (const n of list) { const [x, y] = set.spot(n); shade(x, y, 17); }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '8px "rattle label"';
      for (const n of list) {
        const [x, y] = set.spot(n), k = of('k', n).base, s = sparks.get(n) ?? 0;
        if (s) glow(x, y, 30 + 34 * s, GLOW[k], 0.8 * s);
        c.save(); c.translate(x, y); if (!calm.matches && s > 0.05) c.scale(1 + s * 0.14, 1 + s * 0.14);
        if (set.drag?.n === n && set.drag.out) c.globalAlpha = 0.3;
        stamp(L.sheet.cap[k - 1], -21, -21, 42, 42);
        if (s) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = s * 0.5; stamp(L.sheet.cap[k - 1], -21, -21, 42, 42); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
        c.fillStyle = k === 1 || k === 5 ? '#fff6e0' : '#2b1a10'; c.fillText(k === BELL ? noteAt(x) : SAYS[k], -1.5, 0.5);
        if (set.marked(n)) { c.strokeStyle = '#fff4e4'; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.arc(0, 0, 22, 0, 7); c.stroke(); c.setLineDash([]); }
        c.restore();
      }
      for (const [s, way] of [['left', 1], ['right', -1]]) {
        const a = tilt[s] * Math.PI / 180 * way;
        c.save(); c.translate(F[s] + 4, F.y + 6); c.rotate(a); c.fillStyle = 'rgba(4,16,16,.4)'; c.beginPath(); c.roundRect(way > 0 ? -8 : -62, -7, 70, 14, 7); c.fill(); c.restore();
        c.save(); c.translate(F[s], F.y); c.rotate(a); stamp(L.sheet[s][0], way > 0 ? -12 : -66, -13, 78, 26); c.restore();
      }
      balls.forEach((m, i) => {
        const [x, y] = at[i];
        if (y > H + 10) return;
        if (!calm.matches) { c.strokeStyle = '#ffe2a8'; c.lineCap = 'round'; let [ax, ay] = [x, y]; for (let k = 1; k < 9; k++) { const [bx, by] = dev.seen(m, now, k * 0.012); c.globalAlpha = 0.3 * (1 - k / 9); c.lineWidth = 12 * (1 - k / 10); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); [ax, ay] = [bx, by]; } c.globalAlpha = 1; }
        shade(x, y, 8);
        c.save(); c.translate(x, y); stamp(L.sheet.ball[0], -10, -10, 20, 20); c.restore();
      });
    });
  },
});
