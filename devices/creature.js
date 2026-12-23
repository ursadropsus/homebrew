// What every creature shares (docs/creatures.md). A creature eats the sound plugged into it: it tastes it (Taste), likes some of what
// it hears more than the rest (its diet), gets full of the same food after a while and hungry for something new (Belly), and while it
// eats it makes points of one kind. Nothing is ever judged: only what can be measured, and nothing can go wrong. A hungry creature only
// sleeps. The page calls taste and belly (instruments/studio/economy.js); the creature's own sound and picture read them.

// the kinds of point: grows at the END (the wallet stores them by name, so the order is only how they are shown)
export const KINDS = {
  slime: { label: 'slime', color: '#a6e35a' },
  light: { label: 'light', color: '#ffe27a' },
  warmth: { label: 'warmth', color: '#ff8f6b' },
  darkness: { label: 'darkness', color: '#8f6bff', hidden: true },      // hidden: nobody hears of it before they have made some
};
// the kinds a wallet knows of: a hidden one is only in there once some was made
export const known = wallet => Object.keys(KINDS).filter(k => !KINDS[k].hidden || wallet[k] != null);
// turned: what a maker's sound does to a creature that lives on the opposite. While any module of that maker is in what it eats it
// turns, bit by bit (the device's `shade`), eats by another diet and makes another kind of point. Unplugged, it turns back.
// the species: what each eats (weights add up to 1), the kind of point it makes, and in words what it eats and what wakes it.
// Grows at the END. A creature that listens (`listens`) has an IN like VOLUME FOLLOWER's; the others are effects, fed through their IN.
export const SPECIES = {
  slime: { diet: { hits: 0.6, low: 0.4 }, kind: 'slime', eats: 'eats hits and lows', hungry: 'plug a sound into its IN' },
  fireflies: { diet: { pulse: 0.7, high: 0.3 }, kind: 'light', listens: true, eats: 'eats a steady beat and high sounds', hungry: 'plug a sound with a beat into its IN',
    turned: { maker: 'deadshift', diet: { level: 1 }, kind: 'darkness', eats: 'eats the dark' } },
  polyp: { diet: { held: 0.6, mid: 0.4 }, kind: 'warmth', listens: true, eats: 'eats long notes and warm middle sounds', hungry: 'plug a sound with long notes into its IN' },
};
// at most this many points a minute, from a creature that eats all it likes and isn't full
export const PER_MINUTE = 12;

// what it tastes, all 0..1:
//   low mid high   how much there is in each band, against how loud the last seconds were
//   level          how loud it is (a 30 dB window)
//   hits           how many hits there are (about four a second is all)
//   pulse          how many hits land on the rack's 16ths, or a whole number of them apart: a steady beat
//   held           long sounds: loud, and no new hit for a while
//   change         how far the last few seconds sound from the last minute
const BANDS = [[35, 220], [220, 2200], [2200, 12000]];
export class Taste {
  low = 0; mid = 0; high = 0; level = 0; hits = 0; pulse = 0; held = 0; change = 0;
  hit = 0;                       // jumps to 1 on a hit, falls quickly: for the picture
  #tops = [1e-4, 1e-4, 1e-4]; #prev = null; #flux = 0; #body = 0; #last = 0; #hitAt = -1; #rate = 0; #fast = [0, 0, 0, 0]; #slow = [0, 0, 0, 0];
  constructor(ac) {
    this.ac = ac;
    this.node = ac.createAnalyser(); this.node.fftSize = 1024; this.node.smoothingTimeConstant = 0;
    this.f = new Float32Array(512);
  }
  // look once. now in seconds (the audio clock); host for the beat, or null
  hear(now, host) {
    const dt = Math.min(0.25, Math.max(0, now - this.#last)); this.#last = now;
    if (!dt) return this;
    const ease = (v, to, up, down) => v + (to - v) * (1 - Math.exp(-dt * (to > v ? up : down)));
    this.node.getFloatFrequencyData(this.f);
    const bin = this.ac.sampleRate / 1024, mag = this.#prev ?? new Float32Array(512);
    let flux = 0, total = 0;
    const got = BANDS.map(([a, b]) => {
      let s = 0;
      for (let i = Math.max(1, Math.floor(a / bin)), e = Math.min(511, Math.ceil(b / bin)); i <= e; i++) {
        const m = Number.isFinite(this.f[i]) ? 10 ** (this.f[i] / 20) : 0;
        s += m * m; flux += Math.max(0, m - mag[i]); mag[i] = m;
      }
      return Math.sqrt(s);
    });
    this.#prev = mag;
    total = got[0] + got[1] + got[2];
    const db = 20 * Math.log10(total + 1e-9), loud = Math.min(1, Math.max(0, (db + 52) / 30));
    this.level = ease(this.level, loud, 12, 3);
    const v = got.map((g, i) => { const t = (this.#tops[i] = Math.max(g, 1e-4, this.#tops[i] * Math.exp(-dt / 8))); return loud > 0.05 ? Math.min(1, g / t) : 0; });
    ['low', 'mid', 'high'].forEach((k, i) => { this[k] = ease(this[k], v[i] * Math.min(1, loud * 1.6), 8, 1.5); });
    // a hit: much more new sound than just before, and not straight after another one
    this.hit *= Math.exp(-dt * 9);
    const jump = flux / (total + 1e-6);
    // (and louder than it just was: a drone that beats or drifts is no hit)
    const rise = total / (this.#body + 1e-6);
    this.#body += (total - this.#body) * (1 - Math.exp(-dt * 4));
    if (loud > 0.12 && rise > 1.35 && jump > Math.max(0.5, this.#flux * 2.2) && now - this.#hitAt > 0.09) {
      if (this.#hitAt > 0 && host?.running) {
        // steady: the time since the last hit is (close to) a whole number of 16ths
        const gap = (now - this.#hitAt) / (15 / host.tempo.value), off = Math.abs(gap - Math.round(gap));
        this.pulse = Math.min(1, this.pulse + (gap < 16.5 && off < 0.2 ? 0.16 : -0.08));
      }
      this.#hitAt = now; this.hit = 1; this.#rate += 1;
    }
    this.#flux = ease(this.#flux, jump, 6, 6);
    this.#rate *= Math.exp(-dt / 2);                          // hits in about the last two seconds
    this.hits = ease(this.hits, Math.min(1, this.#rate / 8), 4, 1);
    const since = now - this.#hitAt;
    if (since > 2.5) this.pulse = Math.max(0, this.pulse - dt * 0.25);
    this.held = ease(this.held, loud > 0.25 && since > 0.6 ? Math.min(1, loud * 1.3) : 0, 0.8, 2);
    // change: the last few seconds against the last minute
    const now4 = [this.low, this.mid, this.high, this.hits];
    for (let i = 0; i < 4; i++) { this.#fast[i] = ease(this.#fast[i], now4[i], 1 / 3, 1 / 3); this.#slow[i] = ease(this.#slow[i], now4[i], 1 / 60, 1 / 60); }
    this.change = ease(this.change, Math.min(1, 2.2 * Math.hypot(...this.#fast.map((x, i) => x - this.#slow[i]))), 2, 0.5);
    return this;
  }
  // a creature that listens to a mixer channel: its analyser (null: none)
  follow(node) {
    if (node === this.src) return;
    try { this.src?.disconnect(this.node); } catch {}
    this.src = node; node?.connect(this.node);
  }
  rest(dt) { for (const k of ['low', 'mid', 'high', 'level', 'hits', 'held', 'change', 'hit']) this[k] *= Math.exp(-dt * 2); this.pulse = Math.max(0, this.pulse - dt * 0.1); }
}

// diet: { food: weight }, weights add up to 1. Fullness rises while it eats and falls again when what it hears changes,
// or when it hasn't eaten for a while. A full creature still makes a fifth of what it would.
export class Belly {
  appetite = 0;    // how much of what it likes it hears now
  fed = 0;         // the same, slower: how awake it looks
  full = 0;        // 0..0.8
  kept = 0;        // points made but not yet whole
  constructor(diet, kind) { this.diet = diet; this.kind = kind; }
  // dt seconds of food; returns the points made meanwhile
  eat(taste, dt, diet = this.diet) {
    let a = 0;
    for (const [k, w] of Object.entries(diet)) a += w * (taste[k] ?? 0);
    a = Math.min(1, Math.max(0, a * 1.25));
    this.appetite = a;
    this.fed += (a - this.fed) * (1 - Math.exp(-dt * (a > this.fed ? 1.5 : 0.3)));
    this.full = Math.min(0.8, Math.max(0, this.full + dt * (a / 150 - 0.012 - taste.change / 25)));
    const made = (PER_MINUTE / 60) * a * (1 - this.full) * dt;
    this.kept += made;
    return made;
  }
  rest(dt) { this.appetite = 0; this.fed *= Math.exp(-dt * 0.3); this.full = Math.max(0, this.full - dt * 0.02); }
}
