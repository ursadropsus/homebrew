// THE RITUAL's rules: marks poured in salt from pin to pin, and a house that looks up once per pulse (docs/terror.md). Like tickling a
// creature: it answers what the hands did since it last looked, comes closer or turns away, and wants it faster the closer it is.
// Pure sums, no audio and no page. Places are in cells: pins sit on 0..6 across and 0..3 down, the slate reaches 0.9 past them.
export const ACROSS = 7, DOWN = 4, EDGE = 0.9;
const MARKS = ['0,3 0,2 0,1 0,0 1,0 2,1 1,2 2,3 2,2 1,1', '1,1 2,0 3,0 3,1 4,2 3,3 3,2 2,1 3,1', '3,1 4,0 5,0 6,0 6,1 5,2 6,3 5,3 4,3 4,2'];      // each can be drawn in one line, and starts where the last one ended
const FLOORS = [0, 0.3, 0.6, 0.9], REACH = 0.3, clamp = x => Math.min(1, Math.max(0, x));
export const legOf = (a, b) => (a < b ? `${a} ${b}` : `${b} ${a}`);

export class Rite {
  constructor(turn = 0) {      // turn = the how manieth ritual: the marks are mirrored, so it isn't the same twice in a row
    this.marks = MARKS.map(m => m.split(' ').map(p => { let [x, y] = p.split(',').map(Number); if (turn & 1) x = ACROSS - 1 - x; if (turn & 2) y = DOWN - 1 - y; return `${x},${y}`; })).map(pins => ({ start: pins[0], path: pins, legs: pins.slice(1).map((p, i) => legOf(pins[i], p)) }));
    this.at = null; this.tag = 0; this.pouring = false; this.n = 0; this.held = new Map(); this.fresh = []; this.wrong = []; this.scraps = []; this.level = 0; this.seen = 0; this.quiet = 0; this.road = 0.35; this.lifts = 0; this.moved = false; this.turned = 0; this.angle = null; this.stage = 'marks'; this.last = null; this.lost = 0;
  }
  get mark() { return this.marks[this.n]; }
  get left() { return this.mark ? this.mark.legs.filter(l => !this.held.has(l) && !this.fresh.some(f => f.leg === l)) : []; }
  get floor() { return FLOORS[this.n]; }
  get part() { return this.mark ? this.mark.legs.filter(l => this.held.has(l)).length / this.mark.legs.length : 1; }
  get dread() { return clamp(this.level + 0.1 * this.seen); }
  get ring() { return Math.min(1, Math.abs(this.turned) / (2 * Math.PI) / 0.96); }
  // the tag for a grain at x, y: around the pin just reached it is still part of the line that led there
  grain(x, y) { if (this.last == null || this.at == null) return this.tag; const [a, b] = this.at.split(',').map(Number); return Math.hypot(x - a, y - b) <= REACH + 0.06 ? this.last : this.tag; }
  start() { this.last = null; this.pouring = true; this.at = null; this.angle = null; this.tag++; this.lifts++; }
  lift() { if (!this.pouring) return null; this.pouring = false; this.scrap(); this.at = null; return this.stage === 'ring' ? this.unwind() : null; }
  scrap() { this.scraps.push({ tag: this.tag, age: 0 }); }
  // salt falls here. Call it for every tenth of a cell or so. → a pin that was reached, 'hold' (the circle is half drawn), 'open' (it's closed), or null
  pour(x, y) { this.moved = true;
    if (this.stage === 'ring') { const u = x - (ACROSS - 1) / 2, v = y - (DOWN - 1) / 2; if (Math.max(Math.abs(u) / 3, Math.abs(v) / 1.5) < 1.02) return null; const a = Math.atan2(v / 1.5, u / 3), was = this.ring; if (this.angle != null) { let d = a - this.angle; d -= 2 * Math.PI * Math.round(d / 2 / Math.PI); this.turned += d; } this.angle = a; if (this.ring >= 1) { this.stage = 'open'; return 'open'; } return was < 0.5 && this.ring >= 0.5 ? 'hold' : null; }
    if (this.stage !== 'marks') return null; const px = Math.round(x), py = Math.round(y); if (px < 0 || py < 0 || px >= ACROSS || py >= DOWN || Math.hypot(x - px, y - py) > REACH) return null; const pin = `${px},${py}`; if (pin === this.at) return null;
    if (this.at == null) { this.at = pin; return pin; }
    const leg = legOf(this.at, pin), tag = this.last = this.tag++; this.at = pin; if (this.left.includes(leg)) this.fresh.push({ leg, tag }); else if (this.held.has(leg) || this.fresh.some(f => f.leg === leg)) this.scraps.push({ tag, age: 0, over: leg }); else this.wrong.push({ leg, tag }); return pin; }
  // the circle was let go of → 'let' if everybody was already holding their breath
  unwind() { const was = this.ring; this.turned = 0; this.angle = null; return was >= 0.5 ? 'let' : null; }
  // the house looks up → { took: legs that hold now, fell: salt (tags) that slides off, kind }
  beat() { const took = [], fell = []; let kind = null; this.scraps = this.scraps.filter(s => { if (++s.age < 2) return true; if (this.stage !== 'ring' || !this.pouring) fell.push(s.tag); return false; });
    // one breath, one line: towards the reed. Every new stroke is another player: towards the strings
    if (this.lifts > 1 || (this.lifts && !this.pouring)) this.road += 0.13 * Math.min(2, this.lifts); else if (this.pouring && this.moved) this.road -= 0.055; this.road = clamp(this.road); this.lifts = 0; const moved = this.moved; this.moved = false;
    if (this.stage !== 'marks') { this.seen = Math.max(0.5, this.seen - 0.03); this.level = this.floor; return { took, fell, kind }; }
    const many = this.fresh.length, bad = this.wrong.length; for (const f of this.fresh.splice(0)) if (took.length < (many > 2 ? 1 : 2)) { took.push(f); this.held.set(f.leg, f.tag); } else fell.push(f.tag); for (const w of this.wrong.splice(0)) fell.push(w.tag);
    if (bad) { this.seen *= 0.45; this.level -= 0.05 * Math.min(2, bad); kind = 'away'; this.lost = clamp(this.lost + 0.5); }
    if (took.length) { this.quiet = 0; this.lost = Math.max(0, this.lost - 0.35); if (!bad) { this.seen = clamp(this.seen + (many > 2 ? -0.1 : 0.17)); kind = many > 2 ? 'hasty' : 'closer'; } }
    else if (!bad) { this.quiet += moved ? 0.5 : 1; this.seen = clamp(this.seen - (this.quiet > 1 ? 0.12 : 0)); if (this.quiet > 2) { this.lost = clamp(this.lost + 0.2); this.level -= 0.012; kind = 'waits'; }
      if (this.quiet > 5) { this.quiet -= 2; const l = this.mark.legs.filter(l => this.held.has(l)).pop(); if (l) { fell.push(this.held.get(l)); this.held.delete(l); kind = 'slips'; } } }
    if (this.part === 1) { this.n++; this.seen = clamp(this.seen + 0.2); this.quiet = 0; kind = 'locked'; if (!this.mark) this.stage = 'ring'; }
    // it only comes all the way while it is looking
    const goal = this.floor + (this.mark ? (FLOORS[this.n + 1] - this.floor) * this.part * (0.55 + 0.45 * this.seen) : 0); if (took.length) this.level = Math.max(this.level, goal); this.level = Math.min(Math.max(this.level, this.floor), 0.9); return { took, fell, kind }; }
}
