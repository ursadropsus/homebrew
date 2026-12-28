// The DualSense (the PS5's controller) read and answered straight from the page, over WebHID: what its reports say, and how to ask it for
// resistance in the triggers, a rumble and a colour. The layouts, the calibration, the checksum and the trigger's zones are taken from
// "DualSense Haptic Designer" by Jellybit (src/renderer/src/device), turned from TypeScript into what is needed here. Its licence:
//
//   MIT License. Copyright (c) 2026 Jellybit
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the
//   "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish,
//   distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to
//   the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions
//   of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
//   WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS
//   BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
//   CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

export const SONY = 0x054c, MODELS = [0x0ce6, 0x0df2];                     // the DualSense and the DualSense Edge
export const isDualSense = d => d.vendorId === SONY && MODELS.includes(d.productId);
const axis = v => Math.max(-1, Math.min(1, (v - 128) / 127));

function keys(b0, b1, b2, b) {
  const hat = b0 & 15;                                                      // 0 = up, then clockwise in eighths, 8 = let go
  b.up = hat === 0 || hat === 1 || hat === 7; b.right = hat >= 1 && hat <= 3; b.down = hat >= 3 && hat <= 5; b.left = hat >= 5 && hat <= 7;
  b.square = !!(b0 & 16); b.cross = !!(b0 & 32); b.circle = !!(b0 & 64); b.triangle = !!(b0 & 128);
  b.l1 = !!(b1 & 1); b.r1 = !!(b1 & 2); b.create = !!(b1 & 16); b.options = !!(b1 & 32); b.l3 = !!(b1 & 64); b.r3 = !!(b1 & 128);
  b.pad = !!(b2 & 2);
}
// a report into the state every pad has here (pads.js). accel = what pulls at it, in g. false = not one that says how it's held
// → true, or 'short': sticks and buttons only. air: it's on Bluetooth, where Windows fills short reports up to the length of full ones
export function read(id, d, s, scale, air = false) {
  let o = 0;
  if (id === 0x31 && d.byteLength >= 54) { if ((d.getUint8(0) & 15) > 1) return false; o = 1; }      // Bluetooth, all of it (another kind carries its microphone)
  else if (id === 1 && (air || d.byteLength < 63) && d.byteLength >= 9) {                                       // Bluetooth before it was asked for more
    s.lx = axis(d.getUint8(0)); s.ly = -axis(d.getUint8(1)); s.rx = axis(d.getUint8(2)); s.ry = -axis(d.getUint8(3)); keys(d.getUint8(4), d.getUint8(5), d.getUint8(6), s.b); s.l2 = d.getUint8(7) / 255; s.r2 = d.getUint8(8) / 255; return 'short';
  } else if (id !== 1 || d.byteLength < 63) return false;
  s.lx = axis(d.getUint8(o)); s.ly = -axis(d.getUint8(o + 1)); s.rx = axis(d.getUint8(o + 2)); s.ry = -axis(d.getUint8(o + 3)); s.l2 = d.getUint8(o + 4) / 255; s.r2 = d.getUint8(o + 5) / 255;
  keys(d.getUint8(o + 7), d.getUint8(o + 8), d.getUint8(o + 9), s.b);
  for (let i = 0; i < 3; i++) { const c = scale?.[i], raw = d.getInt16(o + 21 + i * 2, true); s.accel[i] = c ? (raw - c.bias) * c.by : raw / 8192; }
  for (let i = 0; i < 2; i++) {
    const p = o + 32 + i * 4, t = s.touch[i], b1 = d.getUint8(p + 1), b2 = d.getUint8(p + 2), b3 = d.getUint8(p + 3); t.on = !(d.getUint8(p) & 128);
    if (t.on) { t.x = Math.min(1, (b1 | ((b2 & 15) << 8)) / 1919); t.y = 1 - Math.min(1, ((b2 >> 4) | (b3 << 4)) / 1079); }
  }
  return true;
}
// feature report 5: how each sensor is off. Asking for it also makes a pad on Bluetooth send everything
export function calibration(view) {
  let b = new Uint8Array(view.buffer, view.byteOffset, view.byteLength); if (b[0] !== 5 || b.length < 41) b = Uint8Array.from([5, ...b]); if (b.length < 35) return null;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), all = [23, 27, 31].map(o => { const hi = v.getInt16(o, true), lo = v.getInt16(o + 2, true); return { bias: hi - (hi - lo) / 2, by: 2 / (hi - lo) }; });
  return all.every(c => Number.isFinite(c.by) && Math.abs(c.by * 8192) > .5 && Math.abs(c.by * 8192) < 2) ? all : null;
}

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function crc(seed, data, end) { let c = TABLE[(0xffffffff ^ seed) & 255] ^ (0xffffffff >>> 8); for (let i = 0; i < end; i++) c = TABLE[(c ^ data[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

// what a trigger does against the finger, 11 bytes. Its way is ten zones, each with a force from 0 to 8
const OFF = [5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
export function resist(forces) {
  let active = 0, packed = 0; forces.forEach((f, i) => { if (f > 0) { active |= 1 << i; packed = (packed | (((Math.min(8, f) - 1) & 7) << (3 * i))) >>> 0; } });
  return active ? [0x21, active & 255, active >> 8, packed & 255, (packed >>> 8) & 255, (packed >>> 16) & 255, packed >>> 24, 0, 0, 0, 0] : OFF;
}
// the same zones, but it trembles in them: hz times a second (public knowledge about effect 0x26; not tried on a real one yet, 2026-12-29)
export function tremble(forces, hz) { const r = [...resist(forces)]; if (r[0] === 0x21) { r[0] = 0x26; r[9] = hz; } return r; }
export const GRIPS = { free: OFF, spring: resist([0, 1, 2, 3, 4, 5, 6, 7, 8, 8]), notch: resist([0, 0, 0, 8, 0, 0, 0, 0, 0, 0]), steps: resist([0, 5, 0, 5, 0, 5, 0, 5, 0, 5]), bag: resist([0, 1, 1, 2, 2, 3, 3, 4, 5, 6]), drone: tremble([0, 1, 1, 2, 2, 3, 3, 3, 4, 4], 38), wall: resist([0, 3, 5, 7, 8, 8, 8, 8, 8, 8]) };

// only what is named is changed: { rumble: [heavy, light] 0..255, grip: 11 bytes, light: [r, g, b] }
export function common({ rumble, grip, light }) {
  const c = new Uint8Array(47);
  if (rumble) { c[0] |= 3; c[2] = rumble[1]; c[3] = rumble[0]; }
  if (grip) { c[0] |= 12; c.set(grip, 10); c.set(grip, 21); }
  if (light) { c[1] |= 4; c.set(light, 44); }
  return c;
}
export function bluetooth(state, seq) {
  const r = new Uint8Array(78); r[0] = 0x31; r[1] = (seq & 15) << 4; r[2] = 0x10; r.set(common(state), 3);
  new DataView(r.buffer).setUint32(74, crc(0xa2, r, 74), true); return r.subarray(1);
}
