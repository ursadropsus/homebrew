// The sounds of DRUMS, each built from a few short layers of oscillators and noise. Any drum can take any of them.
// A sound: (d, t, { v: how hard, r: pitch as a factor, len: length as a factor, home }) and it calls d.tone / d.tones / d.burst.
// `hot` layers run into a soft limit together first, so they melt into one thick sound.

// the first three kits
const kick = (f, jump, long, click) => (d, t, { v, r, len }) => {
  d.tone(t, f * r * (1 + jump), f * r, 0.028, 0.95 * v, long * len);
  if (click) d.burst(t, 'bandpass', 3200, 0.8, click * v, 0.012);
};
const snare = (f, long, hp) => (d, t, { v, r, len }) => {
  d.tone(t, f * r * 1.6, f * r, 0.012, 0.42 * v, long * 0.7 * len, { type: 'triangle' });
  d.burst(t, 'highpass', hp, 0.6, 0.34 * v, long * len);
};
const hat = f => (d, t, { v, len }) => d.burst(t, 'highpass', f, 0.9, 0.22 * v, 0.045 * len);
const open = f => (d, t, { v, len }) => d.burst(t, 'highpass', f * 0.9, 0.9, 0.18 * v, 0.34 * len);
const claps = (times, tail, f, q, loud) => (d, t, { v, r, len }) => {
  for (const dt of times) d.burst(t + dt, 'bandpass', f * r, q, 0.3 * v * loud, 0.018);
  d.burst(t + times.at(-1) + 0.012, 'bandpass', f * r, q, 0.42 * v * loud, tail * len);
};
// six squares that don't fit together: the metal in old drum machines
const metal = (loud, long) => (d, t, { v, r, len }) => d.tones(t, [410, 608, 740, 1046, 1080, 1600].map(f => f * r), loud * v, long * len, 'square', ['highpass', 7200]);

// a bell: its tones ring so long that a roll would be hundreds of oscillators, so one stroke is worked out once per key and played from then on. Of one bell four strokes
// ring at a time. partials: [times the note, how loud, s until it is a third]. LENGTH only makes it shorter
const strokes = new Map(), bell = (name, note, partials, sec) => (d, t, { v, r, len, home }) => {
  const f = note(home), sr = d.ac.sampleRate, key = `${name} ${f.toFixed(2)} ${sr}`; let buf = strokes.get(key);
  if (!buf) {
    const n = Math.round(sec * sr), x = new Float32Array(n);
    for (const [k, a, long] of partials) { if (f * k > 16000) continue; const w = 2 * Math.PI * f * k / sr, c = 2 * Math.cos(w), fall = Math.exp(-1 / long / sr), m = Math.min(n, Math.round(long * 9 * sr)); let y1 = 0, y2 = -Math.sin(w), e = a; for (let i = 0; i < m; i++) { x[i] += y1 * e; e *= fall; const y = c * y1 - y2; y2 = y1; y1 = y; } }
    for (let i = 0, m = Math.round(sr * 0.05); i < m; i++) x[n - 1 - i] *= i / m; for (let i = 0, m = Math.round(sr * 0.001); i < m; i++) x[i] *= i / m;
    buf = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: sr }); buf.copyToChannel(x, 0); if (strokes.size > 12) strokes.clear(); strokes.set(key, buf);
  }
  const s = d.ac.createBufferSource(), g = d.env(t, v, 1000, {}), long = len < 1 ? sec * len : sec; s.buffer = buf; s.playbackRate.value = r; s.connect(g); s.start(t); s.stop(t + sec / r); if (len < 1) g.gain.setTargetAtTime(0, t + 0.002, long / 5);
  s.onended = () => g.disconnect(); const ring = ((d.bells ??= {})[name] ??= []); ring.push([s, g]); if (ring.length > 4) { const [old, eg] = ring.shift(); eg.gain.cancelScheduledValues(t); eg.gain.setTargetAtTime(0, t, 0.08); try { old.stop(t + 0.6); } catch {} }
};

// new sounds go at the END (the settings store the place in this list)
export const SOUNDS = {
  kit: null,                   // whatever KIT says for this drum
  grabbed: null,               // a hit out of a grabbed beat
  'soft kick': kick(48, 2.2, 0.32, 0.1),
  'deep kick': kick(40, 3.2, 0.6, 0.05),
  'crisp kick': kick(54, 4, 0.24, 0.4),
  'thick kick'(d, t, { v, r, len }) {              // low body, a knock for small speakers, a click
    d.tone(t, 250 * r, 47 * r, 0.02, 1.5 * v, 0.42 * len, { hot: true });
    d.tone(t, 330 * r, 98 * r, 0.014, 0.75 * v, 0.1 * len, { type: 'triangle', hot: true });
    d.burst(t, 'lowpass', 1100, 0, 0.5 * v, 0.02, { hot: true });
    d.burst(t, 'bandpass', 4200, 0.7, 0.4 * v, 0.008);
  },
  'boom kick'(d, t, { v, r, len }) {               // long and low, with a growl on top so you hear the note
    d.tone(t, 190 * r, 43 * r, 0.026, 2.1 * v, 1.25 * len, { hot: true });
    d.burst(t, 'bandpass', 2600, 0.8, 0.3 * v, 0.01);
  },
  'dusty kick'(d, t, { v, r, len }) {
    d.tone(t, 170 * r, 58 * r, 0.016, 1.9 * v, 0.2 * len, { hot: true });
    d.tone(t, 120 * r, 116 * r, 0.02, 0.6 * v, 0.09 * len, { type: 'triangle', hot: true });
    d.burst(t, 'lowpass', 1500, 0, 0.5 * v, 0.045 * len, { hot: true });
  },
  'soft snare': snare(170, 0.16, 1500),
  'deep snare': snare(150, 0.22, 1100),
  'crisp snare': snare(200, 0.13, 2400),
  'fat snare'(d, t, { v, r, len }) {
    d.tone(t, 310 * r, 178 * r, 0.014, 0.95 * v, 0.17 * len, { type: 'triangle', hot: true });
    d.tone(t, 420 * r, 331 * r, 0.01, 0.4 * v, 0.1 * len, { hot: true });
    d.burst(t, 'bandpass', 1900, 0.5, 1.1 * v, 0.2 * len, { hot: true });
    d.burst(t, 'highpass', 4200, 0, 0.3 * v, 0.24 * len);
  },
  'dusty snare'(d, t, { v, r, len }) {
    d.tone(t, 250 * r, 196 * r, 0.012, 1 * v, 0.11 * len, { type: 'triangle', hot: true });
    d.burst(t, 'bandpass', 1150, 0.6, 1.7 * v, 0.15 * len, { hot: true });
    d.burst(t, 'bandpass', 3600, 0.7, 0.4 * v, 0.07 * len);
  },
  rim(d, t, { v, r, len }) {
    d.tone(t, 1720 * r, 1660 * r, 0.01, 0.5 * v, 0.03 * len, { type: 'triangle' });
    d.tone(t, 520 * r, 480 * r, 0.01, 0.45 * v, 0.035 * len, { type: 'triangle' });
    d.burst(t, 'bandpass', 2600, 0.9, 0.4 * v, 0.012);
  },
  clap: claps([0, 0.011], 0.16, 1500, 1.4, 1.5),
  'big clap': claps([0, 0.009, 0.021, 0.03], 0.3, 1250, 0.8, 3),
  snap: (d, t, { v, r, len }) => { d.burst(t, 'bandpass', 2300 * r, 2.5, 1.1 * v, 0.012); d.burst(t + 0.013, 'bandpass', 2000 * r, 3.5, 2.1 * v, 0.07 * len); },
  'soft hat': hat(7500), 'dark hat': hat(6200), 'crisp hat': hat(9500),
  'metal hat': metal(0.19, 0.06),
  'dusty hat': (d, t, { v, len }) => d.burst(t, 'bandpass', 5200, 0.8, 0.5 * v, 0.05 * len),
  shaker: (d, t, { v, len }) => d.burst(t, 'bandpass', 6400, 0.9, 0.42 * v, 0.08 * len, { rise: 0.022 }),
  'soft open hat': open(7500), 'dark open hat': open(6200), 'crisp open hat': open(9500),
  'metal open hat': metal(0.14, 0.5),
  'dusty open hat': (d, t, { v, len }) => d.burst(t, 'bandpass', 4800, 0.7, 0.4 * v, 0.3 * len),
  tom(d, t, { v, r, len, home }) {                 // tuned to the rack's key, so it sits with the drones
    let f = home; while (f > 150) f /= 2;
    d.tone(t, f * r * 1.5, f * r, 0.03, 0.6 * v, 0.36 * len);
  },
  'low tom'(d, t, { v, r, len, home }) {
    let f = home; while (f > 105) f /= 2;
    d.tone(t, f * r * 2.1, f * r, 0.03, 1.3 * v, 0.5 * len, { hot: true });
    d.burst(t, 'lowpass', 900, 0, 0.4 * v, 0.04, { hot: true });
  },
  conga(d, t, { v, r, len }) {
    d.tone(t, 260 * r, 212 * r, 0.012, 0.75 * v, 0.2 * len);
    d.burst(t, 'bandpass', 1300, 1, 0.35 * v, 0.014);
  },
  cowbell: (d, t, { v, r, len }) => d.tones(t, [540 * r, 800 * r], 0.3 * v, 0.28 * len, 'square', ['bandpass', 1900]),
  'wood block': (d, t, { v, r, len }) => { d.tone(t, 1180 * r, 910 * r, 0.006, 0.6 * v, 0.06 * len); d.burst(t, 'bandpass', 1900, 2, 0.3 * v, 0.01); },
  // a crash cymbal: a bright splash that falls quickly, and a long wash of metal under it
  crash: (d, t, { v, len }) => { metal(0.1, 0.9)(d, t, { v, len, r: 1 }); d.burst(t, 'highpass', 5200, 0.5, 0.3 * v, 0.9 * len); d.burst(t, 'bandpass', 3400, 0.6, 0.42 * v, 0.16 * len); },
  // for a very large room: a skin as wide as a door, a smaller one, sticks of hard wood, and two bells (their partials don't fit together, as in cast bronze)
  'great drum'(d, t, { v, r, len }) {
    d.tone(t, 92 * r, 46 * r, 0.05, 1.9 * v, 2 * len, { hot: true });
    d.tone(t, 140 * r, 74 * r, 0.04, 0.5 * v, 0.7 * len);
    d.burst(t, 'lowpass', 700, 0, 1.1 * v, 0.07 * len, { hot: true }); d.burst(t, 'bandpass', 1500, 0.7, 0.16 * v, 0.02);
  },
  'big hand drum'(d, t, { v, r, len }) {
    d.tone(t, 168 * r, 98 * r, 0.03, 1.3 * v, 0.95 * len, { hot: true });
    d.burst(t, 'lowpass', 1300, 0, 0.8 * v, 0.05 * len, { hot: true }); d.burst(t, 'bandpass', 2400, 0.8, 0.22 * v, 0.018);
  },
  'hard wood'(d, t, { v, r, len }) {
    for (const [f, a, l] of [[1480, 0.55, 0.07], [2230, 0.3, 0.045], [3710, 0.16, 0.03]]) d.tone(t, f * 1.03 * r, f * r, 0.004, a * v, l * len);
    d.burst(t, 'bandpass', 3000, 1.2, 0.35 * v, 0.006);
  },
  'small bell': bell('small', f => { while (f < 900) f *= 2; return f; }, [[1, 0.2, 1.25], [2.76, 0.12, 0.72], [5.4, 0.07, 0.32], [8.93, 0.04, 0.14]], 6),
  'big bell': bell('big', f => { while (f > 160) f /= 2; return f; }, [[1, 0.42, 2], [2, 0.3, 1.5], [2.4, 0.2, 1.1], [3, 0.13, 0.9], [4.1, 0.13, 0.65], [5.43, 0.08, 0.4], [6.8, 0.05, 0.25], [13.1, 0.05, 0.02]], 9),
};
export const SOUND_NAMES = Object.keys(SOUNDS);

// a kit: a sound for kick, snare, clap, hi-hat, open hat and tom. New kits go at the END
export const KITS = {
  soft: ['soft kick', 'soft snare', 'clap', 'soft hat', 'soft open hat', 'tom'],
  deep: ['deep kick', 'deep snare', 'clap', 'dark hat', 'dark open hat', 'tom'],
  crisp: ['crisp kick', 'crisp snare', 'clap', 'crisp hat', 'crisp open hat', 'tom'],
  chunky: ['thick kick', 'fat snare', 'big clap', 'metal hat', 'metal open hat', 'low tom'],
  dusty: ['dusty kick', 'dusty snare', 'snap', 'dusty hat', 'dusty open hat', 'conga'],
  boom: ['boom kick', 'big clap', 'snap', 'crisp hat', 'metal open hat', 'cowbell'],
  cathedral: ['great drum', 'big hand drum', 'hard wood', 'small bell', 'big bell', 'low tom'],
};

const limit = k => Float32Array.from({ length: 4097 }, (_, i) => k((i / 2048 - 1) * 8));
export const SOFT = limit(x => Math.tanh(x) * 0.95), PLAIN = limit(x => x);      // a soft limit, and none: for layers turned down by 8 first

// what a device needs to play SOUNDS (DRUMS, PINBALL): rows = a way in per drum ({ into, hot }), now = the one being hit, made = its new nodes
export const Hits = Base => class extends Base {
  makeNoise() {
    this.noise = this.ac.createBuffer(1, this.ac.sampleRate, this.ac.sampleRate);
    const x = this.noise.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  }
  env(t, peak, len, { hot = false, rise = 0.0015 } = {}) {           // a percussive envelope into this drum
    const g = this.gain(0), row = this.rows[this.now];
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + rise);
    g.gain.setTargetAtTime(0, t + rise, len / 4);
    g.connect(hot ? row.hot : row.into);
    this.made.push(g);
    return g;
  }
  tone(t, f0, f1, sweep, peak, len, { type = 'sine', ...how } = {}) {
    const o = this.ac.createOscillator(), g = this.env(t, peak, len, how);
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.setTargetAtTime(f1, t, sweep);
    o.connect(g);
    o.start(t); o.stop(t + len * 2 + 0.05);
    o.onended = () => g.disconnect();
  }
  tones(t, pitches, peak, len, type, [kind, f]) {           // several steady tones through one filter: metal
    const g = this.env(t, peak, len), filter = this.biquad(kind, f, 0.9);
    filter.connect(g);
    pitches.forEach((hz, i) => {
      const o = this.ac.createOscillator();
      o.type = type; o.frequency.value = hz;
      o.connect(filter); o.start(t); o.stop(t + len * 2 + 0.05);
      if (!i) o.onended = () => g.disconnect();
    });
  }
  burst(t, type, f, q, peak, len, how) {
    const s = this.ac.createBufferSource(), g = this.env(t, peak, len, how), long = len * 2 + 0.05 + (how?.rise ?? 0);
    s.buffer = this.noise; s.loop = long > 0.55;
    s.connect(this.biquad(type, f, q)).connect(g);
    s.start(t, Math.random() * 0.4); s.stop(t + long);
    s.onended = () => g.disconnect();
  }
};
