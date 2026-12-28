// What a MIDI keyboard's parts are doing, for the MIDI KEYBOARD module and whoever else wants to know. A message (channel and number) belongs to a part:
// the player says so once (`learn`: the next thing that moves is it), and until then it's what most keyboards send (`guess`). Kept per browser.
// Knobs that turn without an end send steps instead of places: they give themselves away by sending the same step twice, which a place never does.
export const PADS = 12, KNOBS = 9, BUTTONS = ['stop', 'play', 'rec', 'loop', 'back', 'on', 'click', 'tap'];
// the parts in the order LEARN goes through them; what isn't here (keys, pedal, wheels) is the same on every keyboard
export const PARTS = [...Array.from({ length: KNOBS }, (_, i) => `k${i + 1}`), ...Array.from({ length: KNOBS }, (_, i) => `f${i + 1}`), ...Array.from({ length: PADS }, (_, i) => `p${i + 1}`), ...BUTTONS, 'dial', 'push'];
const KEY = 'homebrew.midi.parts', FLIP = 'homebrew.midi.pedal', clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v)), num = (list, id, cc) => { const i = list.indexOf(cc); return i < 0 ? null : id + (i + 1); };
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
// [message] = part, { way: message } = how it counts: 1 = steps round 64, 2 = steps round 0, 3 = steps with a sign bit (Mackie)
let map = read(), ways = {}, learning = null, last = {}, twice = {};
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(map)); } catch {} };
export const state = { v: { bend: 0 }, on: {}, held: new Map(), pedal: false, name: '' }, bus = new EventTarget();
for (const p of PARTS) state.v[p] = 0;
// a pedal wired the other way round says 127 while nobody stands on it: REVERSE, kept per browser like the parts, because it belongs to the pedal and not to a rack
let flip = false, foot = null; try { flip = localStorage.getItem(FLIP) === 'reverse'; } catch {}
const treads = () => { const v = flip ? 127 - foot : foot; state.pedal = v >= 64; state.v.pedal = v / 127; return { part: 'pedal', kind: 'hit', v: v / 127 }; };
export const reversed = () => flip;
// gives what the pedal says now, or null as long as it hasn't said anything
export function reverse(on) { flip = on; try { localStorage.setItem(FLIP, on ? 'reverse' : ''); } catch {} const m = foot == null ? null : treads(); bus.dispatchEvent(new Event('reverse')); return m; }

// messages: 'c74' = controller 74, 'n36' = a pad's or button's note, 'e' = pitch wheel, 'a' = pressing on after; the channel in front; d = from the port for studio programs (Mackie)
function guess(d, ch, k, n) {
  if (d) {
    if (k === 'e') return ch < 9 ? `f${ch + 1}` : null; if (k === 'c') return n >= 16 && n < 24 ? `k${n - 15}` : n === 60 ? 'dial' : null;
    return k === 'n' ? { 93: 'stop', 94: 'play', 95: 'rec', 86: 'loop', 91: 'back', 92: 'on', 89: 'click' }[n] ?? null : null;
  }
  if (k === 'n') return ch === 9 && n >= 36 && n < 36 + PADS ? `p${n - 35}` : null; if (k !== 'c') return null;
  return num([74, 71, 76, 77, 93, 18, 19, 16, 17], 'k', n) ?? num([73, 75, 79, 72, 80, 81, 82, 83, 85], 'f', n) ?? (n >= 96 && n < 105 ? `k${n - 95}` : n >= 105 && n < 114 ? `f${n - 104}` : null);
}
export const studioPort = name => /\b(DAW|MCU|HUI|MACKIE|DIN|ALV)\b/i.test(name ?? '');
export const learn = part => { learning = part; bus.dispatchEvent(new Event('learn')); }, learns = () => learning;
export const taught = part => Object.values(map).some(m => m.part === part), forgetAll = () => { map = {}; keep(); };

// a message → { part, kind: 'key' (n, v; v 0 = let go) | 'hit' (a pad, a button) | 'turn' (v, by), v } or null. With `learnt`: it was only shown to us, nothing should sound
export function hear(data, port = '') {
  const what = data[0] >> 4, ch = data[0] & 15, n = data[1], v = data[2] ?? 0, d = studioPort(port), k = { 8: 'n', 9: 'n', 11: 'c', 14: 'e', 13: 'a', 10: 'q' }[what]; if (!k) return null;
  const on = what === 9 && v > 0, id = `${d ? 'd' : ''}${ch}.${k === 'c' || k === 'n' || k === 'q' ? (k === 'q' ? 'n' : k) + n : k}`;
  if (learning && (on || k === 'c' || (k === 'e' && d)) && !(k === 'c' && n === 64)) {
    // one movement of a knob is many messages: only something else than the part before may be the next one
    if (last.taught === id) return { learnt: true }; for (const q of Object.keys(map)) if (map[q].part === learning) delete map[q];
    map[id] = { part: learning }; last.taught = id; keep(); const was = learning, i = PARTS.indexOf(was); learning = PARTS[i + 1] ?? null; bus.dispatchEvent(new CustomEvent('learn', { detail: was })); return { learnt: true };
  }
  if (!learning) last.taught = null; else return { learnt: true };
  const part = map[id]?.part ?? guess(d, ch, k, n);
  if (part) {
    if (k === 'n') { state.on[part] = on; if (/^[kf]/.test(part)) return null; state.v[part] = on ? v / 127 : 0; return { part, kind: 'hit', v: state.v[part] }; }
    if (k === 'q') { state.v[part] = v / 127; return { part, kind: 'press', v: v / 127 }; }
    if (/^p\d/.test(part) || BUTTONS.includes(part) || part === 'push') { state.on[part] = v > 0; state.v[part] = v / 127; return { part, kind: 'hit', v: v / 127 }; }
    if (k === 'e') { state.v[part] = clamp((n + v * 128) / 16383); return { part, kind: 'turn', v: state.v[part] }; }
    // places or steps?
    if (d) ways[id] = 3; else if (!ways[id] && last[id] === v && v !== 0 && v !== 127) { twice[id] = (twice[id] ?? 0) + 1; if (Math.abs(v - 64) <= 3) ways[id] = 1; else if (v <= 3 || v >= 125) ways[id] = 2; } last[id] = v;
    const w = ways[id], by = !w ? null : w === 1 ? v - 64 : w === 2 ? (v > 64 ? v - 128 : v) : v > 64 ? 64 - v : v;
    state.v[part] = by == null ? v / 127 : part === 'dial' ? (((state.v[part] + by / 48) % 1) + 1) % 1 : clamp(state.v[part] + by / 72); return { part, kind: 'turn', v: state.v[part], by };
  }
  if (d) return { part: null };                                              // a studio port's other messages are no music
  if (k === 'n') { if (on) state.held.set(n, v / 127); else state.held.delete(n); if (on) state.v.vel = v / 127; return { part: 'keys', kind: 'key', n, ch, v: on ? v / 127 : 0 }; }
  if (k === 'e') { const x = ((n + v * 128) - 8192) / 8192; state.v.bend = Math.abs(x) < .01 ? 0 : clamp(x, -1); return { part: 'bend', kind: 'turn', v: state.v.bend }; }
  if (k === 'a') { state.v.after = n / 127; return { part: 'after', kind: 'turn', v: n / 127 }; }
  if (k === 'c' && n === 1) { state.v.mod = v / 127; return { part: 'mod', kind: 'turn', v: v / 127 }; }
  if (k === 'c' && n === 64) { foot = v; return treads(); }
  return null;
}
export const quiet = () => { state.held.clear(); state.on = {}; state.pedal = false; };

// the key's pitch: tuned with the rack where KEY lies between two notes, and as far up or down as OCTAVE is turned from where it starts
export function pitchOf(n, home, oct) {
  const key = 69 + 12 * Math.log2(home / 440), off = key - Math.round(key);
  return 440 * 2 ** ((n + off - 69) / 12 + (oct.value - (oct.default ?? oct.value)));
}
