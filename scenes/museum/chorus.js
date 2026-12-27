// MUSEUM, when a CHOIR sings: a layer of its own over the painted hall (the user, 2026-12-28: "outsized"). The masks of the CHOIR module rise out of the water as holograms, as high as the note:
// one huge face for the note that's played, one beside it for each of the other two parts, so a chord is seen as heights; six more behind them as more throats open; a second CHOIR has three of its own.
// A sheet of light lies in the hall at the height of the note and climbs pillars and tree with it. What it does to tank, runner and stones is in action.js (`sung`).
// This is the only thing here that isn't painted over (`last` in stage-worker.js): digital on top of oil. Only numbers and a shader here; the mask's shape is the module's own (high() in devices/bodies/choir/parts.py).
const { sin, cos, min, max, abs, exp, sqrt, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, k) => a + (b - a) * k, ease = (r, dt) => 1 - exp(-r * dt), blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const FACES = 15, GHOSTS = 3;
const COLD = [.22, .56, 1], MANY = [.30, 1, .86], OPEN = [1, .26, .30], OTHER = [.78, .56, 1];
// where they are: x, y in the hall, half as high as they are (m), which part they sing
const LOFT = [[.4, 31, 5.0, 0], [-4.9, 33, 3.0, 1], [5.3, 33, 3.0, 2], [-2.6, 36, 1.9, 1], [3.4, 36, 1.9, 2], [-7.6, 35, 1.9, 0], [8.2, 35, 1.9, 0], [-10.4, 36, 1.7, 2], [11.0, 36, 1.7, 1]], FAR = [[.3, 37, 2.3, 0], [-6.2, 37, 2.0, 1], [6.8, 37, 2.0, 2]];
const height = hz => clamp(Math.log2(hz / 131) / 2.5, -.25, 1.1), up = (p, half) => 1.2 + p * 11.2 + (5 - half) * .35;

export class Chorus {
  s = 0; p = .3; waver = 0; voices = .5; rise = 0; amp = new Float32Array(12); jaw = new Float32Array(12); bend = new Float32Array(12); at = new Float32Array(12).fill(.2); past = []; list = []; told = -9; beatAt = 0; tear = 0; was = null;
  // [{ amp: nine numbers, hz: [high, middle, low], waver, voices, open, bend: nine }], the one that is played first, about 20 times a second
  tell(list, now) { this.list = list ?? []; this.told = now; }
  step(dt, now, t) {
    if (now - this.told > .4) this.list = []; const [one, two] = this.list, sum = c => (c ? clamp(c.amp.reduce((a, v) => a + v, 0) / 9 * 1.5) : 0), a = sum(one), b = sum(two) * (.30 + .55 * (two?.voices ?? 0)), want = max(a, b), lead = a > .04 || !two ? one : two;
    this.s += (want - this.s) * ease(want > this.s ? 3.6 : 1.5, dt); if (this.s < .002 && !want) this.s = 0;
    if (lead) { const p = height(lead.hz[0]), old = this.p; this.p += (p - this.p) * ease(7, dt); this.rise += ((this.p - old) / max(dt, .001) - this.rise) * ease(9, dt); if (this.was != null && abs(p - this.was) > .02) this.tear = 1; this.was = p; this.waver += (lead.waver - this.waver) * ease(6, dt); this.voices += (lead.voices - this.voices) * ease(4, dt); } else { this.rise *= exp(-dt * 4); if (want < .02) this.was = null; }
    this.tear *= exp(-dt * 5);
    for (let i = 0; i < 12; i++) { const far = i > 8, c = far ? two : one, k = far ? (i - 9) * 3 : i, on = far || i < 3 ? 1 : clamp((this.voices - .10 - .13 * ((i - 3) >> 1)) / .15), v = clamp((c?.amp[k] ?? 0) * 1.4) * on, part = far ? FAR[i - 9][3] : LOFT[i][3]; this.amp[i] += (v - this.amp[i]) * ease(v > this.amp[i] ? 7 : 2.6, dt); this.jaw[i] += (v * (5 + 13 * (c?.open ?? 0) + 6 * (c?.voices ?? 0)) - this.jaw[i]) * ease(16, dt); this.bend[i] += (clamp(c?.bend[k] ?? 0, -2, 2) * v - this.bend[i]) * ease(26, dt); if (c) { const h = height(c.hz[part]); this.at[i] = this.amp[i] < .03 ? h - .12 : this.at[i] + (h - this.at[i]) * ease(7 - (i % 3), dt); } }
    this.past.push(this.at[0]); if (this.past.length > 30) this.past.shift(); this.t = t;
  }
  get tint() { return this.voices < .5 ? blend(COLD, MANY, this.voices * 2) : blend(MANY, OPEN, this.voices * 2 - 1); }
  // at(p): metres → picture, half(r, p): metres → share of the picture's height
  values(at, half) {
    const f = new Float32Array(FACES * 4), g = new Float32Array(FACES * 4), t = this.t ?? 0; const put = (i, [x, y, r, part], h, a, k, hue) => { const p = [x + .25 * sin(t * .31 + i * 2), y, up(h, r) + .16 * sin(t * .7 + i)], q = at(p); f.set([q[0], q[1], half(r, p), a], i * 4); g.set([this.jaw[k], (i ? -Math.sign(x) * .30 : 0) + .16 * sin(t * .43 + i * 1.7) + this.bend[k] * .05, this.bend[k], hue], i * 4); };
    LOFT.forEach((q, i) => put(i, q, this.at[i], this.amp[i], i, 0)); FAR.forEach((q, i) => put(9 + i, q, this.at[9 + i], this.amp[9 + i] * .62, 9 + i, 1));
    for (let i = 0; i < GHOSTS; i++) { const h = this.past[max(0, this.past.length - 1 - (i + 1) * 6)] ?? this.at[0], off = clamp(abs(h - this.at[0]) * 9); put(12 + i, LOFT[0], h, this.amp[0] * off * (.42 - .11 * i), 0, 0); }      // where the great one was a moment ago
    return { faces: f, looks: g, sung: this.s, choirC: this.tint, otherC: OTHER, sheet: up(this.p, 5) + .15 * sin(t * 1.1), quiver: this.waver * this.s, tear: this.tear, hum: [this.s, 2.2 + 4.2 * this.p], shoreAt: at([0, 31, 0])[1] };
  }
}

// ---------- the mask, once, as a picture: which way it faces (r, g), how high (b), and whether there is a line, a mark or a lip (a: .5 plain, 1 drawn, 0 nothing) ----------
export const WIDE = 96, TALL = 128;                                         // what the picture shows, in the mask's own px
export function maskPicture(k = 3) {
  const W = WIDE * k, H = TALL * k, bell = (x, w) => exp(-((x / w) ** 2)), FW = 40, FH = 56, MY = 27, half = v => sqrt(max(0, 1 - abs(v) ** 2.3)) * (1 - .3 * max(0, -v) ** 1.4), z = new Float32Array(W * H), out = new Uint8Array(W * H * 4);
  const high = (x, y) => { const v = y / FH; if (abs(v) >= 1) return 0; const r = abs(x) / FW / max(.02, half(v)), a = abs(x); if (r >= 1) return 0; let h = 30 * (1 - r ** 2.6) ** .6 * (1 - abs(v) ** 5) ** .5;
    h += 13 * bell(x, 5.2 + 2.5 * max(0, (8 - y) / 24)) / (1 + exp((y - 14) / 5)) / (1 + exp((-11 - y) / 1.8)) * (.55 + .45 * clamp((18 - y) / 28)) + 3.2 * bell(a - 6.5, 3.2) * bell(y + 8, 3.6) + 4.2 * bell(y - 19, 5) * bell(a - 15, 13) - 7.5 * bell(a - 16, 9) * bell(y - 9, 6.5) + 6 * bell(a - 16, 8) * bell(y - 6.5, 5) - 2.2 * bell(a - 16, 9.5) * bell(y - 3.2 + .018 * (a - 16) ** 2, .9);
    return max(0, h + 3.4 * bell(a - 22, 9) * bell(y + 8, 9) + 3.6 * bell(x, 11) * bell(y + MY - 4.5, 3) + 4.4 * bell(x, 9.5) * bell(y + MY + 5, 3.4) - 2 * bell(x, 9) * bell(y + MY + 11, 3) + 3 * bell(x, 11) * bell(y + MY + 19, 6)); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) z[j * W + i] = high((i + .5) / k - WIDE / 2, TALL / 2 - (j + .5) / k);
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    const n = j * W + i, x = (i + .5) / k - WIDE / 2, y = TALL / 2 - (j + .5) / k, a = abs(x); if (!z[n]) continue; const dx = (z[n + 1] - z[n - 1]) * k / 2, dy = (z[n - W] - z[n + W]) * k / 2, l = Math.hypot(dx, dy, 1);
    const lip = (a < 10.5 && y + MY > 0 && y + MY < 5.2 - .035 * x * x + 1.1 * bell(a - 3, 2.4)) || (a < 9.5 && y + MY <= 0 && y + MY > -6.4 + .045 * x * x), line = a > 7 && a < 26 && abs(y - 3.2 + .018 * (a - 16) ** 2) < 1, mark = bell(a - 15, 4.6) > .55 && abs(y - 33) < 2.7 - .1 * (a - 15) ** 2;
    out.set([128 - dx / l * 127, 128 - dy / l * 127, z[n] * 5.5, lip || line || mark ? 255 : 128], n * 4);
  }
  return { W, H, data: out };
}

// how high up in the hall a line of sight meets stone: a pillar, the end wall, or the wall behind the pillars
export const STONE = `
float upon(vec3 way) { float s = way.x > 0. ? 1. : -1., a = (s * 6.28 - eye.x) / way.x, b = wallY / way.y; if (a > 0. && a < b) { float y = way.y * a, k = abs(mod(y - 6.3, 6.6) - 3.3); return eye.z + way.z * (k < .66 && y > 9. ? a : min((s * 12.3 - eye.x) / way.x, b)); } return eye.z + way.z * b; }`;
export const last = `
uniform sampler2D actors, mask; uniform vec4 faces[${FACES}], looks[${FACES}]; uniform vec3 choirC, otherC, eye; uniform float sung, sheet, quiver, tear, shoreAt, wallY;
${STONE}
vec4 skin(vec2 u) { vec2 q = vec2(u.x / ${WIDE}. + .5, .5 - u.y / ${TALL}.); return any(greaterThan(abs(q - .5), vec2(.5))) ? vec4(.5, .5, 0., 0.) : texture(mask, q); }
bool chin(vec2 u) { return u.y < -27. && abs(u.x) < 15. + .5 * (-27. - u.y); }
void main() {
  vec2 q = look(.3), A = vec2(aspect, 1), s = q; vec3 way = ray(q), c = vec3(0); float there = 1., veil = 0., clear_ = 1. - .88 * texture(actors, q).a, stone = texture(hall, q).a;
  // under the waterline they hang upside down, broken by the waves
  if (q.y > shoreAt) { float d = q.y - shoreAt; s = vec2(q.x + (noise(vec2(q.x * 34., q.y * 190. - t * 1.6)) - .5) * (.012 + d * .10), shoreAt - d * .92 + (noise(vec2(q.x * 21. + 5., q.y * 130. - t * 1.2)) - .5) * .02); there = .95 * exp(-d * 2.6) * (1. - stone); }
  { float s_ = way.x > 0. ? 1. : -1., a = (s_ * 6.28 - eye.x) / way.x; if (a > 0. && way.y * a < 31.) { float y = way.y * a; there *= abs(mod(y - 6.3, 6.6) - 3.3) < .66 ? .10 : .55; } }      // the pillars stand before them
  for (int i = 0; i < ${FACES}; i++) {
    vec4 f = faces[i], g = looks[i]; if (f.w < .008) continue; vec2 e = (s - f.xy) * A / f.z * 56.; e.y = -e.y; if (abs(e.x) > 66. || abs(e.y) > 86.) continue; bool ghost = i >= ${FACES - GHOSTS};
    // the voice shakes every line of it, a new note tears it
    float row = floor(e.y / 3.), n = float(i); e.x += sin(e.y * .13 + t * 8. + n) * quiver * 2.3 + g.z * 1.2 * sin(e.y * .31 + n) + (hash(vec2(row, n + floor(t * 10.))) - .5) * tear * 16. * step(.62, hash(vec2(floor(e.y / 9.), n + 3.)));
    float cy = cos(g.y), sy = sin(g.y); vec2 u = e; for (int k = 0; k < 3; k++) u.x = (e.x - (skin(u).b * 46. - 18.) * sy) / cy;      // its head turns: what is high moves further
    vec2 low = u + vec2(0., g.x); vec4 m; float mouth = 0.; if (chin(low)) m = skin(low); else if (chin(u)) { m = vec4(.5, .5, 0., 0.); mouth = 1.; } else m = skin(u);
    vec3 hue = mix(choirC, otherC, g.w); float in_ = smoothstep(.1, .4, m.a), ink = smoothstep(.62, .9, m.a); vec2 nn = (m.rg * 2. - 1.) * 1.004; float nz = sqrt(max(0., 1. - dot(nn, nn))), rim = pow(1. - nz, 1.5), lit = .5 + .5 * dot(vec3(nn, nz), normalize(vec3(.35, -.55, .6)));
    float fine = f.z / px / 56. * 1.7, wave = e.y + m.b * 15., lines = pow(.5 + .5 * cos(wave * 2.1 - t * 2.4), 3.), mesh_ = pow(.5 + .5 * cos((u.x + m.b * 5.) * 1.3), 14.) * .35;      // lines that lie on the face like the light of a scanner
    float v = in_ * (.055 + (lines * smoothstep(1.2, 2.6, fine) + .30 * (1. - smoothstep(1.2, 2.6, fine)) + mesh_) * (.16 + .62 * lit * lit) + .95 * rim + ink * .95) * smoothstep(0., .5, f.w + .5 * noise(vec2(e.y * .35, t * .8 + n)) - .22 * (1. - f.w));
    hue = mix(hue, vec3(.72, .34, 1.), clamp(nn.x * .5 + .08, 0., .42)); if (ghost) { v = in_ * (rim * .9 + lines * .12); }
    if (!ghost) veil = max(veil, in_ * f.w * (i == 0 ? .62 : .45));      // it dims what is behind it
    c += hue * v * f.w * (i == 0 ? 1. : .85); c += mouth * hue * f.w * .62 * exp(-u.x * u.x * .016) * (.35 + .65 * lines);
    if (!ghost) { float under_ = -56. - e.y; if (under_ > 0.) c += hue * f.w * .05 * exp(-under_ * .06) * exp(-abs(e.x) * .05); }
    // round the great one: a ring that beats as she wavers, and another, marked like a dial, that turns with the note
    if (i == 0) { vec2 o_ = (s - f.xy) * A / f.z; float r = length(o_), an = atan(o_.y, o_.x), w = 1.30 + quiver * .07 * sin(an * 9. + t * 7.), thin = 1.6 * px / f.z; c += hue * f.w * (exp(-pow((r - w) / thin, 2.)) * .8 + exp(-abs(r - w) * 22.) * .10);
      float turn_ = an + sheet * .5 + t * .06, tick = step(.80, fract(turn_ * 72. / 6.28318)) * smoothstep(1.375, 1.38, r) * smoothstep(1.44, 1.435, r); c += hue * f.w * tick * .55; }
  }
  // the ring reaches further than a mask: once more for what the box above cut off
  { vec4 f = faces[0]; vec2 o_ = (s - f.xy) * A / f.z; if (f.w > .008 && (abs(o_.x) * 56. > 66. || abs(o_.y) * 56. > 86.)) { float r = length(o_), an = atan(o_.y, o_.x), w = 1.30 + quiver * .07 * sin(an * 9. + t * 7.), thin = 1.6 * px / f.z, turn_ = an + sheet * .5 + t * .06; c += choirC * f.w * (exp(-pow((r - w) / thin, 2.)) * .8 + exp(-abs(r - w) * 22.) * .10 + step(.80, fract(turn_ * 72. / 6.28318)) * smoothstep(1.375, 1.38, r) * smoothstep(1.44, 1.435, r) * .55); } }
  c *= there;
  // the sheet of light, as high as the note: a sharp line where it cuts through stone
  if (stone > .5) { float z = upon(way), h = sheet + quiver * .35 * sin(q.x * 60. + t * 8.), w = abs(z - h); c += choirC * sung * (exp(-w * w * 160.) * .85 + exp(-w * 2.6) * .10); }
  c *= clear_; float top_ = max(c.r, max(c.g, c.b)); o = vec4(min(c, 1.25), clamp(max(top_ * .5, veil * there * clear_), 0., .8)); }`;
