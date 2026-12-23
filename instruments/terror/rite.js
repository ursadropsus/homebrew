// THE RITUAL's rules: marks poured in salt from pin to pin, and a house that looks up once per pulse (docs/terror.md). Like tickling a
// creature: it answers what the hands did since it last looked, comes closer or turns away, and wants it faster the closer it is.
// A finished mark goes round as a loop. Walking wears its salt; pouring over a line renews it. Left alone, the house does that itself, and not always in the same place.
// Pure sums, no audio and no page. Places are in cells: pins sit on 0..6 across and 0..3 down, the slate reaches 0.9 past them.
import { DEAD } from '../../kit/worklets/salt-loops.js';
import { hash } from '../../kit/worklets/terror-music.js';
export const ACROSS = 7, DOWN = 4, EDGE = 0.9;
const FIRST = ['0,3 0,2 0,1 0,0 1,0 2,1 1,2 2,3 2,2 1,1', '1,1 2,0 3,0 3,1 4,2 3,3 3,2 2,1 3,1', '3,1 4,0 5,0 6,0 6,1 5,2 6,3 5,3 4,3 4,2 5,1 5,0'];      // each can be drawn in one line, and starts where the last one ended
const FLOORS = [0, 0.3, 0.6, 0.9], REACH = 0.3, MOST = 4, WEAR = 0.034, LONELY = 24, clamp = x => Math.min(1, Math.max(0, x));
const at = p => p.split(',').map(Number), id = (x, y) => `${x},${y}`;
export const legOf = (a, b) => (a < b ? `${a} ${b}` : `${b} ${a}`), legId = l => legOf(id(...l.a), id(...l.b));

// Marks nobody wrote. What kolams (drawn round dots) teach: a line that closes on itself, and symmetry; the figures are our own. Three pins wide, the same upside down,
// and then one corner is cut, so it is only nearly right. That makes 7, 9 and 11 lines: three loops fall together again only after 693 pulses.
const rings = new Map();
function closed(h) { if (rings.has(h)) return rings.get(h); const out = [], turned = ([x, y]) => [2 - x, 3 - y], near = (p, q) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) === 1;
  const go = (path, used, dir, run) => { const p = path[path.length - 1], z = turned(path[0]), to = h - path.length + 1; if (Math.max(Math.abs(p[0] - z[0]), Math.abs(p[1] - z[1])) > to) return; if (!to) { out.push([...path, ...path.slice(1).map(turned)]); return; }
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const q = [p[0] + i, p[1] + j]; if ((!i && !j) || q[0] < 0 || q[0] > 2 || q[1] < 0 || q[1] > 3) continue; const same = dir === 3 * i + j, a = legOf(id(...p), id(...q)), b = legOf(id(...turned(p)), id(...turned(q))); if ((same && run >= 2) || a === b || used.includes(a)) continue; go([...path, q], [...used, a, b], 3 * i + j, same ? run + 1 : 1); } };
  for (let x = 0; x < 3; x++) for (let y = 0; y < 4; y++) go([[x, y]], [], null, 0);
  const cut = []; for (const p of out) { const legs = new Set(p.slice(1).map((q, i) => legOf(id(...p[i]), id(...q)))), pins = new Set(p.map(q => id(...q))); if (pins.size < h + 1 || !p.some(q => q[0] === 0)) continue; if (near(p[0], p[2]) && !legs.has(legOf(id(...p[0]), id(...p[2])))) cut.push([p[0], ...p.slice(2)]); }
  rings.set(h, cut); return cut; }
export function marksOf(turn) { if (!turn) return FIRST.map(m => m.split(' ')); const long = [[4, 5, 6], [5, 6, 4], [6, 4, 5], [5, 4, 6]][Math.floor(hash(turn, 1) * 4)], out = [];
  // each begins on a pin of the one before, so the hand can walk there over finished salt
  for (let i = 0; i < 3; i++) { const all = closed(long[i]), n = all.length, from = Math.floor(hash(turn, 10 + i) * n); for (let k = 0; k < n; k++) { let p = all[(from + k) % n].slice(0, -1); if (i < 2 && !p.some(q => q[0] === 2)) continue; const start = p.findIndex(q => q[0] === 0 && (!i || out[i - 1].includes(id(2 * i, q[1])))); if (start < 0) continue; p = [...p.slice(start), ...p.slice(0, start)]; p.push(p[0]); out.push(p.map(([x, y]) => id(x + 2 * i, y))); break; } } return out; }

let ids = 1;
export class Rite {
  constructor(turn = 0, loops = []) {      // turn = the how manieth ritual · loops: what the last release left lying
    this.marks = marksOf(turn).map(pins => ({ start: pins[0], pins, legs: pins.slice(1).map((p, i) => legOf(pins[i], p)) })); this.turn = turn; this.loops = loops; this.changes = []; this.alone = 0; this.pulses = 0; this.full = 0; this.tide = 1; this.knows = false; this.strokes = 0; this.own = []; this.given = null; this.mended = [];
    this.at = null; this.tag = loops.reduce((n, l) => Math.max(n, ...l.legs.map(k => k.tag + 1)), 0); this.pouring = false; this.n = 0; this.held = new Map(); this.fresh = []; this.wrong = []; this.scraps = []; this.level = 0; this.seen = 0; this.quiet = 0; this.road = 0.35; this.lifts = 0; this.moved = false; this.turned = 0; this.angle = null; this.stage = 'marks'; this.last = null;
  }
  get mark() { return this.marks[this.n]; }
  get left() { return this.mark ? this.mark.legs.filter(l => !this.held.has(l) && !this.fresh.some(f => f.leg === l)) : []; }
  get floor() { return FLOORS[this.n]; }
  get part() { return this.mark ? this.mark.legs.filter(l => this.held.has(l)).length / this.mark.legs.length : 1; }
  get dread() { return clamp(this.level + 0.1 * this.seen); }
  get ring() { return Math.min(1, Math.abs(this.turned) / (2 * Math.PI) / 0.96); }
  get lines() { return this.loops.flatMap(l => l.legs); }
  strength(l) { return l.legs.reduce((s, k) => s + k.salt, 0) / l.legs.length; }
  // as the worklet wants them
  get score() { return this.loops.map(({ id, reg, how, legs }) => ({ id, reg, how, legs: legs.map(k => [...k.a, ...k.b, k.salt]) })); }
  // the tag for a grain at x, y: around the pin just reached it is still part of the line that led there
  grain(x, y) { if (this.last == null || this.at == null) return this.tag; const [a, b] = at(this.at); return Math.hypot(x - a, y - b) <= REACH + 0.06 ? this.last : this.tag; }
  start() { this.last = null; this.pouring = true; this.at = null; this.angle = null; this.own = []; this.tag++; this.lifts++; this.strokes++; this.alone = 0; }
  // a figure of one's own: four lines at least, some may lie there already
  lift() { if (!this.pouring) return null; this.pouring = false; this.scrap(); this.at = null; if (this.own.length > 3 && this.own.filter(o => !o.old).length > 1) this.given = this.own; else for (const o of this.own) if (!o.old) this.scraps.push({ tag: o.tag, age: 0 }); this.own = []; return this.stage === 'ring' ? this.unwind() : null; }
  scrap() { this.scraps.push({ tag: this.tag, age: 0 }); }
  // salt falls here. Call it for every tenth of a cell or so. → a pin that was reached, 'hold' (the circle is half drawn), 'open' (it's closed), or null
  pour(x, y) { this.moved = true; const ring = this.stage === 'ring'; if (!ring && this.stage !== 'marks') return null;
    if (ring && !this.own.some(o => !o.old)) { const u = x - (ACROSS - 1) / 2, v = y - (DOWN - 1) / 2; if (Math.max(Math.abs(u) / 3, Math.abs(v) / 1.5) >= 1.02) { const a = Math.atan2(v / 1.5, u / 3), was = this.ring; if (this.angle != null) { let d = a - this.angle; d -= 2 * Math.PI * Math.round(d / 2 / Math.PI); this.turned += d; } this.angle = a; if (this.ring >= 1) { this.stage = 'open'; return 'open'; } return was < 0.5 && this.ring >= 0.5 ? 'hold' : null; } if (this.ring > 0.1) return null; }
    const px = Math.round(x), py = Math.round(y); if (px < 0 || py < 0 || px >= ACROSS || py >= DOWN || Math.hypot(x - px, y - py) > REACH) return null; const pin = id(px, py); if (pin === this.at) return null;
    if (this.at == null) { this.at = pin; return pin; }
    const a = at(this.at), b = [px, py], leg = legOf(this.at, pin), near = Math.max(Math.abs(a[0] - px), Math.abs(a[1] - py)) < 2, tag = this.last = this.tag++, lies = this.lines.some(k => legId(k) === leg); this.at = pin;
    if (this.left.includes(leg)) { this.fresh.push({ leg, tag, a, b }); if (lies) this.mended.push({ leg, tag }); } else if (this.held.has(leg) || this.fresh.some(f => f.leg === leg) || this.own.some(o => legId(o) === leg)) this.scraps.push({ tag, age: 0, over: leg }); else if (lies) { this.mended.push({ leg, tag }); if (ring) this.own.push({ a, b, tag, old: true }); } else if (ring && near) this.own.push({ a, b, tag }); else this.wrong.push({ leg, tag }); return pin; }
  // the circle was let go of → 'let' if everybody was already holding their breath
  unwind() { const was = this.ring; this.turned = 0; this.angle = null; return was >= 0.5 ? 'let' : null; }
  add(legs, reg, how, fell) { if (this.loops.length >= MOST) { const worst = this.loops.reduce((a, b) => (this.strength(b) < this.strength(a) ? b : a)); this.loops = this.loops.filter(l => l !== worst); this.changes = this.changes.filter(c => c.loop !== worst); const used = new Set([...legs, ...this.lines].map(k => k.tag)); fell.push(...worst.legs.map(k => k.tag).filter(t => !used.has(t))); } this.loops.push({ id: ids++, reg, how, legs: legs.map(({ a, b, tag }) => ({ a, b, tag, salt: 1 })) }); }
  // what the light leaves lying: the loop with the most salt
  get survivor() { return this.loops.length ? this.loops.reduce((a, b) => (this.strength(b) >= this.strength(a) ? b : a)) : null; }
  // ---------- the house by itself ----------
  // it pours a worn line again. Every third time or so the corner lies one pin further. → { moves: [{ tag, a, b, c, d }], long: pulses } for the picture
  alter(moves) { const r = k => hash(this.pulses, k), all = this.loops.flatMap(loop => loop.legs.map((k, i) => ({ loop, i, k }))).filter(({ k }) => !this.changes.some(c => c.legs.some(l => l.k === k))); if (!all.length) return; const { loop, i, k } = all.reduce((a, b) => (b.k.salt < a.k.salt ? b : a)); if (k.salt > 0.42) return;
    const next = loop.legs[i + 1], joint = next && next.a[0] === k.b[0] && next.a[1] === k.b[1] && !this.changes.some(c => c.legs.some(l => l.k === next)), legs = [{ k, a: k.a, b: k.b }]; if (joint) legs.push({ k: next, a: next.a, b: next.b });
    if (r(1) < 0.36) { const c = [], others = new Set(loop.legs.filter(l => l !== k && !(joint && l === next)).map(legId)), far = joint ? next.b : null, fits = (p, q) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) === 1; for (let x = k.b[0] - 1; x <= k.b[0] + 1; x++) for (let y = k.b[1] - 1; y <= k.b[1] + 1; y++) { const p = [x, y]; if (x < 0 || y < 0 || x >= ACROSS || y >= DOWN || (x === k.b[0] && y === k.b[1]) || !fits(p, k.a) || (far && !fits(p, far)) || others.has(legOf(id(...k.a), id(...p))) || (far && others.has(legOf(id(...p), id(...far))))) continue; c.push(p); } if (c.length) { const p = c[Math.floor(r(2) * c.length)]; legs[0].b = p; if (joint) legs[1].a = p; } }
    const long = 9; this.changes.push({ loop, legs, left: long }); for (const l of legs) moves.push({ tag: l.k.tag, a: l.k.a, b: l.k.b, c: l.a, d: l.b, long }); }
  // The house looks up. where = { loop id: the leg its ember walks } → { took: legs that hold now, fell: salt (tags) that slides off, gone: tags that vanish under new salt, moves, kind }
  beat(where = {}) { const r = this.judge(where); if (r.fell.includes(this.last)) this.last = null; return r; }      // a line that fell takes no more salt, or a stub would stay
  judge(where) { const took = [], fell = [], gone = [], moves = []; let kind = null; this.pulses++; this.scraps = this.scraps.filter(s => { if (++s.age < 2) return true; if (this.stage !== 'ring' || !this.pouring) fell.push(s.tag); return false; });
    // walking wears; new salt over old renews
    for (const l of this.loops) { const k = l.legs[where[l.id]]; if (k) k.salt = Math.max(0, k.salt - WEAR * (0.6 + 0.8 * hash(this.pulses, l.id))); }
    for (const m of this.mended.splice(0)) { for (const k of this.lines) if (legId(k) === m.leg) { gone.push(k.tag); k.tag = m.tag; k.salt = 1; } took.push(m); } this.changes = this.changes.filter(c => { if (c.legs.some(l => gone.includes(l.k.tag) || l.k.salt === 1)) return false; if (--c.left > 0) return true; for (const l of c.legs) { l.k.a = l.a; l.k.b = l.b; l.k.salt = 0.95; } return false; });
    this.alone = this.moved || this.pouring ? 0 : this.alone + 1; if (this.alone > LONELY && this.alone % 5 === 0 && this.changes.length < 2) this.alter(moves);
    // one breath, one line: towards the reed. Every new stroke is another player: towards the strings
    if (this.lifts > 1 || (this.lifts && !this.pouring)) this.road += 0.13 * Math.min(2, this.lifts); else if (this.pouring && this.moved) this.road -= 0.055; else if (this.alone > LONELY) this.road += (0.5 + 0.42 * Math.sin(this.pulses / 47) - this.road) * 0.03; this.road = clamp(this.road); this.lifts = 0; const moved = this.moved; this.moved = false;
    if (this.stage !== 'marks') { for (const w of this.wrong.splice(0)) fell.push(w.tag); this.seen = Math.max(0.5, this.seen - 0.03);
      if (this.given) { const g = this.given, x = g.reduce((s, k) => s + k.a[0], 0) / g.length, z = g[g.length - 1].b, round = z[0] === g[0].a[0] && z[1] === g[0].a[1]; this.given = null; this.add(g, x < 2.2 ? 0 : x < 4 ? 1 : 2, round ? 0 : 1, fell); for (const k of g) took.push({ leg: legId(k), tag: k.tag }); this.full = 0; kind = 'given'; }
      // the tide: two slow waves that never quite agree, high when the last mark is done, lower when the salt is thin
      if (++this.full > 20) { const t = this.full - 20, all = this.loops.reduce((s, l) => s + this.strength(l), 0) / Math.max(1, this.loops.length); this.tide = clamp(0.5 + 0.34 * Math.cos(t / 26) + 0.24 * Math.cos(t / (13 + 6 * hash(this.turn, 5)))) * clamp(0.45 + all); this.level += (0.22 + 0.7 * this.tide - this.level) * 0.12; } else this.level = Math.max(this.level, this.floor); this.level = Math.min(this.level, 0.9); if (this.stage === 'ring' && this.knows && this.alone > 190 && this.level > 0.8) kind = 'closes'; return { took, fell, gone, moves, kind }; }
    const many = this.fresh.length, bad = this.wrong.length; for (const f of this.fresh.splice(0)) if (took.length < (many > 2 ? 1 : 2)) { took.push(f); this.held.set(f.leg, f); } else fell.push(f.tag); for (const w of this.wrong.splice(0)) fell.push(w.tag);
    // once it has seen a ritual through, it goes on without anybody
    if (this.knows && this.alone > 30 && this.alone % 4 === 0 && this.left.length) { const i = this.mark.legs.indexOf(this.left[0]), f = { leg: this.left[0], tag: this.tag++, a: at(this.mark.pins[i]), b: at(this.mark.pins[i + 1]), alone: true }; took.push(f); this.held.set(f.leg, f); this.strokes = hash(this.turn, 30 + this.n) < 0.5 ? 1 : 4; }
    if (bad) { this.seen *= 0.45; this.level -= 0.05 * Math.min(2, bad); kind = 'away'; }
    if (took.length) { this.quiet = 0; if (!bad) { this.seen = clamp(this.seen + (many > 2 ? -0.1 : 0.17)); kind = many > 2 ? 'hasty' : 'closer'; } }
    else if (!bad) { this.quiet += moved ? 0.5 : 1; this.seen = clamp(this.seen - (this.quiet > 1 ? 0.12 : 0)); if (this.quiet > 2) { this.level -= 0.012; kind = 'waits'; }
      if (this.quiet > 5 && !(this.knows && this.alone > 30)) { this.quiet -= 2; const l = this.mark.legs.filter(l => this.held.has(l)).pop(); if (l) { fell.push(this.held.get(l).tag); this.held.delete(l); kind = 'slips'; } } }
    if (this.part === 1) { this.add([...this.held.values()], this.n, this.strokes > 2 ? 1 : 0, fell); this.held = new Map(); this.strokes = this.pouring ? 1 : 0; this.n++; this.seen = clamp(this.seen + 0.2); this.quiet = 0; kind = 'locked'; if (!this.mark) { this.stage = 'ring'; this.full = 0; } }
    // it only comes all the way while it is looking
    const goal = this.floor + (this.mark ? (FLOORS[this.n + 1] - this.floor) * this.part * (0.55 + 0.45 * this.seen) : 0); if (took.length) this.level = Math.max(this.level, goal); this.level = Math.min(Math.max(this.level, this.floor), 0.9); return { took, fell, gone, moves, kind }; }
}
export { DEAD };
