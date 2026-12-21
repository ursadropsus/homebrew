// BANSURI's sound: one bamboo flute, blown live. A jet of breath across the mouth hole (a short delay and a curve that
// bends it) drives the bore (a longer delay with a soft loss at the open end); the two keep each other going, the classic
// waveguide flute. One flute plays one note at a time: a new note while one is sounding slides there (meend), a kan is a
// quick touch of the note above first, andolan is a slow sway of the pitch, and breath noise rides on all of it.
// Safe by construction: the loop loses a little every round, the jet's curve is limited to ±1, a DC blocker sits in the loop
// and a bad number resets it.
// Made with processorOptions { set, notes (for measuring offline, where messages come too late) }.
// Messages: { set: { breath, glide (s), andolan, tone } } · { on: { hz, at (context time, s), loud 0..1, id, kan (Hz or 0) } }
//   · { off: { id, at } } · 'hush' · 'stop'
// It reports about 30 times a second: { amp, hz } (how strongly it sounds, and the pitch it is on), for the picture.
const TAU = 2 * Math.PI, SLOPE = 0.66463, EXTRA = 0.655;    // measured: the period it plays = SLOPE × the bore's length + EXTRA samples

class Bansuri extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    const size = Math.ceil(sampleRate / 40) + 8;
    this.bore = new Float64Array(size); this.jet = new Float64Array(size); this.w = 0;
    this.k = { breath: 0.35, glide: 0.1, andolan: 0.25, tone: 0.5 };
    this.q = []; this.at = 0; this.seed = 11; this.tell = 0;
    this.hz = 440; this.goal = 440; this.delay = this.length(440); this.kanLeft = 0; this.kanHz = 0;
    this.env = 0; this.aim = 0; this.press = 1.1; this.id = null;
    this.lp = 0; this.dcx = 0; this.dcy = 0; this.vib = 0; this.sway = 0; this.amp = 0; this.nz = 0;
    this.port.onmessage = ({ data }) => {
      if (data === 'stop') this.dead = true;
      else if (data === 'hush') { this.q = []; this.aim = 0; this.id = null; }
      else if (data.set) Object.assign(this.k, data.set);
      else if (data.on) this.queue(data.on, 'on');
      else if (data.off) this.queue(data.off, 'off');
    };
    if (processorOptions.set) Object.assign(this.k, processorOptions.set);
    for (const m of processorOptions.notes ?? []) this.queue(m, m.off ? 'off' : 'on');
  }
  queue(m, kind) { this.q.push({ ...m, kind, frame: m.at * sampleRate }); this.q.sort((a, b) => a.frame - b.frame); }
  noise() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
  // the bore's length for a pitch, in samples (the jet and the open end's filter add to the loop, so it is not simply one wave)
  // A darker open end delays the loop more (its filter's delay, measured: 0.41 of it reaches the period), so it is taken off here.
  length(hz) { const lag = d => d / (1 - d), more = 0.41 * (lag(this.pole()) - lag(0.675 - 0.1 * 22050 / sampleRate)); return Math.min(this.bore.length - 4, (sampleRate / hz - EXTRA - more) / SLOPE); }
  pole() { return 0.55 + 0.25 * (1 - this.k.tone) - 0.1 * 22050 / sampleRate; }        // the open end: darker with less tone
  start(m) {
    const sounding = this.env > 0.05 && this.aim > 0;
    this.goal = Math.min(2400, Math.max(80, m.hz));
    this.id = m.id; this.aim = 1; this.press = 1.05 + 0.2 * Math.max(0, Math.min(1, m.loud ?? 1));
    if (m.kan > 0) { this.kanHz = m.kan; this.kanLeft = 0.045 * sampleRate; }
    else this.kanLeft = 0;
    if (!sounding) { this.hz = this.kanLeft > 0 ? this.kanHz : this.goal; this.delay = this.length(this.hz); }      // from silence: no slide
  }
  read(buf, d) {
    const size = buf.length; let rp = this.w - d; while (rp < 0) rp += size;
    const i = Math.floor(rp), f = rp - i; return buf[i] * (1 - f) + buf[(i + 1) % size] * f;
  }
  process(_, [out]) {
    if (this.dead) return false;
    const L = out[0], R = out[1] ?? out[0], n = L.length, k = this.k, size = this.bore.length;
    this.at = Math.max(this.at + n, currentFrame);                  // where this block starts (frames counted here: see CLAUDE.md)
    const start = this.at - n;
    const glide = 1 - Math.exp(-1 / (Math.max(0.004, k.glide) * sampleRate * 0.3));
    const kanGlide = 1 - Math.exp(-1 / (0.012 * sampleRate * 0.3));
    const pole = this.pole();
    for (let f = 0; f < n; f++) {
      while (this.q.length && this.q[0].frame <= start + f) {
        const m = this.q.shift();
        if (m.kind === 'on') this.start(m);
        else if (m.id === this.id) this.aim = 0;                     // only letting go of the note it plays stops the breath
      }
      // breath: a quick start (the jet has to catch) and a short fall when it stops
      this.env += (this.aim - this.env) * (this.aim > this.env ? 0.0016 : 0.0009);
      // pitch: a kan first, then slide (fast after a kan, by MEEND otherwise); andolan sways it slowly, by up to a third of a semitone
      let to = this.goal, rate = glide;
      if (this.kanLeft > 0) { this.kanLeft--; to = this.kanHz; rate = kanGlide; }
      else if (this.hz !== this.goal && Math.abs(this.hz / this.goal - 1) < 0.03) rate = Math.max(rate, kanGlide * 0.5);
      this.hz *= (to / this.hz) ** rate;
      this.sway += TAU * 1.3 / sampleRate; this.vib += TAU * 5.2 / sampleRate;
      if (this.sway > TAU) this.sway -= TAU; if (this.vib > TAU) this.vib -= TAU;
      const cents = k.andolan * 32 * Math.sin(this.sway) * Math.min(1, this.env * 1.5);
      const want = this.length(this.hz * 2 ** (cents / 1200));
      this.delay += (want - this.delay) * 0.02;
      // breath pressure, with its noise (coloured a little) and a breath vibrato
      this.nz = 0.6 * this.nz + 0.4 * this.noise();
      const p = this.press * this.env, breath = p + p * (k.breath * 0.32 * this.nz + 0.035 * k.andolan * Math.sin(this.vib));
      // the loop: what comes back from the bore, low-passed by the open end, DC taken out
      const back = this.read(this.bore, this.delay);
      this.lp = (1 - pole) * back + pole * this.lp;
      let temp = -this.lp;
      const dc = temp - this.dcx + 0.995 * this.dcy; this.dcx = temp; this.dcy = dc; temp = dc;
      this.jet[this.w] = breath - 0.5 * temp;
      let j = this.read(this.jet, this.delay * 0.32);
      j = j * (j * j - 1); j = j > 1 ? 1 : j < -1 ? -1 : j;
      let x = j + 0.5 * temp;
      if (!(x === x)) { this.bore.fill(0); this.jet.fill(0); this.lp = 0; this.dcx = 0; this.dcy = 0; x = 0; }
      this.bore[this.w] = x;
      this.w = (this.w + 1) % size;
      // what you hear: the bore, plus a little of the breath itself (air past the lip)
      const y = 0.3 * back + 0.04 * k.breath * this.nz * this.env;
      L[f] = y; R[f] = y;
      const ay = y < 0 ? -y : y; this.amp += (ay - this.amp) * (ay > this.amp ? 0.01 : 0.0005);
    }
    if ((this.tell += n) >= sampleRate / 30) { this.tell = 0; this.port.postMessage({ amp: this.amp, hz: this.hz, on: this.aim }); }
    return true;
  }
}
registerProcessor('hb-bansuri', Bansuri);
