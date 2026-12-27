// A GAMEPAD that stands right above or below TINY GAME (`touches` in ../tinygame.js) plays it: nothing to plug in, nothing to set. RIDE fills the window, so there every GAMEPAD on the rack steers.
// Whatever cables are in the controller go on working meanwhile. This is only the hands: what a press means is said by the console (tinygame.js) and the ride (tinygame.ride.js).
import { grip, listen, pad, rumble } from '../../kit/pads.js';
import { touches } from '../tinygame.js';

const DIRS = { left: ['lx', -1], right: ['lx', 1], up: ['ly', 1], down: ['ly', -1] }, WAIT = 380, AGAIN = 120, SLACK = 0.12, LEVEL = 0.2;
const all = host => [...host.inst.values()].filter(i => i.type === 'gamepad' && i.p.on.value);
export const beside = (host, game) => all(host).filter(g => touches(g, game));
export const everyone = host => all(host);

// was the last thing touched a controller? Then the screens show its signs instead of keys
let last = false; export const byPad = () => last; for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { last = false; }, true);
// the four keys as they are printed: signs on the one with a touchpad, letters on the other
const SIGNS = { cross: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'], circle: ['.###.', '#...#', '#...#', '#...#', '.###.'], square: ['#####', '#...#', '#...#', '#...#', '#####'], triangle: ['..#..', '..#..', '.#.#.', '.#.#.', '#####'],
  a: ['.##..', '#..#.', '####.', '#..#.', '#..#.'], b: ['###..', '#..#.', '###..', '#..#.', '###..'], x: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'], y: ['#...#', '.#.#.', '..#..', '..#..', '..#..'], options: ['.....', '#####', '.....', '#####', '.....'], create: ['###..', '#.###', '#.#.#', '###.#', '..###'] };
const LETTER = { cross: 'a', circle: 'b', square: 'x', triangle: 'y' };
export const signOf = (id, letters) => SIGNS[(letters && LETTER[id]) || id], nameOfKey = (id, letters) => (letters && LETTER[id]) || id;

// pads: who plays now. down / up get a key's DualSense name; `stick` = the left stick counts as arrows, and arrows repeat while they are held. touch(x, y): a finger that moves
export function createHands({ host, pads, stick = false, down = () => {}, up = () => {}, touch = () => {} }) {
  const was = new Map(), fingers = new Map(), timers = new Map(), mine = i => pads().find(g => g.p.which.value - 1 === i), quiet = key => { clearTimeout(timers.get(key)); timers.delete(key); };
  const read = i => {
    const s = pad(i)?.state, had = was.get(i) ?? new Set(), is = new Set(); if (!s) return is; for (const k in s.b) if (s.b[k]) is.add(k); for (const k of ['l2', 'r2']) if (s[k] > (had.has(k) ? 0.25 : 0.45)) is.add(k);
    if (stick) for (const [k, [axis, way]] of Object.entries(DIRS)) if (s[axis] * way > (had.has(k) ? 0.35 : 0.6)) is.add(k); return is;
  };
  const again = (i, k, wait) => timers.set(i + k, setTimeout(() => { if (!mine(i)) return; down(k); again(i, k, AGAIN); }, wait));
  // what is held is followed for every controller, also while it plays something else: a key that is already down when it joins isn't a press
  const hear = i => {
    const had = was.get(i) ?? new Set(), is = read(i), t = pad(i)?.state.touch.find(q => q.on), f = fingers.get(i); was.set(i, is); if (t) fingers.set(i, { x: t.x, y: t.y }); else fingers.delete(i);
    for (const k of had) if (!is.has(k)) { quiet(i + k); up(k); } if (!mine(i)) return;
    for (const k of is) if (!had.has(k)) { last = true; if (stick && DIRS[k]) again(i, k, WAIT); down(k); }
    if (t && (!f || Math.abs(t.x - f.x) > 0.002 || Math.abs(t.y - f.y) > 0.002)) { last = true; touch(t.x, t.y); }
  };
  for (let i = 0; i < 4; i++) was.set(i, read(i)); const deaf = listen(hear);
  return {
    stop() { deaf(); for (const k of [...timers.keys()]) quiet(k); },
    get letters() { return !!(pads().find(g => pad(g.p.which.value - 1)) ?? pads()[0])?.p.shape.value; },      // A B X Y?
    get full() { return pads().some(g => pad(g.p.which.value - 1)?.full); },      // touchpad and tilt come in too
    // which way they steer, -1..1: either stick, or leaning it (a DualSense), which only counts once it's clearly tilted
    get steer() {
      let v = 0; for (const g of pads()) { const q = pad(g.p.which.value - 1), s = q?.state; if (!s) continue; for (const x of [s.lx, s.rx]) if (Math.abs(x) > SLACK) v += Math.sign(x) * ((Math.abs(x) - SLACK) / (1 - SLACK)) ** 1.4; if (s.b.left) v--; if (s.b.right) v++; const l = q.full && g.dev ? g.dev.lean[0] : 0; if (Math.abs(l) > LEVEL) v += Math.sign(l) * Math.min(1, (Math.abs(l) - LEVEL) / 0.4); }
      return Math.max(-1, Math.min(1, v));
    },
    // RUMBLE on the module says how much; anything longer than a tick goes before the drums' own
    feel(heavy, light, ms) { for (const g of pads()) { const f = g.p.feel.value; if (f >= 0.02) rumble(g.p.which.value - 1, heavy * f * 1.6, light * f * 1.6, ms, ms > 60); } },
    // triggers that push back while they are pedals, unless the player has set them otherwise
    pedals(on) { for (const g of pads()) if (g.dev) { g.dev.pedals = on; if (!on) grip(g.p.which.value - 1, g.p.grip.option); } },
  };
}
