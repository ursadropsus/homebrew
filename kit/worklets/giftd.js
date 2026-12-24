// A glass globe full of what was just heard. It always remembers the last seconds of what goes through it; shaken, those seconds are thrown up as flakes: every flake is a small piece of them,
// thick and wild at first, then fewer, longer and softer, and each one that lands rings like thin ice, on a note it was given. Nothing repeats: it is over when the last flake is down.
// Messages: { set } · { shake: strength 0..1, t } · { tones: [hz, ...] } what ice may ring on · { grid: { t, dur } } where the next 16th is · 'hush' · 'stop'
// It reports 30 times a second { e: how much is in the air, lv: how loud the flakes are, land: [[time, pan, how strong], ...] }.
import { Hall, Two, lp } from './space.js';
const KEEP = 8, VOICES = 44, RINGS = 14, TAU = Math.PI * 2, HANN = Float32Array.from({ length: 1025 }, (_, i) => 0.5 - 0.5 * Math.cos(TAU * i / 1024)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

class Tape8 {      // the last seconds, written round and round
  constructor() { this.n = Math.ceil(KEEP * sampleRate); this.l = new Float32Array(this.n); this.r = new Float32Array(this.n); this.w = 0; this.full = 0; }
  put(l, r) { this.l[this.w] = l; this.r[this.w] = r; if (++this.w === this.n) this.w = 0; if (this.full < this.n) this.full++; }
}

class Globe extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    this.k = { on: 1, mix: 0.5, always: 0.15, settle: 6, flake: 0.4, up: 0.45, ice: 0.5, far: 0.35, time: 1, ...processorOptions.set }; this.v = { ...this.k };
    this.live = new Tape8(); this.held = new Tape8(); this.storm = false; this.at = 0; this.e = 0; this.goal = 0; this.next = 0; this.land = 0; this.turn = 0; this.q = [];
    this.voices = Array.from({ length: VOICES }, () => ({ on: false })); this.rings = Array.from({ length: RINGS }, () => ({ a: 0 })); this.ringAt = 0;
    this.tones = processorOptions.tones ?? [1046.5, 1174.7, 1318.5, 1568, 1760]; this.grid = { t: 0, dur: 0.125 }; this.env = 0; this.inn = 0; this.lands = []; this.count = 0; this.lv = 0;
    this.hall = new Hall(5); this.hall.set(5, 6200); this.cut = [new Two('high', 170), new Two('high', 170)]; this.wind = new Two('band', 900, 1.2); this.gust = 0;
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') this.dead = true; else if (m === 'hush') { this.e = this.goal = 0; this.q = []; }
      else if (m.set) Object.assign(this.k, m.set); else if (m.tones) this.tones = m.tones; else if (m.grid) this.grid = m.grid; else if (m.shake) this.q.push(m);
    };
    for (const m of processorOptions.first ?? []) this.q.push(m);
  }
  shake(v) {
    // enough was heard since the last time: that is what flies now. Shaken again at once, the same flakes go up again
    if (this.live.full > sampleRate * 1.2 && this.inn > 0.0008) { [this.live, this.held] = [this.held, this.live]; this.live.full = this.live.w = 0; this.storm = true; }
    this.goal = Math.min(1, Math.max(this.goal, this.e) + v * 0.75); this.next = 0; this.land = 0;
  }
  // one flake. e: how wild it is in there
  flake(e, now) {
    const v = this.voices.find(x => !x.on); if (!v) return; const from = this.storm && this.held.full > 4000 ? this.held : this.live; if (from.full < 6000) return;
    const long = (0.035 + 0.40 * this.v.flake ** 1.6) * (1 - 0.6 * e) * (0.7 + 0.6 * Math.random()), n = Math.round(long * sampleRate), r = Math.random(), up = this.v.up;
    let rate = r < up * 0.75 ? 2 : r < up * 1.05 - 0.05 ? 4 : r > 0.95 ? 0.5 : 1; const room = from.full - n * rate - 64; if (room < 0) rate = 1; if (from.full - n * rate - 64 < 0) return;
    const back = Math.random() < e * 0.45, a = this.turn + (Math.random() - 0.5) * 2.2, pan = Math.sin(a) * (0.35 + 0.6 * e), deep = 0.5 + 0.5 * Math.cos(a), p = (pan + 1) * Math.PI / 4;
    // from the newest seconds when it only snows a little, from anywhere when it was shaken. Several looks: a flake with nothing on it is no use
    let start = 0, best = -1; for (let i = 0; i < 4; i++) { const s = Math.random() * Math.max(1, from.full - n * rate - 64) * (this.storm ? 1 : 0.6) + n * rate + 32, k = this.loud(from, s - n * rate * 0.5); if (k > best) { best = k; start = s; } }
    Object.assign(v, { on: true, from, pos: ((from.w - start + (back ? n * rate : 0)) % from.n + from.n) % from.n, step: back ? -rate : rate, i: 0, n, gl: Math.cos(p) * (0.5 + 0.5 * deep), gr: Math.sin(p) * (0.5 + 0.5 * deep), g: rate > 1 ? 0.62 : rate < 1 ? 0.8 : 1 });
  }
  loud(b, back) { let s = 0; for (let i = 0; i < 6; i++) s = Math.max(s, Math.abs(b.l[((b.w - Math.round(back) + i * 37) % b.n + b.n) % b.n])); return s; }
  // one that has come down: a ping of ice
  ring(t, e) {
    const r = this.rings[this.ringAt = (this.ringAt + 1) % RINGS], hz = this.tones[Math.random() * this.tones.length | 0], pan = (Math.random() * 2 - 1) * 0.8, p = (pan + 1) * Math.PI / 4, g = (0.45 + 0.55 * Math.random()) * (0.55 + 0.45 * e);
    Object.assign(r, { t, hz, a: g * (1320 / Math.max(900, hz)) ** 0.7, b: 0.5 * g, c: 0.22 * g, p1: 0, p2: 0, p3: 0, d1: Math.exp(-1 / (sampleRate * (0.55 + 0.7 * Math.random()))), d2: Math.exp(-1 / (sampleRate * 0.16)), d3: Math.exp(-1 / (sampleRate * 0.035)), gl: Math.cos(p), gr: Math.sin(p), in: 0 });
    this.lands.push([t, pan, g]);
  }
  process([input], [out]) {
    if (this.dead) return false;
    const L = out[0], R = out[1] ?? out[0], n = L.length, a = input?.[0], b = input?.[1] ?? a; this.at = Math.max(this.at, currentFrame); const now = this.at / sampleRate, end = now + n / sampleRate, { v, k } = this;
    for (const x in v) v[x] += ((k[x] ?? 0) - v[x]) * 0.05;
    while (this.q[0]?.t < end) this.shake(this.q.shift().shake);
    // up fast, down as slowly as SETTLE says
    const dt = n / sampleRate, was = this.e; if (this.goal > this.e) { this.e += (this.goal - this.e) * (1 - Math.exp(-dt / 0.05)); if (this.goal - this.e < 0.02) this.goal = 0; } else { this.goal = 0; this.e *= Math.exp(-dt / (0.38 * k.settle)); }
    if (this.e < 0.012) { this.e = 0; this.storm = false; }
    const e = this.e, on = k.on ? 1 : 0; this.turn += dt * (0.5 + 9 * e * e);
    const rate = on * (this.inn > 0.0004 || this.storm ? v.always * 9 + 64 * e ** 1.4 : 0);
    if (rate > 0 && now >= this.next) { this.flake(e, now); this.next = now + (0.4 + 1.2 * Math.random()) / rate; }
    // landings: hardly any while it is wild, most of them on the way down
    const lands = on * (7.5 * Math.min(1, e * 5) * (1 - e) ** 0.8 * (e > 0 ? 1 : 0) + v.always * 0.9 * (this.inn > 0.0004 ? 1 : 0));
    if (lands > 0.02 && !this.land) this.land = now + -Math.log(1 - Math.random() * 0.98) / lands;
    if (this.land && end >= this.land) {
      let t = this.land; this.land = 0; if (k.time) { const { t: g, dur } = this.grid, d = Math.max(0.04, dur); t = g + Math.ceil((t - g) / d - 1e-6) * d; } if (v.ice > 0.01) this.ring(Math.max(now, t), e);
    }
    const slow = lp(3), dry = on ? Math.min(1, 2 - 2 * v.mix) : 1, wet = Math.min(1, 2 * v.mix) * v.on, big = 1 / (1 + 1.5 * e), gust = lp(4), ice = v.ice ** 1.5 * 0.12, windy = (0.0035 + 0.03 * e) * e; let top = 0;
    this.wind.set(500 + 1300 * e, 1.4);
    for (let i = 0; i < n; i++) {
      const x = a ? a[i] : 0, y = b ? b[i] : 0; this.live.put(x, y); this.inn += (Math.abs(x + y) * 0.5 - this.inn) * slow * 0.4;
      let l = 0, r = 0;
      for (const q of this.voices) if (q.on) {
        const w = HANN[(q.i / q.n * 1024) | 0], j = q.pos | 0, f = q.pos - j, j2 = j + 1 < q.from.n ? j + 1 : 0, g = w * q.g; l += (q.from.l[j] * (1 - f) + q.from.l[j2] * f) * g * q.gl; r += (q.from.r[j] * (1 - f) + q.from.r[j2] * f) * g * q.gr;
        q.pos += q.step; if (q.pos >= q.from.n) q.pos -= q.from.n; else if (q.pos < 0) q.pos += q.from.n; if (++q.i >= q.n) q.on = false;
      }
      l = this.cut[0].run(l) * 2.7 * big; r = this.cut[1].run(r) * 2.7 * big;
      if (l > 0.5 || l < -0.5) l = Math.sign(l) * (0.5 + 0.45 * Math.tanh((Math.abs(l) - 0.5) / 0.45)); if (r > 0.5 || r < -0.5) r = Math.sign(r) * (0.5 + 0.45 * Math.tanh((Math.abs(r) - 0.5) / 0.45));
      const t = now + i / sampleRate; let pl = 0, pr = 0;
      for (const q of this.rings) if (q.a > 1e-5 && t >= q.t) {
        if (q.in < 1) q.in += 0.012; q.p1 += q.hz / sampleRate; q.p2 += q.hz * 2.756 / sampleRate; q.p3 += q.hz * 5.404 / sampleRate; if (q.p1 > 1) q.p1 -= 1; if (q.p2 > 1) q.p2 -= 1; if (q.p3 > 1) q.p3 -= 1;
        const s = (Math.sin(TAU * q.p1) * q.a + Math.sin(TAU * q.p2) * q.b * (q.hz < 6500 ? 1 : 0) + Math.sin(TAU * q.p3) * q.c * (q.hz < 3600 ? 1 : 0)) * Math.min(1, q.in) * ice; q.a *= q.d1; q.b *= q.d2; q.c *= q.d3; pl += s * q.gl; pr += s * q.gr;
      }
      this.gust += (Math.random() * 2 - 1 - this.gust) * gust; const air = this.wind.run(Math.random() * 2 - 1) * windy; l += pl + air * (1 + this.gust); r += pr + air * (1 - this.gust);
      this.hall.run((l * 0.4 + pl * 0.4) * v.far, (r * 0.4 + pr * 0.4) * v.far); l += this.hall.l * v.far * 1.1; r += this.hall.r * v.far * 1.1;
      L[i] = x * dry + l * wet; R[i] = y * dry + r * wet; top = Math.max(top, Math.abs(l + r));
    }
    if (!Number.isFinite(L[n - 1] + R[n - 1])) { this.hall.clear(); this.cut.forEach(c => (c.x1 = c.x2 = c.y1 = c.y2 = 0)); this.wind.x1 = this.wind.x2 = this.wind.y1 = this.wind.y2 = 0; this.voices.forEach(q => (q.on = false)); this.inn = 0; L.fill(0); R.fill(0); }
    this.lv = Math.max(this.lv, top); this.at += n; if ((this.count += n) > sampleRate / 30) { this.count = 0; this.port.postMessage({ e: this.e, lv: this.lv, inn: this.inn, land: this.lands }); this.lands = []; this.lv = 0; }
    return true;
  }
}
registerProcessor('hb-giftd', Globe);
