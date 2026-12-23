// ANT FARM by Casa Lumen: sand behind glass. Drag crumbs and stones about, click where there's nothing for a new crumb, brush over the ground to wipe a trail away (or let a tunnel fall in).
// TRAIL and CARRY are seen from above, DIG from the side. Crumbs, stones and the nest are cut from one picture (pieces.webp), the ground, trails and ants are drawn live.
import { makeBody } from './body.js';
import { number, place, plays, raised } from './names.js';
import { frames } from './grundwerk.js';
import { cutout, fromTray, pieces } from './board.js';
import { Ants, FARM, PIECES, along, randomFarm } from '../ants.js';

const CRUMB = 1, STONE = 2, SHEET = new URL('ants/pieces.webp', import.meta.url).href, sheet = new Image(), ANT = ['#7c1f12', '#232c46', '#2c170d', '#4c2348', '#1c4632', '#5e3a0c'], PALE = ['#e2583a', '#7f9be0', '#c98f5c', '#c67cc4', '#67b98a', '#e0a83c'];      // PALE: in a dark tunnel
sheet.src = SHEET;
const TIPS = { trail: 'they hop from crumb to crumb and follow each other\'s scent, until all walk the same round', carry: 'they fetch crumbs and play a run of notes all the way home', dig: 'seen from the side: they dig from crumb to crumb, and every chamber is a note', new: 'an empty farm with other ants: lay out your own crumbs (ctrl+z to undo)', scatter: 'crumbs and stones anywhere, and other ants (ctrl+z to undo)', forget: 'every trail is wiped away and every tunnel filled: they start from nothing' };
const area = L => { const [x, y, x1, y1] = L.extras[0].rect; return { x, y, w: x1 - x, h: y1 - y }; };
const grounds = [];                                        // sand from above, earth from the side: painted once
function ground(side) {
  if (grounds[side]) return grounds[side]; const c = document.createElement('canvas'), { w, h } = FARM; c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, side ? 0 : w * 2, h * 2);
  for (const [a, b] of side ? [[0, '#8fb9c4'], [0.085, '#c4d8cf'], [0.088, '#a06a3c'], [0.4, '#7e4f2c'], [1, '#4c2d1a']] : [[0, '#d8b27c'], [0.5, '#c79c64'], [1, '#b3854f']]) g.addColorStop(a, b); x.fillStyle = g; x.fillRect(0, 0, w * 2, h * 2);
  let q = 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  if (side) { for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? 'rgba(255, 210, 150, .07)' : 'rgba(30, 10, 0, .13)'; x.beginPath(); const y = 100 + k * 92 + r() * 30; x.moveTo(0, y); for (let i = 0; i <= w * 2; i += 40) x.lineTo(i, y + Math.sin(i / 130 + k * 2) * 14); for (let i = w * 2; i >= 0; i -= 40) x.lineTo(i, y + 26 + Math.sin(i / 90 + k) * 12); x.fill(); } }
  else for (let k = 0; k < 26; k++) { const y = r() * h * 2, a = r() * w * 2; x.strokeStyle = `rgba(${k % 2 ? '255, 236, 196' : '110, 70, 34'}, .10)`; x.lineWidth = 6 + r() * 8; x.beginPath(); x.moveTo(a - 160, y); x.quadraticCurveTo(a, y - 30 + r() * 40, a + 190, y + 8); x.stroke(); }
  for (let k = 0; k < 9000; k++) { const y = (side ? 0.09 + r() * 0.91 : r()) * h * 2; x.fillStyle = ['rgba(255, 240, 208, .30)', 'rgba(70, 38, 16, .24)', 'rgba(150, 96, 50, .4)'][k % 3]; x.fillRect(r() * w * 2, y, 1 + r() * 2.2, 1 + r() * 2.2); }
  if (side) for (let k = 0; k < 300; k++) { const a = r() * w * 2, b = 0.088 * h * 2; x.strokeStyle = ['#4d6b2c', '#6d8a3a', '#38521f'][k % 3]; x.lineWidth = 1.6; x.beginPath(); x.moveTo(a, b + 3); x.quadraticCurveTo(a, b - 6, a + (r() - 0.5) * 14, b - 6 - r() * 15); x.stroke(); }
  return (grounds[side] = c);
}

export default await makeBody('ants', [24, 18], {
  extra: (L, n) => {
    const t = L.tray, cut = (kind, w, h) => cutout(L, SHEET, area(L), L.sheet[kind][0], w, h);
    return `<button class="board farmland" style="${place(L.farm)}" aria-label="ant farm: enter adds a crumb, left and right pick a piece, shift and arrows move it, delete removes it" title="click: a new crumb · drag crumbs and stones about, or out of the glass to remove them · brush over the ground to wipe a trail away · higher up is a higher note"><canvas></canvas></button>
    ${fromTray(CRUMB, 'crumb', { x: t.x + 6, y: t.y + 3, w: 70, h: t.h - 6 }, cut('crumb', 30, 30))}${fromTray(STONE, 'stone', { x: t.x + 84, y: t.y + 3, w: 70, h: t.h - 6 }, cut('stone', 46, 44))}
    ${L.buttons.map(b => `<button class="antkey" data-do="${b.id}" title="${TIPS[b.id]}" style="${place(b)};${raised(L, b.lift)}"><span>${b.label}</span></button>`).join('')}
    <div class="antsays" style="left:506px;top:344px;width:164px"></div>${number('ANT FARM', n, 'right:28px;top:482px')}`;
  },
  mount(el, inst, host, L) {
    const { p } = inst, board = el.querySelector('.board'), canvas = board.firstChild, c = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)'), W = FARM.w, H = FARM.h, box = area(L);
    let dirty = true; const look = () => { dirty = true; };
    // a farm that rests works out its ways without a sound engine
    const plan = Object.assign(Object.create(Ants.prototype), { p, spots: new Map(), log: [], ac: { currentTime: 0 } }); plan.fresh(); plan.read();
    const farm = () => inst.dev ?? plan, live = () => (inst.on() && p.on.value ? inst.dev : null);

    const told = el.querySelector('.antsays'), follow = () => { plays(told, host, inst.id, 'plug it into a synth'); told.classList.toggle('lost', !host.seqTarget(inst.id)); };
    host.addEventListener('change', follow); inst.unsubs.push(() => host.removeEventListener('change', follow)); follow();
    const mode = () => { ['trail', 'carry', 'dig'].forEach((k, i) => el.querySelector(`[data-do="${k}"]`).setAttribute('aria-pressed', p.mode.value === i)); plan.read(); look(); }; inst.unsubs.push(p.mode.on(mode), p.on.on(look)); mode();

    const free = () => Array.from({ length: PIECES }, (_, i) => i + 1).find(n => !p['k' + n].base);
    const crumb = (x, y) => { const n = free(), [l, t, r, b] = FARM.edge; if (!n) { host.say('the farm is full', `${PIECES} pieces`, 2000); return; } p['x' + n].set(Math.min(W - r, Math.max(l, x)) / W, 'ui'); p['y' + n].set(Math.min(H - b, Math.max(t, y)) / H, 'ui'); p['k' + n].set(CRUMB, 'ui'); inst.dev?.hear?.(n); };
    let brush = null; const swept = [];
    const set = pieces({ el, inst, host, board, W, H, max: PIECES, edge: FARM.edge, look, hear: n => { if (inst.on() && p['k' + n].base === CRUMB) inst.dev.hear(n); },
      empty: (x, y, e) => { board.setPointerCapture(e.pointerId); brush = { id: e.pointerId, x, y, moved: false }; }, enter: () => crumb(60 + Math.random() * (W - 120), 70 + Math.random() * (H - 140)),
      far: (n, dx, dy) => Math.hypot(dx, dy) - (p['k' + n].base === STONE ? FARM.stone : 9) });
    board.addEventListener('pointermove', e => {
      if (!brush || e.pointerId !== brush.id) return; const [x, y] = set.at(e), d = Math.hypot(x - brush.x, y - brush.y); if (!brush.moved && d < 5) return; brush.moved = true;
      for (let u = 0; u <= 1; u += 8 / Math.max(8, d)) { const a = brush.x + (x - brush.x) * u, b = brush.y + (y - brush.y) * u; farm().wipe(a, b); swept.push({ x: a, y: b, left: 1 }); } if (swept.length > 80) swept.splice(0, swept.length - 80); brush.x = x; brush.y = y; look();
    });
    for (const ev of ['pointerup', 'pointercancel']) board.addEventListener(ev, e => { if (brush && e.pointerId === brush.id) { if (ev === 'pointerup' && !brush.moved) crumb(brush.x, brush.y); brush = null; } });
    for (let n = 1; n <= PIECES; n++) for (const k of 'kxy') inst.unsubs.push(p[k + n].on(() => { plan.stale = true; }));
    const others = list => { set.lay(list); p.seed.set(1 + Math.floor(Math.random() * 9999), 'ui'); };
    const acts = { trail: () => p.mode.set(0, 'ui'), carry: () => p.mode.set(1, 'ui'), dig: () => p.mode.set(2, 'ui'), new: () => others([]), scatter: () => others(randomFarm()), forget: () => { farm().fresh(); look(); } };
    for (const b of el.querySelectorAll('.antkey')) b.addEventListener('click', acts[b.dataset.do]);

    // ---------- the picture ----------
    let seen = true, light = 0, heard = 0, ms = 0; const glows = [];
    inst.level = () => light;
    const eye = new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; look(); }); eye.observe(board); inst.unsubs.push(() => eye.disconnect());
    if (!sheet.complete) sheet.addEventListener('load', look, { once: true });
    const stamp = (kind, i, w, h, z = 1) => { const [x, y] = L.sheet[kind][i], r = sheet.naturalWidth / box.w; c.drawImage(sheet, (x - box.x - w / 2) * r, (y - box.y - h / 2) * r, w * r, h * r, -w / 2 * z, -h / 2 * z, w * z, h * z); };
    const shade = (x, y, r, a = 0.35) => { c.fillStyle = `rgba(50, 22, 4, ${a})`; c.beginPath(); c.ellipse(x + r * 0.28, y + r * 0.4, r * 1.04, r * 0.9, 0, 0, 7); c.fill(); };
    const path = (f, a, b, to = 1) => { const A = f.spots.get(a), B = f.spots.get(b), { k } = f.way(a, b); c.beginPath(); c.moveTo(...A); for (let i = 1; i <= 12; i++) c.lineTo(...along(A, B, k, i / 12 * to)); };
    const ant = (q, i, t) => {
      const { x, y, dx, dy } = q, step = q.still || calm.matches ? 0 : t * 30, col = (p.mode.value === 2 ? PALE : ANT)[i]; c.save(); c.translate(x, y); c.rotate(Math.atan2(dy, dx)); c.fillStyle = 'rgba(40, 16, 2, .3)'; c.beginPath(); c.ellipse(1, 4, 11, 4.4, 0, 0, 7); c.fill();
      c.strokeStyle = col; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath();
      for (const s of [-1, 1]) for (const m of [-1, 0, 1]) { const w = Math.sin(step + m * 2.1 + s) * 2.6; c.moveTo(m * 2.4 + 1, s * 1.6); c.lineTo(m * 4.4 + w * 0.6 + 1, s * 6); c.lineTo(m * 6.6 + w + 1, s * 9.4); }
      const feel = Math.sin(step * 0.7) * 1.4; for (const s of [-1, 1]) { c.moveTo(10, s * 1.4); c.lineTo(13, s * (4 + feel * s * 0.4)); c.lineTo(17, s * 4.6 + feel); } c.stroke();
      for (const [px, rx, ry] of [[-7.6, 5.6, 4.2], [0.4, 3.3, 2.4], [7.6, 3.7, 3.2]]) { c.fillStyle = col; c.beginPath(); c.ellipse(px, 0, rx, ry, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255, 236, 210, .38)'; c.beginPath(); c.ellipse(px + 0.5, -ry * 0.4, rx * 0.45, ry * 0.24, 0, 0, 7); c.fill(); }
      if (q.load) { c.translate(14, 0); stamp('crumb', i % 3, 20, 20, 0.62); } c.restore();
    };
    frames(inst, dt => {
      const f = farm(), on = live(), now = on ? on.ac.currentTime : 0; light = Math.max(0, light - dt * 2.6); ms += dt;
      if (plan.stale) { plan.stale = false; plan.read(); }
      if (on) { for (const q of on.log) if (q.t > heard && q.t <= now) { glows.push({ ...q }); if (q.kind !== 'cave') light = Math.max(light, 0.25 + 0.6 * q.loud); } heard = now; }
      if (!seen || !(dirty || on || glows.length || swept.length)) return; dirty = false;
      const ratio = Math.min(3, Math.max(1, devicePixelRatio || 1)); if (canvas.width !== Math.round(W * ratio)) { canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); }
      c.setTransform(ratio, 0, 0, ratio, 0, 0); const digs = p.mode.value === 2, carry = p.mode.value === 1; c.drawImage(ground(digs ? 1 : 0), 0, 0, W, H); if (!sheet.complete) { dirty = true; return; }
      const list = set.all(), at = set.spot, N = PIECES + 1; c.lineCap = c.lineJoin = 'round';
      if (digs) {
        const ready = q => Math.min(1, Math.max(0, (now - q.t) / 0.7)), tunnels = [...f.dug].filter(([n, q]) => f.spots.has(n) && f.spots.has(q.from));
        for (const [w, col] of [[19, 'rgba(255, 214, 160, .22)'], [16, '#24120a'], [10, '#3a2013']]) { c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(FARM.door[0], 26); c.lineTo(...FARM.door); c.stroke(); for (const [n, q] of tunnels) { const r = ready(q); if (!r) continue; path(f, q.from, n, r); c.stroke(); if (r === 1) { c.beginPath(); c.ellipse(...f.spots.get(n), w * 0.55 + 7, w * 0.5 + 4, 0, 0, 7); c.fill(); } } }
      } else {
        const trails = carry ? list.filter(n => p['k' + n].base === CRUMB).map(n => [n, 0, f.liked[n]]) : list.flatMap(a => [0, ...list].filter(b => b !== a).flatMap(b => [[a, b, f.scent[a * N + b]], ...(b ? [] : [[0, a, f.scent[a]]])]));
        for (const [a, b, v] of trails) { const s = Math.min(1, (v - (carry ? 0.9 : 1.05)) / 3.2); if (s <= 0.02 || !f.spots.has(a) || !f.spots.has(b)) continue; path(f, a, b); c.strokeStyle = `rgba(255, 246, 214, ${0.10 + s * 0.24})`; c.lineWidth = 9; c.stroke(); c.strokeStyle = `rgba(255, 250, 226, ${0.12 + s * 0.4})`; c.lineWidth = 2.4; c.setLineDash([1, 6]); c.stroke(); c.setLineDash([]); }
        c.save(); c.translate(...FARM.home); stamp('nest', 0, 74, 74); c.restore();
      }
      for (const q of swept) { q.left -= dt * 2.5; c.fillStyle = `rgba(${digs ? '120, 76, 42' : '226, 194, 144'}, ${Math.max(0, q.left) * 0.4})`; c.beginPath(); c.arc(q.x, q.y, 13, 0, 7); c.fill(); } while (swept[0]?.left <= 0) swept.shift();
      for (const n of list) {
        const [x, y] = at(n), stone = p['k' + n].base === STONE, held = set.drag?.n === n; c.save(); if (held && set.drag.out) c.globalAlpha = 0.3;
        if (stone) { shade(x, y, 19); c.translate(x, y); stamp('stone', n % 3, 48, 46); }
        else if (carry) { const q = f.left(n), empty = !q.left; for (let i = 0; i < Math.max(1, q.left); i++) { const a = i * 2.4 + n, d = i ? 4 + i * 1.5 : 0; c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8); if (empty) c.globalAlpha = 0.22; else shade(0, 0, 6, 0.25); stamp('crumb', (n + i) % 3, 22, 22, 0.82); c.restore(); } }
        else { if (digs && !f.dug.has(n)) c.globalAlpha *= 0.55; else shade(x, y, 7.5, 0.3); c.translate(x, y); stamp('crumb', n % 3, 24, 24); }
        c.restore(); if (set.marked(n)) { c.strokeStyle = '#fff8e2'; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.arc(x, y, stone ? 25 : 14, 0, 7); c.stroke(); c.setLineDash([]); }
      }
      if (!list.some(n => p['k' + n].base === CRUMB)) { c.font = '13px "lumen label"'; c.textAlign = 'center'; c.fillStyle = digs ? 'rgba(255, 232, 196, .8)' : 'rgba(84, 46, 18, .8)'; c.fillText('CLICK TO DROP CRUMBS', W / 2, H * 0.44); c.fillText('HIGHER UP IS A HIGHER NOTE', W / 2, H * 0.44 + 20); }
      for (const q of glows) {
        q.age = (q.age ?? 0) + dt; const dust = q.kind === 'dig' || q.kind === 'cave', k = Math.max(0, 1 - q.age / (dust ? 0.9 : 0.6)), r = calm.matches ? 24 : 14 + q.age * 40;
        if (dust) for (let i = 0; i < 9; i++) { const a = i * 0.7 + q.x, d = q.age * (26 + i * 5); c.fillStyle = `rgba(214, 164, 108, ${k * 0.7})`; c.beginPath(); c.arc(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d + q.age * q.age * 40, 2.6, 0, 7); c.fill(); }
        else { const g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, r); g.addColorStop(0, `rgba(255, 226, 120, ${k * k * q.loud * 0.95})`); g.addColorStop(1, 'rgba(255, 190, 60, 0)'); c.fillStyle = g; c.fillRect(q.x - r, q.y - r, r * 2, r * 2); }
      }
      for (let i = glows.length - 1; i >= 0; i--) if (glows[i].age > 0.9) glows.splice(i, 1);
      const [hx, hy] = f.spots.get(0), rest = i => ({ x: hx + (i - (p.ants.value - 1) / 2) * 20, y: hy - (digs ? 14 : 27), dx: i % 2 ? 1 : -1, dy: 0.2, still: true, load: 0 });
      for (let i = p.ants.value - 1; i >= 0; i--) { const a = on?.ants[i], q = a && f.where(a, now); ant(!q || q.home ? rest(i) : q, i, ms); }
      const g = c.createLinearGradient(0, 0, W, H); for (const [a, b] of [[0, 0.16], [0.22, 0.05], [0.23, 0], [0.5, 0], [0.51, 0.05], [0.6, 0.02], [0.61, 0]]) g.addColorStop(a, `rgba(255, 255, 255, ${b})`); c.fillStyle = g; c.fillRect(0, 0, W, H);      // the glass
      c.strokeStyle = 'rgba(20, 8, 0, .35)'; c.lineWidth = 8; c.strokeRect(-1, -1, W + 2, H + 2);
    });
  },
});
