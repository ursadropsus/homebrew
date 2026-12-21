// A DRAWPAD painting light into the place, as a long exposure: its spot is a sparkler held up in the scene. While pressed it
// leaves a trail that glows and fades over a couple of seconds, and sparks fly off it; resting, only a faint glow shows where
// it is. Numbers only, in the scene's thread: the trail becomes dots of the scene (picture coordinates), so FREEZE, DELAY and
// BEAT REPEAT do to it what they do to every other light. Ages count in the world's time: a FREEZE stops the fading too.
const LIFE = 2.4, GAP = 0.006, MOST = 900, SPARKS = 120;        // s a trail lasts · picture widths between its points · most points

// the colour of WHEEL: none is the glass's own cyan, then once round the colour wheel
const hue = z => {
  if (z < 0.02) return [0.45, 0.88, 1];
  const c = [0, 0.33, 0.67].map(o => 0.5 + 0.5 * Math.cos(2 * Math.PI * (z + o)));
  return c.map(v => 0.3 + 0.7 * v);
};

export class Brush {
  #pens = new Map();          // id → { x, y, press, z, seen }: what the page last said
  #heads = new Map();         // id → where the trail last got a point
  #trail = [];                // { x, y, age, press, c }, x and y on the pad (0..1)
  #sparks = [];               // { x, y, vx, vy, age, life, c }
  // [{ id, x, y, press, z }] from the page, every frame it draws; an empty list = nobody paints
  tell(list, now) {
    for (const p of list) this.#pens.set(p.id, { ...p, seen: now });
    for (const [id, p] of this.#pens) if (now - p.seen > 0.5) { this.#pens.delete(id); this.#heads.delete(id); }
  }
  get busy() { return this.#pens.size > 0 || this.#trail.length > 0 || this.#sparks.length > 0; }
  // move the world on by dt (0 while frozen)
  step(dt) {
    if (dt <= 0) return;
    for (const d of this.#trail) d.age += dt;
    this.#trail = this.#trail.filter(d => d.age < LIFE);
    for (const s of this.#sparks) { s.age += dt; s.vy -= dt * 1.6; s.vx *= Math.exp(-dt * 2); s.x += s.vx * dt; s.y += s.vy * dt; }
    this.#sparks = this.#sparks.filter(s => s.age < s.life);
    for (const [id, p] of this.#pens) {
      const c = hue(p.z), last = this.#heads.get(id);
      if (p.press > 0.06) {
        // points all along the way since the last frame, so a fast stroke stays one line
        const from = last ?? p, n = Math.min(40, Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / GAP)));
        for (let i = 1; i <= n; i++) this.#trail.push({ x: from.x + (p.x - from.x) * i / n, y: from.y + (p.y - from.y) * i / n, age: dt * (1 - i / n), press: p.press, c });
        this.#heads.set(id, { x: p.x, y: p.y });
        // a sparkler: a few sparks a frame, more the harder it's pressed
        for (let k = Math.random() * 7 * p.press * dt * 30; k > Math.random(); k--) {
          const a = Math.random() * Math.PI * 2, v = 0.15 + Math.random() * 0.45;
          this.#sparks.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.1, age: 0, life: 0.2 + Math.random() * 0.45, c });
        }
      } else this.#heads.delete(id);
    }
    if (this.#trail.length > MOST) this.#trail.splice(0, this.#trail.length - MOST);
    if (this.#sparks.length > SPARKS) this.#sparks.splice(0, this.#sparks.length - SPARKS);
  }
  // the dots to draw, fresh objects every time. at: where the pad hangs in the picture { x, y (its middle), w (share of the
  // picture's width), depth }; A = the picture's width / height, so the square stays square
  dots(at, A) {
    const { x: cx, y: cy, w, depth } = at, h = w * A, X = u => cx + (u - 0.5) * w, Y = v => cy + (0.5 - v) * h, out = [];
    for (const d of this.#trail) {
      const k = (1 - d.age / LIFE) ** 2, b = k * (0.35 + 0.65 * d.press);
      out.push({ x: X(d.x), y: Y(d.y), depth, size: 0.0012 + 0.0022 * d.press * (0.4 + 0.6 * k), c: d.c.map(v => v * b) });
    }
    for (const s of this.#sparks) {
      const k = 1 - s.age / s.life;
      out.push({ x: X(s.x), y: Y(s.y), depth, size: 0.0011, c: [k, 0.85 * k, 0.6 * k].map((v, i) => v * (0.6 + 0.4 * s.c[i])) });
    }
    // the spot itself: bright while pressed, a faint glow while it only rests there
    for (const p of this.#pens.values()) {
      const k = 0.18 + 0.82 * p.press;
      out.push({ x: X(p.x), y: Y(p.y), depth, size: 0.003 + 0.004 * p.press, c: p.press > 0.06 ? [k, k, k] : hue(p.z).map(v => v * 0.3) });
    }
    return out;
  }
}
