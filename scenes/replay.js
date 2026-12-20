// When a BEAT REPEAT plays a slice again, the place does the same. What the scene drew in the last seconds is kept (as
// numbers, not pictures), and every repeat shows exactly the moments its sound was taken from: flames, sparks, cars and
// waves jump back with it, backwards if it plays backwards, faster if it's pitched up. The world goes on underneath, like the music.
// Every repeat also leaves a ring of light round the lamp. The gap to the ring before it is how long the slice is, so
// the rings are a drawing of the rhythm. They stay where they are: no spot lights up more than about twice a second.
// Times are in seconds, all on one clock. Nothing here draws.
const KEEP = 4.5, TAKE = 3.4, LONG = 0.34;                        // LONG: shorter slices repeat movement only; brightness is held, or it would strobe
export const RINGS = 24;
const FAR = 1500, TIGHT = 62, SPEED = 950;                        // px: how far out rings go, the smallest gap, px per second of slice

export class Replay {
  rings = new Float32Array(RINGS * 2);                            // radius, strength
  ringing = 0;
  #past = []; #told = []; #on = null; #take = null; #next = 0; #out = 0; #ringAt = -1;
  // a repeat: { id, at: when it's heard, slice: which one (the same for all its repeats; `from` wobbles with the clocks), from: where it starts, size, n: which one, rate, back, gain }, or { id, end: when }
  tell(m) { this.#told.push(m); this.#told.sort((a, b) => (a.at ?? a.end) - (b.at ?? b.end)); }
  // what the scene shows at this moment: { values, dots, glow, lamp, music, mood, time }
  keep(now, shot) {
    const kept = { at: now, shot };
    this.#past.push(kept);
    while (this.#past[0].at < now - KEEP) this.#past.shift();
    if (this.#take && now < this.#take.from + TAKE) this.#take.shots.push(kept);
  }
  // what was seen at that moment, if it's still known
  before(at) { return this.#past.length && this.#past[0].at <= at ? this.#past.findLast(s => s.at <= at).shot : null; }
  // what to show instead, or null. steady: names of the values that are brightness
  look(now, dt, steady = []) {
    while (this.#told.length && (this.#told[0].at ?? this.#told[0].end) <= now) this.#hear(this.#told.shift());
    this.ringing = 0;
    for (let i = 0; i < RINGS; i++) {                             // bright when it's laid, then calmer; gone soon after the last repeat
      const s = this.rings[i * 2 + 1], rest = this.#on ? Math.min(s, 0.7) : 0;
      this.rings[i * 2 + 1] = rest + (s - rest) * Math.exp(-dt * (this.#on ? 5 : 2.6));
      if (this.#on) this.rings[i * 2 + 1] *= Math.exp(-dt * 0.25);
      this.ringing = Math.max(this.ringing, this.rings[i * 2 + 1]);
    }
    const r = this.#on;
    if (r && now > r.at + r.size + 0.15) this.#on = this.#take = null;             // no news: the rack was stopped, or the module taken out
    const shots = this.#take?.shots;
    if (!this.#on || !shots.length) return null;
    const gone = Math.min(r.size, (now - r.at) * r.rate), want = r.from + (r.back ? r.size - gone : gone);
    const { shot } = shots.findLast(s => s.at <= want + 0.004) ?? shots[0];
    if (r.size >= LONG) return shot;
    const part = shots.filter(s => s.at >= r.from && s.at <= r.from + r.size), held = (part.length ? part : [shots[0]]).reduce((a, b) => (b.shot.lamp.power > a.shot.lamp.power ? b : a)).shot;
    return { ...shot, values: { ...shot.values, ...Object.fromEntries(steady.map(k => [k, held.values[k]])) }, music: held.music, mood: held.mood, glow: held.glow, lamp: { ...shot.lamp, c: held.lamp.c, shade: held.lamp.shade, power: held.lamp.power } };
  }
  #hear(m) {
    if (m.end != null) { if (this.#on?.id === m.id) this.#on = this.#take = null; return; }
    if (this.#take?.slice !== m.slice || this.#on?.id !== m.id) {
      this.#take = { slice: m.slice, from: m.from, shots: this.#past.filter(s => s.at >= m.from - 0.04) };
      this.#out = 0; this.rings.fill(0);
    }
    this.#on = m;
    if (m.at - this.#ringAt < 0.024 && m.at >= this.#ringAt) return;
    this.#ringAt = m.at;
    this.#out += Math.max(TIGHT, m.size * SPEED);
    if (this.#out > FAR) this.#out = Math.max(TIGHT, Math.min(FAR, m.size * SPEED));
    this.rings.set([m.back ? FAR + TIGHT - this.#out : this.#out, Math.min(1, m.gain)], this.#next * 2);
    this.#next = (this.#next + 1) % RINGS;
  }
}
