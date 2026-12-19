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
};
