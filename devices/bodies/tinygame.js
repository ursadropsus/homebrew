// TINY GAME's console by Platinchen, and the game on its screen. The rules are in ../sand.js, what a full bottle does in ../tinygame.js, the places behind the bottles in tinygame.places.js.
// Every grain of sand is a pixel that really falls. The game itself never waits for the picture: a pour counts at once, and the bottles catch up, several at a time.
// All by mouse or keyboard, so there are no buttons on the body. A bottle whose top has only one place to go is poured with one click, and what is left when no colours are mixed any more pours itself.
import { makeBody } from './body.js';
import { place, raised } from './names.js';
import { pixelText, textWidth } from '../../kit/pixel.js';
import { FULL, done } from '../sand.js';
import { COLORS, Match } from '../tinygame.js';
import { tuneName, worldOf } from '../tinytunes.js';
import { MARKS, SANDS } from './tinygame.marks.js';
import { TRACKS, trackOf } from '../ride.js';
import { beside, byPad, createHands, signOf } from './tinygame.pads.js';
import { PLACES } from './tinygame.places.js';

const W = 280, H = 162, IN = 22, LAYER = 22, TALL = FULL * LAYER + 8, FLOOR = 146, TOP = FLOOR - TALL, PITCH = 36, GRAINS = IN * LAYER, LOOSE = 64;
const TILT = 108 * Math.PI / 180, UP = 0.1, TURN = 0.09, BACK = 0.13, TICK = 1 / 560;
// each colour in four shades. Brighter and further apart than the boxes' paint, and every colour has a mark of its own (the same as on the body)
const ASK = ['.##.', '...#', '..#.', '....', '..#.'];
const DARK = ['#4a2a92', '#0b5f7a', '#2f6410', '#86102c', '#875300'], COVER = ['#474a66', '#50536f', '#40435e', '#555975'], DOWN = ['..#..', '..#..', '#####', '.###.', '..#..'], ABOVE = ['..#..', '.###.', '#####', '..#..', '..#..'];
const DOG = [['......##.', '#....####', '#.#######', '.#######.', '.######..', '.#.#.#.#.'], ['......##.', '.#...####', '#.#######', '.#######.', '.######..', '..#.#.#.#']], ASLEEP = ['.........', '.........', '...####..', '.#######.', '#########', '#########'];
const pack = (r, g, b) => (255 << 24 | Math.min(255, b) << 16 | Math.min(255, g) << 8 | Math.min(255, r)) >>> 0, parts = c => { const v = parseInt(c.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }, rgb = c => pack(...parts(c));
// the bottles are round: sand is lighter left of the middle and darker towards the right
const ROUND = Array.from({ length: IN }, (_, u) => { const x = (u + 0.5) / IN * 2 - 1; return 1.1 - 0.42 * Math.max(0, x) ** 2.2 - 0.26 * Math.max(0, -x - 0.45) + 0.1 * Math.exp(-(((x + 0.42) / 0.2) ** 2)); });
const lut = s => s.map(c => ROUND.map(k => pack(...parts(c).map(v => Math.round(v * k))))), SAND = SANDS.map(lut), HID = lut(COVER), BARE = lut(['#1b1e3c'])[0];
const rnd = n => Math.floor(Math.random() * n), ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, grain = c => (c + 1) | rnd(4) << 3, colorOf = v => (v & 7) - 1;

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
    for (let k = 0; k < 7 && this.coming; k++) { const a = (TALL - 1) * IN + 7 + rnd(8); if (!g[a]) { g[a] = grain(this.color); this.coming--; moved = true; } }
    this.quiet = moved ? 0 : this.quiet + 1;
  }
  // how high the sand stands in the middle
  get height() { let v = TALL; while (v > 0 && !this.g[(v - 1) * IN + (IN >> 1)]) v--; while (v > 0 && v > TALL - 9 && this.coming) v--; return v; }
  // the topmost n grains of a colour come loose; the rest stays where it is, however the bottle is held.
  // Where two layers mix, a loose grain can lie under one that stays: in every column the loose ones go on top, or it would never get out
  loosen(c, n) { for (let a = this.g.length - 1; a >= 0 && n; a--) if (this.g[a] && colorOf(this.g[a]) === c) { this.g[a] |= LOOSE; n--; }
    for (let u = 0; u < IN; u++) { const col = []; for (let v = 0; v < TALL; v++) if (this.g[v * IN + u]) col.push(v); const all = col.map(v => this.g[v * IN + u]), sorted = [...all.filter(q => !(q & LOOSE)), ...all.filter(q => q & LOOSE)]; col.forEach((v, k) => { this.g[v * IN + u] = sorted[k]; }); }
  }
  get loose() { return this.g.some(v => v & LOOSE); }
  // held upside down, its wall on `side` (1 = right) being the lower one: loose grains run along it and out. → how many got out
  run(side) {
    const { g } = this; let out = 0;
    for (let v = TALL - 1; v >= 0; v--) for (let j = 0; j < IN; j++) {
      const u = side > 0 ? IN - 1 - j : j, a = v * IN + u; if (!(g[a] & LOOSE)) continue;
      if (v === TALL - 1) { if (out < 8) { g[a] = 0; out++; } continue; }
      const free = u + side >= 0 && u + side < IN; for (const b of [free ? a + IN + side : -1, a + IN, free ? a + side : -1]) if (b >= 0 && !g[b]) { g[b] = g[a]; g[a] = 0; break; }
    }
    return out;
  }
}

// the words at the top of the screen
const WORDS = [['b', 'back', 'takes the last pour back, as often as you like (right click, or backspace)'], ['again', 'again', 'this level from the start (R)'], ['hint', 'hint', 'shows a pour that leads on (H)'], ['tunes', 'tunes', 'the tunes you have won, and your own (T)']];
let left = 58; const BUTTONS = WORDS.map(([k, name, tip]) => { const w = textWidth(name) + 7, b = { k, name, tip, x: left, w }; left += w + 4; return b; });

// the second cartridge's words, how long its start is held, and the road on its screen
const RIDE_WORDS = [['tunes', 'tunes', 'pick what is playing on the ride (T)'], ['swap', 'sand', 'the other cartridge: sorting sand (G)']]; let from = 58; const RIDE_BUTTONS = RIDE_WORDS.map(([k, name, tip]) => { const w = textWidth(name) + 7, b = { k, name, tip, x: from, w }; from += w + 4; return b; });
WORDS.push(['swap', 'ride', 'the other cartridge: a race through the tune (G)']); { const w = textWidth('ride') + 7; BUTTONS.push({ k: 'swap', name: 'ride', tip: WORDS.at(-1)[2], x: left, w }); }
// with a controller in the hands each word has the sign of its key in front
const KEYS = { b: 'circle', again: 'options', hint: 'triangle', tunes: 'square', swap: 'create' }, signed = list => { let x = 46; return list.map(b => { const w = b.w + 6, q = { ...b, x, w, key: KEYS[b.k] }; x += w + 2; return q; }); }, PAD_BUTTONS = signed(BUTTONS), PAD_RIDE = signed(RIDE_BUTTONS);
const HOLD = 0.9, TONE = ['#2fc4ee', '#7fd63a', '#a06bff', '#ff6ac1', '#ffb224', '#5f7bff', '#ff6a4a'];

export default await makeBody('tinygame', [24, 14], {
  extra: L => `<button class="gamecart" aria-label="change the cartridge" title="change the cartridge: SAND or RIDE"><i></i></button><hb-screen class="sandscreen" px="2" led="lcd" tabindex="0" role="application" aria-label="sand game: left and right pick a bottle, enter lifts and pours, backspace takes a pour back, H is a hint, R starts the level again, T lists the tunes; a GAMEPAD right above or below it plays too" style="${place(L.screen)}"></hb-screen>
    ${L.gems.map((g, c) => `<i class="gamegem" style="left:${g.x}px;top:${g.y}px;--c:${SANDS[c][0]};${raised(L, 4)}"></i>`).join('')}`,
  mount(el, inst, host) {
    const m = inst.match = new Match(host, inst), still = matchMedia('(prefers-reduced-motion: reduce)'), screen = el.querySelector('.sandscreen'), gems = [...el.querySelectorAll('.gamegem')], gemWas = [];
    let glasses = [], lifts = [], shown = '', at = 0, over = -1, onWord = null, keys = false, held = null, list = false, line = 0, tip = null, pourings = [], intro = 0, boot = null, name = null, idle = 0, last = 0, spare = 0, no = null, heldAt = 0, charge = 0, launched = false, away = 0, travel = 0, party = 0, wait = 0, told = 0, level = 0, pic = null, px = null, bg = null, back = null, bgWorld = -1, bits = [], rings = [], marks = [], corks = [], shake = 0, just = { i: -1, ms: 0 }, hands = false, auto = 0, dog = { x: 20, dir: 1, goal: null, t: 0, hop: 0 };
    const buttons = () => (byPad() ? (m.o.game ? PAD_RIDE : PAD_BUTTONS) : m.o.game ? RIDE_BUTTONS : BUTTONS), N = () => m.sand.length, x0 = i => Math.round(W / 2 - N() * PITCH / 2 + i * PITCH + (PITCH - IN) / 2), slot = c => W - 6 - (5 - c) * 13;
    const flowing = i => pourings.some(q => q.a === i || q.b === i), book = () => JSON.stringify(m.sand);
    const rebuild = () => { pourings = []; marks = []; glasses = m.sand.map(b => { const g = new Glass(); g.fill(b); return g; }); lifts = m.sand.map((_, i) => lifts[i] ?? { y: 0, v: 0 }); corks = m.sand.map(b => (done(b) ? 1 : 0)); shown = book(); };
    const lines = () => [...(m.o.mine ? [0] : []), ...Array.from({ length: m.known }, (_, i) => i + 1).filter(n => m.has(n))];
    const refuse = i => { no = { i, t: 0.25 }; held = null; if (byPad()) grips.feel(0.35, 0, 70); };
    const burst = (x, y, c, n, v, up = 0) => { if (still.matches) return; for (let k = 0; k < n && bits.length < 260; k++) { const a = Math.random() * Math.PI * 2, s = v * (0.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, c: SANDS[c][rnd(4)], t: 0.35 + Math.random() * 0.5, big: n > 12 && k % 4 === 0 }); } };
    function pourNow(a, b) {
      const c = m.sand[a].at(-1), n = m.pour(a, b); held = null; tip = null; if (!n) { refuse(b); return; } if (byPad()) grips.feel(0, 0.3, 260); just = { i: a, ms: performance.now() };
      if (still.matches) { rebuild(); return; }
      shown = book(); pourings.push({ a, b, c, n, t: 0, left: n * GRAINS, state: 'wait', full: done(m.sand[b]) }); dog.goal = x0(b) + 6; dog.t = 2;
    }
    // a click on bottle i: pour it if there is only one place for it, else lift it; with one in the hand: pour that one in
    function press(i) {
      idle = 0; if (m.won) { if (m.complete) m.next(); return; }
      if (i < 0 || i >= N()) { held = null; return; } at = i; hands = false; const b = m.sand[i];
      if (held === i) { held = null; return; }
      if (held != null && m.can(held, i)) { pourNow(held, i); return; }
      if (held != null && (!b.length || done(b))) { refuse(i); return; }
      held = null; if (just.i === i && performance.now() - just.ms < 260) return;      // the second half of a double click
      if (!b.length) return; if (done(b)) { lifts[i].v = -60; return; }
      const to = m.places(i); if (to.length === 1) pourNow(i, to[0]); else if (to.length) held = i; else { refuse(i); host.say('no place for it', 'sand goes onto its own colour, or into an empty bottle', 1800); }
    }
    const show = on => { list = on; held = null; const l = lines(); if (on) { line = Math.max(0, l.length - 1); if (!l.length) { list = false; host.say('no tunes yet', 'sort a level and its tune is kept here', 2200); } } };
    const choose = k => { const l = lines(); if (l[k] == null) return; m.pick(l[k]); if (inst.on()) host.say(l[k] ? tuneName(l[k]) : 'your own tune', 'comes in with the beat', 1600); list = false; };
    function go(k) {
      idle = 0; if (k === 'swap') { swap(); return; } if (m.o.game && !list && k !== 'tunes') { if (k === 'left' || k === 'right') turn(k === 'left' ? -1 : 1); return; } if (k === 'tunes') { show(!list); return; }
      if (list) { const n = lines().length; if (k === 'up') line = Math.max(0, line - 1); else if (k === 'down') line = Math.min(n - 1, line + 1); else if (k === 'a') choose(line); else list = k !== 'b' && k !== 'again' && k !== 'hint'; return; }
      if (k === 'left' || k === 'right') { keys = true; at = (at + (k === 'left' ? N() - 1 : 1)) % N(); } else if (k === 'a') { keys = true; press(at); }
      else if (m.won) return;
      else if (k === 'b') { tip = null; if (held != null) { held = null; return; } hands = true; if (!m.back()) host.say('nothing to take back', 'this is how it began', 1600); }
      else if (k === 'again') { held = null; tip = null; m.again(); intro = 0.35; }
      else if (k === 'hint') { const h = m.hint(); held = null; if (h) tip = { h, t: 3 }; else host.say('no way on from here', 'BACK takes a pour back', 2600); }
    }
    // two bright notes as the name stands on the screen
    const cheer = () => { const b = m.boxes('tinytune')[0]; if (!inst.on() || !b?.dev) return; const at = m.soon(0.02); for (const [k, d] of [[0, 14], [1, 18]]) { const { t, dur, i } = at(k); b.dev.note(b.dev.root((b.dev.now ?? 0) + 1, i >> 3) % 7 + d, t, dur * 1.6, 0.4, i); } };
    const cell = e => { const r = screen.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    const wordAt = ([x, y]) => (y < 15 ? buttons().find(b => x >= b.x - 2 && x < b.x + b.w + 2) : null), bottleAt = ([x, y]) => { const i = Math.floor((x - (W / 2 - N() * PITCH / 2)) / PITCH); return y < 16 || y > FLOOR + 8 || i < 0 || i >= N() ? -1 : i; };
    const first = () => Math.max(0, Math.min(lines().length - 10, line - 5)), lineAt = y => (y < 24 ? -1 : first() + Math.floor((y - 24) / 12));
    screen.addEventListener('pointerdown', e => {
      if (boot != null) { boot = null; intro = 0; return; }
      const c = cell(e), w = wordAt(c); if (e.button === 2) { go('b'); return; } if (e.button) return; keys = false;
      if (w) { go(w.k); return; } if (list) { choose(lineAt(c[1])); return; } if (m.o.game) { if (c[1] > 38 && c[1] < 74 && (c[0] < 34 || c[0] > W - 34)) { turn(c[0] < 34 ? -1 : 1); return; } screen.setPointerCapture(e.pointerId); hold(true); return; } press(bottleAt(c));
    });
    screen.addEventListener('contextmenu', e => e.preventDefault());
    // a bottle can be dragged onto another one as well
    screen.addEventListener('pointerup', e => { hold(false); if (m.o.game || e.button || list || held == null) return; const i = bottleAt(cell(e)); if (i >= 0 && i !== held && m.can(held, i)) press(i); });
    screen.addEventListener('pointermove', e => { const c = cell(e), w = wordAt(c); over = list || m.o.game ? -1 : bottleAt(c); if (onWord !== w) { onWord = w; screen.title = w?.tip ?? ''; } if (list && !w) { const k = lineAt(c[1]); if (k >= 0 && k < lines().length) line = k; } screen.style.cursor = w || list || m.o.game || (over >= 0 && (held != null || (m.sand[over].length && !done(m.sand[over])))) ? 'pointer' : ''; });
    screen.addEventListener('pointerleave', () => { over = -1; onWord = null; }); screen.addEventListener('pointercancel', () => hold(false)); screen.addEventListener('blur', () => hold(false)); screen.addEventListener('keyup', e => { if (e.key === 'Enter') hold(false); });
    // ---------- the second cartridge: RIDE (../ride.js, tinygame.ride.js). It starts only after its key was held for a moment, never by a stray click ----------
    // the track that is chosen; one that isn't open yet can be looked at, not ridden
    const track = () => Math.min(m.o.at ?? 0, TRACKS.length), locked = () => track() < TRACKS.length && track() > (m.o.tracks ?? 0), turn = by => { const n = TRACKS.length + 1; hold(false); m.o.at = (track() + by + n) % n; m.changed(); };
    const hold = on => { if (on && (heldAt || launched)) return; if (on && locked()) { host.say(`${trackOf(track()).name} isn't open yet`, `ride the ${trackOf(track() - 1).name} to its end first`, 2200); return; } if (on) { heldAt = performance.now(); el.dispatchEvent(new CustomEvent('hb-ride', { bubbles: true, detail: { inst, screen, go: false } })); } else if (heldAt) { if (!launched && performance.now() - heldAt < 400) host.say('hold to ride', 'keep the button down until the bar is full', 1800); heldAt = 0; if (!launched) el.dispatchEvent(new CustomEvent('hb-ride', { bubbles: true, detail: { inst, off: true } })); launched = false; } };
    const cart = el.querySelector('.gamecart'), slip = cart.firstElementChild, dress = () => { cart.classList.toggle('cart-ride', !!m.o.game); };
    function swap() {
      if (away) return; hold(false); held = null; list = false; tip = null; const to = m.o.game ? 0 : 1, put = () => { m.o.game = to; m.changed(); dress(); charge = 0; brief = true; if (!still.matches) boot = 0; name = null; onWord = null; }; if (still.matches) { put(); return; }
      away = 1; slip.animate([{ transform: 'none' }, { transform: 'translate(8px, -34px)', opacity: 1, offset: 0.75 }, { transform: 'translate(8px, -40px)', opacity: 0 }], { duration: 260, easing: 'ease-in' }).finished.catch(() => {}).then(() => { put(); boot = null; cart.dispatchEvent(new CustomEvent('hb-cable', { bubbles: true, detail: { on: true, x: cart.getBoundingClientRect().x + 66 } })); slip.animate([{ transform: 'translate(8px, -40px)', opacity: 0 }, { transform: 'translate(0, -22px)', opacity: 1, offset: 0.4 }, { transform: 'translate(0, 3px)', offset: 0.85 }, { transform: 'none' }], { duration: 300, easing: 'ease-in' }).finished.catch(() => {}).then(() => { away = 0; boot = 0; }); });
    }
    cart.addEventListener('click', swap); dress();
    // the road in dots, waiting; the longer the start is held, the faster it goes
    function waiting(cx, dt, pos, beat, calm, ms) {
      const w = heldAt && !launched ? (performance.now() - heldAt) / 1000 / HOLD : 0; charge = w ? Math.min(1, w) : Math.max(0, charge - dt * 4); if (w >= 1) { launched = true; el.dispatchEvent(new CustomEvent('hb-ride', { bubbles: true, detail: { inst, screen, go: true } })); }
      travel += dt * (calm ? 0 : 0.7 + charge * charge * 7); const b = m.boxes('tinytune')[0]?.dev, on = inst.on(), n = Math.floor(((pos % 64) + 64) % 64 / 16) + 1, c = TONE[(b?.root(on ? n : 1, on ? (pos % 16) >> 3 : 0) ?? 0) % 7], hy = 88, mx = W / 2 + (calm ? 0 : Math.sin(ms / 2600) * 16), at = z => hy + 74 / z, side = (x, z) => mx + (x * 74 + (W / 2 - mx) * 1) / z;
      cx.fillStyle = '#05040f'; cx.fillRect(0, 0, W, H); cx.fillStyle = '#0d0822'; cx.fillRect(0, 72, W, 18); const r = 22 + beat * 2; cx.fillStyle = c; for (let y = 0; y < r; y++) { if (y < 12 && y % 4 < 1 + (12 - y) / 5) continue; const q = Math.sqrt(r * r - y * y); cx.globalAlpha = 0.55 + y / r * 0.4; cx.fillRect(Math.round(mx - q), hy - 1 - y, Math.round(q * 2), 1); } cx.globalAlpha = 1; cx.fillRect(0, hy, W, 1);
      for (let y = hy + 2; y < H; y++) { const z = 74 / (y - hy); for (const x of [-3.4, -2, -1.2, -0.4, 0.4, 1.2, 2, 3.4]) { const X = Math.round(side(x, z)); if (X < 0 || X >= W) continue; cx.globalAlpha = Math.abs(x) === 2 ? 1 : 0.35; cx.fillRect(X, y, Math.abs(x) === 2 ? 2 : 1, 1); } }
      for (let k = 0; k < 16; k++) { const z = k + 1 - (travel % 1) + 0.0; if (z < 0.75) continue; const y = Math.round(at(z)); if (y >= H) continue; cx.globalAlpha = Math.min(1, 1.6 / z + 0.1); cx.fillRect(Math.max(0, Math.round(side(-2, z))), y, Math.round(side(2, z) - side(-2, z)), 1); if ((k + Math.floor(travel)) % 4 === 0) { const g = Math.round(46 / z); for (const x of [-2.5, 2.5]) cx.fillRect(Math.round(side(x, z)), y - g, Math.max(1, Math.round(2 / z)), g); cx.fillRect(Math.round(side(-2.5, z)), y - g, Math.round(side(2.5, z) - side(-2.5, z)), Math.max(1, Math.round(1.6 / z))); } } cx.globalAlpha = 1;
      const lean = Math.round(Math.sin(ms / 700) * (calm ? 0 : 5)), x = W / 2 + lean, y = 134; cx.fillStyle = '#dff8ff'; for (let k = 0; k < 13; k++) { cx.fillRect(Math.round(x - k * 1.3), y - 13 + k, 2, 1); cx.fillRect(Math.round(x + k * 1.3) - 1, y - 13 + k, 2, 1); } cx.fillRect(x - 15, y, 31, 1); cx.fillStyle = c; for (const k of [-6, 5]) cx.fillRect(x + k, y + 1, 2, 3 + rnd(4) + Math.round(charge * 9));
      edged(cx, 'ride', W / 2, 18, 3, charge > 0 ? '#fff3c4' : '#eaf6ff'); const k0 = track(), T = trackOf(k0), shut = locked(); cx.fillStyle = 'rgba(8, 8, 28, .82)'; cx.fillRect(10, 38, W - 20, 36);
      for (const [x, d] of [[18, -1], [W - 19, 1]]) { cx.fillStyle = '#cfd8ff'; for (let q = 0; q < 8; q++) cx.fillRect(x + d * (q - 4), 56 - 7 + q, 1, 15 - q * 2); }
      pixelText(cx, T.name, W / 2, 42, 2, shut ? '#6b74ac' : '#ffd46b', 'center'); pixelText(cx, shut ? `finish the ${trackOf(k0 - 1).name} first` : T.tunes ? T.tunes.map(tuneName).join(' > ') : m.playing ? tuneName(m.playing) : 'your own tune', W / 2, 56, 1, shut ? '#6b74ac' : '#cfd8ff', 'center'); pixelText(cx, m.o.tops?.[T.name] ? `best ${m.o.tops[T.name]}` : T.tunes ? `track ${k0 + 1} of ${TRACKS.length}` : 'what the boxes play now', W / 2, 65, 1, '#8f9ad0', 'center'); cx.fillStyle = 'rgba(8, 8, 24, .72)'; cx.fillRect(0, 0, W, 15); const t = m.playing; pixelText(cx, 'cart 2', 6, 5, 1, '#ffd46b'); for (const q of buttons()) { const o = onWord?.k === q.k || (q.k === 'tunes' && list); cx.fillStyle = o ? '#ffd46b' : '#2c3060'; cx.fillRect(q.x, 3, q.w, 9); word(cx, q, o ? '#1a1430' : '#dbe2ff'); } pixelText(cx, t ? tuneName(t) : 'your own tune', W - 6, 5, 1, '#aab4e0', 'right');
      cx.fillStyle = 'rgba(8, 8, 24, .8)'; cx.fillRect(W / 2 - 53, 147, 106, 11); cx.fillStyle = '#ffd46b'; cx.fillRect(W / 2 - 52, 148, Math.round(104 * charge), 9); pixelText(cx, charge > 0 ? 'keep holding' : shut ? 'not open yet' : byPad() ? `hold ${grips.letters ? 'a' : 'cross'} to ride` : 'hold to ride', W / 2, 150, 1, charge > 0.5 ? '#1a1430' : '#fff3c4', 'center');
    }
    screen.addEventListener('wheel', e => { if (!list) return; e.preventDefault(); e.stopPropagation(); line = Math.max(0, Math.min(lines().length - 1, line + Math.sign(e.deltaY))); }, { passive: false });
    screen.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Backspace: 'b', Enter: 'a', h: 'hint', r: 'again', t: 'tunes', g: 'swap' }[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); if (m.o.game && k === 'a' && !list) { if (!e.repeat) hold(true); return; } if (!e.repeat || k === 'left' || k === 'right' || k === 'up' || k === 'down') go(k); });

    // ---------- a GAMEPAD right above or below: it plays ----------
    const MEANS = { cross: 'a', pad: 'a', circle: 'b', square: 'tunes', triangle: 'hint', options: 'again', create: 'swap', left: 'left', right: 'right', l1: 'left', r1: 'right', up: 'up', down: 'down' };
    const busy = () => m.ride || document.hidden || el.classList.contains('building') || ['riding', 'potting', 'visualising'].some(c => document.body.classList.contains(c));
    // from bottle to bottle, but only to those one can do something with
    const walk = by => { idle = 0; keys = true; for (let k = 0; k < N(); k++) { at = (at + by + N()) % N(); if (held != null ? at === held || m.can(held, at) : m.sand[at].length && !done(m.sand[at])) return; } };
    const grips = createHands({ host, stick: true, pads: () => beside(host, inst),
      down(key) {
        const k = MEANS[key]; if (busy() || !k && key !== 'r2') return; if (boot != null) { boot = null; name = null; intro = 0; return; }
        if (m.o.game && !list && (k === 'a' || !k)) { hold(true); return; } if (!k) return; if (!m.o.game && !list && (k === 'left' || k === 'right')) walk(k === 'left' ? -1 : 1); else go(k);
      },
      up(key) { if (heldAt && ['cross', 'pad', 'r2'].includes(key)) hold(false); },
      // a finger on the touchpad runs over the bottles, or down the list of tunes; pressing the pad is the click
      touch(x, y) { if (busy() || boot != null) return; if (list) { const n = lines().length; line = Math.min(n - 1, Math.floor((1 - y) * n)); } else if (!m.o.game) { idle = 0; keys = true; at = Math.min(N() - 1, Math.floor(x * N())); } } });
    inst.unsubs.push(() => grips.stop());

    // ---------- time ----------
    // may this pour begin? Not while its bottle is still being filled or in the air; two may pour into one
    const free = q => glasses[q.a].still && !pourings.slice(0, pourings.indexOf(q)).some(p => p.b === q.a || p.a === q.a || p.a === q.b);
    function finished(q) { if (byPad()) grips.feel(0.8, 0.3, 150); const x = x0(q.b) + IN / 2; corks[q.b] = 0.001; lifts[q.b].v = -70; shake = 0.16; rings.push({ x, y: FLOOR - 40, t: 0, c: SANDS[q.c][3] }); burst(x, TOP + 8, q.c, 34, 85, 30); marks.push({ c: q.c, x, y: TOP + 20, t: 0 }); dog.hop = 0.5; }
    function advance(dt, calm) {
      if (m.level !== level) { level = m.level; intro = calm ? 9 : 0; party = 0; held = null; tip = null; lifts = []; rebuild(); }
      if (shown !== book()) { held = null; rebuild(); }
      intro += dt; idle += dt; shake = Math.max(0, shake - dt); if (tip && (tip.t -= dt) <= 0) tip = null; if (no && (no.t -= dt) <= 0) no = null;
      for (const q of pourings) {
        if (q.state === 'wait') { if (!free(q)) continue; q.state = 'go'; q.t = 0; const x = x0(q.b) + IN / 2, two = pourings.find(p => p !== q && p.b === q.b && p.state !== 'wait' && p.state !== 'back'); q.side = two && x > 100 && x < W - 100 ? -two.side : x > W / 2 ? -1 : 1; q.y = lifts[q.a].y; glasses[q.a].loosen(q.c, q.n * GRAINS); lifts[q.a] = { y: 0, v: 0 }; }
        q.t += dt; const lead = UP + TURN;
        if (q.state === 'go' && q.t >= lead) { q.state = 'flow'; q.t = lead; glasses[q.b].color = q.c; }
        if (q.state === 'flow') { if (q.t > lead + 2) { const { g } = glasses[q.a]; for (let i = 0; i < g.length; i++) if (g[i] & LOOSE) g[i] = 0; glasses[q.b].coming += q.left; q.left = 0; } if (!glasses[q.a].loose) { q.state = 'back'; q.t = 0; } }
        if (q.state === 'back' && q.t > TURN + BACK) { q.home = true; if (q.t - dt <= TURN + BACK) lifts[q.a].v = 26; }
        if (q.state === 'back' && glasses[q.b].still && q.home) { q.over = true; if (q.full) finished(q); }
      }
      pourings = pourings.filter(q => !q.over);
      for (spare = Math.min(0.05, spare + dt); spare > TICK; spare -= TICK) { for (const q of pourings) if (q.state === 'flow') { const n = glasses[q.a].run(-q.side); q.left -= n; glasses[q.b].coming += n; } for (const g of glasses) if (!g.still) g.settle(); }
      // where the sand lands, some of it jumps
      if (!calm) for (const q of pourings) if (glasses[q.b].coming && Math.random() < dt * 90) bits.push({ x: x0(q.b) + IN / 2, y: FLOOR - glasses[q.b].height - 1, vx: (Math.random() - 0.5) * 46, vy: -25 - Math.random() * 40, c: SANDS[q.c][3], t: 0.22, in: q.b });
      // springs: a lifted bottle swings into place, one that comes home lands softly
      for (const [i, l] of lifts.entries()) { const goal = held === i ? -9 : over === i && !m.won && m.sand[i].length && !done(m.sand[i]) && !flowing(i) ? -2 : 0; if (calm) { l.y = goal; continue; } for (let k = 0; k < 3; k++) { l.v += ((goal - l.y) * 900 - l.v * 34) * dt / 3; l.y += l.v * dt / 3; } }
      corks = corks.map(c => (c > 0 && c < 1 ? Math.min(1, c + dt * 5) : c));
      for (const r of rings) r.t += dt * 2.4; rings = rings.filter(r => r.t < 1); for (const k of marks) if ((k.t += dt * 2.2) >= 1) burst(slot(k.c) + 5, 8, k.c, 10, 40); marks = marks.filter(k => k.t < 1);
      for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 230 * dt; b.t -= dt; } bits = bits.filter(b => b.t > 0 && b.y < H);
      // only like onto like is left: the rest pours itself (not right after a pour was taken back)
      if (!hands && held == null && (auto += dt) > 0.12) { auto = 0; const r = intro > 0.5 && m.rest; if (r) pourNow(...r); }
      // stopped, nothing waits for the beat: the boxes change as soon as the bottle is full
      const ready = !pourings.length, due = ready && (m.waiting || m.complete); if (due && !inst.on()) { if ((wait += dt) > (m.complete ? 1.3 : 0.1)) { wait = 0; m.bar(); } } else wait = 0;
      if (m.complete && !party && ready) { party = 0.001; if (!calm) for (let k = 0; k < 130; k++) bits.push({ x: W / 2 + (Math.random() - 0.5) * 80, y: 78, vx: (Math.random() - 0.5) * 260, vy: -50 - Math.random() * 150, c: SANDS[rnd(5)][rnd(4)], t: 2, big: k % 2 }); } else if (!m.complete) party = 0; if (party) party += dt;
      if (m.stuck && ready && told !== m.past.length) { told = m.past.length; host.say('nothing fits any more', 'BACK takes a pour back, as often as you like', 3000); }
      // the dog goes where something is poured, else up and down
      if (!calm) { dog.t -= dt; dog.hop = Math.max(0, dog.hop - dt); const goal = dog.t > 0 ? dog.goal : null; if (goal != null) { const d = goal - dog.x; if (Math.abs(d) > 2) { dog.dir = Math.sign(d); dog.x += dog.dir * Math.min(Math.abs(d), 95 * dt); } } else if (inst.on() && idle < 40) { dog.x += dog.dir * dt * host.tempo.value * 0.13; if (dog.x > W - 14) dog.dir = -1; if (dog.x < 5) dog.dir = 1; } }
      for (let c = 0; c < 5; c++) { const how = m.waiting >> c & 1 && !marks.some(k => k.c === c) ? 'due' : m.given >> c & 1 ? 'hot' : ''; if (gemWas[c] !== how) { gemWas[c] = how; gems[c].className = `gamegem ${how}`; } }
    }
    // ---------- the picture ----------
    const dot = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) px[y * W + x] = c; };
    const GLASS = rgb('#a3b4e4'), LIT = rgb('#fff3c4'), SHINE = rgb('#eef3ff'), CORK = rgb('#d49a5e'), CORK2 = rgb('#a56f3a'), FITS = rgb('#8dffb0');
    function bottle(i, dy, ink, rows, dx = 0) {
      const x = x0(i) + dx, { g } = glasses[i], top = TOP + dy, bottom = FLOOR + dy, cover = (m.veil[i] ?? 0) * LAYER;
      for (let v = 0; v < TALL; v++) for (let u = 0; u < IN; u++) { if (v < 3 && (u < 3 - v || u > IN - 4 + v)) { if (u === 2 - v || u === IN - 3 + v) dot(x + u, bottom - 1 - v, ink); continue; } const c = v < rows ? g[v * IN + u] : 0; dot(x + u, bottom - 1 - v, c ? (v < cover ? HID : SAND[colorOf(c)])[c >> 3 & 3][u] : BARE[u]); }
      for (let y = top - 2; y < bottom - 3; y++) { dot(x - 1, y, ink); dot(x + IN, y, ink); } for (let y = top + 6; y < bottom - 9; y++) if ((y - top) % 23 < 19) { dot(x + 2, y, SHINE); if ((y - top) % 23 < 8) dot(x + 3, y, SHINE); }
      for (let u = 3; u < IN - 3; u++) dot(x + u, bottom, ink); for (const u of [-2, -1, IN, IN + 1]) for (let y = top - 4; y < top - 1; y++) dot(x + u, y, ink);
    }
    // a bottle in the air: its mouth at (mx, my), turned by `turn` towards `side`
    function tilted(i, mx, my, turn, side) {
      const { g } = glasses[i], s = side * Math.sin(turn), c = Math.cos(turn), cover = (m.veil[i] ?? 0) * LAYER, h = IN / 2 + 2, ends = [[-h, -5], [h, -5], [-h, TALL + 2], [h, TALL + 2]].map(([p, q]) => [mx + p * c + q * s, my - p * s + q * c]), xs = ends.map(e => e[0]), ys = ends.map(e => e[1]);
      for (let y = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(H, Math.max(...ys) + 1); y < y1; y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(W, Math.max(...xs) + 1); x < x1; x++) {
        const rx = x + 0.5 - mx, ry = y + 0.5 - my, v = Math.floor(TALL - (rx * s + ry * c)), u = Math.floor(rx * c - ry * s + IN / 2);
        if (v < -1 || v > TALL + 3 || u < -2 || u > IN + 1) continue; if (u < -1 || u > IN) { if (v > TALL) px[y * W + x] = LIT; continue; } if (v === -1 || u === -1 || u === IN) { px[y * W + x] = LIT; continue; } if (v >= TALL) continue;
        const q = g[v * IN + u]; px[y * W + x] = u === 2 && v > 6 && v % 23 < 19 ? SHINE : q ? (v < cover ? HID : SAND[colorOf(q)])[q >> 3 & 3][u] : BARE[u];
      }
    }
    const art = (cx, rows, x, y, ink) => { cx.fillStyle = ink; rows.forEach((r, j) => { for (let k = 0; k < r.length; k++) if (r[k] === '#') cx.fillRect(Math.round(x) + k, Math.round(y) + j, 1, 1); }); };
    const edged = (cx, s, x, y, k, ink, back = '#0b0a1c') => { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 2]]) pixelText(cx, s, x + a, y + b, k, back, 'center'); pixelText(cx, s, x, y, k, ink, 'center'); };
    const word = (cx, b, ink) => { if (b.key) art(cx, signOf(b.key, grips.letters), b.x + 3, 5, ink); pixelText(cx, b.name, b.x + (b.key ? 10 : 4), 5, 1, ink); };
    function words(cx, calm, ms) {
      cx.fillStyle = 'rgba(8, 8, 24, .72)'; cx.fillRect(0, 0, W, 15); pixelText(cx, `level ${m.level}`, 6, 5, 1, '#ffd46b');
      for (const b of buttons()) { const on = onWord?.k === b.k || (b.k === 'tunes' && list), dim = b.k === 'b' && !m.past.length; cx.fillStyle = on ? '#ffd46b' : '#2c3060'; cx.fillRect(b.x, 3, b.w, 9); cx.fillStyle = on ? '#c98f2e' : '#1a1d42'; cx.fillRect(b.x, 11, b.w, 1); word(cx, b, on ? '#1a1430' : dim ? '#6b74ac' : '#dbe2ff'); }
      COLORS.forEach((_, c) => { const x = slot(c), away = marks.some(k => k.c === c) || pourings.some(q => q.full && q.c === c), full = m.full >> c & 1 && !away, off = !full || (m.waiting >> c & 1 && !calm && ms % 240 < 120); cx.fillStyle = SANDS[c][0]; cx.fillRect(x, 3, 11, 9); if (off) { cx.fillStyle = '#12142c'; cx.fillRect(x + 1, 4, 9, 7); } art(cx, MARKS[c], x + 3, 5, off ? SANDS[c][0] : DARK[c]); });
    }
    // the screen starts: a line opens, the name falls together out of sand, the dog runs by, and the sand drops away
    let brief = false; inst.boot = () => { if (!still.matches) { boot = 0; brief = false; } };
    function booting(cx, k) {
      cx.fillStyle = '#04040c'; cx.fillRect(0, 0, W, H); const wide = ease(k / 0.12), open = ease((k - 0.12) / 0.14), tall = Math.max(2, Math.round(H * open)); cx.fillStyle = open < 0.9 ? '#aebcf0' : '#12142c'; if (open < 0.9) cx.globalAlpha = 1 - open * 0.8; cx.fillRect(W / 2 * (1 - wide), (H - tall) / 2, W * wide, tall); cx.globalAlpha = 1; if (open < 0.9) return;
      if (!name) { const c = Object.assign(document.createElement('canvas'), { width: W, height: 40 }).getContext('2d', { willReadFrequently: true }), s = 5, word = brief ? (m.o.game ? 'RIDE' : 'SAND') : 'TINY GAME', x = Math.round((W - textWidth(word, s)) / 2); pixelText(c, word, x, 4, s, '#fff'); const d = c.getImageData(0, 0, W, 40).data; name = []; for (let y = 0; y < 40; y += 2) for (let i = 0; i < W; i += 2) if (d[(y * W + i) * 4 + 3] > 128) { const n = Math.max(0, Math.floor((i - x) / (4 * s))); name.push({ x: i, y: y + 52, c: SANDS[n % 5][rnd(4)], wait: n * 0.035 + (40 - y) * 0.004 + Math.random() * 0.1, out: Math.random() * 0.16 }); } }
      for (const g of name) { const a = k - 0.24 - g.wait; if (a <= 0) continue; const b = k - 1.35 - g.out, q = Math.min(1, a / 0.24), fall = q < 1 ? (q * q - 1) * (g.y + 6) : -Math.abs(Math.sin((a - 0.24) * 15)) * 6 * Math.exp(-(a - 0.24) * 9), drop = b > 0 ? b * b * 900 : 0; if (g.y + fall + drop < H) { cx.fillStyle = g.c; cx.fillRect(g.x, Math.round(g.y + fall + drop), 2, 2); } }
      if (k > 0.75 && k < 1.5) pixelText(cx, 'by platinchen', W / 2, 100, 1, '#aab4e0', 'center'); const x = (k - 0.6) * 340 - 10; if (x > -10 && x < W) { art(cx, DOG[Math.floor(k * 16) & 1], x, 122, '#eef1ff'); if (x > 120 && x < 200) pixelText(cx, '!', x + 12, 118, 1, '#ffd46b'); }
    }
    screen.paint = (cx, w, h, u, ms) => {
      if (boot != null) { if (!boot) { boot = ms; setTimeout(() => cheer(), 620); } const k = (ms - boot) / 1000; if (k < 1.65) { last = ms; booting(cx, k); return; } boot = null; name = null; intro = 0; brief = true; }
      const dt = Math.min(0.1, Math.max(0, (ms - last) / 1000)), calm = still.matches; last = ms; if (!m.o.game) advance(dt, calm);
      const pos = inst.on() ? host.position(host.ac.currentTime) : 0, beat = inst.on() ? Math.max(0, 1 - (((pos % 4) + 4) % 4) / 2.2) : 0, world = worldOf(m.level);
      if (m.o.game && !list) { waiting(cx, dt, pos, beat, calm, ms); return; }
      if (!pic) { pic = cx.createImageData(W, H); px = new Uint32Array(pic.data.buffer); const sheet = () => Object.assign(document.createElement('canvas'), { width: W, height: H }); bg = sheet(); back = sheet().getContext('2d', { willReadFrequently: true }); }      // read back every frame, so it isn't kept on the graphics card
      if (bgWorld !== world) { bgWorld = world; const b = bg.getContext('2d'); b.clearRect(0, 0, W, H); PLACES[world].still(b, W, H, FLOOR); }
      back.drawImage(bg, 0, 0); PLACES[world].move(back, W, H, FLOOR, { pos, ms, beat, calm });
      back.fillStyle = '#a86f3e'; back.fillRect(0, FLOOR, W, 1); back.fillStyle = '#7d4d2a'; back.fillRect(0, FLOOR + 1, W, 3); back.fillStyle = '#55331c'; back.fillRect(0, FLOOR + 4, W, 2); back.fillStyle = '#1d1226'; back.fillRect(0, FLOOR + 6, W, H); back.fillStyle = '#6a4023'; for (let k = 0; k < 9; k++) back.fillRect(k * 37 % W, FLOOR + 2, 14, 1);
      if (list) {
        cx.drawImage(back.canvas, 0, 0); cx.fillStyle = 'rgba(10, 10, 30, .88)'; cx.fillRect(0, 15, W, H); if (!m.o.game) words(cx, calm, ms); else { waiting(cx, dt, pos, beat, calm, ms); cx.fillStyle = 'rgba(10, 10, 30, .9)'; cx.fillRect(0, 15, W, H); }
        lines().slice(first(), first() + 10).forEach((n, k) => { const on = first() + k === line, y = 24 + k * 12; if (on) { cx.fillStyle = '#ffd46b'; cx.fillRect(6, y, W - 12, 10); } const ink = on ? '#1a1430' : '#cfd8ff'; pixelText(cx, n || '♪', 12, y + 3, 1, ink); pixelText(cx, n ? tuneName(n) : 'your own', 34, y + 3, 1, ink); if (on) pixelText(cx, 'play', W - 12, y + 3, 1, ink, 'right'); }); return;
      }
      pic.data.set(back.getImageData(0, 0, W, H).data);
      const rows = i => (intro > 1 ? TALL : Math.max(0, (intro - 0.04 - i * 0.05) * 210)), flying = new Set(pourings.filter(q => q.state !== 'wait' && !q.home).map(q => q.a)), jolt = shake && !calm ? Math.round(Math.sin(shake * 90) * 1.4) : 0, ys = [];
      for (let i = 0; i < N(); i++) if (!flying.has(i)) {
        const b = m.sand[i], capped = corks[i] > 0, sway = no?.i === i && !calm ? Math.round(Math.sin(no.t * 75) * 2) : 0, hop = calm ? 0 : party ? -Math.round(Math.max(0, Math.sin(party * 9 - i * 0.7)) * 7) : capped ? -Math.round(((Math.floor(pos / 4) + i) & 1 ? beat : 0) * 2) : 0, y = ys[i] = Math.round(lifts[i].y) + hop;
        bottle(i, y, held === i || capped ? LIT : held != null && m.can(held, i) ? FITS : GLASS, rows(i), sway + jolt);
        if (capped) { const drop = Math.round((1 - corks[i]) ** 2 * -26); for (let r = 0; r < 7; r++) for (let k = 1; k < IN - 1; k++) dot(x0(i) + k + jolt, TOP - 6 + r + y + drop, r === 0 || (k * 3 + r * 5) % 7 ? CORK : CORK2); }
      }
      // sand on its way, then the bottles in the air in front of it
      for (const q of pourings) if (q.state === 'flow' || (q.state === 'back' && glasses[q.b].coming)) { const low = FLOOR - glasses[q.b].height; for (let y = TOP - 7; y < low; y++) { const wob = Math.round(Math.sin(y / 9 - ms / 40) * 0.8); for (let k = 0; k < 5; k++) if (Math.random() < 0.82) dot(x0(q.b) + 8 + k + wob, y, SAND[q.c][rnd(4)][9]); } }
      for (const q of pourings) if (flying.has(q.a) && q.state !== 'wait') {
        const k = q.state === 'go' ? ease(q.t / UP) : q.state === 'flow' ? 1 : 1 - ease((q.t - TURN * 0.7) / BACK), turn = (q.state === 'go' ? ease((q.t - UP * 0.4) / (TURN + UP * 0.6)) : q.state === 'flow' ? 1 : 1 - ease(q.t / (TURN * 1.6))) * TILT, wob = q.state === 'flow' ? Math.round(Math.sin(ms / 28) * 0.7) : 0;
        const from = [x0(q.a) + IN / 2, TOP + (q.state === 'back' ? 0 : q.y)], to = [x0(q.b) + IN / 2 + q.side * 3, TOP - 8 + wob]; tilted(q.a, from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - Math.sin(k * Math.PI) * 6, turn, q.side);
      }
      cx.putImageData(pic, 0, 0);
      // the mark of each colour on what lies still, and ? on what is covered
      if (intro > 0.7) for (let i = 0; i < N(); i++) if (!flowing(i) && glasses[i].still) {
        const b = m.sand[i], v = m.veil[i] ?? 0, dy = ys[i]; for (let k = 0; k < v; k++) art(cx, ASK, x0(i) + 9, FLOOR + dy - k * LAYER - 14, '#9ba1cc');
        for (let k = v; k < b.length;) { let n = 1; while (k + n < b.length && b[k + n] === b[k]) n++; art(cx, MARKS[b[k]], x0(i) + 9 + jolt, Math.round(FLOOR + dy - (k + n / 2) * LAYER - 3), DARK[b[k]]); k += n; }
      }
      const hop = calm ? 0 : Math.round(Math.abs(Math.sin(ms / 130)) * 3);
      if (held != null) for (let i = 0; i < N(); i++) if (m.can(held, i) && !flying.has(i)) art(cx, DOWN, x0(i) + 9, TOP - 14 + hop, '#8dffb0');
      if (tip) { const [a, b] = tip.h; art(cx, ABOVE, x0(a) + 9, TOP - 12 - hop, '#fff3c4'); art(cx, DOWN, x0(b) + 9, TOP - 14 + hop, '#fff3c4'); }
      if (keys && !m.won) art(cx, ['..#..', '.###.', '#####'], x0(at) + 9, FLOOR + 6, '#fff3c4');
      for (const r of rings) { const q = 6 + r.t * 46; cx.fillStyle = r.c; for (let k = 0; k < 56; k++) if (Math.random() > r.t) cx.fillRect(Math.round(r.x + Math.cos(k / 56 * 6.283) * q), Math.round(r.y + Math.sin(k / 56 * 6.283) * q), 1, 1); }
      for (const b of bits) { cx.fillStyle = b.c; cx.fillRect(Math.round(b.x), Math.round(b.y), b.big ? 2 : 1, b.big ? 2 : 1); }
      // the dog on the shelf; asleep when nothing happens
      const awake = !calm && (dog.t > 0 || dog.hop > 0 || (inst.on() && idle < 40)), dy = FLOOR + 9 - Math.round(Math.sin(Math.min(1, dog.hop * 2) * Math.PI) * 8) - (party && !calm && Math.floor(party * 8) & 1 ? 4 : 0); if (awake) { const f = DOG[Math.floor(ms / (dog.t > 0 ? 60 : 130)) & 1]; art(cx, dog.dir < 0 ? f.map(r => [...r].reverse().join('')) : f, dog.x, dy, '#eef1ff'); if (dog.hop > 0) pixelText(cx, '!', dog.x + 12, dy - 3, 1, '#ffd46b'); } else { art(cx, ASLEEP, dog.x, FLOOR + 9, '#aab4e0'); if (!calm) pixelText(cx, 'z', Math.round(dog.x) + 11 + (ms / 900 | 0) % 2, FLOOR + 7 - (ms / 900 | 0) % 3, 1, '#aab4e0'); }
      words(cx, calm, ms);
      for (const k of marks) { const e = ease(k.t), x = k.x + (slot(k.c) + 5 - k.x) * e, y = k.y + (7 - k.y) * e - Math.sin(e * Math.PI) * 14; cx.fillStyle = SANDS[k.c][3]; cx.fillRect(Math.round(x) - 5, Math.round(y) - 5, 11, 11); art(cx, MARKS[k.c], x - 2, y - 2, DARK[k.c]); for (let q = 1; q < 5; q++) { cx.fillStyle = SANDS[k.c][0]; cx.fillRect(Math.round(x - (slot(k.c) - k.x) * 0.03 * q + (Math.random() - 0.5) * 5), Math.round(y + q * 3), 2, 2); } }
      // the level's number goes by, and at the end the tune's name comes up letter by letter
      if (!calm && intro < 1.15) { const k = intro < 0.25 ? 1 - ease(intro / 0.25) : intro > 0.85 ? -ease((intro - 0.85) / 0.3) : 0; edged(cx, `level ${m.level}`, Math.round(W / 2 + k * 230), 74, 3, '#ffd46b'); edged(cx, tuneName(m.level), Math.round(W / 2 - k * 230), 96, 1, '#eef1ff'); }
      if (party) {
        const name = tuneName(m.level), s = textWidth(name, 3) < W - 24 ? 3 : 2, wide = textWidth(name, s), open = calm ? 1 : ease(party / 0.18), tall = Math.round(42 * open); cx.fillStyle = 'rgba(10, 8, 30, .86)'; cx.fillRect(0, 87 - tall / 2, W, tall); cx.fillStyle = '#ffd46b'; for (const y of [87 - tall / 2 - 1, 87 + tall / 2]) cx.fillRect(0, Math.round(y), W, 1);
        if (open > 0.6) { pixelText(cx, 'new tune', W / 2, 71, 1, '#eef1ff', 'center'); [...name].forEach((ch, k) => { const up = calm ? 0 : Math.round(Math.sin(party * 9 - k * 0.6) * 2.5); if (party > 0.12 + k * 0.03 || calm) pixelText(cx, ch, Math.round(W / 2 - wide / 2) + k * 4 * s, 83 + up, s, SANDS[k % 5][3]); }); }
      }
    };
  },
});
