// TINY GAME's console. Still a plain shell drawn in CSS (tinygame.css): the modelled body, and its parts flying together, come next.
// The rules are in ../sand.js, what a full bottle does in ../tinygame.js; here is the picture: every grain of sand is a pixel that really falls.
import { pixelText, textWidth } from '../../kit/pixel.js';
import { FULL, done, run } from '../sand.js';
import { COLORS, Match, kindName } from '../tinygame.js';
import { tuneName } from '../tinytunes.js';

const W = 200, H = 150, IN = 18, LAYER = 20, TALL = FULL * LAYER + 8, FLOOR = 134, TOP = FLOOR - TALL, PITCH = 28, GRAINS = IN * LAYER, LOOSE = 64;
const TILT = 108 * Math.PI / 180, UP = 0.2, TURN = 0.2, BACK = 0.24, TICK = 1 / 280;
// each colour in four shades. Brighter and further apart than the boxes' paint, and every colour has a mark of its own
const SANDS = [['#a06bff', '#b384ff', '#8f58f0', '#c49dff'], ['#2fc4ee', '#54d2f5', '#1fb0da', '#86e2fb'], ['#7fd63a', '#96e354', '#6cc22a', '#b2ef7c'], ['#ff3d62', '#ff5b7a', '#ea2a50', '#ff8399'], ['#ffb224', '#ffc14a', '#f09f10', '#ffd47e']];
const MARKS = [['.###.', '#...#', '#####', '#...#', '.###.'], ['..##.', '..#.#', '..#..', '###..', '###..'], ['#...#', '##.##', '#.#.#', '#...#', '.....'], ['..#..', '.##..', '#####', '..##.', '..#..'], ['#.#.#', '.###.', '##.##', '.###.', '#.#.#']], ASK = ['.##.', '...#', '..#.', '....', '..#.'];
const DARK = ['#4a2a92', '#0b5f7a', '#2f6410', '#86102c', '#875300'], COVER = ['#474a66', '#50536f', '#40435e', '#555975'];
const DOG = [['......##.', '#....####', '#.#######', '.#######.', '.######..', '.#.#.#.#.'], ['......##.', '.#...####', '#.#######', '.#######.', '.######..', '..#.#.#.#']], ASLEEP = ['.........', '.........', '...####..', '.#######.', '#########', '#########'];
const rgb = c => { const v = parseInt(c.slice(1), 16); return (255 << 24 | (v & 255) << 16 | (v >> 8 & 255) << 8 | v >> 16) >>> 0; };
const SAND = SANDS.map(s => s.map(rgb)), HID = COVER.map(rgb), rnd = n => Math.floor(Math.random() * n), ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const grain = c => (c + 1) | rnd(4) << 3, colorOf = v => (v & 7) - 1;

// one bottle's sand: IN × TALL cells, row 0 at the bottom
class Glass {
  constructor() { this.g = new Uint8Array(IN * TALL); this.coming = 0; this.color = 0; this.quiet = 9; }
  fill(layers) { this.g.fill(0); layers.forEach((c, k) => { for (let i = 0; i < GRAINS; i++) this.g[k * GRAINS + i] = grain(c); }); for (let k = 1; k < layers.length; k++) for (let u = 0; u < IN; u++) if (Math.random() < 0.4) { const a = k * GRAINS + u, b = a - IN; [this.g[a], this.g[b]] = [this.g[b], this.g[a]]; } this.coming = 0; this.quiet = 9; }
  get still() { return !this.coming && this.quiet > 4; }
  // sand comes in at the neck and settles, a little flatter than a real heap
  settle() {
    const { g } = this; let moved = false;
    for (let v = 1; v < TALL; v++) { const left = Math.random() < 0.5; for (let j = 0; j < IN; j++) {
      const u = left ? j : IN - 1 - j, a = v * IN + u; if (!g[a]) continue; const low = a - IN; if (!g[low]) { g[low] = g[a]; g[a] = 0; moved = true; continue; }
      const s = Math.random() < 0.5 ? 1 : -1; for (const d of [s, -s, 2 * s, -2 * s]) if (u + d >= 0 && u + d < IN && !g[low + d] && !g[a + Math.sign(d)]) { g[low + d] = g[a]; g[a] = 0; moved = true; break; }
    } }
    for (let k = 0; k < 5 && this.coming; k++) { const a = (TALL - 1) * IN + 6 + rnd(6); if (!g[a]) { g[a] = grain(this.color); this.coming--; moved = true; } }
    this.quiet = moved ? 0 : this.quiet + 1;
  }
  // the topmost n grains of a colour come loose; the rest stays where it is, however the bottle is held
  loosen(c, n) { for (let a = this.g.length - 1; a >= 0 && n; a--) if (colorOf(this.g[a]) === c && this.g[a]) { this.g[a] |= LOOSE; n--; } }
  get loose() { return this.g.some(v => v & LOOSE); }
  // held upside down, its wall on `side` (1 = right) being the lower one: loose grains run along the lower wall and out. → how many got out
  run(side) {
    const { g } = this; let out = 0;
    for (let v = TALL - 1; v >= 0; v--) for (let j = 0; j < IN; j++) {
      const u = side > 0 ? IN - 1 - j : j, a = v * IN + u; if (!(g[a] & LOOSE)) continue;
      if (v === TALL - 1) { if (out < 6) { g[a] = 0; out++; } continue; }
      const free = u + side >= 0 && u + side < IN; for (const b of [free ? a + IN + side : -1, a + IN, free ? a + side : -1]) if (b >= 0 && !g[b]) { g[b] = g[a]; g[a] = 0; break; }
    }
    return out;
  }
}

const KEYS = [['hint', 'hint', 'shows a pour that leads on'], ['again', 'again', 'this level from the start'], ['tunes', 'tunes', 'the tunes you have won, and your own']];
export default {
  size: [24, 14], body: 'modelled tinygame',
  html: () => `<div class="front" style="left:4px;top:11px;width:694px;height:394px">
    <div class="case-l piece"></div><div class="case-r piece"></div><b class="gamename piece">TINY GAME</b><small class="gamemaker piece">platinchen</small>
    <div class="gamescreen piece"><hb-screen class="sandscreen" px="2" led="lcd" tabindex="0" role="application" aria-label="sand game: arrow keys pick a bottle, enter lifts and pours, backspace takes a pour back"></hb-screen></div>
    <div class="cross piece">${[['up', '▲'], ['left', '◀'], ['right', '▶'], ['down', '▼']].map(([k, s]) => `<button data-go="${k}" aria-label="${k}" title="${k === 'up' || k === 'down' ? 'through the list of tunes' : 'the bottle beside it'}">${s}</button>`).join('')}</div>
    <button class="round a piece" data-go="a" aria-label="pour" title="lifts a bottle, and pours it into the next one you pick">A</button><button class="round b piece" data-go="b" aria-label="take back" title="takes the last pour back, as often as you like">B</button>
    <i class="under a piece">pour</i><i class="under b piece">back</i>
    <div class="slim3 piece">${KEYS.map(([k, name, tip]) => `<button data-go="${k}" title="${tip}">${name}</button>`).join('')}</div><div class="slots piece">${'<i></i>'.repeat(6)}</div>
  </div>`,
  mount(el, inst, host) {
    const m = inst.match = new Match(host, inst), still = matchMedia('(prefers-reduced-motion: reduce)'), screen = el.querySelector('.sandscreen');
    let glasses = [], shown = '', shownVeil = '', at = 0, keys = false, held = null, list = false, line = 0, tip = null, later = null, pourings = [], intro = 0, idle = 0, last = 0, spare = 0, no = null, bits = [], party = 0, wait = 0, touched = 0, level = 0, pic = null, px = null;
    const N = () => m.sand.length, x0 = i => Math.round(W / 2 - N() * PITCH / 2 + i * PITCH + (PITCH - IN) / 2);
    const busy = i => pourings.some(q => q.a === i || q.b === i) || !glasses[i]?.still, book = () => JSON.stringify(m.sand);
    const rebuild = () => { pourings = []; glasses = m.sand.map(b => { const g = new Glass(); g.fill(b); return g; }); shown = book(); };
    const lines = () => [...(m.o.mine ? [0] : []), ...Array.from({ length: m.o.best }, (_, i) => i + 1)];
    const refuse = i => { no = { i, t: 0.3 }; held = null; };
    function pourNow(a, b) {
      const c = m.sand[a].at(-1), n = m.pour(a, b); held = null; tip = null; if (!n) { refuse(b); return; }
      if (still.matches) { rebuild(); return; }
      shown = book(); glasses[a].loosen(c, n * GRAINS); pourings.push({ a, b, c, n, t: 0, left: n * GRAINS, side: x0(b) + IN / 2 > W / 2 ? -1 : 1, state: 'go' });
    }
    // a click on bottle i: lift it, put it back, or pour the lifted one into it
    function press(i) {
      idle = 0; if (i < 0 || i >= N() || m.won) return; at = i;
      if (held === i) { held = null; return; }
      if (held == null) { if (busy(i)) { later = i; return; } if (m.sand[i].length && !done(m.sand[i])) held = i; else if (m.sand[i].length) host.say(`${kindName(m.sand[i][0])} is sorted`, 'its box has something new to play', 1800); return; }
      if (busy(i)) { later = i; return; }
      if (m.can(held, i)) pourNow(held, i); else if (m.sand[i].length && !done(m.sand[i]) && m.sand[i].length < FULL && m.sand[i].at(-1) !== m.sand[held].at(-1)) { refuse(i); host.say('not here', 'sand goes onto its own colour, or into an empty bottle', 2000); } else if (m.sand[i].length && !done(m.sand[i])) held = i; else refuse(i);
    }
    const show = on => { list = on; held = null; const l = lines(); if (on) { line = Math.max(0, l.length - 1); if (!l.length) { list = false; host.say('no tunes yet', 'sort a level and its tune is kept here', 2200); } } };
    const choose = k => { const l = lines(); if (l[k] == null) return; m.pick(l[k]); if (inst.on()) host.say(l[k] ? tuneName(l[k]) : 'your own tune', 'from the next bar', 1600); list = false; };
    function go(k) {
      idle = 0; if (k === 'tunes') return show(!list);
      if (list) { const n = lines().length; if (k === 'up') line = Math.max(0, line - 1); else if (k === 'down') line = Math.min(n - 1, line + 1); else if (k === 'a') choose(line); else if (k === 'b') list = false; if (k !== 'hint' && k !== 'again') return; list = false; }
      if (k === 'left' || k === 'right') { keys = true; at = (at + (k === 'left' ? N() - 1 : 1)) % N(); } else if (k === 'a') { keys = true; press(at); }
      else if (m.won) return;
      else if (k === 'b') { held = null; tip = null; if (!m.back()) host.say('nothing to take back', 'this is how it began', 1600); }
      else if (k === 'again') { held = null; tip = null; m.again(); host.say(`level ${m.level}`, 'from the start', 1500); }
      else if (k === 'hint') { const h = m.hint(); held = null; if (h) { tip = { h, t: 4 }; host.say('try this', 'from the bottle with the arrow up into the one with the arrow down', 2600); } else host.say('no way on from here', 'B takes a pour back', 2600); }
    }
    el.addEventListener('click', e => { const k = e.target.closest('[data-go]')?.dataset.go; if (k) go(k); });
    const cell = e => { const r = screen.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    const bottleAt = ([x, y]) => (y < 20 || y > FLOOR + 6 ? -1 : Math.floor((x - (W / 2 - N() * PITCH / 2)) / PITCH)), lineAt = y => first() + Math.floor((y - 22) / 11), first = () => Math.max(0, Math.min(lines().length - 10, line - 5));
    screen.addEventListener('pointerdown', e => { if (e.button) return; keys = false; const c = cell(e); if (list) { const k = lineAt(c[1]); if (c[1] > 22 && k < first() + 10) choose(k); return; } press(bottleAt(c)); });
    screen.addEventListener('pointermove', e => { const c = cell(e); if (list) { const k = lineAt(c[1]); if (c[1] > 22 && k < Math.min(first() + 10, lines().length)) line = k; screen.style.cursor = 'pointer'; return; } const b = bottleAt(c); screen.style.cursor = b >= 0 && b < N() ? 'pointer' : ''; });
    screen.addEventListener('wheel', e => { if (!list) return; e.preventDefault(); e.stopPropagation(); line = Math.max(0, Math.min(lines().length - 1, line + Math.sign(e.deltaY))); }, { passive: false });
    el.addEventListener('keydown', e => { const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Backspace: 'b' }[e.key] ?? (e.key === 'Enter' && e.target === screen ? 'a' : null); if (!k) return; e.preventDefault(); e.stopPropagation(); if (k !== 'a' || !e.repeat) go(k); });

    // ---------- time ----------
    function advance(dt, calm) {
      if (m.level !== level) { level = m.level; intro = calm ? 9 : 0; party = 0; held = null; rebuild(); }
      if (shown !== book()) { held = null; later = null; rebuild(); }
      intro += dt; idle += dt; if (tip && (tip.t -= dt) <= 0) tip = null; if (no && (no.t -= dt) <= 0) no = null;
      for (const q of pourings) {
        q.t += dt; const lead = UP + TURN;
        if (q.state === 'go' && q.t >= lead) { q.state = 'flow'; q.t = lead; glasses[q.b].color = q.c; }
        if (q.state === 'flow' && ((q.t > lead + 4 && (glasses[q.a].g.forEach((v, i, g) => { if (v & LOOSE) g[i] = 0; }), glasses[q.b].coming += q.left, true)) || !glasses[q.a].loose)) { q.state = 'back'; q.t = 0; }
      }
      pourings = pourings.filter(q => !(q.state === 'back' && q.t > TURN + BACK));
      for (spare = Math.min(0.05, spare + dt); spare > TICK; spare -= TICK) { for (const q of pourings) if (q.state === 'flow') { const n = glasses[q.a].run(-q.side); q.left -= n; glasses[q.b].coming += n; } for (const g of glasses) if (!g.still) g.settle(); }
      if (later != null && !busy(later) && (held == null || !busy(held))) { const i = later; later = null; press(i); }
      // stopped, nothing waits for a bar: the boxes change a moment after the bottle is full
      const due = !pourings.length && glasses.every(g => g.still) && (m.waiting || m.complete); if (due && !inst.on()) { if ((wait += dt) > (m.complete ? 3.2 : 0.4)) { wait = 0; m.bar(); } } else wait = 0;
      if (m.complete && !party) { party = 1; if (!calm) bits = Array.from({ length: 90 }, () => ({ x: W / 2 + (Math.random() - 0.5) * 60, y: 70, vx: (Math.random() - 0.5) * 150, vy: -40 - Math.random() * 110, c: rnd(5) })); } else if (!m.complete) party = 0;
      for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 190 * dt; } bits = bits.filter(b => b.y < H);
      if (m.stuck && !pourings.length && touched !== m.past.length) { touched = m.past.length; host.say('nothing fits any more', 'B takes a pour back, as often as you like', 3000); }
    }
    // ---------- the picture ----------
    const dot = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) px[y * W + x] = c; };
    const GLASS = rgb('#8fa3d6'), LIT = rgb('#fff3c4'), SHINE = rgb('#dfe8ff'), CORK = rgb('#c98f55'), CORK2 = rgb('#a56f3a'), INSIDE = rgb('#1c1f3d');
    function bottle(i, dy, ink, rows) {
      const x = x0(i), g = glasses[i].g, top = TOP + dy, bottom = FLOOR + dy, cover = (m.veil[i] ?? 0) * LAYER;
      for (let v = 0; v < TALL; v++) for (let u = 0; u < IN; u++) { const c = v < rows ? g[v * IN + u] : 0; dot(x + u, bottom - 1 - v, c ? (v < cover ? HID : SAND[colorOf(c)])[c >> 3 & 3] : INSIDE); }
      for (let y = top - 2; y < bottom; y++) { dot(x - 1, y, ink); dot(x + IN, y, ink); if (y > top + 4 && y < bottom - 6 && y % 9) dot(x + 2, y, SHINE); }
      for (let u = 0; u < IN; u++) dot(x + u, bottom, ink); for (const u of [-2, IN + 1]) for (let y = top - 3; y < top; y++) dot(x + u, y, ink);
    }
    // a bottle in the hand: its mouth at (mx, my), turned by `turn` towards `side`
    function tilted(i, mx, my, turn, side) {
      const g = glasses[i].g, s = side * Math.sin(turn), c = Math.cos(turn), ink = LIT;
      for (let y = Math.max(0, Math.floor(my - TALL - 12)); y < Math.min(H, my + TALL + 12); y++) for (let x = Math.max(0, Math.floor(mx - TALL - 12)); x < Math.min(W, mx + TALL + 12); x++) {
        const rx = x + 0.5 - mx, ry = y + 0.5 - my, v = Math.floor(TALL - (rx * s + ry * c)), u = Math.floor(rx * c - ry * s + IN / 2);
        if (v < -1 || v > TALL + 1 || u < -1 || u > IN) continue; if (v === -1 || u === -1 || u === IN) { px[y * W + x] = ink; continue; } if (v >= TALL) continue;
        const q = g[v * IN + u]; px[y * W + x] = q ? (v < (m.veil[i] ?? 0) * LAYER ? HID : SAND[colorOf(q)])[q >> 3 & 3] : INSIDE;
      }
    }
    const art = (cx, rows, x, y, ink) => { cx.fillStyle = ink; rows.forEach((r, j) => { for (let k = 0; k < r.length; k++) if (r[k] === '#') cx.fillRect(Math.round(x) + k, Math.round(y) + j, 1, 1); }); };
    screen.paint = (cx, w, h, u, ms) => {
      const dt = Math.min(0.1, Math.max(0, (ms - last) / 1000)), calm = still.matches; last = ms; advance(dt, calm);
      if (!pic) { pic = cx.createImageData(W, H); px = new Uint32Array(pic.data.buffer); }
      const sky = [rgb('#12142c'), rgb('#171a38')], wood = rgb('#7a4d2c'), wood2 = rgb('#55331c'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px[y * W + x] = y > FLOOR && y < FLOOR + 3 ? wood : y > FLOOR && y < FLOOR + 5 ? wood2 : sky[(y >> 3) + (x >> 3) & 1];
      if (list) {
        cx.putImageData(pic, 0, 0); cx.fillStyle = '#12142c'; cx.fillRect(0, 0, W, H); pixelText(cx, 'tunes', 8, 7, 1, '#ffd46b'); pixelText(cx, 'A plays it', W - 8, 7, 1, '#6f7cb0', 'right');
        lines().slice(first(), first() + 10).forEach((n, k) => { const on = first() + k === line, y = 22 + k * 11; if (on) { cx.fillStyle = '#ffd46b'; cx.fillRect(5, y, W - 10, 9); } const ink = on ? '#1a1430' : '#cfd8ff'; pixelText(cx, n || '·', 10, y + 2, 1, ink); pixelText(cx, n ? tuneName(n) : 'your own', 28, y + 2, 1, ink); }); return;
      }
      const rows = i => (intro > 2 ? TALL : Math.max(0, (intro - 0.1 - i * 0.07) * 100)), flying = new Set(pourings.map(q => q.a));
      for (let i = 0; i < N(); i++) if (!flying.has(i)) {
        const shake = no?.i === i && !calm ? Math.round(Math.sin(no.t * 60) * 1.5) : 0, up = held === i ? -7 : shake; bottle(i, up, held === i || done(m.sand[i]) && glasses[i].still ? LIT : GLASS, rows(i));
        if (done(m.sand[i]) && glasses[i].still) for (let y = 0; y < 6; y++) for (let k = 1; k < IN - 1; k++) dot(x0(i) + k, TOP - 4 + y, (k + y) % 5 ? CORK : CORK2);
      }
      for (const q of pourings) {
        const go = q.state === 'go' ? ease(q.t / UP) : q.state === 'flow' ? 1 : 1 - ease((q.t - TURN) / BACK), turn = (q.state === 'go' ? ease((q.t - UP * 0.6) / (TURN + UP * 0.4)) : q.state === 'flow' ? 1 : 1 - ease(q.t / TURN)) * TILT;
        const from = [x0(q.a) + IN / 2, TOP], to = [x0(q.b) + IN / 2 + q.side * 3, TOP - 9]; tilted(q.a, from[0] + (to[0] - from[0]) * go, from[1] + (to[1] - from[1]) * go, turn, q.side);
        const inn = glasses[q.b]; if (q.state === 'flow' || inn.coming) { let low = TALL; while (low > 0 && !inn.g[(low - 1) * IN + 9]) low--; for (let y = TOP - 7; y < FLOOR - low; y++) for (let k = 0; k < 4; k++) if (Math.random() < 0.8) dot(x0(q.b) + 7 + k, y, SAND[q.c][rnd(4)]); }
      }
      cx.putImageData(pic, 0, 0);
      // the mark of each colour on what lies still, and ? on what is covered
      if (intro > 1.3) for (let i = 0; i < N(); i++) if (!pourings.some(q => q.a === i || q.b === i) && glasses[i].still) {
        const b = m.sand[i], v = m.veil[i] ?? 0, dy = held === i ? -7 : 0; for (let k = 0; k < v; k++) art(cx, ASK, x0(i) + 7, FLOOR + dy - k * LAYER - 13, '#8b90b8');
        for (let k = v; k < b.length;) { let n = 1; while (k + n < b.length && b[k + n] === b[k]) n++; art(cx, MARKS[b[k]], x0(i) + 7, Math.round(FLOOR + dy - (k + n / 2) * LAYER - 3), DARK[b[k]]); k += n; }
      }
      // the top line: the level, and the five boxes: a frame, full when sorted, blinking until the bar comes
      pixelText(cx, `level ${m.level}`, 6, 5, 1, '#ffd46b'); COLORS.forEach((_, c) => { const x = W - 6 - (5 - c) * 12, full = m.full >> c & 1, waits = m.waiting >> c & 1; cx.fillStyle = SANDS[c][0]; cx.fillRect(x, 3, 10, 9); if (!full || (waits && ms % 300 < 150)) { cx.fillStyle = '#12142c'; cx.fillRect(x + 1, 4, 8, 7); } art(cx, MARKS[c], x + 3, 5, full && !(waits && ms % 300 < 150) ? DARK[c] : SANDS[c][0]); });
      if (keys && !m.won) art(cx, ['..#..', '.###.', '#####'], x0(at) + 7, FLOOR + 7, '#fff3c4');
      if (tip) { const hop = calm ? 0 : Math.round(Math.abs(Math.sin(ms / 180)) * 3), [a, b] = tip.h; art(cx, ['..#..', '.###.', '#####', '..#..', '..#..'], x0(a) + 7, TOP - 14 - hop, '#fff3c4'); art(cx, ['..#..', '..#..', '#####', '.###.', '..#..'], x0(b) + 7, TOP - 17 + hop, '#fff3c4'); }
      // the dog on the shelf: walks with the beat, sleeps when nothing happens
      const pos = inst.on() ? host.position(host.ac.currentTime) : 0, walk = inst.on() && idle < 40 && !calm, way = (pos * 1.3) % ((W - 9) * 2), back = way > W - 9; if (walk) { const f = DOG[Math.floor(pos) & 1]; art(cx, back ? f.map(r => [...r].reverse().join('')) : f, back ? (W - 9) * 2 - way : way, H - 8 - (party && Math.floor(pos * 2) % 2 ? 4 : 0), '#e8ecff'); } else { art(cx, ASLEEP, 8, H - 8, '#aab4e0'); if (!calm) pixelText(cx, 'z', 20 + (ms / 900 | 0) % 2, H - 12 - (ms / 900 | 0) % 3, 1, '#aab4e0'); }
      for (const b of bits) { cx.fillStyle = SANDS[b.c][0]; cx.fillRect(Math.round(b.x), Math.round(b.y), 2, 2); }
      if (party) { const name = tuneName(m.level), s = textWidth(name, 2) < W - 20 ? 2 : 1, wide = Math.max(textWidth(name, s), 50) + 14; cx.fillStyle = '#ffd46b'; cx.fillRect((W - wide) / 2 - 1, 66, wide + 2, 32); cx.fillStyle = '#1a1430'; cx.fillRect((W - wide) / 2, 67, wide, 30); pixelText(cx, 'new tune', W / 2, 71, 1, '#cfd8ff', 'center'); pixelText(cx, name, W / 2, 82, s, '#ffd46b', 'center'); }
    };
  },
};
