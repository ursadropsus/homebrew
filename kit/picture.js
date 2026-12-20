// What the picture knobs of VIDEO do to one small picture: pixel size, mirror, light, colours, trails.
// makePicture() → draw(src, at, w, h, knobs, dt): src holds RGBA pictures, `at` is where this one starts.
// Returns an ImageData of the same size (reused).
export const LOOKS = ['all colours', '16 colours', 'four greys', 'ink', 'heat', 'night', 'negative', 'red ink', 'outlines'];      // new ones at the END
export const MIRRORS = ['off', 'sideways', 'up down', 'four ways'];

const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
const PALETTE = ['000000', '1d2b53', '7e2553', '008751', 'ab5236', '5f574f', 'c2c3c7', 'fff1e8', 'ff004d', 'ffa300', 'ffec27', '00e436', '29adff', '83769c', 'ff77a8', 'ffccaa'].map(rgb);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5);
// looks made from brightness only: colours along the way from dark to light. steps: hard edges
const ramp = (stops, steps) => { const c = stops.map(rgb), out = new Uint8Array(768); for (let i = 0; i < 256; i++) { let x = i / 255 * (c.length - 1); if (steps) x = Math.round(x); const a = Math.floor(x), b = Math.min(c.length - 1, a + 1); for (let k = 0; k < 3; k++) out[i * 3 + k] = c[a][k] + (c[b][k] - c[a][k]) * (x - a); } return out; };
const RAMPS = { 2: ramp(['07090c', '4c5560', 'a3adb5', 'f4f7f2'], true), 3: ramp(['0a0c12', 'f1ead8'], true), 4: ramp(['000008', '2a0a5e', 'b0135b', 'ff7a1a', 'fff3a8']), 5: ramp(['000600', '0b4a1c', '35d05a', 'e6ffd8']), 7: ramp(['0a0204', '4a0614', 'd4142a', 'ffe6cf']) };
const DITHER = { 1: 46, 2: 60, 3: 90, 7: 30 };
let near = null;                    // 16 colours: the nearest one for each of 4096
function nearest() {
  near = new Uint8Array(4096);
  for (let i = 0; i < 4096; i++) {
    const r = (i >> 8) * 17, g = ((i >> 4) & 15) * 17, b = (i & 15) * 17; let best = 1e9;
    PALETTE.forEach((p, k) => { const d = 0.3 * (p[0] - r) ** 2 + 0.59 * (p[1] - g) ** 2 + 0.11 * (p[2] - b) ** 2; if (d < best) { best = d; near[i] = k; } });
  }
}

export function makePicture() {
  let out = null, sums = null, grey = null, lut = new Uint8Array(256), lit = -1, flips = [], mean = 0, way = 0, clock = 0;
  return (src, at, w, h, { light, pixels, look, mirror, trails }, dt) => {
    if (out?.width !== w || out.height !== h) { out = new ImageData(w, h); out.data.fill(0); for (let i = 3; i < out.data.length; i += 4) out.data[i] = 255; sums = new Float32Array(w * h * 4); grey = new Float32Array(w * h); }
    // light: darker in the left half; in the right half shadows open up first and white stays white
    if (light !== lit) { lit = light; const g = 2 ** ((light - 0.5) * 6); for (let i = 0; i < 256; i++) lut[i] = g <= 1 ? i * g : 255 * (1 - (1 - i / 255) ** g); }
    // average each block
    const p = pixels, W = Math.ceil(w / p), H = Math.ceil(h / p);
    sums.fill(0, 0, W * H * 4);
    for (let y = 0, i = at; y < h; y++) { const row = Math.floor(y / p) * W; for (let x = 0; x < w; x++, i += 4) { const j = (row + Math.floor(x / p)) * 4; sums[j] += lut[src[i]]; sums[j + 1] += lut[src[i + 1]]; sums[j + 2] += lut[src[i + 2]]; sums[j + 3]++; } }
    const tone = RAMPS[look], dither = DITHER[look] ?? 0;
    if (look === 1 && !near) nearest();
    if (look === 8) for (let j = 0, i = 0; i < W * H; i++, j += 4) grey[i] = (0.3 * sums[j] + 0.59 * sums[j + 1] + 0.11 * sums[j + 2]) / sums[j + 3];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const j = (y * W + x) * 4, n = sums[j + 3], d = dither * BAYER[(y & 3) * 4 + (x & 3)];
      let r = sums[j] / n, g = sums[j + 1] / n, b = sums[j + 2] / n;
      if (tone) { const k = Math.max(0, Math.min(255, Math.round(0.3 * r + 0.59 * g + 0.11 * b + d))) * 3; r = tone[k]; g = tone[k + 1]; b = tone[k + 2]; }
      else if (look === 1) { const q = v => Math.max(0, Math.min(15, Math.round((v + d) / 17))), c = PALETTE[near[q(r) << 8 | q(g) << 4 | q(b)]]; r = c[0]; g = c[1]; b = c[2]; }
      else if (look === 8) {                                // only where light and dark meet, in the colour that is there
        const q = y * W + x, v = grey[q], e = Math.abs(v - grey[x ? q - 1 : q]) + Math.abs(v - grey[y ? q - W : q]), k = Math.min(1, Math.max(0, e - 5) / 30) * 255 / Math.max(40, r, g, b);
        r = r * k + 5; g = g * k + 6; b = b * k + 14;
      } else if (look === 6) { r = 255 - r; g = 255 - g; b = 255 - b; }
      sums[j] = r; sums[j + 1] = g; sums[j + 2] = b;
    }
    // Fast strong flashes can trigger seizures: after three in a second the picture may only change slowly
    // (slow enough for 3.5 flashes a second too: 0.35 s here let 5 a second through).
    let m = 0; for (let j = 0; j < W * H * 4; j += 4) m += 0.3 * sums[j] + 0.59 * sums[j + 1] + 0.11 * sums[j + 2];
    m /= W * H * 255; clock += dt;
    if (Math.abs(m - mean) > 0.1) { const dir = Math.sign(m - mean); if (dir !== way) { way = dir; flips.push(clock); } mean = m; }
    flips = flips.filter(t => clock - t < 1);
    const keep = flips.length > 6 ? Math.exp(-dt / 1.2) : 0, fade = trails > 0.005 ? 0.5 ** (dt / (trails * trails * 1.6)) : 0, o = out.data;
    const flipX = mirror & 1, flipY = mirror & 2;
    for (let y = 0, i = 0; y < h; y++) {
      const row = Math.floor((flipY && y >= h / 2 ? h - 1 - y : y) / p) * W;
      for (let x = 0; x < w; x++, i += 4) {
        const j = (row + Math.floor((flipX && x >= w / 2 ? w - 1 - x : x) / p)) * 4;
        for (let k = 0; k < 3; k++) { const was = o[i + k]; let v = Math.max(sums[j + k], Math.floor(was * fade)); if (keep) v = was * keep + v * (1 - keep); o[i + k] = v; }
      }
    }
    return out;
  };
}
