// Paint on a module. A stroke is a short text (what is saved): colour, brush, dice, and where the hand went. From that the same dabs come
// out every time: broad ones first, finer ones a little behind the hand, wherever the picture underneath has something to say.
// Every dab is a bristly mark with a thickness. Coat = the paint on one module: its colours (a canvas over the picture) and how thick it lies
// (for the light: relief() mixes it into the module's own relief). Drawn by one hidden WebGL canvas for all.

// ---------- colours: 0 = the rag. Only ever grows at the END: strokes keep the number ----------
// own: the module's own colours, richer · ramp: from dark to light, laid by how light the picture is there, so letters and shapes stay
const pure = (r, g, b) => [[r * .22 + .03, g * .22 + .02, b * .24 + .07], [r * .62, g * .6, b * .66], [r, g, b], [r * .55 + .45, g * .55 + .44, b * .55 + .40]];
export const PAINTS = [
  { name: 'rag', tip: 'wipes paint off · the right mouse button does it too · double-click with it wipes a whole module' },
  { name: 'its own colours', tip: "each module's own colours, richer and broken into strokes", own: true, show: ['#e2573c', '#46a6dc', '#f2c34b', '#5a8f6a'] },
  { name: 'dusk', tip: 'night blue, violet and rose', ramp: [[.05, .05, .17], [.14, .13, .42], [.22, .30, .66], [.52, .40, .70], [.90, .58, .54], [1, .88, .64]], pure: .64, show: ['#242a78', '#8566b2', '#e6948a', '#ffe0a3'] },
  { name: 'sun', tip: 'ochre and gold, with cool shadows', ramp: [[.12, .09, .22], [.28, .20, .44], [.30, .46, .46], [.76, .46, .24], [.93, .70, .34], [1, .93, .76]], pure: .64, show: ['#4d7575', '#c2753d', '#edb357', '#fff0c8'] },
  { name: 'white', ramp: [[.22, .20, .27], [.55, .54, .58], [.86, .84, .80], [1, .98, .92]], pure: .86 },
  { name: 'yellow', ramp: pure(.98, .76, .22), pure: .86 },
  { name: 'red', ramp: pure(.86, .22, .13), pure: .86 },
  { name: 'rose', ramp: pure(.92, .45, .56), pure: .86 },
  { name: 'violet', ramp: pure(.50, .34, .74), pure: .86 },
  { name: 'blue', ramp: pure(.14, .32, .76), pure: .86 },
  { name: 'green', ramp: pure(.16, .50, .36), pure: .86 },
  { name: 'black', ramp: [[.02, .02, .05], [.07, .06, .10], [.13, .12, .16], [.30, .28, .32]], pure: .9 },
];
export const SIZES = [11, 22, 40, 4];      // the brushes: half as wide as they paint, px. Grows at the END: strokes keep the number
export const ROW = [3, 0, 1, 2], NAMES = ['small', 'middle', 'large', 'fine'];      // from fine to large

// ---------- a stroke as text ----------
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', NUM = Object.fromEntries([...ABC].map((c, i) => [c, i]));
export const STEP = 6, FAR = 64, LONG = 400;      // px between two places · how far outside a module a stroke may go · places in one stroke
export const FULL = 16000;                         // letters a module can hold
const ALL = 3;
// a stroke's size as it is saved. all = it also paints what lies on the body and the knobs (strokes from before 2026-12-26, evening, don't): 0..2, with all 3..5; brushes that came later: two numbers each from 6 on
export const sizeCode = (size, all = false) => (size < ALL ? size + (all ? ALL : 0) : 6 + (size - ALL) * 2 + (all ? 1 : 0));
const sizeOf = c => (c < 6 ? { size: c % ALL, all: c >= ALL } : { size: Math.min(SIZES.length - 1, ALL + ((c - 6) >> 1)), all: !!(c & 1) });
export const isStroke = s => typeof s === 'string' && s.length <= 8 + LONG * 2 + 128 && /^[\w-]{7}([\w-]{2})*(\.([\w-]{2})*)?$/.test(s);
export const isPaint = v => Array.isArray(v) && v.length <= 2400 && v.every(isStroke) && v.join('').length <= FULL * 1.2;
// after a dot: which moving parts it reached, and how far each was turned then (0..63), or the paint would sit elsewhere on them
export const letter = n => ABC[Math.max(0, Math.min(63, Math.round(n)))];
const two = v => { v = Math.max(0, Math.min(4095, Math.round((v + FAR) * 2))); return ABC[v >> 6] + ABC[v & 63]; };
const from2 = (s, i) => (NUM[s[i]] * 64 + NUM[s[i + 1]]) / 2 - FAR;
// a stroke as it is drawn: move(x, y) says which places are new
export class Hand {
  constructor(paint, size, x, y, dice = Math.floor(Math.random() * 64)) { this.text = ABC[paint] + ABC[size] + ABC[dice] + two(x) + two(y); this.x = from2(this.text, 3); this.y = from2(this.text, 5); this.places = [[this.x, this.y]]; }
  move(x, y) {
    const out = [];
    for (;;) {
      const d = Math.hypot(x - this.x, y - this.y); if (d < STEP || this.places.length >= LONG) return out;
      const dx = Math.round((x - this.x) / d * STEP * 2), dy = Math.round((y - this.y) / d * STEP * 2); this.text += ABC[dx + 32] + ABC[dy + 32];
      this.x += dx / 2; this.y += dy / 2; const p = [this.x, this.y]; this.places.push(p); out.push(p);
    }
  }
  get full() { return this.places.length >= LONG; }
}
export function read(s) {
  const [line, turned = ''] = s.split('.'), parts = new Map(); for (let i = 0; i + 1 < turned.length; i += 2) parts.set(NUM[turned[i]], NUM[turned[i + 1]] / 63); s = line;
  let x = from2(s, 3), y = from2(s, 5); const places = [[x, y]];
  for (let i = 7; i + 1 < s.length; i += 2) { x += (NUM[s[i]] - 32) / 2; y += (NUM[s[i + 1]] - 32) / 2; places.push([x, y]); }
  return { paint: Math.min(NUM[s[0]], PAINTS.length - 1), ...sizeOf(NUM[s[1]]), dice: NUM[s[2]], places, parts };
}

// ---------- the brushes: 48 marks, each with its bristles (red = where there's paint, green = how thick, blue = lighter and darker hairs) ----------
const roll = seed => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const MARKS = 48, COLS = 8;
const NU = 96, NV = 40, THICK = 1.9;
export function marks() {
  const r = roll(3), gauss = () => (r() + r() + r() + r() - 2) * 1.73, W = NU * COLS, H = NV * MARKS / COLS, out = new Uint8Array(W * H * 4);
  const line = (n, m, f = r) => { const q = Array.from({ length: n }, f); return Array.from({ length: m }, (_, i) => { const x = i / (m - 1) * (n - 1), k = Math.min(n - 2, Math.floor(x)); return q[k] + (q[k + 1] - q[k]) * (x - k); }); };
  for (let n = 0; n < MARKS; n++) {
    const a1 = line(18, NV), a2 = line(34, NV), wob = line(7, NU, () => gauss() * .07), s = line(13, NV), e = line(15, NV), dries = .2 + .75 * r();
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const u = i / (NU - 1) * 2 - 1, v = j / (NV - 1) * 2 - 1, b = .55 * a1[j] + .45 * a2[j], e0 = -.93 + .16 * s[j], e1 = .98 - .42 * e[j] ** 1.3, side = Math.abs(v + wob[i]);
      let a = smooth(e0 - .05, e0 + .05, u) * (1 - smooth(e1 - .09, e1 + .05, u)) * (1 - smooth(.8, .98, side)); a *= 1 - smooth(.05, 1.05, u) * dries * smooth(.42, .62, 1 - b);
      const h = ((.3 + .7 * b) * (1 + .55 * smooth(.5, .85, side)) * (1 - .35 * smooth(-.6, 1, u)) + .55 * Math.exp(-(((u - e1 + .12) / .09) ** 2)) * b) * a;      // ridges, a lip at the sides, a lump where it's lifted off
      const at = ((Math.floor(n / COLS) * NV + j) * W + (n % COLS) * NU + i) * 4; out[at] = a * 255; out[at + 1] = clamp(h / THICK) * 255; out[at + 2] = b * 255; out[at + 3] = 255;
    }
  }
  return { W, H, out };
}

// ---------- the hidden canvas that draws dabs ----------
export const EACH = 12, ROOM = 1000;      // ROOM: dabs before they have to be drawn
const MOST = 6000;      // numbers per dab: x, y, angle, half length · half width, bend, which mark, thickness · r, g, b, how much (on something round instead: how much wider it is drawn, Strokes)
const V = `#version 300 es
in vec2 c; in vec4 a, b, d; uniform vec4 part; uniform vec2 whole; uniform float k; out vec2 q; out vec2 at; flat out vec4 A, B, D;
void main() { float over = 1. + abs(b.y) * a.w / b.x * .7; q = vec2(c.x, c.y * over); vec2 p = vec2(q.x * a.w, q.y * b.x); float s = sin(a.z), o = cos(a.z);
  p = a.xy + vec2(p.x * o - p.y * s, p.x * s + p.y * o); at = p / whole; A = a; B = b; D = d; vec2 e = (p - part.xy) / part.zw * 2. - 1.; gl_Position = vec4(e.x, -e.y, 0., 1.); }`;
const F = `#version 300 es
precision highp float; in vec2 q, at; flat in vec4 A, B, D; uniform sampler2D marks, mask; uniform float thick; out vec4 o;
vec4 mark(vec2 p) { p.y -= B.y * A.w / B.x * (p.x * p.x - .33); vec2 u = (p + 1.) * .5; if (min(u.x, u.y) < 0. || max(u.x, u.y) > 1.) return vec4(0.);
  u = clamp(u, .012, .988); return texture(marks, (vec2(mod(B.z, ${COLS}.), floor(B.z / ${COLS}.)) + u) / vec2(${COLS}., ${MARKS / COLS}.)); }
void main() { vec4 m = mark(q); float al = m.r * D.a * texture(mask, at).r; if (al < .004) discard;
  if (thick > .5) { o = vec4(vec3(m.g * B.w * al), al); return; }
  vec2 l = vec2(-.62, -.78) * 1.1; float s = sin(A.z), c = cos(A.z); l = vec2(l.x * c + l.y * s, l.y * c - l.x * s) / vec2(A.w, B.x);      // towards the light, a px away: the side of a ridge that faces it is lighter
  float shade = clamp(1. + (m.g - mark(q + l).g) * .95 * B.w, .66, 1.36); o = vec4(clamp(D.rgb * (1. + .22 * (m.b - .5)) * shade, 0., 1.) * al, al); }`;
let press = null;
function getPress() {
  if (press && !press.gl.isContextLost()) return press;
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
  if (!gl) return null;
  canvas.width = canvas.height = 64;
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('no paint:', gl.getShaderInfoLog(s)); return null; } }
  ['c', 'a', 'b', 'd'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const list = new Float32Array(MOST * EACH); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, list.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 1; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, EACH * 4, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
  const m = marks(); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, m.W, m.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, m.out);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 2); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const u = n => gl.getUniformLocation(p, n), at = { part: u('part'), whole: u('whole'), thick: u('thick') }; gl.uniform1i(u('marks'), 0); gl.uniform1i(u('mask'), 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return (press = { gl, canvas, list, at, masks: new WeakMap(),
    mask(g) {      // where a module takes paint, on unit 1
      gl.activeTexture(gl.TEXTURE1); let t = this.masks.get(g);
      if (!t) { this.masks.set(g, t = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, g.W, g.H, 0, gl.RED, gl.UNSIGNED_BYTE, g.mask); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
      gl.bindTexture(gl.TEXTURE_2D, t);
    },
    // n dabs of the list into two canvases, the part [x, y, w, h] of a front (its px)
    lay(n, g, [x, y, w, h], color, high, wipe, from = list) {
      const k = g.k, W = Math.ceil(w * k), H = Math.ceil(h * k); if (canvas.width < W || canvas.height < H) { canvas.width = Math.max(canvas.width, W); canvas.height = Math.max(canvas.height, H); }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, from, 0, n * EACH); this.mask(g); gl.uniform2f(at.whole, g.w, g.h); gl.uniform4f(at.part, x, y, w, h); gl.clearColor(0, 0, 0, 0);
      for (const [cx, scale, thick] of [[color, k, 0], [high, 1, 1]]) {
        const pw = Math.round(w * scale), ph = Math.round(h * scale); gl.viewport(0, canvas.height - ph, pw, ph); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(at.thick, thick); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
        cx.globalCompositeOperation = wipe ? 'destination-out' : 'source-over'; cx.drawImage(canvas, 0, 0, pw, ph, x * scale, y * scale, pw, ph);
      }
    } });
}
export const canPaint = () => !!getPress();

// ---------- a front as a painter sees it: its colours at three sizes, where there are edges and which way they run, where paint sticks ----------
// bare = places that stay clean: [x, y, w, h, how round their corners are]
export function ground(img, w, h, bare = []) {
  const W = img.naturalWidth ?? img.width, H = img.naturalHeight ?? img.height, k = W / w, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const all = x.getImageData(0, 0, W, H).data, mask = new Uint8Array(W * H); for (let i = 0; i < mask.length; i++) mask[i] = smooth(195, 250, all[i * 4 + 3]) * 255;
  for (const [bx, by, bw, bh, br = 0] of bare) for (let j = Math.max(0, Math.round(by * k)); j < Math.min(H, (by + bh) * k); j++) {
    const y = (j + .5) / k - by, d = Math.max(0, br - Math.min(y, bh - y)), cut = br - Math.sqrt(Math.max(0, br * br - d * d)), a = Math.max(0, Math.round((bx + cut) * k)), b = Math.min(W, Math.round((bx + bw - cut) * k)); if (b > a) mask.fill(0, j * W + a, j * W + b);      // a round window is a circle, not its square
  }
  // averages over blocks of px, only of what is solid
  const block = s => { const f = Math.max(1, Math.round(s * k)), q = Math.ceil(W / f), r = Math.ceil(H / f), o = new Float32Array(q * r * 3); let i = 0;
    for (let b = 0; b < r; b++) for (let a = 0; a < q; a++, i += 3) { let n = .01, R = 0, G = 0, B = 0; for (let y = b * f; y < Math.min(H, b * f + f); y++) for (let z = a * f; z < Math.min(W, a * f + f); z++) { const e = (y * W + z) * 4, v = all[e + 3]; R += all[e] * v; G += all[e + 1] * v; B += all[e + 2] * v; n += v; } o[i] = R / n / 255; o[i + 1] = G / n / 255; o[i + 2] = B / n / 255; }
    return { q, r, s: f / k, o }; };
  const levels = [block(1), block(4), block(8)], fine = levels[0], lum = new Float32Array(fine.q * fine.r); for (let i = 0; i < lum.length; i++) lum[i] = (fine.o[i * 3] + fine.o[i * 3 + 1] + fine.o[i * 3 + 2]) / 3;
  const { q, r } = fine, eq = Math.ceil(q / 4), er = Math.ceil(r / 4), need = new Float32Array(eq * er), way = new Float32Array(eq * er), xx = new Float32Array(eq * er), yy = xx.slice(), xy = xx.slice();
  for (let j = 0; j < r - 1; j++) for (let i = 0; i < q - 1; i++) { const at = j * q + i, gx = lum[at + 1] - lum[at], gy = lum[at + q] - lum[at], e = (j >> 2) * eq + (i >> 2); need[e] += (Math.abs(gx) + Math.abs(gy)) * .5 / 16 * 18; xx[e] += gx * gx; yy[e] += gy * gy; xy[e] += gx * gy; }
  for (let j = 0; j < er; j++) for (let i = 0; i < eq; i++) { let a = 0, b = 0, d = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const e = clamp(j + v, 0, er - 1) * eq + clamp(i + u, 0, eq - 1); a += xx[e]; b += yy[e]; d += xy[e]; } const e = j * eq + i; way[e] = .5 * Math.atan2(2 * d, a - b) + Math.PI / 2; need[e] = clamp((need[e] - .22) * 1.15); }
  const seen = []; for (let i = 0; i < lum.length; i += 7) if (mask[Math.min(H - 1, Math.floor(Math.floor(i / q) * k)) * W + Math.min(W - 1, Math.floor((i % q) * k))] > 128) seen.push(Math.sqrt(lum[i])); seen.sort((a, b) => a - b);
  const lo = seen[Math.floor(seen.length * .02)] ?? 0, hi = seen[Math.floor(seen.length * .99)] ?? 1;
  return { w, h, W, H, k, mask, levels, need, way, eq, er, lo, span: Math.max(.25, hi - lo) };
}
// something of one colour, a knob: no picture of it needed
export function plain(w, h, color, k = 2) {
  const c = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255), W = Math.round(w * k), H = Math.round(h * k), level = { q: 1, r: 1, s: 1e6, o: new Float32Array(c) }, m = Math.sqrt((c[0] + c[1] + c[2]) / 3);
  return { w, h, W, H, k, mask: new Uint8Array(W * H).fill(255), levels: [level, level, level], need: new Float32Array(1), way: new Float32Array(1), eq: 1, er: 1, lo: Math.max(0, m - .5), span: 1 };
}
const noise = (x, y, s) => { const h = (i, j) => { let n = Math.imul(i + 71 * s, 374761393) + Math.imul(j + 13 * s, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296 * 2 - 1; }, i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
const C = [0, 0, 0];
function mixed(g, paint, level, x, y) {      // the colour a dab gets there → C
  const L = g.levels[level], i = (clamp(Math.floor(y / L.s), 0, L.r - 1) * L.q + clamp(Math.floor(x / L.s), 0, L.q - 1)) * 3, r = L.o[i], G = L.o[i + 1], b = L.o[i + 2], m = (r + G + b) / 3, w1 = noise(x / 52, y / 52, 1) * 1.5, w2 = noise(x / 80, y / 80, 2) * 1.5;
  if (paint.own) {
    const d = 1 - smooth(0, .4, m), l = smooth(.5, .9, m); C[0] = m + (r - m) * 1.5 + .02 * d + .04 * l + .07 * w2; C[1] = m + (G - m) * 1.5 - .01 * d + .02 * l + .02 * w1; C[2] = m + (b - m) * 1.5 + .1 * d - .05 * l - .06 * w2; return;
  }
  const P = paint.ramp, v = clamp((Math.sqrt(m) - g.lo) / g.span * .88 + .04 + .11 * w1) * (P.length - 1), n = Math.min(P.length - 2, Math.floor(v)), f = v - n, k = paint.pure, own = [m + (r - m) * 1.25, m + (G - m) * 1.25, m + (b - m) * 1.25];
  for (let j = 0; j < 3; j++) C[j] = (P[n][j] * (1 - f) + P[n + 1][j] * f) * k + own[j] * (1 - k) + (j === 0 ? .06 : j === 2 ? -.06 : 0) * w2;
}

// the colour a paint has at a place, for a mark that isn't a brush's (a stamp)
export function tint(g, paint, x, y) { mixed(g, PAINTS[paint], 2, x, y); return C.map(v => Math.max(0, v)); }

// ---------- the paint on one module ----------
// broad dabs at the hand, finer ones a few places behind it: half width, half length, how close, behind (places), thickness, level
const LAYERS = [[8.5, 25, .74, 0, 1.15, 2], [5, 17, .8, 5, 1, 1], [2.7, 9.5, .85, 8, .85, 0], [1.35, 4.8, .95, 10, .5, 0]], LAST = 10;
const REACH = 40;      // no dab reaches further from its middle
// Strokes = from the places of a hand to dabs in `list`; whoever extends it draws them (flush). Coat: on canvases, flat. The pottery wheel: round a pot (bodies/wheel.view.js), where
// g.wrap = the front goes round and x may be anything, g.wide(y) = how much wider things have to be drawn there, since a neck is thinner than a belly
export class Strokes {
  constructor(g) { this.g = g; this.n = 0; this.wipes = false; this.box = null; this.open = null; }
  get ready() { return true; }
  // ---- a stroke, place by place
  start(paint, size, dice, x, y, far = false) { this.open = { far, paint: PAINTS[paint], wipe: paint === 0, R: SIZES[size], r: roll(dice * 97 + paint * 7 + size + Math.round(x * 3 + y * 5)), places: [[x, y]], way: null, ways: [], at: 0 }; }
  go(x, y) { const o = this.open, [px, py] = o.places.at(-1), w = Math.atan2(y - py, (x - px) / (this.g.wide?.(y) ?? 1)); if (o.way == null) o.way = w; else { const d = Math.atan2(Math.sin(w - o.way), Math.cos(w - o.way)); o.way += d * .4; } o.places.push([x, y]); o.ways.push(o.way); this.dabs(o.at++); }
  end() { const o = this.open; if (!o) return; if (!o.ways.length) { const w = o.r() * 6.28; for (let i = 0; i < 3; i++) o.places.push([...o.places[0]]), o.ways.push(w); } while (o.at < o.ways.length + LAST) this.dabs(o.at++); this.open = null; this.flush(); this.list = null; }
  dabs(i) {
    const o = this.open, { g } = this, r = o.r; if (!this.ready) return; const list = this.list ??= new Float32Array(ROOM * EACH);      // its own: one movement paints several things at once
    if (o.wipe !== this.wipes) { this.flush(); this.wipes = o.wipe; }
    if (o.far) { const [x, y] = o.places[Math.max(0, i - LAST)], [X, Y] = o.places[Math.min(i, o.places.length - 1)], m = o.R + REACH + 60; if (Math.max(x, X) < -m || Math.max(y, Y) < -m || Math.min(x, X) > g.w + m || Math.min(y, Y) > g.h + m) return; }      // a small part far from the hand
    const fine = o.R < 8, small = Math.min(1, o.R / 17), dry = 1 - .55 * smooth(90, 260, i);      // a brush runs out of paint after a while
    for (const [n, [w0, l0, close, behind, thick, level]] of LAYERS.entries()) {
      const at = i - behind; if (at < 0 || at >= o.ways.length || ((o.wipe || fine) && n > 0)) continue;
      const [x, y] = o.places[at], way = o.ways[at], w = w0 * (n < 2 ? small : 1) * (n ? 1 : o.R > 30 ? 1.2 : 1), l = l0 * (n < 2 ? small : 1) * (fine ? 3.2 : 1), many = 2 * o.R * STEP / (w * close) ** 2 * (n ? 1 : dry); let c = Math.floor(many) + (r() < many % 1 ? 1 : 0);
      const s = Math.sin(way), k = Math.cos(way), room = fine ? .9 : Math.max(1, o.R - w * .6), wide = g.wide?.(y) ?? 1;
      while (c--) {
        const a = (r() - .5) * STEP * 2, b = (r() * 2 - 1) * room, X = x + (k * a - s * b) * wide, Y = y + s * a + k * b, p1 = r(), p2 = r(), p3 = r(), p4 = r(), p5 = r(), p6 = r(), p7 = r(), p8 = r();
        if (Y < 0 || Y >= g.h || (!g.wrap && (X < 0 || X >= g.w))) continue; const at = g.wrap ? ((X % g.w) + g.w) % g.w : X;
        const e = Math.min(g.er - 1, Math.floor(Y / 4)) * g.eq + Math.min(g.eq - 1, Math.floor(at / 4)), need = g.need[e];
        if (n && p1 > (n === 1 ? .16 + .5 * need : n === 2 ? .015 + .95 * smooth(.12, .7, need) : .85 * smooth(.35, .85, need))) continue;
        let turn = way + ((p2 + p3 - 1) * .62 + noise(X / 46, Y / 46, 3) * .75) * (fine ? .06 : 1);      // a fine brush draws lines
        if (n && need > .25) { const d = Math.atan2(Math.sin(2 * (g.way[e] - turn)), Math.cos(2 * (g.way[e] - turn))) / 2; turn += d * Math.min(1, need * 1.5) * (n === 1 ? .6 : 1); } if (p4 < .5) turn += Math.PI;
        if (o.wipe) C[0] = C[1] = C[2] = 1; else { mixed(g, o.paint, level, X, Y); const m = (C[0] + C[1] + C[2]) / 3, v = 1 + (p5 + p6 - 1) * .2, t = (p7 + p8 - 1) * .24; C[0] = C[0] * v + t * (.25 + m * .6); C[1] = C[1] * v + (p2 - p5) * .05; C[2] = C[2] * v - t * 1.1 * (.25 + m * .6); }      // broken colour: warmer and cooler side by side
        const L = l * (.65 + .6 * p6), q = this.n * EACH; list[q] = at; list[q + 1] = Y; list[q + 2] = turn; list[q + 3] = L; list[q + 4] = w * (.75 + .45 * p7); list[q + 5] = (p3 - p8) * .2; list[q + 6] = Math.floor(p5 * MARKS); list[q + 7] = thick; list[q + 8] = Math.max(0, C[0]); list[q + 9] = Math.max(0, C[1]); list[q + 10] = Math.max(0, C[2]); list[q + 11] = wide;
        const B = this.box ??= [at, Y, at, Y]; B[0] = Math.min(B[0], at); B[1] = Math.min(B[1], Y); B[2] = Math.max(B[2], at); B[3] = Math.max(B[3], Y);
        if (++this.n === ROOM) this.flush();
      }
    }
  }
}
export class Coat extends Strokes {
  constructor(g, read = false) {
    super(g); this.done = []; const make = (w, h, o) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', o)]; };
    [this.canvas, this.color] = make(g.W, g.H, { willReadFrequently: read }); [this.thick, this.high] = make(Math.round(g.w), Math.round(g.h), { willReadFrequently: true });
    this.news = null;
  }
  get ready() { return !!getPress(); }
  flush() {
    if (!this.n) return; const { g } = this, x = Math.max(0, Math.floor(this.box[0] - REACH)), y = Math.max(0, Math.floor(this.box[1] - REACH)), X = Math.min(Math.round(g.w), Math.ceil(this.box[2] + REACH)), Y = Math.min(Math.round(g.h), Math.ceil(this.box[3] + REACH));
    getPress()?.lay(this.n, g, [x, y, X - x, Y - y], this.color, this.high, this.wipes, this.list); this.n = 0; this.box = null;
    const N = this.news; this.news = N ? [Math.min(N[0], x), Math.min(N[1], y), Math.max(N[2], X), Math.max(N[3], Y)] : [x, y, X, Y];
  }
  // nothing left on it?
  get clean() { const { width: w, height: h } = this.thick, d = this.high.getImageData(0, 0, w, h).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 40) n++; return n < 12; }
  // the paint in a module's relief: base = { w, h, data } (four fronts side by side), at = where it lies on the picture. → the part that is new: { x, y, pw, ph, data } or null
  relief(base, [ox, oy], whole = false) {
    const N = whole ? [0, 0, this.thick.width, this.thick.height] : this.news; this.news = null; if (!N) return null;
    const x = Math.max(0, N[0] - ox - 1), y = Math.max(0, N[1] - oy - 1), X = Math.min(base.w, N[2] - ox + 1), Y = Math.min(base.h, N[3] - oy + 1), w = X - x, h = Y - y; if (w <= 0 || h <= 0) return null;
    const W = w + 2, d = this.high.getImageData(x + ox - 1, y + oy - 1, W, h + 2).data, out = new Uint8Array(w * h * 4), T = base.w * 4;
    const up = i => d[i] * d[i + 3] / 65025 * THICK;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const e = ((j + 1) * W + i + 1) * 4, on = d[e + 3] / 255, from = (y + j) * T + x + i, to = j * w * 4 + i, b0 = base.data[from], b1 = base.data[from + base.w], b2 = base.data[from + base.w * 2]; out[to + w * 3] = base.data[from + base.w * 3];
      if (!on) { out[to] = b0; out[to + w] = b1; out[to + w * 2] = b2; continue; }
      const gx = (up(e - 4) - up(e + 4)) * 68 * on, gy = (up(e - W * 4) - up(e + W * 4)) * 68 * on, keep = 1 - .4 * on;
      out[to] = clamp(128 + (b0 - 128) * keep + clamp(gx, -62, 62), 1, 254); out[to + w] = clamp(128 + (b1 - 128) * keep - clamp(gy, -62, 62), 1, 254); out[to + w * 2] = b2 * (1 - on) + 132 * on;
    }
    return { x, y, pw: w, ph: h, data: out };
  }
}
// a blob of paint for the palette
export function blob(canvas, paint) {
  const w = canvas.width / 2, h = canvas.height / 2, p = getPress(); if (!p) return;
  const W = canvas.width, H = canvas.height, mask = new Uint8Array(W * H).fill(255), g = { w, h, W, H, k: 2, mask }, r = roll(paint + 40), P = PAINTS[paint], hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255), cols = P.show?.map(hex) ?? [P.ramp[2], P.ramp[2], P.ramp[1], P.ramp[3]]; let n = 0;
  for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * w * .27, X = w / 2 + Math.cos(a) * d, Y = h / 2 + Math.sin(a) * d * .8, c = cols[P.show ? clamp(Math.floor((X / w - .2) / .6 * 4 + (r() - .5) * 1.2), 0, 3) : i < 60 ? 0 : 2 + Math.floor(r() * 2)], v = .9 + r() * .2, L = 8 + r() * 5;
    p.list.set([X, Y, a + 1.57 + (r() - .5), L, 4.5, (r() - .5) * .5, Math.floor(r() * MARKS), 1.2, c[0] * v, c[1] * v, c[2] * v, 1], n++ * EACH); }
  const c = document.createElement('canvas'); c.width = w; c.height = h; p.lay(n, g, [0, 0, w, h], canvas.getContext('2d'), c.getContext('2d'), false); p.gl.deleteTexture(p.masks.get(g)); p.masks.delete(g);
}
