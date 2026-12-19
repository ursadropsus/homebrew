// Loops: short bass-and-beat loops to choose from by ear, before anything is built into the studio. Every part can be swapped while it plays.
// The sounds here are sketches with their own small voices (no rack, no devices). All lines and beats are original.
// BASS, LINES, BEATS, TOPS are the choices; `Player` plays { bass, line, beat, top }; `render(state, bars)` gives the same as a buffer, for measuring.

const ROOT = 48.9994;                       // G, very low
export const BPM = 129;
const hz = n => ROOT * 2 ** (n / 12), tokens = s => s.split(/\s+/).filter(x => x && x !== '|');
const curve = fn => Float32Array.from({ length: 2049 }, (_, i) => fn(i / 1024 - 1));
const gain = (ac, v) => { const g = ac.createGain(); g.gain.value = v; return g; };
const filter = (ac, type, f, q = -3) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };

// ---------- bass sounds: one note at a time, always sliding oscillators ----------
// build(v) makes the sound between v.osc() and v.out; move(v, t, len, loud, slid, note hz) shapes one note, exactly on time
class Bass {
  constructor(ac, out, kind) {
    this.ac = ac; this.srcs = []; this.pitch = []; this.kind = BASS[kind];
    this.amp = gain(ac, 0); this.amp.connect(gain(ac, this.kind.trim)).connect(out);
    this.out = this.amp;
    this.kind.build(this);
    // every bass gets a snap on top: a bright, quick edge that gives each note its bite
    this.edge = gain(ac, 0); this.hp = filter(ac, 'highpass', 500); this.res = filter(ac, 'lowpass', 900, 9);
    this.hp.connect(this.res).connect(this.edge).connect(this.out);
    this.osc('sawtooth', 1, 1, this.hp); this.osc('square', 2.003, 0.5, this.hp);
  }
  osc(type, ratio, level, dest) {
    const o = this.ac.createOscillator(), g = gain(this.ac, level);
    o.type = type; o.frequency.value = ROOT * ratio; o.connect(g).connect(dest); o.start();
    this.srcs.push(o); this.pitch.push([o.frequency, ratio]);
    return { o, g };
  }
  // one note. tied: the next one slides on from it
  play(t, n, len, loud, slid, tied) {
    const f = hz(n), a = this.amp.gain, { slide = 0.03, attack = 0.004, drop = 0.02, body = 1 } = this.kind;
    for (const [p, r] of this.pitch) { if (slid) p.setTargetAtTime(f * r, t, slide); else p.setTargetAtTime(f * r, t, 0.001); }
    a.setTargetAtTime(loud ? 1 : 0.8, t, attack);
    if (body < 1) a.setTargetAtTime(0.8 * body, t + 0.03, 0.06);
    if (!tied) a.setTargetAtTime(0, t + len - 0.02, drop / 2);
    const e = this.edge.gain, bite = (loud ? 1.5 : 0.9) * (slid ? 0.6 : 1) * (this.kind.edge ?? 1);
    e.setTargetAtTime(bite, t, 0.002); e.setTargetAtTime(bite * 0.12, t + 0.015, 0.035);
    this.res.frequency.setTargetAtTime(loud ? 5200 : 3200, t, 0.002); this.res.frequency.setTargetAtTime(700, t + 0.012, 0.04);
    this.kind.move(this, t, len, loud, slid, f);
  }
  stop(t) { this.amp.gain.cancelScheduledValues(t); this.amp.gain.setTargetAtTime(0, t, 0.02); setTimeout(() => { this.srcs.forEach(o => o.stop()); this.amp.disconnect(); }, 300); }
}
const sweep = (p, t, from, top, rise, rest, fall) => { p.setTargetAtTime(from, t, 0.003); p.setTargetAtTime(top, t + 0.012, rise); p.setTargetAtTime(rest, t + 0.012 + rise * 3, fall); };
export const BASS = {
  rubber: { say: 'deep, hollow, always sliding', trim: 0.42, edge: 1.7, slide: 0.045, drop: 0.03,
    build(v) {
      v.lp = filter(v.ac, 'lowpass', 300, 15); v.lp.connect(gain(v.ac, 0.5)).connect(v.out);
      v.osc('sine', 1, 0.6, v.out); v.osc('square', 1, 0.5, v.lp);
    },
    move(v, t, len, loud, slid) { sweep(v.lp.frequency, t, slid ? 260 : 130, loud ? 1900 : 1100, 0.022, 260, 0.05); } },
  talking: { say: 'says "wow" and "yoy"', trim: 0.54, edge: 1.1, slide: 0.04,
    build(v) {
      const src = gain(v.ac, 1), mix = gain(v.ac, 4);
      v.f1 = filter(v.ac, 'bandpass', 400, 7); v.f2 = filter(v.ac, 'bandpass', 900, 9);
      src.connect(v.f1).connect(mix); src.connect(v.f2).connect(mix); mix.connect(v.out);
      v.osc('sawtooth', 1, 0.5, src); v.osc('sawtooth', 2, 0.2, src); v.osc('sine', 1, 0.5, v.out);
    },
    move(v, t, len, loud, slid) {
      sweep(v.f1.frequency, t, 280, loud ? 820 : 600, 0.028, 300, 0.05);
      sweep(v.f2.frequency, t, slid ? 1900 : 700, loud ? 1500 : 1100, 0.028, slid ? 800 : 1900, 0.05);
    } },
  acid: { say: 'sharp, biting, like an old acid box', trim: 0.56, slide: 0.03, body: 0.75,
    build(v) {
      const bite = v.ac.createWaveShaper(); bite.curve = curve(x => Math.tanh(3 * x)); bite.oversample = '4x';
      v.a = filter(v.ac, 'lowpass', 300, 17); v.b = filter(v.ac, 'lowpass', 300);
      v.a.connect(v.b).connect(bite).connect(gain(v.ac, 0.7)).connect(v.out);
      v.osc('sawtooth', 1, 0.4, v.a); v.osc('sawtooth', 2, 0.15, v.a); v.osc('sine', 1, 0.35, v.out);
    },
    move(v, t, len, loud, slid) { for (const f of [v.a, v.b]) { f.frequency.setTargetAtTime(loud ? 3200 : slid ? 900 : 1500, t, 0.002); f.frequency.setTargetAtTime(190, t + 0.012, loud ? 0.075 : 0.04); } } },
  boing: { say: 'a springy twang', trim: 0.44, edge: 1.6, slide: 0.05, drop: 0.05, body: 0.7,
    build(v) {
      const c = v.osc('sine', 1, 1, v.out).o, m = v.ac.createOscillator(); v.mod = gain(v.ac, 0);
      m.frequency.value = ROOT * 3; m.connect(v.mod).connect(c.frequency); m.start(); v.srcs.push(m); v.pitch.push([m.frequency, 3]); v.c = c;
    },
    move(v, t, len, loud, slid, f) {
      v.mod.gain.setTargetAtTime(f * (loud ? 11 : 6), t, 0.002); v.mod.gain.setTargetAtTime(f * 0.5, t + 0.012, 0.045);
      if (!slid) { v.c.detune.setTargetAtTime(500, t, 0.001); v.c.detune.setTargetAtTime(-60, t + 0.008, 0.018); v.c.detune.setTargetAtTime(0, t + 0.07, 0.03); }
    } },
  clonk: { say: 'short and woody, plenty of gaps', trim: 0.46, edge: 1.7, slide: 0.02, drop: 0.015, body: 0.35,
    build(v) {
      v.lp = filter(v.ac, 'lowpass', 400, 8); v.lp.connect(v.out);
      v.osc('square', 1, 0.35, v.lp); v.osc('triangle', 2, 0.4, v.lp); v.osc('sine', 1, 0.7, v.out);
    },
    move(v, t, len, loud) { v.lp.frequency.setTargetAtTime(loud ? 2200 : 1300, t, 0.002); v.lp.frequency.setTargetAtTime(240, t + 0.01, 0.025); } },
};

// ---------- bass notes: semitones above the key note. - goes on, . rest, ~ slides in, ! louder ----------
export const LINES = {
  swagger: { say: 'long notes, lazy slides', text: '0! - - - ~-2 - 0 . 0! - ~5 - 3 - - . | 0! - - - ~-2 - 0 . 0! - ~8 - ~7 - ~5 ~3' },
  bounce: { say: 'jumps an octave and falls back', text: '0! - - 12! - ~10 - 7 ~5 - 7 . 0! - ~3 ~5' },
  strut: { say: 'walks up, slips back down', text: '0! - 0 . ~7! - ~9 - 10 . 9 ~7 5! - ~2 -' },
  hop: { say: 'busy and jumpy', text: '0! . 12 . 0 . 10! 12 . 0 . 7! ~9 ~10 . 5' },
};

// ---------- beats: X hard, x as it comes, o soft ----------
export const BEATS = {
  pairs: { say: 'kicks come in twos', swing: 0.08, kick: 'X.X. .... X.X. ...o', clap: '.... X... .... X...', hat: '..x. ..x. ..x. ..xo', blip: '.... ..x. .... .x..' },
  electro: { say: 'robotic, snappy', swing: 0, kick: 'X..X ..X. ..X. ....', snare: '.... X... .... X..o', hat: 'xoxo xoxo xoxo xoxx', blip: '...x .... .x.. ..x.' },
  skippy: { say: 'a broken beat with little ghost hits', swing: 0.14, kick: 'X... ..x. .xX. ....', snare: '.... X..o .o.. X.oo', hat: 'x.x. x.xo x.x. x.x.', rim: '.... ..x. ...x ....' },
  garage: { say: 'light on its feet, lots of swing', swing: 0.3, kick: 'X... .... ..X. .o..', snare: '.... X... .... X...', hat: '.xxo .xxo .xxo .xox', rim: '...x ...x .x.. ..x.' },
  bop: { say: 'a steady bump with claps', swing: 0.05, kick: 'X... X... X... X.x.', clap: '.... X... .... X...', open: '..x. ..x. ..x. ..x.', blip: 'x..x ..x. x..x ..x.' },
};

// ---------- on top ----------
export const TOPS = {
  nothing: { say: 'just bass and beat' },
  clips: { say: 'very short toy keys', sound: 'toy', text: '24! . 27 . 31 . 27 . 34! . 31 . 29 . 27 . | 24! . 27 . 31 . 36 . 34! . 29 . 31 . 26 .' },
  squiggle: { say: 'a busy old keyboard', sound: 'key', text: '24! 36 31 . 43! 34 . 31 27 39! . 33 29 41 34 . | 22! 41 34 . 38! 29 . 34 24 36! 31 . 43 39 27 31' },
  brass: { say: 'stabs of brass in chords', sound: 'brass', text: '. . . 29! . . 29 . . . 27! . . 29! . . | . . . 29! . . 34! . . . 31! . . . . .' },
  clav: { say: 'plucky chops between the beats', sound: 'clav', text: '. . 24! . . 24 . 27! . . 24 . 31! . . 22 | . . 24! . . 24 . 27! . . 36 . 34! . 31 .' },
};
const voice = (ac, out, t, long, peak, rise = 0.002) => { const g = gain(ac, 0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + rise); g.gain.setTargetAtTime(0, t + long, 0.012); g.connect(out); return g; };
const tone = (ac, type, f, t, long, dest) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(dest); o.start(t); o.stop(t + long + 0.12); o.onended = () => dest.disconnect(); return o; };
const SOUNDS = {
  toy(ac, out, t, f, v) {                   // a struck toy: two sines, one wobbling the other, over in a blink
    const g = voice(ac, out, t, 0.028, 0.17 * v), c = tone(ac, 'sine', f, t, 0.05, g), m = gain(ac, 0);
    m.gain.setValueAtTime(f * 4 * v, t); m.gain.setTargetAtTime(0, t, 0.02); tone(ac, 'sine', f * 2, t, 0.05, m); m.connect(c.frequency);
  },
  key(ac, out, t, f, v) { const lp = filter(ac, 'lowpass', 1400 + 2600 * v, 6), g = voice(ac, out, t, 0.035, 0.09 * v); lp.connect(g); tone(ac, 'square', f, t, 0.05, lp); },
  clav(ac, out, t, f, v) { const bp = filter(ac, 'bandpass', 2600, 2), g = voice(ac, out, t, 0.03, 0.4 * v); bp.frequency.setTargetAtTime(700, t, 0.03); bp.connect(g); tone(ac, 'sawtooth', f, t, 0.06, bp); tone(ac, 'square', f * 1.004, t, 0.06, bp); },
  brass(ac, out, t, f, v) {
    for (const up of [0, 4, 7]) for (const cents of [-7, 7]) {
      const lp = filter(ac, 'lowpass', 500, 2), g = voice(ac, out, t, 0.12, 0.05 * v, 0.012);
      lp.frequency.setTargetAtTime(1600 + 2600 * v, t, 0.025); lp.frequency.setTargetAtTime(1100, t + 0.07, 0.05); lp.connect(g);
      tone(ac, 'sawtooth', f * 2 ** ((up + cents / 100) / 12), t, 0.14, lp);
    }
  },
};

// ---------- drums ----------
class Drums {
  constructor(ac, out) {
    this.ac = ac; this.out = out;
    this.hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const x = this.hiss.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  }
  env(t, v, fall) { const g = gain(this.ac, 0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.001); g.gain.setTargetAtTime(0, t + 0.001, fall); g.connect(this.out); return g; }
  hum(t, from, to, bend, v, fall, type = 'sine') { const o = tone(this.ac, type, from, t, fall * 7, this.env(t, v, fall)); o.frequency.setValueAtTime(from, t); o.frequency.setTargetAtTime(to, t, bend); }
  spit(t, type, f, q, v, fall) { const s = this.ac.createBufferSource(), b = filter(this.ac, type, f, q), g = this.env(t, v, fall); s.buffer = this.hiss; s.connect(b).connect(g); s.start(t, Math.random() * 0.5); s.stop(t + fall * 8); s.onended = () => g.disconnect(); }
  hit(name, t, v) {
    if (name === 'kick') { this.hum(t, 260, 62, 0.012, 0.85 * v, 0.05); this.spit(t, 'bandpass', 3500, 1, 0.9 * v, 0.006); }
    if (name === 'snare') { this.hum(t, 340, 190, 0.012, 0.3 * v, 0.035, 'triangle'); this.spit(t, 'highpass', 1800, -3, 0.8 * v, 0.035); }
    if (name === 'clap') { for (const d of [0, 0.011, 0.022]) this.spit(t + d, 'bandpass', 1500, 1.5, 1.5 * v, 0.006); this.spit(t + 0.03, 'bandpass', 1700, 1.2, 1.5 * v, 0.03); }
    if (name === 'hat') this.spit(t, 'highpass', 8500, -3, 0.55 * v, 0.012);
    if (name === 'open') this.spit(t, 'highpass', 7500, -3, 0.4 * v, 0.045);
    if (name === 'rim') { this.hum(t, 1700, 1650, 0.01, 0.5 * v, 0.008, 'triangle'); this.hum(t, 520, 480, 0.01, 0.4 * v, 0.01); }
    if (name === 'blip') this.hum(t, 900, 420, 0.012, 0.4 * v, 0.02);
  }
}

// ---------- playing ----------
const parse = text => tokens(text).map(x => x === '.' || x === '-' ? x : { n: parseInt(x.replace('~', '')), slid: x.startsWith('~'), loud: x.endsWith('!') });
export class Player {
  constructor(ac, dest) {
    this.ac = ac; this.out = gain(ac, 0.85);
    const glue = ac.createDynamicsCompressor(); glue.threshold.value = -12; glue.ratio.value = 3; glue.attack.value = 0.008; glue.release.value = 0.09;
    this.out.connect(glue).connect(gain(ac, 0.4)).connect(dest);
    this.low = gain(ac, 1); this.low.connect(this.out); this.top = gain(ac, 2.4); this.top.connect(this.out);
    this.drums = new Drums(ac, this.out); this.step = 0; this.next = 0;
  }
  schedule(state, t) {
    const i = this.step++, at = i % 16, dur = 15 / BPM, beat = BEATS[state.beat], swung = k => (k % 2 ? beat.swing * dur : 0), when = t + swung(at);
    if (this.bassKind !== state.bass) { this.voice?.stop(this.ac.currentTime); this.voice = new Bass(this.ac, this.low, state.bass); this.bassKind = state.bass; }
    for (const name of ['kick', 'snare', 'clap', 'hat', 'open', 'rim', 'blip']) {
      const c = beat[name]?.replace(/ /g, '')[at];
      if (c && c !== '.') this.drums.hit(name, when, c === 'X' ? 1 : c === 'x' ? 0.75 : 0.32);
      if (name === 'kick' && c === 'X') { this.low.gain.setTargetAtTime(0.6, when, 0.003); this.low.gain.setTargetAtTime(1, when + 0.04, 0.03); }      // the bass steps aside for a kick
    }
    const line = parse(LINES[state.line].text), j = i % line.length, note = line[j];
    if (note.n !== undefined) {
      let len = 1; while (len < line.length && line[(j + len) % line.length] === '-') len++;
      this.voice.play(when, note.n, len * dur, note.loud, note.slid, line[(j + len) % line.length].slid);
    }
    const top = TOPS[state.top];
    if (top.text) { const notes = parse(top.text), n = notes[i % notes.length]; if (n.n !== undefined) SOUNDS[top.sound](this.ac, this.top, when, hz(n.n), n.loud ? 1 : 0.7); }
  }
  run(get, onStep) {
    this.next = this.ac.currentTime + 0.06; this.step = 0;
    this.timer = setInterval(() => {
      if (this.next < this.ac.currentTime) this.next = this.ac.currentTime + 0.03;      // after a long pause of the page
      while (this.next < this.ac.currentTime + 0.14) { onStep?.(this.step % 16, this.next); this.schedule(get(), this.next); this.next += 15 / BPM; }
    }, 25);
  }
  halt() { clearInterval(this.timer); this.voice?.stop(this.ac.currentTime); this.voice = this.bassKind = null; }
}
export async function render(state, bars = 4) {
  const rate = 44100, ac = new OfflineAudioContext(2, Math.ceil(rate * (bars * 240 / BPM + 0.3)), rate), p = new Player(ac, ac.destination);
  for (let i = 0; i < bars * 16; i++) p.schedule(state, 0.05 + i * 15 / BPM);
  return ac.startRendering();
}
