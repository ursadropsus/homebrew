// What stands in the paint room, as parts that take paint (the shapes: SHAPES in ../wheel.js). Each part has a strip of its own that the brush paints on, in px, y down:
// { g: the strip for paintwork.js, k: px for one unit, fine: dots of its picture for one px, geo, hit(o, d) = where a line of sight meets it → { x, y, p: the place, n: which way it faces, t: how far }, point(x, y) → { p, n },
//   spread(n, y) = where n hands go: a list of (x, y) → [x, y], down(x, y) = which way paint runs there (none: it stays), teeth = which way a comb lies: [x, y] } (both may be left out). A strip with g.wrap goes round. All of it as if the wheel stood still: the room turns the line of sight instead.
import * as THREE from '../../kit/three/three.module.js';
import { ground } from '../paintwork.js';
import { ROUND, meet, profile, wider } from '../wheel.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);

// something turned: line = [[r, y], ...], seen from outside when it goes down. more = { at: how far down the strip, most: its widest }
export function turned(line, seg = 96, more = null) {
  const n = line.length, P = [], N = [], I = [], round = [], down = [], wide = [], T = [], S = [];
  for (let i = 0; i < n; i++) { const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(n - 1, i + 1)]], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
    for (let j = 0; j <= seg; j++) { const u = j / seg, s = Math.sin(u * TAU), c = Math.cos(u * TAU), [r, y] = line[i]; P.push(r * s, y, r * c); N.push(-dy / l * s, dr / l, -dy / l * c); T.push(c, 0, -s); S.push(dr / l * s, dy / l, dr / l * c); round.push(u); down.push(more ? more.at[i] : 0); wide.push(more ? Math.min(6, more.most / Math.max(.05, r)) : 1); } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  return pack(P, N, I, more && [T, S, round, down, wide]);
}
function pack(P, N, I, more) { const g = new THREE.BufferGeometry(), set = (k, v, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); set('position', P, 3); set('normal', N, 3); g.setIndex(I); if (more) { set('tangent3', more[0], 3); set('side3', more[1], 3); set('round', more[2], 1); set('down', more[3], 1); set('wide', more[4], 1); } return g; }

// what a painter sees: one colour, lighter towards the top, so that DUSK and SUN go from dark to light
function shaded(w, h, color, wrap, wide) {
  const n = 24, o = new Float32Array(n * 3), c = hex(color); for (let i = 0; i < n; i++) { const k = 1.06 - .62 * i / (n - 1); for (let j = 0; j < 3; j++) o[i * 3 + j] = c[j] * k; } const level = { q: 1, r: n, s: h / n, o }, m = k => Math.sqrt((c[0] + c[1] + c[2]) / 3 * k);
  return { w, h, levels: [level, level, level], need: new Float32Array([.24]), way: new Float32Array(1), eq: 1, er: 1, lo: m(.44), span: Math.max(.25, m(1.06) - m(.44)), wrap, wide };
}

// ---------- turned on the wheel ----------
function roundPart(of) {
  const p = profile(of), wide = wider(p), g = shaded(ROUND, p.high, of.clay, true, wide), line = p.line;
  const point = (x, y) => { let i = line.findIndex(q => q.at >= y); i = Math.max(1, i < 0 ? line.length - 1 : i); const a = line[i - 1], b = line[i], f = clamp((y - a.at) / Math.max(1e-6, b.at - a.at)), r = a.r + (b.r - a.r) * f, l = Math.hypot(b.r - a.r, b.y - a.y) || 1, s = Math.sin(x / ROUND * TAU), c = Math.cos(x / ROUND * TAU), nr = (a.y - b.y) / l, ny = (b.r - a.r) / l; return { p: [r * s, a.y + (b.y - a.y) * f, r * c], n: [nr * s, ny, nr * c] }; };
  return { g, k: p.k, fine: 2, profile: p, geo: turned(line.map(q => [q.r, q.y]), 160, { most: p.most, at: line.map(q => q.at / p.high) }), point,
    hit(o, d) { const h = meet(p, o, d); if (!h) return null; const x = h.turn * ROUND, q = point(x, h.y); return { x, y: h.y, ...q, t: (q.p[0] - o[0]) * d[0] + (q.p[1] - o[1]) * d[1] + (q.p[2] - o[2]) * d[2] }; },
    down: () => [0, 1], spread: n => Array.from({ length: n }, (_, i) => (x, y) => [x + i * ROUND / n, y]) };
}
// ---------- a plate: painted from above, its strip is what one sees ----------
function platePart(of) {
  const k = 240, p = profile(of), line = [...p.line].reverse(), R = p.most, w = R * 2 * k, c = R * k, L = line.map(q => [q.r, q.y]), seg = 160, geo = turned(L, seg, { most: 1, at: L.map(() => 0) });
  const at = geo.attributes, n = at.position.count; for (let i = 0; i < n; i++) { const x = at.position.getX(i), z = at.position.getZ(i); at.round.setX(i, .5 + x / R / 2); at.down.setX(i, .5 + z / R / 2); at.wide.setX(i, 1); at.tangent3.setXYZ(i, 1, 0, 0); at.side3.setXYZ(i, 0, 0, 1); }
  const high = r => { for (let i = 1; i < L.length; i++) if (L[i][0] >= r) { const [a, b] = [L[i - 1], L[i]], f = clamp((r - a[0]) / Math.max(1e-6, b[0] - a[0])); return [a[1] + (b[1] - a[1]) * f, (b[1] - a[1]) / Math.max(1e-3, b[0] - a[0])]; } return [L.at(-1)[1], 0]; };
  const point = (x, y) => { const X = (x - c) / k, Z = (y - c) / k, r = Math.hypot(X, Z), [h, m] = high(r), l = Math.hypot(1, m), q = r || 1; return { p: [X, h, Z], n: [-m * X / q / l, 1 / l, -m * Z / q / l] }; };
  return { of: 'plate', g: shadedDisc(w, of.clay), k, fine: 3, geo, point,
    hit(o, d) { if (d[1] > -1e-4) return null; let y = .1, t = 0, r = 0; for (let i = 0; i < 8; i++) { t = (y - o[1]) / d[1]; r = Math.hypot(o[0] + d[0] * t, o[2] + d[2] * t); y = high(Math.min(r, R))[0]; } if (r > R) return null; const x = (o[0] + d[0] * t) * k + c, z = (o[2] + d[2] * t) * k + c; return { x, y: z, ...point(x, z), t }; },
    down: (x, y) => { const d = Math.hypot(x - c, y - c) || 1; return [(x - c) / d, (y - c) / d]; }, spread: n => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, s = Math.sin(a), q = Math.cos(a); return i ? (x, y) => [c + (x - c) * q + (y - c) * s, c - (x - c) * s + (y - c) * q] : (x, y) => [x, y]; }) };
}
// lighter towards the rim: DUSK and SUN go from dark in the middle to light
function shadedDisc(w, color) { const g = shaded(w, w, color), n = 32, o = new Float32Array(n * n * 3), c = hex(color); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r = Math.hypot(i + .5 - n / 2, j + .5 - n / 2) / n * 2, v = .44 + .62 * Math.min(1, r); for (let q = 0; q < 3; q++) o[(j * n + i) * 3 + q] = c[q] * v; } const level = { q: n, r: n, s: w / n, o }; g.levels = [level, level, level]; return g; }

// ---------- a spout, a handle: a bent tube. path = its middle, thick = [how thick at the start, ..., at the end] ----------
function tubePart({ path, thick }, k, color) {
  const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p))), long = curve.getLength(), n = Math.ceil(long / .05), seg = 28, F = curve.computeFrenetFrames(n, false), pts = curve.getSpacedPoints(n), most = Math.max(...thick), rad = f => { const q = clamp(f) * (thick.length - 1), i = Math.min(thick.length - 2, Math.floor(q)), e = ramp(0, 1, q - i); return thick[i] + (thick[i + 1] - thick[i]) * e; };
  const P = [], N = [], I = [], T = [], S = [], U = [], D = [], W = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, s = Math.sin(a), c = Math.cos(a), q = pts[i], r = rad(i / n), B = F.binormals[i], M = F.normals[i], t = F.tangents[i], v = e => M[e] * c + B[e] * s, u = e => B[e] * c - M[e] * s; P.push(q.x + v('x') * r, q.y + v('y') * r, q.z + v('z') * r); N.push(v('x'), v('y'), v('z')); T.push(u('x'), u('y'), u('z')); S.push(t.x, t.y, t.z); U.push(j / seg); D.push(i / n); W.push(most / r); }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const w = TAU * most * k, h = long * k, at = (A, i, s) => [A[i * s], A[i * s + 1], A[i * s + 2]], mix = (A, B, f) => A.map((v, i) => v + (B[i] - v) * f);
  return { g: shaded(w, h, color, true, y => most / rad(y / h)), k, fine: 2, geo: pack(P, N, I, [T, S, U, D, W]),
    point(x, y) { const u = ((x / w % 1) + 1) % 1 * seg, v = clamp(y / h) * n, j = Math.min(seg - 1, Math.floor(u)), i = Math.min(n - 1, Math.floor(v)), q = A => mix(mix(at(A, i * (seg + 1) + j, 3), at(A, i * (seg + 1) + j + 1, 3), u - j), mix(at(A, (i + 1) * (seg + 1) + j, 3), at(A, (i + 1) * (seg + 1) + j + 1, 3), u - j), v - i); return { p: q(P), n: q(N) }; },
    hit(o, d) { let best = Infinity, got = null; for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], [ax, ay, az] = at(P, a, 3), e1 = [P[b * 3] - ax, P[b * 3 + 1] - ay, P[b * 3 + 2] - az], e2 = [P[c * 3] - ax, P[c * 3 + 1] - ay, P[c * 3 + 2] - az], px = d[1] * e2[2] - d[2] * e2[1], py = d[2] * e2[0] - d[0] * e2[2], pz = d[0] * e2[1] - d[1] * e2[0], det = e1[0] * px + e1[1] * py + e1[2] * pz; if (Math.abs(det) < 1e-12) continue; const tx = o[0] - ax, ty = o[1] - ay, tz = o[2] - az, u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue; const qx = ty * e1[2] - tz * e1[1], qy = tz * e1[0] - tx * e1[2], qz = tx * e1[1] - ty * e1[0], v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < 0 || u + v > 1) continue; const t = (e2[0] * qx + e2[1] * qy + e2[2] * qz) / det; if (t <= 0 || t >= best) continue; best = t; got = [U[a] + (U[b] - U[a]) * u + (U[c] - U[a]) * v, D[a] + (D[b] - D[a]) * u + (D[c] - D[a]) * v]; }
      if (!got) return null; const x = got[0] * w, y = got[1] * h; return { x, y, ...this.point(x, y), t: best }; },
    spread: () => [(x, y) => [x, y]] };      // there's room for one hand only
}

// ---------- a door: its boards and mouldings as heights, for the light and for the finer dabs, which follow edges ----------
function doorPart(of) {
  const W = 1.9, H = 4, k = 200, f = 2, w = W * k, h = H * k, nx = w * f, ny = h * f, X = [[.26, .85], [1.05, 1.64]], Y = [[.26, 2.01], [2.35, 3.55]], high = new Float32Array(nx * ny);
  const wave = Array.from({ length: 512 }, (_, i) => Math.sin(i * 127.1) * 43758.5453 % 1), grain = (x, y) => { const q = x * 90 + Math.sin(y * 1.7 + x * 5) * 2.2, i = Math.floor(q), e = q - i, v = n => wave[((n % 512) + 512) % 512]; return v(i) * (1 - e) + v(i + 1) * e; };
  const panel = d => .012 * Math.sin(Math.PI * clamp(d / .07)) - .038 * ramp(0, .07, d) + .026 * ramp(.13, .23, d), joint = v => Math.exp(-((v / .006) ** 2)) * .006;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + .5) / nx * W, y = (j + .5) / ny * H; let z = 0; const gx = X.find(q => x > q[0] && x < q[1]), gy = Y.find(q => y > q[0] && y < q[1]); if (gx && gy) z = panel(Math.min(x - gx[0], gx[1] - x, y - gy[0], gy[1] - y)); else z -= joint(x - .26) + joint(x - 1.64); const e = Math.min(x, W - x, y, H - y); z -= .02 * (1 - ramp(0, .03, e)); high[j * nx + i] = z + grain(gx && gy || !gx ? x : y, gx && gy || !gx ? y : x) * .0011; }
  const data = new Uint8Array(nx * ny * 4), pic = document.createElement('canvas'); pic.width = nx; pic.height = ny; const px = pic.getContext('2d'), im = px.createImageData(nx, ny), c = hex(of.clay), z = (i, j) => high[clamp(j, 0, ny - 1) * nx + clamp(i, 0, nx - 1)], s = k * f / 2;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const e = (j * nx + i) * 4, gx = (z(i + 1, j) - z(i - 1, j)) * s, gy = (z(i, j + 1) - z(i, j - 1)) * s, dip = clamp(1 - ((z(i + 9, j) + z(i - 9, j) + z(i, j + 9) + z(i, j - 9)) / 4 - z(i, j)) * 22, .4, 1.1), v = clamp((1 + (gx * .35 + gy * .55)) * dip * (1.12 - .4 * j / ny), .2, 1.5); data[e] = clamp(gx / 4 + .5) * 255; data[e + 1] = clamp(gy / 4 + .5) * 255; data[e + 2] = clamp(dip) * 255; data[e + 3] = 255; for (let q = 0; q < 3; q++) im.data[e + q] = c[q] * v * 235; im.data[e + 3] = 255; }
  px.putImageData(im, 0, 0); const g = ground(pic, w, h), board = new THREE.DataTexture(data, nx, ny); board.generateMipmaps = true; board.minFilter = THREE.LinearMipmapLinearFilter; board.magFilter = THREE.LinearFilter; board.anisotropy = 8; board.needsUpdate = true;
  const P = [], N = [], I = [], T = [], S = [], U = [], D = [], O = [], a = 95, b = 200; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const u = i / a, v = j / b; P.push((u - .5) * W, H - v * H, z(Math.floor(u * nx), Math.floor(v * ny))); N.push(0, 0, 1); T.push(1, 0, 0); S.push(0, -1, 0); U.push(u); D.push(v); O.push(1); } for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = j * (a + 1) + i; I.push(q, q + a + 1, q + 1, q + 1, q + a + 1, q + a + 2); }
  const point = (x, y) => ({ p: [x / k - W / 2, H - y / k, 0], n: [0, 0, 1] });
  return { g, k, fine: 3, geo: pack(P, N, I, [T, S, U, D, O]), board, point,
    hit(o, d) { const t = -o[2] / d[2]; if (!(t > 0)) return null; const x = (o[0] + d[0] * t + W / 2) * k, y = (H - o[1] - d[1] * t) * k; return x < 0 || y < 0 || x > w || y > h ? null : { x, y, ...point(x, y), t }; },
    down: () => [0, 1], teeth: () => [1, 0],
    // two hands: left and right, like a mirror. Three: one above the other. Four and more: both
    spread(n, y0) { const both = n % 2 === 0, m = both ? n / 2 : n, j0 = Math.min(m - 1, Math.floor(y0 / h * m)); return Array.from({ length: n }, (_, i) => { const side = both && i % 2, up = (((both ? i >> 1 : i) + j0) % m - j0) * h / m; return (x, y) => [side ? w - x : x, y + up]; }); } };
}

// ---------- what isn't painted: make = { thing(line, color, rough, metal, kind), slab(w, h, d, color, rough, metal, kind) } ----------
function doorway({ thing, slab }) {
  const all = [], add = (m, x, y, z, rx = 0) => { m.position.set(x, y, z); m.rotation.x = rx; all.push(m); return m; }, WOOD = '#d8d0c0', BRASS = '#c9973f';
  for (const x of [-1.05, 1.05]) add(slab(.18, 4.98, .3, WOOD, .5, 0), x, 2.49, -.03); add(slab(1.92, .1, .26, WOOD, .5, 0), 0, 4.06, -.03); add(slab(2.5, .2, .42, WOOD, .5, 0), 0, 5.06, -.01);
  for (let i = 0; i < 4; i++) add(slab(.42, .78, .03, '#4a2c12', .2, 0, 4), -.69 + i * .46, 4.53, -.06); for (let i = 0; i < 3; i++) add(slab(.045, .84, .1, WOOD, .5, 0), -.46 + i * .46, 4.53, -.04);
  add(slab(2.7, .2, 1.1, '#8b857c', .85, 0), 0, -.1, .22); add(slab(3.3, 4, 1.7, '#7a756d', .9, 0), 0, -2.2, .4).deep = true;      // out in a place that one is under the ground
  const q = Math.PI / 2; add(thing([[0, .2], [.075, .19], [.1, .14], [.075, .085], [.035, .06], [.035, .02], [.09, .015], [.09, 0]], BRASS, .22, 1), .8, 1.82, 0, q);
  add(thing([[0, .035], [.085, .03], [.1, 0]], BRASS, .25, 1), 0, 2.95, 0, q); const ring = new THREE.Mesh(new THREE.TorusGeometry(.12, .02, 12, 40), all.at(-1).material); add(ring, 0, 2.83, .045); ring.shared = true;
  add(slab(.52, .15, .03, BRASS, .28, 1), 0, 1.82, .012); add(slab(.4, .045, .012, '#6d4c18', .3, 1), 0, 1.82, .03);
  return all;
}

// kind: what can be swapped for what without losing the paint. see(bare) = what the camera shows
export function build(of) {
  if (of.kind === 'plate') { const part = platePart(of); return { of, kind: 'plate', parts: [part], foot: .92, top: .3, most: part.g.w / part.k / 2, see: { hi: 1.62, lo: -1.62, room: .55, up: 1.02, half: 1.95 }, thumb: { mid: [0, .1, 0], half: 1.32, side: 1.6, up: 1.02 }, props: ({ thing }) => [thing([[1.5, .255], [1.51, .235], [1.0, .06], [.92, 0], [.86, 0]], of.clay, .3, 0)] }; }
  if (of.kind === 'door') return { of, kind: 'door', still: true, parts: [doorPart(of)], foot: 1, top: 5.2, most: 1.4, see: { hi: 5.5, lo: -.3, room: 1.25, up: .05, half: 2.2 }, thumb: { mid: [0, 2.45, 0], half: 2.8, side: 1.35, up: .03 }, props: doorway };
  const main = roundPart(of), p = main.profile, more = of.more ?? [], top = of.top ?? p.top; return { of, kind: 'round', parts: [main, ...more.map(t => tubePart(t, p.k, of.clay))], foot: p.line.at(-1).r, top, most: of.reach ?? p.most, thumb: { half: (top + .1) / 2, mid: [0, top / 2, 0], side: (of.reach ?? p.most) + .1, up: .2 }, props: ({ thing }) => (of.spout ? [Object.assign(thing([[.001, 0], [of.spout.r, 0]], '#1a1512', .9, 0), { put: of.spout })].map(m => { m.position.set(...of.spout.at); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...of.spout.way).normalize()); return m; }) : []) };
}
