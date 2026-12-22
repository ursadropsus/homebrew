// Tickling a creature (docs/creatures.md): a tone that slides back and forth over its spot strokes it. Every creature has a spot of its
// own for life (from its seed): a note, and how fast it likes to be stroked there. Each stroke makes it shiver; good ones add up, and
// the more excited it is, the faster it wants them. Taken all the way it has an EARGASM: it makes twice the points for a while, and
// then it has had enough for a few minutes. An LFO left alone only gets it purring: somebody has to turn its SPEED up along the way.
// Nothing here judges anything: a creature that is never tickled eats exactly as before.
// Pure sums, no audio and no page: feel(note, dt) gets the pitch heard now (a note number, or null when there is no clear one).

const HOLD = 1.1, TWICE = 30, REST = 150;            // seconds: its breath held, twice the points, had enough
const WIDTH = 0.36;                                  // how exact the speed must be, in octaves of speed
const fold = x => x - Math.floor(x);

// seed 0 (the first of a kind) likes the G two below middle C
export const spotOf = (seed = 0) => ({ note: seed ? 40 + Math.round(fold(seed * 91.7 + 0.13) * 14) : 43, pace: seed ? 1.7 + 0.8 * fold(seed * 37.3 + 0.41) : 2 });

export class Tickle {
  excited = 0;      // 0..1, 1 sets it off
  shiver = 0;       // jumps up with a stroke, falls quickly
  near = 0;         // a moving tone is close to the spot
  phase = 'calm';   // calm · held · bliss (twice the points) · spent
  left = 0;         // seconds left of the phase
  since = 99;       // seconds since it went off
  slow = 0;         // the last strokes were: below 0 too fast, above 0 too slow (octaves of speed)
  times = 1;        // how many times the points
  felt = { n: 0, kind: 'none' };   // the last stroke: a new n each time; kind: first · good · slow · fast · wide (too long) · spent · lost (they stopped)
  onStroke = null; onBliss = null;
  #t = 0; #note = null; #at = 0; #side = 0; #crossed = { 1: -99, '-1': -99 }; #far = { 1: 0, '-1': 0 }; #jump = false; #moving = 0; #last = -99;
  constructor(seed) { this.spot = spotOf(seed); }

  // the round trip it would like now, in seconds
  get want() { return this.spot.pace * (1 - 0.55 * this.excited); }

  feel(note, dt) {
    this.#pass(dt);
    if (note == null) { if (this.#t - this.#at > 1.5) { this.#side = 0; this.#note = null; } return; }
    const gap = Math.min(0.15, this.#t - this.#at), step = this.#note == null ? 0 : note - this.#note, d = note - this.spot.note;
    this.#note = note; this.#at = this.#t;
    // sliding, not jumping: a melody that leaps over the spot isn't a stroke
    if (Math.abs(step) > Math.max(1.2, 110 * gap)) this.#jump = true;
    this.#moving += (Math.min(1, Math.abs(step) / Math.max(gap, 0.01) / 3) - this.#moving) * Math.min(1, dt * 3);
    this.near += (Math.exp(-((d / 2.5) ** 2)) * this.#moving - this.near) * Math.min(1, dt * 10);
    const side = d > 0.5 ? 1 : d < -0.5 ? -1 : 0;
    if (!side) return;
    this.#far[side] = Math.max(this.#far[side], Math.abs(d));
    if (this.#side && side !== this.#side) this.#stroke(side);
    if (side !== this.#side) { this.#side = side; this.#far[side] = Math.abs(d); this.#jump = false; }
  }
  // over the spot: how long since the last time in this direction is one round trip
  #stroke(side) {
    const trip = this.#t - this.#crossed[side], jumped = this.#jump;
    this.#crossed[side] = this.#t; this.#last = this.#t;
    if (jumped || this.phase === 'held' || this.phase === 'bliss') return;
    if (this.phase === 'spent') { this.shiver = Math.max(this.shiver, 0.2); this.#feels('spent'); return; }
    // long strokes only brush past the spot; small ones round it do more
    const wide = Math.max(this.#far[1], this.#far[-1]), touch = Math.min(1, Math.max(0.3, 1.45 - wide / 11));
    let match = 0;
    if (trip < 12) { this.slow = Math.log2(trip / this.want); match = Math.exp(-((this.slow / WIDTH) ** 2)); }
    this.#feels(trip >= 12 ? 'first' : touch < 0.55 ? 'wide' : this.slow > 0.28 ? 'slow' : this.slow < -0.28 ? 'fast' : 'good');
    this.excited += 0.1 * match * touch;
    this.shiver = Math.min(1, Math.max(this.shiver, 0.25 + 0.3 * match * touch + 0.45 * this.excited));
    if (this.excited >= 1) { this.excited = 1; this.phase = 'held'; this.left = HOLD; this.found = true; }
    this.onStroke?.(this.shiver, this.excited);
  }
  #feels(kind) { this.felt = { n: this.felt.n + 1, kind }; }
  // what it wants now: above 0 faster (it rocks), below 0 slower (it flinches), 0 just like that, or nobody is stroking it
  get mood() { return this.phase === 'calm' && (this.felt.kind === 'slow' || this.felt.kind === 'fast') && this.#t - this.#last < 3.5 ? Math.max(-1, Math.min(1, this.slow * 1.6)) : 0; }
  get stroked() { return this.phase === 'calm' && this.#t - this.#last < 3.5; }
  #pass(dt) {
    this.#t += dt; this.since += dt;
    if (this.phase === 'calm' && this.excited > 0.2 && this.felt.kind !== 'lost' && this.#t - this.#last > 3.5) this.#feels('lost');
    this.shiver *= Math.exp(-dt * 2.6);
    if (this.phase === 'calm') this.excited = Math.max(0, this.excited - dt * 0.04);
    else if (this.phase !== 'held') this.excited *= Math.exp(-dt * 0.5);
    if (this.phase === 'calm' || (this.left -= dt) > 0) return;
    if (this.phase === 'held') { this.phase = 'bliss'; this.left = TWICE; this.times = 2; this.since = 0; this.onBliss?.(); }
    else if (this.phase === 'bliss') { this.phase = 'spent'; this.left = REST; this.times = 1; }
    else { this.phase = 'calm'; this.left = 0; }
  }
  rest(dt) { this.near *= Math.exp(-dt * 4); this.feel(null, dt); }
  // what it's doing, in words (null: nothing to do with tickling)
  get says() {
    if (this.phase === 'held') return 'holding its breath…';
    if (this.phase === 'bliss') return `EARGASM: twice the points for ${Math.ceil(this.left)} s`;
    if (this.phase === 'spent') return this.left > 60 ? 'blissfully done: ticklish again in a few minutes' : 'nearly ticklish again';
    if (this.#t - this.#last > 6) return null;
    const how = this.felt.kind === 'wide' ? ', in shorter strokes…' : this.slow > 0.2 ? ', a little faster…' : this.slow < -0.2 ? ', not so fast…' : ', just like that…';
    return (this.excited > 0.6 ? "don't stop" : this.excited > 0.2 ? 'purring' : 'that tickles') + (this.excited > 0.04 || this.slow ? how : '');
  }
}

// The pitch of a sound as a note number (69 = 440 Hz), or null: silence, noise, or several notes at once. From about 30 to 700 Hz.
// buf: the newest samples (at least 65 ms of them). It looks for the shortest time after which the wave repeats itself.
export function pitchOf(buf, rate) {
  const skip = Math.max(1, Math.round(rate / 8000)), r = rate / skip, most = Math.ceil(r / 30), win = Math.round(r * 0.03), n = most + win + 2;
  if (buf.length < n * skip) return null;
  const x = new Float32Array(n), from = buf.length - n * skip;
  let mean = 0;
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < skip; j++) s += buf[from + i * skip + j]; mean += x[i] = s / skip; }
  mean /= n;
  let power = 0;
  for (let i = 0; i < n; i++) { x[i] -= mean; power += x[i] * x[i]; }
  if (!(power / n > 1e-7)) return null;
  // how alike it is to itself a little later: 1 = the same
  const like = new Float32Array(most + 2);
  for (let lag = 2; lag < most + 2; lag++) {
    let a = 0, b = 0;
    for (let i = 0; i < win; i++) { const u = x[i], v = x[i + lag]; a += u * v; b += u * u + v * v; }
    like[lag] = b > 0 ? 2 * a / b : 0;
  }
  let lag = 2, best = 0;
  while (lag <= most && like[lag] > 0) lag++;          // past the start, where everything is like itself
  const tops = [];
  for (; lag <= most; lag++) if (like[lag] > 0.5 && like[lag] >= like[lag - 1] && like[lag] > like[lag + 1]) { tops.push(lag); best = Math.max(best, like[lag]); }
  if (best < 0.7) return null;
  const at = tops.find(l => l > r / 700 && like[l] > best * 0.9);
  if (!at) return null;
  const [a, b, c] = [like[at - 1], like[at], like[at + 1]], bend = a - 2 * b + c;
  return 69 + 12 * Math.log2(r / (at + (bend ? 0.5 * (a - c) / bend : 0)) / 440);
}
