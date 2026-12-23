// What a GLITCHER does to the place behind the rack: at every glitch that is heard, a spot of the finished picture glitches along.
//   0 PIXELS   a patch turns into chunky pastel pixels, and a tiny pixel heart, star, note, cat or smile floats up from it
//   1 SCRATCH  a band slips to and fro like a record under a finger, its colours splitting into pink and mint
//   2 CRUMBS   small tiles of the picture hop up and fall back into their place
// Runs over the picture when it is done, so no scene has to know about it, and draws only inside the spots (scissor). A spot rests before it glitches again: nothing
// blinks more than about twice a second in one place, and patches only move the picture's own light around, so the whole never flashes.
// tell(m): { kind, at: when it's heard, side: -0.6..0.6, secs, strong 0..1, much: SCENERY 0..1, note 0..11, held }
const ROWS = 9, COLS = 8, REST = 0.5, MOST = 16;
const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0, 1); }`;
const FRAG = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D pic; uniform vec2 size; uniform vec4 box, how; uniform vec3 ink; uniform uvec2 bits; out vec4 o;      // box: x, y, w, h in px from below · how: kind, age 0..1, strength, seed
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 at(vec2 q) { return texture(pic, clamp(q, vec2(1), size - 1.) / size).rgb; }
void main() {
  vec2 q = gl_FragCoord.xy, r = (q - box.xy) / box.zw; float age = how.y, s = how.z, fade = s * smoothstep(1., .7, age) * smoothstep(0., .06, age); vec3 here = at(q);
  if (how.x < .5) {
    float cell = max(3., floor(box.w / 9. * mix(1.5, .5, age))); vec2 i = floor((q - box.xy) / cell), c = box.xy + (i + .5) * cell;
    float gone = step(hash(i + how.w), 1.15 * (1. - age) - .45 * dot(r - .5, r - .5));                       // it dissolves pixel by pixel
    vec3 k = (at(c) + at(c + cell * .3) + at(c - cell * .3)) / 3.; k = floor(k * 7. + .5) / 7.; float l = dot(k, vec3(.3, .55, .15));
    k = mix(k, l * (.55 + .75 * ink), .5) + ink * .05 * step(.8, hash(i * 3. + how.w));
    vec2 g = fract((q - box.xy) / cell); k *= .86 + .14 * step(1.5 / cell, min(g.x, g.y));
    o = vec4(mix(here, k, fade * gone), 1);
  } else if (how.x < 1.5) {
    float row = floor(r.y * 5.), w = sin(age * 15.7 + how.w) * (1. - age), off = box.z * .10 * s * w * (.4 + hash(vec2(row, how.w))), split = (2. + 9. * s) * w;
    float soft = smoothstep(0., .08, r.x) * smoothstep(1., .92, r.x); off *= soft; split *= soft;
    vec3 k = vec3(at(q + vec2(off + split, 0)).r, at(q + vec2(off, 0)).g, at(q + vec2(off - split, 0)).b);
    o = vec4(k, 1);
  } else if (how.x < 2.5) {
    vec2 n = vec2(4, 3), i = floor(r * n), f = fract(r * n); float h = hash(i + how.w), t = clamp(age * 1.5 - h * .5, 0., 1.), hop = abs(sin(t * 6.283)) * (1. - t) * s;
    if (h < .25) { o = vec4(here, 1); return; }
    vec2 cell = box.zw / n; float up = hop * cell.y * .9; vec3 k = at(q - vec2(0, up)); vec2 g = min(f, 1. - f) * cell;
    k = mix(k, k * .6 + ink * dot(k, vec3(.33)) * .9 + ink * .06, step(min(g.x, g.y), 1.6) * min(1., hop * 3.));
    o = vec4(k, 1);
  } else {                                                                                                // a little picture of 8 × 8 pixels
    ivec2 i = ivec2(floor(r * 8.)); i.y = 7 - i.y; int n = i.y * 8 + i.x; uint b = n < 32 ? bits.x : bits.y; float on = float((b >> uint(n & 31)) & 1u);
    vec2 f = fract(r * 8.); float dot_ = on * step(.08, min(f.x, f.y)); o = vec4(mix(here, ink * (.62 + .30 * r.y), dot_ * fade * .92), 1);
  }
}`;
// little pictures, 8 × 8, the top row first
const ART = [
  '.##..##.########################.######...####.....##...........',      // heart
  '...##......##...########.######...####...######..##..##.........',      // star
  '...####....#..#....#..#....#..#..###.###.###.###.#...#..........',      // notes
  '#.....###...###########.##.##.#########.###.###..#####..........',      // cat
  '.######.########.##.##.#########.#.##.#.##....##.######.........',      // smile
  '...##......##....######..######....##......##...................',      // plus
].map(t => { const b = [0, 0]; [...t].forEach((c, i) => { if (c === '#') b[i >> 5] |= 1 << (i & 31); }); return b.map(v => v >>> 0); });
const INKS = [[1, .56, .76], [.55, .95, .80], [1, .86, .48], [.55, .80, 1], [.80, .66, 1], [1, .70, .55]];
const dice = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

export class Glitch {
  #told = []; #on = []; #rest = new Map(); #n = 0; #gl = null; #p = null; #u = {}; #tex = null; #size = '';
  get busy() { return this.#on.length > 0 || this.#told.length > 0; }
  tell(m) { if (this.#told.length < 60) this.#told.push(m); }
  // a free spot: [column, row], rested, on the asked side if possible
  #spot(now, side, wide, rows) {
    for (let k = 0; k < 6; k++) {
      const c = Math.min(COLS - wide, Math.max(0, Math.floor((0.5 + side * 0.7 + (dice(++this.#n, 3) - 0.5) * (0.5 + k * 0.25)) * COLS))), r = Math.floor(dice(this.#n, 5) * (ROWS - rows + 1)), cells = [];
      for (let a = 0; a < wide; a++) for (let b = 0; b < rows; b++) cells.push((r + b) * COLS + c + a);
      if (cells.some(q => (this.#rest.get(q) ?? 0) > now)) continue;
      return { c, r, cells };
    }
    return null;
  }
  step(now) {
    this.#on = this.#on.filter(g => now < g.at + g.secs);
    const due = this.#told.filter(m => m.at <= now); if (!due.length) return; this.#told = this.#told.filter(m => m.at > now);
    for (const m of due) {
      if (now - m.at > 0.3 || this.#on.length >= MOST) continue;
      const seed = ++this.#n, strong = Math.min(1, (0.35 + 0.65 * m.much) * (0.6 + 0.4 * m.strong)), ink = INKS[m.note % INKS.length], times = (m.held ? 2 : 1);
      if (dice(seed, 9) > 0.35 + 0.8 * m.much) continue;                                                  // less SCENERY: fewer of them too
      for (let q = 0; q < times; q++) {
        const [wide, rows] = m.kind === 1 ? [3 + Math.floor(dice(seed, 11) * 3), 1] : m.kind === 0 ? [1, 1] : [2, 1], s = this.#spot(now, q ? -m.side : m.side, wide, rows); if (!s) continue;
        const long = Math.min(0.9, Math.max(0.3, m.secs * (m.kind === 0 ? 3 : 2.2))); for (const c of s.cells) this.#rest.set(c, now + long + REST);
        const j = [dice(seed + q, 13), dice(seed + q, 14)], grow = 0.7 + 0.6 * m.much; let w = wide / COLS, h = rows / ROWS; if (m.kind !== 1) { w *= 0.75 * grow; h *= 0.95 * grow; } else h *= 0.35 + 0.5 * m.much;
        const x = s.c / COLS + (wide / COLS - w) * j[0], y = 1 - (s.r + rows) / ROWS + (rows / ROWS - h) * j[1];
        this.#on.push({ kind: m.kind, at: now, secs: long, x, y, w, h, strong, seed: seed % 97 + q * 7, ink });
        if (m.kind === 0 && this.#on.length < MOST) this.#on.push({ kind: 3, at: now, secs: 1.1, x: x + w * j[1], y: y + h * 0.4, px: 3 + Math.round(2.4 * m.much + 1.4 * dice(seed, 17)), rise: 0.07 + 0.06 * dice(seed, 18), sway: dice(seed, 19) * 6, strong: 1, seed, ink: INKS[(m.note + seed) % INKS.length], art: Math.floor(dice(seed, 20) * ART.length) });
      }
    }
  }
  // over the finished picture, with the triangle that fills the window already in `buf`
  draw(gl, buf, now) {
    if (!this.#on.length) return;
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
    if (this.#gl !== gl || !gl.isProgram(this.#p)) {
      this.#gl = gl; this.#tex = gl.createTexture(); this.#size = ''; const p = this.#p = gl.createProgram();
      for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); }
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); this.#u = Object.fromEntries(['pic', 'size', 'box', 'how', 'ink', 'bits'].map(n => [n, gl.getUniformLocation(p, n)]));
    }
    const u = this.#u, px = H / 1000; gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, this.#tex);
    if (this.#size !== `${W} ${H}`) { this.#size = `${W} ${H}`; gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, W, H, 0); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    else gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H);
    gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.useProgram(this.#p); gl.uniform1i(u.pic, 15); gl.uniform2f(u.size, W, H);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const g of this.#on) {
      const age = (now - g.at) / g.secs; let x = g.x * W, y = g.y * H, w = g.w * W, h = g.h * H;
      if (g.kind === 3) { const c = Math.max(2, Math.round(g.px * px)); w = h = c * 8; x += Math.sin(age * 5 + g.sway) * 8 * px; y += g.rise * H * (1 - (1 - age) ** 2); gl.uniform2ui(u.bits, ...ART[g.art]); }
      x = Math.round(x); y = Math.round(y); w = Math.max(4, Math.round(w)); h = Math.max(4, Math.round(h));
      gl.scissor(x, y, w, h); gl.uniform4f(u.box, x, y, w, h); gl.uniform4f(u.how, g.kind, age, g.strong, g.seed); gl.uniform3f(u.ink, ...g.ink); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.SCISSOR_TEST);
  }
}
export { VERT as GLITCH_V, FRAG as GLITCH_F };
