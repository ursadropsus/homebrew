// VISUALS: the author's films, cut into short moments (visuals/, made by tools/visuals.py), mixed live by whatever plays in the rack. A key on the
// remote of HIDE ALL, over the whole window; every film has its own toggle. Nothing here is part of the rack, and it never touches the sound.
// Four voices: each is a module that can be heard (or, when fewer are, a band of the whole mix) and has one moment of film. A note or a hit makes its
// voice jump to another place in that moment, as a sampler would. Moments run on the tempo. One voice at a time LEADS: it has most of the picture, the
// others share the rest by loudness. The cut (`cut`, PLANS) hands the lead on, on the beat, always to a film that hasn't had its turn: slowly with few
// notes, quicker with many. The looks (LOOKS) are ways of making one picture of the four; MIX goes through all SHAPES. Both lists grow at the END.
// Brightness: voices only share the light out, hits move things but never light them up, and a slow follower keeps the whole picture even. Leave that in.
export const FILMS = [['meat', 'MEAT PROXY'], ['channel', 'CHANNEL 38'], ['hidden', 'HIDDEN DIM'], ['scorpions', 'SCORPIONS'], ['summoning', 'SUMMONING'], ['drift', 'DRIFT'], ['mechinterp', 'MECHINTERP'], ['breath', 'BREATH'], ['maker', 'MAKER']];
export const LOOKS = ['MIRRORS', 'PIECES', 'MELT', 'MIX'];
const SHAPES = [0, 1, 2, 3, 4], WHOLE = 3, MIX = 3;            // mirrors, pieces, melt; only in MIX: the leading film as it is, and four films side by side
// on which beats of eight bars the lead goes on, for slow, middling and busy music
export const PLANS = [[[0, 8, 16, 24], [0, 8, 20], [0, 12, 16, 28]], [[0, 4, 8, 16, 20, 24, 28], [0, 8, 12, 16, 24, 28], [0, 6, 8, 16, 22, 24, 28]], [[0, 4, 8, 10, 12, 16, 20, 24, 26, 28, 30], [0, 4, 6, 8, 16, 18, 20, 24, 28, 29, 30, 31], [0, 3, 6, 8, 12, 16, 19, 22, 24, 28, 30]]];
const MOMENTS = 6, FRAMES = 24, ROOM = 24, STILLS = [3, 4, 1, 1, 1, 2, 3, 1, 3], ALL = (1 << FILMS.length) - 1;

export const VERT = `#version 300 es
in vec2 p; out vec2 v; void main() { v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
export const FRAG = `#version 300 es
precision highp float; precision highp sampler2DArray;
in vec2 v; out vec4 o;
uniform sampler2DArray films; uniform sampler2D last;
uniform vec2 size; uniform float time, look, folds, turn, cut, follow, seed;
uniform vec4 a[4], b[4], s[4];     // a, b = layer, frame, the next frame, how far between them; s = b over a, its share, a push that dies away, its own number
float hash(vec2 q) { vec3 k = fract(vec3(q.xyx) * .1031); k += dot(k, k.yzx + 33.33); return fract((k.x + k.y) * k.z); }
float luma(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
mat2 rot(float r) { float c = cos(r), t = sin(r); return mat2(c, -t, t, c); }
float wave(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
vec3 cell(float layer, float f, vec2 u) { u = clamp(u, vec2(.003, .005), vec2(.997, .995)); return textureLod(films, vec3((vec2(mod(f, 6.), floor(f / 6.)) + u) / vec2(6., 4.), layer), 0.).rgb; }
vec3 one(vec4 m, vec2 u) { return mix(cell(m.x, m.y, u), cell(m.x, m.z, u), m.w); }
// voice i at a place: 0 = the middle, the picture is 1.78 wide and 1 high, and goes on as its own mirror image outside
vec3 pic(int i, vec2 q) {
  vec2 u = q / vec2(1.7778, 1.) + .5; u = 1. - abs(mod(u, 2.) - 1.); u.y = 1. - u.y;
  vec3 c = s[i].x < .999 ? one(a[i], u) : vec3(0.); if (s[i].x > .001) c = mix(c, one(b[i], u), s[i].x);
  return c;
}
vec3 mirrors(vec2 p) {
  float r = length(p), g = atan(p.y, p.x) + turn, w = 6.2832 / folds; g = abs(mod(g, w) - w * .5);
  vec3 sum = vec3(0.); float all = 1e-9;
  for (int i = 0; i < 4; i++) {
    float n = s[i].w, at = (float(i) + .5) * .27, near = exp(-pow((r - at - .05 * sin(time * .31 + n * 9.)) / .2, 2.));
    float zoom = (1.05 + .5 * hash(vec2(n, 3.))) * (1. - .16 * s[i].z);
    vec2 q = vec2(cos(g), sin(g)) * r * zoom; q = rot(time * .05 * (n > .5 ? 1. : -1.) + n * 6.) * (q - vec2(.42, .1)) + vec2(.2 * sin(time * .11 + n * 20.), .1 * cos(time * .13 + n * 11.));
    vec3 c = pic(i, q); float m = s[i].y * (.06 + near) * (.1 + luma(c)); m *= m * m * 40.; sum += c * m; all += m;
  }
  return sum / all;
}
vec3 pieces(vec2 p) {
  // panes, some of them cut again; the cut changes with the bars
  vec2 g = p * 1.9 + vec2(20., 20.5), id = floor(g), f = fract(g); float k = hash(id + cut * 7.1);
  if (k > .45) { g *= 2.; id = floor(g) + 100.; f = fract(g); k = hash(id + cut * 7.1); if (k > .8) { g *= 2.; id = floor(g) + 300.; f = fract(g); } }
  float k2 = hash(id + cut * 3.7 + 5.), span = id.x > 250. ? .13 : id.x > 90. ? .265 : .53; vec2 h = f - .5;
  // some panes are folded over their diagonal
  bool fold = k2 > .55, up = k2 > .78; if (fold && (up ? h.x + h.y > 0. : h.x > h.y)) h = up ? -h.yx : h.yx;
  // a pane belongs to a voice, the louder ones own more of them
  float pickd = hash(id + cut * 1.3 + 9.) * (s[0].y + s[1].y + s[2].y + s[3].y + .001); int i = pickd < s[0].y ? 0 : pickd < s[0].y + s[1].y ? 1 : pickd < s[0].y + s[1].y + s[2].y ? 2 : 3;
  float n = s[i].w; vec2 way = vec2(hash(id + 2.), hash(id + 4.)) - .5;
  // most show the part of the picture that lies behind them, so it can still be read as one; others look closer
  vec2 q = k > .7 || fold ? h * span * 2.4 + way * vec2(.7, .3) : p * .94 + way * .12; q += way * .5 * s[i].z + vec2(.05 * sin(time * .2 + n * 9.), 0.);
  vec2 e = min(f, 1. - f) * span; float edge = smoothstep(0., .006, min(e.x, e.y));
  return pic(i, q) * mix(.25, 1., edge);
}
vec3 melt(vec2 p) {
  vec2 q = p * .84; float d = wave(p * 2.2 + time * .12) - .5, e = wave(p.yx * 2.6 - time * .1 + 7.) - .5; q += vec2(d, e) * .13;
  vec3 first = pic(0, q); q += (vec2(luma(first), first.r) - .3) * .11;
  vec3 sum = vec3(0.); float all = 1e-9;
  for (int i = 0; i < 4; i++) {
    float n = s[i].w, z = wave(p * 1.5 + n * 40. + time * vec2(.07, -.05)); vec3 c = i == 0 ? first : pic(i, q * (1. - .12 * s[i].z) + vec2(.12 * sin(n * 30. + time * .1), 0.));
    float m = s[i].y * (.05 + z * z * z) * (.1 + luma(c)); m *= m * m * 40.; sum += c * m; all += m;
  }
  return sum / all;
}
// the film that leads, unfolded
vec3 whole(vec2 p) {
  vec3 sum = vec3(0.); float all = 1e-9;
  for (int i = 0; i < 4; i++) { float n = s[i].w, m = s[i].y * s[i].y; m *= m; vec2 q = p * (.9 - .07 * s[i].z) + vec2(.05 * sin(time * .17 + n * 20.), .02 * cos(time * .13 + n * 9.)); sum += pic(i, q) * m; all += m; }
  return sum / all;
}
// four bands side by side, upright or lying, a little aslant; who leads has the widest
vec3 bands(vec2 p) {
  bool lying = hash(vec2(cut, 3.)) > .6; float wide = size.x / size.y, lean = (hash(vec2(cut, 8.)) - .5) * .5, x = lying ? p.y + p.x * lean * .5 + .5 : (p.x + p.y * lean) / wide + .5, from = 0.;
  int first = int(mod(cut, 4.)); vec3 c = vec3(0.);
  for (int k = 0; k < 4; k++) {
    int i = (first + k) % 4; float w = .13 + .48 * s[i].y, mid = from + w * .5 - .5;
    if ((x >= from || k == 0) && (x < from + w || k == 3)) { vec2 q = lying ? vec2(p.x, p.y - mid) : vec2(p.x - mid * wide, p.y); c = pic(i, q * (.88 - .1 * s[i].z)) * mix(.2, 1., smoothstep(0., .004, min(k == 0 ? 1. : x - from, k == 3 ? 1. : from + w - x))); }
    from += w;
  }
  return c;
}
void main() {
  vec2 p = (v - .5) * size / size.y * 2. * .5; vec3 c = look < .5 ? mirrors(p * 1.25) : look < 1.5 ? pieces(p) : look < 2.5 ? melt(p * 1.2) : look < 3.5 ? whole(p) : bands(p);
  // the brightest parts give way, the darkest open up a little: five films at one exposure
  c = clamp(c, 0., 1.); c = mix(c, c * c * (3. - 2. * c), .75); c = max(vec3(0.), mix(vec3(luma(c)), c, 1.28)); c *= 1.3 / (1. + .5 * luma(c)); c *= 1. - .55 * pow(length((v - .5) * vec2(1.05, .95)) * 1.25, 3.);
  vec2 u = v; float k = follow;
  if (look > 1.5 && look < 2.5) { vec2 d = v - .5; u = .5 + rot(.004 + .01 * (wave(v * 3. + time * .1) - .5)) * d * .992 + (vec2(wave(v * 4. + time * .15), wave(v.yx * 4. - time * .13)) - .5) * .006; k *= .5; }
  o = vec4(mix(texture(last, u).rgb, c, k), 1.);
}`;
// onto the page: a little grain, so slow blends don't show steps
export const SHOW = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D last; uniform float time, gain;
float hash(vec2 q) { vec3 k = fract(vec3(q.xyx) * .1031); k += dot(k, k.yzx + 33.33); return fract((k.x + k.y) * k.z); }
void main() { vec3 c = texture(last, v).rgb * gain; o = vec4(c + (hash(gl_FragCoord.xy + fract(time) * 61.) - .5) * .025, 1.); }`;

export function createVisuals({ studio, backdrop, remote, key, allowed, calm }) {
  const $ = q => remote.querySelector(q), button = $('#rvisuals'), row = $('#rfilms'), lookKey = $('#rlook');
  let on = false, look = MIX, shape = SHAPES[0], films = ALL, open = false, cv = null, gl = null, at = null, raf = 0, shown = false, broken = false;
  try { const s = JSON.parse(localStorage.getItem(key)); if (s) { on = !!s.on; look = LOOKS[s.look] && s.v ? s.look : MIX; films = (s.films | ALL << (s.n ?? 5)) & ALL || ALL; } } catch {}
  const keep = () => { try { localStorage.setItem(key, JSON.stringify({ on, look, films, n: FILMS.length, v: 2 })); } catch {} };
  // ---------- the remote ----------
  row.insertAdjacentHTML('beforeend', FILMS.map(([f, name], i) => `<button class="reelkey" data-film="${i}" title="${name}: in the mix or not" aria-label="${name}"><i style="background-image:url(${new URL(`visuals/${f}-${STILLS[i]}.webp`, import.meta.url)})"></i></button>`).join(''));
  const tell = () => {
    const can = allowed(); button.disabled = !can; button.setAttribute('aria-pressed', on && can); row.hidden = !(on && can); lookKey.textContent = LOOKS[look];
    for (const b of row.querySelectorAll('.reelkey')) b.setAttribute('aria-pressed', !!(films >> b.dataset.film & 1));
  };
  button.addEventListener('click', () => { on = !on; keep(); tell(); turn(); });
  lookKey.addEventListener('click', () => { look = (look + 1) % LOOKS.length; keep(); tell(); });
  row.addEventListener('click', e => {
    const b = e.target.closest('.reelkey'); if (!b) return;
    const next = films ^ 1 << b.dataset.film; if (!next) { b.classList.remove('stay'); void b.offsetWidth; b.classList.add('stay'); return; }      // one has to stay
    films = next; keep(); tell(); for (const x of voices) if (!(films >> filmOf(x.b) & 1)) x.due = true; supply();
  });

  // ---------- the pictures ----------
  // room for ROOM moments at a time, shared out evenly among the films that are on; with many films they take turns while it plays
  const place = new Map(), got = new Set(), filmOf = m => Math.floor(m / MOMENTS), used = m => voices.some(v => v.a === m && v.x < 1 || v.b === m), any = list => list[Math.floor(Math.random() * list.length)];
  // seen = when a moment was last on, so the ones that weren't come first
  const seen = new Map(), shuffled = list => list.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]), oldest = list => shuffled(list).reduce((p, q) => (seen.get(q) ?? 0) < (seen.get(p) ?? 0) ? q : p);
  const drop = m => { place.delete(m); got.delete(m); }, momentsOf = f => Array.from({ length: MOMENTS }, (_, i) => f * MOMENTS + i);
  function bring(m) {
    const taken = new Set(place.values()), at_ = [...Array(ROOM).keys()].find(i => !taken.has(i)), mine = gl; if (at_ == null) return false;
    place.set(m, at_);
    fetch(new URL(`visuals/${FILMS[filmOf(m)][0]}-${m % MOMENTS}.webp`, import.meta.url)).then(r => { if (!r.ok) throw 0; return r.blob(); })
      .then(async blob => {
        // a row of frames at a time, or the picture would stutter while it goes to the graphics chip
        for (let y = 0; y < 4; y++) {
          const strip = await createImageBitmap(blob, 0, y * 216, 2304, 216); await new Promise(r => requestAnimationFrame(r));
          if (gl !== mine || place.get(m) !== at_) return strip.close();
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, at.films); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, y * 216, at_, 2304, 216, 1, gl.RGB, gl.UNSIGNED_SHORT_5_6_5, strip); strip.close();
        }
        got.add(m);
      }).catch(() => { if (gl === mine && place.get(m) === at_) drop(m); });
    return true;
  }
  function supply() {
    if (!gl) return;
    const list = FILMS.map((_, f) => f).filter(f => films >> f & 1), least = Math.min(MOMENTS, Math.floor(ROOM / list.length)), each = Math.min(MOMENTS, Math.ceil(ROOM / list.length)), has = f => [...place.keys()].filter(m => filmOf(m) === f);
    for (const m of [...place.keys()]) if (!used(m) && (!(films >> filmOf(m) & 1) || has(filmOf(m)).length > each)) drop(m);
    // a film with too few gets room from one with more
    for (let need = list.reduce((n, f) => n + Math.max(0, least - has(f).length), 0) - (ROOM - place.size); need > 0; need--) { const m = [...place.keys()].find(m => !used(m) && has(filmOf(m)).length > least); if (m == null) break; drop(m); }
    for (let k = 0; k < each; k++) for (const f of shuffled(list)) if (has(f).length <= k) bring(oldest(momentsOf(f).filter(m => !place.has(m))));
  }
  // one that isn't on the picture makes room for another of its film
  function swap() {
    const idle = [...got].filter(m => !used(m) && momentsOf(filmOf(m)).some(o => !place.has(o))); if (!idle.length) return;
    const m = idle.reduce((p, q) => (seen.get(q) ?? 0) > (seen.get(p) ?? 0) ? q : p), next = oldest(momentsOf(filmOf(m)).filter(o => !place.has(o))); drop(m); bring(next);
  }
  function build() {
    cv = document.createElement('canvas'); cv.className = 'visuals'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv);
    gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false }); if (!gl) { broken = true; cv.remove(); return; }
    const deep = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    const program = f => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error('visuals', gl.getProgramInfoLog(p)); const u = {}; return { p, u: n => (u[n] ??= gl.getUniformLocation(p, n)) }; };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    at = { mix: program(FRAG), show: program(SHOW), films: gl.createTexture(), deep, turns: [], w: 0, h: 0 };
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, at.films); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGB565, 2304, 864, ROOM);
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, x);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); close(true); });
    got.clear(); place.clear(); supply();
  }
  function fit() {
    const k = Math.min(1, 1280 / innerWidth), w = Math.max(2, Math.round(innerWidth * k)), h = Math.max(2, Math.round(innerHeight * k)); if (w === at.w && h === at.h) return;
    at.w = cv.width = w; at.h = cv.height = h; for (const x of at.turns) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }
    at.turns = [0, 1].map(() => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, at.deep ? gl.RGBA16F : gl.RGBA8, w, h);
      for (const [n, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, n, x);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f }; });
  }

  // ---------- the music ----------
  // voices: a → b = the moment that goes and the one that comes, x = how far, w = its loudness, g = its share, push, cue = where in the moment, id = the module (null: a band of the mix)
  const voices = [0, 1, 2, 3].map(i => ({ i, id: null, a: -1, b: -1, x: 1, w: .2, g: .3, push: 0, cue: 0, n: (i * .618 + .13) % 1, due: true, last: 0, was: 0 }));
  const heat = new Map(), hits = []; let bar = -1, beat = -1, lead = voices[0], plan = PLANS[0][0], wait = [], ways = [], pace = 0, cutAt = 0, folds = 6, cutN = 0, clock = 0, spin = 0, then = 0, bands = null, tapped = null, looked = 0;
  const base = id => id.split(':')[0];
  const ping = (from, t, loud) => { if (shown && hits.length < 200) hits.push({ id: base(from), at: studio.heardAt(t), loud }); };
  studio.addEventListener('sent', e => { ping(e.detail.from, e.detail.t, e.detail.loud); if (e.detail.to) ping(e.detail.to, e.detail.t, e.detail.loud); });
  studio.addEventListener('struck', e => ping(e.detail.from, e.detail.t, 1));
  // three bands of the whole mix, 0..1, for racks with fewer than four modules to be heard
  function hear() {
    const an = studio.analyser; if (!an || !studio.running) return [0, 0, 0, 0];
    if (tapped !== an) { tapped = an; bands = new Uint8Array(an.frequencyBinCount); } an.getByteFrequencyData(bands);
    const hz = an.context.sampleRate / 2 / bands.length, mean = (lo, hi) => { let m = 0, n = 0; for (let i = Math.max(1, Math.floor(lo / hz)); i < hi / hz && i < bands.length; i++, n++) m += bands[i]; return m / Math.max(1, n) / 255; };
    return [mean(30, 140), mean(140, 700), mean(700, 3000), mean(3000, 9000)];
  }
  const jump = (v, loud) => { const now = performance.now(); if (now - v.last < 210) return; v.last = now; v.cue = (v.cue + 5 + Math.floor(Math.random() * 3) * 6) % (FRAMES * 2 - 2); v.push = Math.min(1, v.push + .35 + .5 * loud); };
  // a moment nobody shows yet, of the films that are on: of the film that has waited longest for its turn (`wait`), and not one of the other voices' if there is one
  function fresh(v) {
    const taken = new Set(voices.map(o => o.b)), busy = new Set(voices.filter(o => o !== v).map(o => filmOf(o.b))), can = [...got].filter(m => films >> filmOf(m) & 1);
    const best = can.filter(m => !taken.has(m) && !busy.has(filmOf(m))), list = best.length ? best : can.filter(m => !taken.has(m)); const all = list.length ? list : can;
    if (!all.length) return;
    const there = f => all.some(m => filmOf(m) === f); let f = wait.find(there); if (f == null) { wait = shuffled(FILMS.map((_, i) => i).filter(i => films >> i & 1)); f = wait.find(there); } wait = wait.filter(x => x !== f);
    v.a = v.b < 0 ? -1 : v.b; v.b = oldest(all.filter(m => filmOf(m) === f)); seen.set(v.b, performance.now()); v.x = 0; v.due = false; if (v.a < 0) v.a = v.b;
  }
  function listen(now, dt) {
    for (const [id, h] of heat) if (!studio.inst.has(id)) heat.delete(id); else heat.set(id, h * Math.exp(-dt * .5));
    const loud = new Map();
    for (const id of studio.inst.keys()) { const l = studio.channelOf(id)?.p.mute.value ? 0 : studio.level(id); loud.set(id, l); if (l > .02) heat.set(id, Math.max(heat.get(id) ?? 0, .3 + Math.min(.7, l * 1.5))); }
    const hot = [...heat].filter(([id, h]) => h > .12 && loud.get(id) > 0 | h > .4).sort((p, q) => q[1] - p[1]).map(x => x[0]), held = new Set(voices.map(v => v.id));
    const waiting = hot.filter(id => !held.has(id)), b = hear();
    for (const v of voices) {
      if (v.id && !((heat.get(v.id) ?? 0) > .06)) v.id = null;
      if (!v.id && waiting.length) { v.id = waiting.shift(); }
      const l = v.id ? Math.min(1, (loud.get(v.id) ?? 0) * 1.6) : b[v.i] * .8, rise = l - v.was; v.was += (l - v.was) * (l > v.was ? .5 : .08);
      if (rise > .16) jump(v, Math.min(1, rise * 1.5));                        // it got louder all at once: something was struck in there
      v.w += ((studio.running ? .12 + l : .25) - v.w) * (1 - Math.exp(-dt * 3.5));
    }
    while (hits.length && hits[0].at < now - 500) hits.shift();
    for (let i = hits.length - 1; i >= 0; i--) if (hits[i].at <= now) { const [h] = hits.splice(i, 1); heat.set(h.id, Math.max(heat.get(h.id) ?? 0, .5)); pace++;
      const v = voices.find(v => v.id === h.id); if (v) jump(v, h.loud ?? .7); if (v !== lead && now - lead.last > 600) jump(lead, (h.loud ?? .7) * .6); }        // who leads never stands still while others play
    pace *= Math.exp(-dt / 4);                                                  // about four times the notes and hits a second
  }
  function measure(now, dt) {
    const q = studio.beat.heard, t = studio.ac ? studio.ac.currentTime - (studio.ac.outputLatency || 0) : 0, h = studio.running ? q.findLast(x => x.t <= t) : null, k = h ? Math.floor(h.s / 4) : Math.floor(now / 1000);
    if (k === beat) return; const first = beat < 0; beat = k; if (first) return;
    const b = Math.floor(k / 4), at32 = k % 32; if (b !== bar) { bar = b; swap(); supply(); }
    // as busy as the music; a slow tempo has long beats, so there it goes one livelier. When the music picks up or calms down, so does the cut, within two bars
    const busy = !studio.running || calm.matches || pace < 2 ? 0 : Math.min(2, (pace < 8 ? 0 : pace < 26 ? 1 : 2) + (studio.tempo.value < 100 ? 1 : 0));
    if (at32 === 0 || at32 % 8 === 0 && !PLANS[busy].includes(plan)) plan = any(PLANS[busy]);
    if (plan.includes(at32) && now - cutAt > 400) cut(now, k);
  }
  // the lead goes on to the next voice, with a film that hasn't had its turn; on the bar the picture is put together in another way too
  function cut(now, k) {
    cutAt = now; lead = voices[(lead.i + 1) % 4]; lead.due = true; if (calm.matches) return;
    lead.n = Math.random(); const next = plan[plan.indexOf(k % 32) + 1] ?? 32, quick = next - k % 32 < 3;
    if (k % 4 === 0) { cutN = (cutN + 1) % 97; folds = any([4, 5, 6, 8, 10, 12].filter(n => n !== folds)); }
    // a run of quick cuts is seen best on whole films
    if (quick) shape = WHOLE; else if (k % 4 === 0) { if (!ways.length) ways = shuffled(SHAPES); if (ways[0] === shape) ways.push(ways.shift()); shape = ways.shift(); }
  }
  // a moment runs forth and back, one way in four beats
  const frame = (v, m) => { const f = ((clock * FRAMES + v.cue + v.i * 7) % (FRAMES * 2 - 2)), fold = x => (x < FRAMES ? x : FRAMES * 2 - 2 - x), i = Math.floor(f); return [place.get(m) ?? 0, fold(i % (FRAMES * 2 - 2)), fold((i + 1) % (FRAMES * 2 - 2)), f - i]; };

  function paint(now) {
    if (!allowed()) { turn(); return; }
    const dt = Math.min(.1, Math.max(.001, (now - then) / 1000)); then = now; fit();
    if (now - looked > 30) { listen(now, (now - looked) / 1000 > .2 ? .03 : (now - looked) / 1000); looked = now; }
    measure(now, dt); const slow = calm.matches ? .3 : 1; clock += dt * slow * (studio.running ? studio.tempo.value / 240 : .12); 
    let all = 0; for (const v of voices) { if (v.due || v.b < 0) fresh(v); v.x = Math.min(1, v.x + dt / (calm.matches || pace < 8 ? .7 : .12)); v.push *= Math.exp(-dt * 4.5); v.g += ((v === lead ? 1 : .16 + .45 * v.w) - v.g) * (1 - Math.exp(-dt * (calm.matches || pace < 8 ? 3 : 10))); all += v.g * v.g; }
    spin += dt * slow * (.05 + .10 * voices.reduce((m, v) => m + v.push * .25, 0));
    const [from, to] = at.turns, m = at.mix, S = voices.map(v => [v.x * v.x * (3 - 2 * v.x), v.b < 0 ? 0 : v.g * v.g / all, calm.matches ? 0 : v.push, v.n]).flat();
    gl.useProgram(m.p); gl.viewport(0, 0, at.w, at.h); gl.bindFramebuffer(gl.FRAMEBUFFER, to.f);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform1i(m.u('last'), 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, at.films); gl.uniform1i(m.u('films'), 0);
    gl.uniform2f(m.u('size'), at.w, at.h); gl.uniform1f(m.u('time'), now / 1000 * slow % 5000); gl.uniform1f(m.u('look'), look === MIX ? shape : look); gl.uniform1f(m.u('folds'), folds); gl.uniform1f(m.u('turn'), spin); gl.uniform1f(m.u('cut'), cutN);
    gl.uniform1f(m.u('follow'), 1 - Math.exp(-dt / .12)); gl.uniform4fv(m.u('a'), voices.map(v => frame(v, v.a)).flat()); gl.uniform4fv(m.u('b'), voices.map(v => frame(v, v.b)).flat()); gl.uniform4fv(m.u('s'), S);
    if (got.size) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    at.turns.reverse(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(at.show.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, to.t); gl.uniform1i(at.show.u('last'), 1); gl.uniform1f(at.show.u('time'), now / 1000 % 100); gl.uniform1f(at.show.u('gain'), 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (got.size >= Math.min(4, MOMENTS) && !cv.classList.contains('in')) { cv.classList.add('in'); covered = setTimeout(() => cover(true), 1300); }
  }
  // once the films cover everything, what lies under them rests
  let covered = 0; const cover = x => { clearTimeout(covered); document.body.classList.toggle('visualising', x); backdrop.rest(x); };
  const loop = now => { raf = requestAnimationFrame(loop); paint(now); };
  function turn() {
    const want = open && on && allowed() && !broken; tell(); if (want === shown) return; shown = want;
    if (want) { if (!gl) build(); if (broken) { shown = false; return; } clearTimeout(gone); then = looked = performance.now(); raf = requestAnimationFrame(loop); }
    else { cancelAnimationFrame(raf); cover(false); hits.length = 0; cv?.classList.remove('in'); gone = setTimeout(() => close(), 20000); }          // it keeps the pictures for a moment, in case it's opened again
  }
  let gone = 0;
  function close(lost = false) { clearTimeout(gone); cancelAnimationFrame(raf); if (!gl) return; if (lost) { shown = false; cover(false); } else gl.getExtension('WEBGL_lose_context')?.loseContext(); cv.remove(); cv = gl = at = null; got.clear(); place.clear(); for (const v of voices) { v.a = v.b = -1; v.due = true; } if (lost) broken = true; }
  tell();
  return { view(x) { open = x; turn(); }, get shown() { return shown; }, paint, voices, get now() { return { shape, pace, plan, lead: lead.i, film: FILMS[filmOf(lead.b)]?.[0] }; }, set shape(x) { shape = x; }, set look(x) { look = x; tell(); }, get look() { return look; }, get at() { return at; }, get gl() { return gl; }, get got() { return got.size; }, again: turn };
}
