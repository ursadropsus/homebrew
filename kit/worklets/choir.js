// CHOIR's sound: up to fifteen women, each a stack of overtones shaped by her own mouth, in three parts (top, middle, low), and one breath behind all of them.
// Three ways of singing were sketched, and the user wanted all three, so VOICES travels through them: 0 breath (more air than voice), 0.5 many (a big round choir),
// 1 open (open throats, pressed, almost a screech). WAVER is the shake of a held note: one hand shakes them all, so they're nearly together, and it brightens as it grows.
//   { set: { voices, waver, pace, mouth, flick, glide } } · { on: { hz: [top, middle, low], at, loud, tie } } (tie: somebody is singing already, so they slide there) · { off: { at } } · 'hush'
// Reports { amp, waver, open, hz, bend: how far each singer is from her note now (half-tones) } 30 times a second, for the picture.
const N = 15, TOP = 25, TAU = 2 * Math.PI, F = 5, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
// oh and eh: [Hz, width, loudness] of what rings in the mouth
const OH = [[500, 90, 1], [920, 110, .7], [2700, 200, .16], [3500, 260, .1], [4500, 400, .04]], EH = [[760, 110, 1], [1750, 160, .62], [2900, 220, .5], [3700, 280, .34], [4800, 450, .12]];
// breath, many, open. slope: how fast overtones fall · air · press: how tight the throat · spread: out of tune by (cents) · lead: s to slide · flick · more: the six extra singers · trim: equally loud (measured)
const WAYS = { slope: [1.25, 1.5, .55], air: [.16, .03, .015], press: [.35, .15, 1], spread: [12, 16, 9], lead: [.09, .16, .045], flick: [.5, .25, 1], more: [0, 1, 0], trim: [1.32, 1.14, .9] };

class Choir extends AudioWorkletProcessor {
  constructor({ processorOptions: { set = {}, notes = [] } = {} }) {
    super(); let seed = 11; const dice = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }, bell = () => Math.sqrt(-2 * Math.log(1 - dice() * .9999)) * Math.cos(TAU * dice()); this.dice = dice;
    this.k = { voices: .5, waver: 0, pace: 5.3, mouth: .3, flick: .5, glide: .5, ...set }; this.s = { ...this.k }; this.q = []; this.at = -1e9; this.gate = 0; this.loud = 1; this.lift = 0; this.tell = 0;
    this.who = Array.from({ length: N }, (_, i) => { const seat = i < 9 ? i / 8 : (i - 8.5) / 6, p = (seat - .5) * 1.3 + (i < 9 ? 0 : .04), g = [1, .8, .7][i % 3]; return { part: i % 3, size: 1 + clamp(bell(), -2, 2) * .035, off: clamp(bell(), -2, 2), rate: clamp(bell(), -2, 2) * .4, ph: dice() * 1.2, late: dice() * .05, l: g * Math.cos((p + 1) * Math.PI / 4), r: g * Math.sin((p + 1) * Math.PI / 4), semi: null, near: 0, goal: 0, since: 9, flicks: false, amp: 0, drift: 0, slow: 0, c: new Float64Array(TOP), s: new Float64Array(TOP), g: new Float64Array(TOP), bend: 0 }; });
    for (const v of this.who) for (let k = 0; k < TOP; k++) { const a = dice() * .4; v.c[k] = Math.cos(a); v.s[k] = Math.sin(a); }
    this.air = [0, 1].map(() => Array.from({ length: 4 }, () => ({ x1: 0, x2: 0, y1: 0, y2: 0 }))); this.deep = [0, 0]; this.airs = 0; this.own = new Float64Array(128);
    this.port.onmessage = ({ data }) => this.hear(data); notes.forEach(m => this.hear(m));
  }
  hear(m) { if (m === 'stop') this.dead = true; else if (m.set) Object.assign(this.k, m.set); else if (m === 'hush') { this.q = []; this.gate = 0; } else { const x = m.on ?? m.off; this.q.push({ f: Math.round(x.at * sampleRate), ...m }); this.q.sort((a, b) => a.f - b.f); } }
  due(m) {
    if (m.off) { this.gate = 0; return; } const { hz, loud = 1, tie } = m.on; this.gate = 1; this.loud = loud;
    for (const v of this.who) { const semi = 12 * Math.log2(hz[v.part] / 440), fresh = v.semi == null || (!tie && v.amp < .05); if (Math.abs(semi - v.goal) > .01 || !tie) { v.flicks = this.dice() < .8; v.since = -v.late; } v.goal = semi; if (fresh) { v.semi = v.near = semi; } }
  }
  process(_, [out]) {
    if (this.dead) return false;      // its module is gone
    const L = out[0], R = out[1] ?? out[0], n = L.length, sr = sampleRate, dt = n / sr, { s, k } = this; this.at = Math.max(this.at + n, currentFrame);
    while (this.q.length && this.q[0].f < this.at + n) this.due(this.q.shift());
    for (const id in s) s[id] += ((k[id] ?? 0) - s[id]) * (1 - Math.exp(-dt / .045));
    const at = clamp(s.voices) * 2, i0 = Math.min(1, Math.floor(at)), x = at - i0, way = id => mix(WAYS[id][i0], WAYS[id][i0 + 1], x), slope = way('slope'), press = way('press'), more = way('more'), trim = way('trim') * .06, wav = clamp(s.waver), open = clamp(s.mouth + wav * .65);
    const fx = OH.map((o, j) => o.map((v, q) => mix(v, EH[j][q], open))), slide = 1 - Math.exp(-dt / (way('lead') * .6 * 2 ** (5 * (s.glide - .5)))), depth = .1 + 1.25 * wav, up = 1 - Math.exp(-dt / .07), down = 1 - Math.exp(-dt / .13); let all = 0;
    for (let i = 0; i < N; i++) {
      const v = this.who[i], here = i < 9 ? 1 : more, was = v.amp; v.since += dt; const want = this.gate && v.since >= 0 ? 1 : this.gate ? v.amp : 0; v.amp += (want - v.amp) * (want > v.amp ? up : down); if (v.amp < 1e-4 && !want) { v.amp = 0; v.bend = 0; if (!was) continue; }
      if (v.since >= 0) { v.near += (v.goal - v.near) * slide * 1.6; v.semi += (v.near - v.semi) * slide * 1.6; }
      v.slow += (this.dice() - .5 - v.slow) * dt * 9; v.drift += (v.slow - v.drift) * dt * 9; v.ph += TAU * (s.pace + v.rate + 1.3 * wav) * dt; if (v.ph > TAU) v.ph -= TAU;
      const shake = Math.sin(v.ph), drift = clamp(v.drift * 22, -2.5, 2.5), f = v.flicks ? 3.2 * s.flick * way('flick') * Math.exp(-(((v.since - .09) / .035) ** 2)) : 0; v.bend = depth * shake + f + (v.semi - v.goal);
      const hz = 440 * 2 ** ((v.semi + depth * shake + f + drift * .06 + v.off * way('spread') / 100) / 12), bright = clamp(press * .5 + .5 * wav + .12 * shake * wav, 0, 1.2), loud = v.amp * here * trim * (.55 + .45 * this.loud) * (.62 + .38 * wav) * (1 + .22 * wav * Math.sin(v.ph + .6)) * (1 + .05 * drift), fall = slope * (1.25 - .55 * Math.min(1, bright));
      all += v.amp * here; const { c, s: S, g } = v, l = v.l, r = v.r, own = this.own.length < n ? (this.own = new Float64Array(n)) : this.own; own.fill(0, 0, n);
      for (let h = 1; h <= TOP; h++) {
        const q = h - 1, fh = hz * h; let e = 0;
        if (fh < 11000 && loud > 0) { for (let j = 0; j < F; j++) { const z = fx[j]; let mid = z[0] * v.size; if (!j && mid < hz * 1.02) mid = hz * 1.02; const d = (fh - mid) / (z[1] * 1.3); e += z[2] * (j > 1 ? 1 + bright * 1.6 : 1) / Math.sqrt(1 + d * d); } e *= loud * Math.pow(h, -fall); }
        let a = g[q]; g[q] = e; if (a < 1e-6 && e < 1e-6) continue;
        // each sample of a sine from the two before it (one multiplication), and where it is by the end of the block straight from the angle: this loop is most of the work
        const w = TAU * fh / sr, two = 2 * Math.cos(w), cn = Math.cos(w * n), sn = Math.sin(w * n), da = (e - a) / n, ca = c[q], sa = S[q], co = ca * cn - sa * sn, si = ca * sn + sa * cn; let y1 = sa, y2 = sa * two / 2 - ca * Math.sin(w);
        for (let t = 0; t < n; t++) { const y = two * y1 - y2; y2 = y1; y1 = y; a += da; own[t] += y * a; }
        const fix = 1.5 - .5 * (co * co + si * si); c[q] = co * fix; S[q] = si * fix;      // turning arrows stay one long
      }
      if (R === L) for (let t = 0; t < n; t++) L[t] += own[t] * l; else for (let t = 0; t < n; t++) { L[t] += own[t] * l; R[t] += own[t] * r; }
    }
    // air through the same mouths
    const air = way('air') * trim * 10 * Math.min(1, all / 9) * (.62 + .38 * wav) * (.55 + .45 * this.loud), was = this.airs; this.airs = air;
    if (air > 1e-6 || was > 1e-6) for (const [side, O] of R === L ? [[0, L]] : [[0, L], [1, R]]) {
      const set = this.air[side].map((f, j) => { const z = fx[j + 1], w = TAU * z[0] / sr, al = Math.sin(w) * z[1] * 2.2 / z[0]; return { f, b: al / (1 + al) * z[2] ** .6, a1: -2 * Math.cos(w) / (1 + al), a2: (1 - al) / (1 + al) }; });
      for (let t = 0; t < n; t++) {
        const x = (this.dice() * 2 - 1); let y = 0; this.deep[side] += (x - this.deep[side]) * .035; y += this.deep[side] * .75;
        for (const { f, b, a1, a2 } of set) { const o = b * (x - f.x2) - a1 * f.y1 - a2 * f.y2; f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = o; y += o; }
        O[t] += y * (was + (air - was) * t / n);
      }
    }
    for (const O of R === L ? [L] : [L, R]) for (let t = 0; t < n; t++) { const y = O[t]; O[t] = y === y ? (Math.abs(y) > .7 ? Math.sign(y) * (.7 + .3 * Math.tanh((Math.abs(y) - .7) / .3)) : y) : 0; }
    if ((this.tell += n) > sr / 30) { this.tell = 0; const amp = this.who.slice(0, 9).map(v => v.amp); if (all > .01 || this.told) { this.told = all > .01; this.port.postMessage({ amp, waver: wav, open, voices: clamp(s.voices), bend: this.who.slice(0, 9).map(v => v.bend) }); } }
    return true;
  }
}
registerProcessor('hb-choir', Choir);
