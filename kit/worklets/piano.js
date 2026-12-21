// FELT PIANO's sound: every note is a hammer striking a string, made as a sum of the string's own decaying vibrations (modes), the
// way a struck string really rings: each overtone a little sharp of the harmonic (a stiff string, more so high up), dying away at its
// own pace (high ones faster). Most notes have two strings tuned a hair apart: the pair beats slowly, and as one of them dies early
// the note falls in two stages, the quick fall and the long hum after it.
// The hammer: a felt head, with a strip of felt between it and the strings (FELT), so the strike is long and soft and the overtones
// stay low. Harder playing shortens the contact and brightens it, as on a real piano.
// Letting go of a key lowers the damper (the top notes have none); the PEDAL lifts all dampers: notes ring on, and the open strings of
// the whole piano ring along with what is played (a bank of quiet delay-line strings, one per note over two octaves, only listening).
// MECHANICS: the hammer's thump on the felt, the key bottoming out and the damper falling back.
// Made with processorOptions { set, notes (for measuring offline, where messages come too late) }.
// Messages: { set: { felt, pedal, noise, detune, home (Hz) } } · { on: { id, hz, at (context time, s), loud 0..1 } } · { off: { id, at } }
//   · 'hush' (all dampers down) · 'stop'
// It reports about 30 times a second: { keys: [[hz, amp, since]...] } (the notes that sound), for the picture.
const TAU = 2 * Math.PI, MAXV = 18, BED = 24;

// a seeded random from a note's pitch, so a note is detuned the same way every time it's played
const hash = (x, k) => { const s = Math.sin(x * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };

class Voice {
  constructor() { this.n = 0; this.re = new Float64Array(96); this.im = new Float64Array(96); this.c = new Float64Array(96); this.s = new Float64Array(96); }
}

class Piano extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    this.k = { felt: 0.6, pedal: 0.3, noise: 0.35, detune: 0.2, home: 147 };
    this.voices = []; this.spare = Array.from({ length: MAXV + 2 }, () => new Voice());
    this.q = []; this.at = 0; this.seed = 7; this.tell = 0; this.lp = 0; this.thump = [];
    // the soundboard and case of an upright: a few broad resonances
    this.board = [[95, 1.4, 0.35], [210, 1.8, 0.28], [440, 1.6, 0.16], [1250, 1.2, 0.08]].map(([hz, q, g]) => { const w = TAU * hz / sampleRate, a = Math.sin(w) / (2 * q); return { b: g * a / (1 + a), a1: -2 * Math.cos(w) / (1 + a), a2: (1 - a) / (1 + a), x1: 0, x2: 0, y1: 0, y2: 0 }; });
    // the open strings the pedal frees: delay lines, fed a little of what plays, never feeding back into it
    const size = Math.ceil(sampleRate / 40) + 8;
    this.bed = Array.from({ length: BED }, () => ({ buf: new Float64Array(size), w: 0, len: 100, lp: 0, g: 0.999 }));
    this.port.onmessage = ({ data }) => {
      if (data === 'stop') this.dead = true;
      else if (data === 'hush') { for (const v of this.voices) { v.down = false; v.quick = true; } }
      else if (data.set) { Object.assign(this.k, data.set); this.tuneBed(); }
      else if (data.on) this.queue(data.on, 'on');
      else if (data.off) this.queue(data.off, 'off');
    };
    if (processorOptions.set) Object.assign(this.k, processorOptions.set);
    for (const m of processorOptions.notes ?? []) this.queue(m, m.off ? 'off' : 'on');
    this.tuneBed();
  }
  queue(m, kind) { const x = kind === 'off' ? m.off ?? m : m; this.q.push({ ...x, kind, frame: x.at * sampleRate }); this.q.sort((a, b) => a.frame - b.frame); }
  noise() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
  tuneBed() {
    const low = this.k.home / 2;
    this.bed.forEach((b, i) => {
      const hz = low * 2 ** (i / 12), a = 0.35;
      b.len = Math.min(b.buf.length - 4, sampleRate / hz - a / (1 - a)); b.a = a;
      b.g = 10 ** (-3 / (9 * hz));                  // rings about 9 s
    });
  }
  // a hammer strikes: the modes of this string, as loud as this strike makes them
  strike(m) {
    const k = this.k, hz = Math.min(4200, Math.max(27, m.hz)), loud = Math.max(0.02, Math.min(1, m.loud ?? 1));
    const midi = 69 + 12 * Math.log2(hz / 440);
    // the same key again: the old motion is damped quickly while the new strike takes over
    for (const v of this.voices) if (v.id === m.id || Math.abs(v.midi - midi) < 0.05) { v.down = false; v.quick = true; }
    if (this.voices.length >= MAXV) {          // too many: the quietest one goes
      let q = null; for (const v of this.voices) if (!q || v.level * v.g < q.level * q.g) q = v;
      q.quick = true; q.down = false;
    }
    const v = this.spare.pop() ?? new Voice();
    // the hammer touches the string for longer when it's soft, and longer still through felt
    // (small, hard hammers in the treble, big soft ones in the bass)
    const tc = (0.0004 + 0.0016 * (1 - loud) ** 1.5) * (1 + 4 * k.felt ** 1.3) * (261.6 / hz) ** 0.6;
    const B = 0.00012 * 2 ** ((midi - 21) / 21);                    // stiffness: bass strings are nearly harmonic, treble ones not
    const t60 = Math.min(22, Math.max(1.1, 13 * (261.6 / hz) ** 0.62));    // how long the fundamental rings, held
    const width = (0.4 + 4.5 * k.detune) * (hash(midi, 1) - 0.35);  // the second string, cents off its partner
    const stretch = 1 + (0.3 + 3 * k.detune) * (hash(midi, 2) - 0.5) / 1200 * 2;   // the note itself a little out
    const pan = Math.max(-1, Math.min(1, (midi - 62) / 40)), th = Math.PI / 4 * (1 + 0.55 * pan);
    const f0 = hz * stretch, top = Math.min(9000, sampleRate * 0.42), xs = 1 / 7.6;
    let n = 0, sum = 0;
    const add = (f, amp, rate) => {
      if (n >= 96 || amp < 1e-5) return;
      const d = Math.exp(-rate / sampleRate), w = TAU * f / sampleRate;
      // every mode starts at rest and is kicked: what is heard is the imaginary part, so it rises from zero (no click)
      v.c[n] = d * Math.cos(w); v.s[n] = d * Math.sin(w); v.re[n] = amp; v.im[n] = 0; n++;
    };
    for (let p = 1; p <= 48; p++) {
      const f = p * f0 * Math.sqrt(1 + B * p * p);
      if (f > top) break;
      const x = f * tc, hammer = 1 / Math.sqrt(1 + (2 * x) ** 3);                       // the felt's softness: overtones above 1/(2 tc) fall away
      const place = Math.abs(Math.sin(p * Math.PI * xs));                                 // struck near one end: some overtones barely move
      const radiate = f / (f + 90);                                                        // the board gives little of the lowest notes
      const amp = place * hammer * radiate / p ** 0.55;
      if (amp < 2e-4) continue;
      const rate = 6.91 / t60 * (1 + 0.12 * (p - 1) + (f / 3000) ** 2 * 3);
      sum += amp * amp;
      if (p <= 14 && midi > 30) {                                                          // two strings: quick fall and a long, beating hum
        const df = f * (2 ** (width / 1200) - 1);
        add(f, amp * 0.72, rate * 1.6);
        add(f + df, amp * 0.28, rate * 0.42);
      } else add(f, amp, rate);
    }
    v.n = n; v.id = m.id; v.midi = midi; v.hz = hz; v.down = true; v.quick = false; v.since = 0; v.g = 1; v.level = 0;
    v.L = Math.cos(th); v.R = Math.sin(th);
    v.gain = 0.42 * loud ** 1.25 * (1 - 0.3 * k.felt) / Math.max(0.05, Math.sqrt(sum)) * Math.max(1, hz / 220) ** 0.66;     // measured: treble notes lifted about 4 dB an octave, or they fade into the bass
    // the attack: through felt it swells over a few ms instead of striking at once
    v.rise = Math.exp(-1 / ((0.0004 + 0.004 * k.felt * (1.2 - loud)) * sampleRate)); v.att = 0;
    v.top = midi >= 89;                                                                    // the highest strings have no dampers
    this.voices.push(v);
    // the mechanics: a soft thump of felt on string, then the key bottoming out (a dull knock of the case)
    const N = k.noise * (0.35 + 0.65 * loud);
    if (N > 0.005) this.thump.push({ t: 0, len: Math.round(sampleRate * (0.012 + 0.03 * k.felt)), g: 0.3 * N, lp: 0, cut: Math.exp(-TAU * (300 + 1400 * (1 - k.felt) * loud) / sampleRate), pan: th },
      { t: -Math.round(sampleRate * 0.018), len: Math.round(sampleRate * 0.03), g: 0.2 * N, lp: 0, cut: Math.exp(-TAU * 180 / sampleRate), pan: Math.PI / 4 });
  }
  release(m) {
    for (const v of this.voices) if (v.id === m.id && v.down) {
      v.down = false;
      const N = this.k.noise;
      if (N > 0.005 && !v.top && this.k.pedal < 0.5) this.thump.push({ t: 0, len: Math.round(sampleRate * 0.025), g: 0.05 * N, lp: 0, cut: Math.exp(-TAU * 600 / sampleRate), pan: Math.PI / 4 });
    }
  }
  process(_, [out]) {
    if (this.dead) return false;
    const L = out[0], R = out[1] ?? out[0], n = L.length, k = this.k;
    this.at = Math.max(this.at + n, currentFrame);
    const start = this.at - n, pedal = Math.max(0, Math.min(1, k.pedal));
    // what a lowered damper does, per sample: from about 0.1 s (bass) to 0.03 s, longer as the pedal half lifts them
    const feed = 0.0022 * pedal * pedal, bedLoss = pedal > 0.02 ? 1 : 0.9993;
    L.fill(0); R.fill(0);
    let f = 0;
    while (f < n) {
      // play up to the next message
      let end = n;
      if (this.q.length) { const at = Math.floor(this.q[0].frame - start); if (at <= f) { const m = this.q.shift(); m.kind === 'on' ? this.strike(m) : this.release(m); continue; } end = Math.min(n, at); }
      for (const v of this.voices) {
        let damp = 1;
        if (v.quick) damp = Math.exp(-1 / (0.045 * sampleRate));
        else if (!v.down && !v.top && pedal < 0.97) {
          const tau = (0.03 + 0.07 * Math.max(0, (92 - v.midi) / 71) ** 2) * (1 + 18 * pedal ** 2.5);
          damp = Math.exp(-1 / (tau * sampleRate));
        }
        const { re, im, c, s } = v, N = v.n, gL = v.gain * v.L, gR = v.gain * v.R;
        let g = v.g, att = v.att, peak = 0;
        for (let i = f; i < end; i++) {
          let y = 0;
          for (let j = 0; j < N; j++) { const x = re[j], z = im[j]; re[j] = c[j] * x - s[j] * z; im[j] = s[j] * x + c[j] * z; y += im[j]; }
          att = 1 - (1 - att) * v.rise; g *= damp;
          const o = y * g * att; L[i] += o * gL; R[i] += o * gR;
          const ao = o < 0 ? -o : o; if (ao > peak) peak = ao;
        }
        v.g = g; v.att = att; v.level = Math.max(peak * v.gain, v.level * 0.97);
      }
      f = end;
    }
    // retire voices that died away, and modes inside a voice that no longer count
    const dt = n / sampleRate;
    this.voices = this.voices.filter(v => {
      v.since += dt;
      if (v.since > 0.05 && v.level < 2e-5) { this.spare.push(v); return false; }
      if (v.since > 0.02 && !((v.tock = (v.tock ?? 0) + 1) % 16)) {
        let j = 0; const lim = 3e-5 / Math.max(1e-6, v.gain * v.g);
        for (let i = 0; i < v.n; i++) {
          const a = Math.hypot(v.re[i], v.im[i]);
          if (a > lim) { if (i !== j) { v.re[j] = v.re[i]; v.im[j] = v.im[i]; v.c[j] = v.c[i]; v.s[j] = v.s[i]; } j++; }
        }
        v.n = j;
      }
      return true;
    });
    // the mechanics, the open strings and the board, over all of it
    for (let i = 0; i < n; i++) {
      let nl = 0, nr = 0;
      for (const t of this.thump) {
        if (t.t++ < 0 || t.t > t.len) continue;
        const u = t.t / t.len, e = Math.sin(Math.PI * u) * (1 - u);
        t.lp = t.lp * t.cut + (1 - t.cut) * this.noise() * e * t.g * 8;
        nl += t.lp * Math.cos(t.pan); nr += t.lp * Math.sin(t.pan);
      }
      const mid = (L[i] + R[i]) * 0.5;
      let bl = 0, br = 0;
      if (feed > 0 || this.bedOn) {
        let any = 0;
        for (let j = 0; j < BED; j++) {
          const b = this.bed[j], size = b.buf.length;
          let rp = b.w - b.len; while (rp < 0) rp += size;
          const i0 = rp | 0, fr = rp - i0, y = b.buf[i0] * (1 - fr) + b.buf[(i0 + 1) % size] * fr;
          b.lp = (1 - b.a) * y + b.a * b.lp;
          let x = b.lp * b.g * bedLoss + mid * feed;
          x = x > 1 ? 1 : x < -1 ? -1 : x;
          if (!(x === x)) { b.buf.fill(0); b.lp = 0; x = 0; }
          b.buf[b.w] = x; b.w = (b.w + 1) % size;
          const p = j / (BED - 1); bl += x * (1 - 0.6 * p); br += x * (0.4 + 0.6 * p);
          any += x < 0 ? -x : x;
        }
        this.bedOn = any > 1e-6;
      }
      let body = 0;
      for (const q of this.board) { const yy = q.b * (mid - q.x2) - q.a1 * q.y1 - q.a2 * q.y2; q.x2 = q.x1; q.x1 = mid; q.y2 = q.y1; q.y1 = yy; body += yy; }
      let l = (L[i] + body + bl * 2.2 + nl) * 0.5, r = (R[i] + body + br * 2.2 + nr) * 0.5;
      l = l > 3 ? 1 : l < -3 ? -1 : l * (27 + l * l) / (27 + 9 * l * l);         // soft, never past 1: many loud notes with the pedal down
      r = r > 3 ? 1 : r < -3 ? -1 : r * (27 + r * r) / (27 + 9 * r * r);
      if (!(l === l) || !(r === r)) { l = r = 0; this.voices.length = 0; }
      L[i] = l; R[i] = r;
    }
    this.thump = this.thump.filter(t => t.t <= t.len);
    if ((this.tell += n) >= sampleRate / 30) {
      this.tell = 0;
      this.port.postMessage({ keys: this.voices.map(v => [v.hz, v.level, v.since, v.down ? 1 : 0]) });
    }
    return true;
  }
}
registerProcessor('hb-piano', Piano);
