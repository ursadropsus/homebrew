// TINY GAME: a little console that comes when all five TINY boxes are joined in one row (instruments/studio/main.js). Five colours of sand, one per box, are to be sorted into bottles;
// a full bottle gives its box a new part from the next half bar on, so a new tune arrives piece by piece. The rules are in sand.js, the tunes in tinytunes.js, the picture in bodies/tinygame.js.
// It makes no sound of its own: pouring plays softly on the TINY TUNE, a full bottle on the TINY NOISES, and the last one sets off a fill on the TINY DRUMS.
// opts: level, sand (the bottles), veil (covered layers at the bottom of each), got (a bit per box that has its new part), best (tunes won), game (the cartridge: 0 = SAND, 1 = RIDE), at (the track chosen in RIDE), tracks (how many are finished), tops (the best points on each), tunes (those passed there, a bit each), mine (the player's own parts, kept before they are replaced).
import { Device } from '../kit/device.js';
import { rowOf } from './tiny.js';
import { COUNT, deal, done, pour, pours, solve, won } from './sand.js';
import { partsOfTune, tuneName } from './tinytunes.js';

export const COLORS = ['tinydrums', 'tinytune', 'tinybass', 'tinyfx', 'tinynoise'], ALL = (1 << COUNT) - 1;
export const kindName = c => ['drums', 'tune', 'bass', 'effects', 'noises'][c];
// the row that has all five, or null
export function fullRow(host) {
  for (const i of host.inst.values()) if (i.type === COLORS[0]) { const row = rowOf(host, i.id); if (COLORS.every(t => row.some(x => x.type === t))) return row; }
  return null;
}
// a GAMEPAD right above or below it, their left edges in line, plays it (bodies/tinygame.pads.js): only where they stand decides, so nothing has to be saved. The numbers are their heights in cells
export const touches = (pad, game) => pad.x != null && pad.x === game.x && (pad.y + 17 === game.y || game.y + 14 === pad.y);
const ok = s => Array.isArray(s) && s.length > COUNT && s.length < 9 && s.every(b => Array.isArray(b) && b.length <= 4) && [...Array(COUNT).keys()].every(c => s.flat().filter(x => x === c).length === 4) && s.flat().length === COUNT * 4;

// one game. It works with the rack stopped too (then nothing waits for the bar), so it belongs to the panel, not to the device
export class Match {
  constructor(host, inst) { this.host = host; this.inst = inst; this.past = []; this.queue = null; if (!ok(this.o.sand)) this.start(Math.max(1, Math.round(this.o.level) || 1)); this.o.best ??= 0; }
  get o() { return this.inst.opts; }
  get level() { return this.o.level; }
  get sand() { return this.o.sand; }
  get veil() { return this.o.veil ?? []; }
  get won() { return won(this.sand); }
  // colours that are sorted, and those whose box still waits for its part
  get full() { return this.sand.reduce((a, b) => a | (done(b) ? 1 << b[0] : 0), 0); }
  get waiting() { return this.full & ~this.given; }
  // boxes that have had their part in this level. `had` isn't undone with the rack: ctrl+z takes a new part back, and it stays back
  get given() { if (this.had?.level !== this.level) this.had = { level: this.level, bits: 0 }; this.had.bits &= this.full; return (this.o.got ?? 0) | this.had.bits; }
  get complete() { return this.given === ALL; }
  start(level) { Object.assign(this.o, { level, ...deal(level), got: 0 }); this.past = []; this.had = null; }
  changed() { this.host.dispatchEvent(new Event('links')); }      // so undo and saving see it
  // where the top of bottle a could usefully go; of several empty bottles only the nearest
  places(a) {
    const s = this.sand, free = s.map((_, b) => b).filter(b => !s[b].length && this.can(a, b)).sort((p, q) => Math.abs(p - a) - Math.abs(q - a));
    return [...s.map((_, b) => b).filter(b => s[b].length && this.can(a, b)), ...(new Set(s[a]).size > 1 ? free.slice(0, 1) : [])];
  }
  // nothing left but to pour like onto like: that needs no player. → [from, to] or null
  get rest() {
    if (this.won || this.sand.some((b, i) => this.veil[i] || new Set(b).size > 1)) return null;
    for (const [a, x] of this.sand.entries()) for (const [b, y] of this.sand.entries()) if (x.length && y.length && x.length <= y.length && this.can(a, b)) return [a, b];
    return null;
  }
  can(a, b) { return pours(this.sand, a, b, this.veil); }
  pour(a, b) {
    const n = this.can(a, b); if (!n) return 0; this.past.push([this.sand, this.veil]); if (this.past.length > 200) this.past.shift();
    const sand = pour(this.sand, a, b, n), full = done(sand[b]); this.o.veil = this.veil.map((v, i) => Math.min(v, Math.max(0, sand[i].length - 1))); this.o.sand = sand; this.sing(n, sand[b].length - n); if (full) this.cheer(); this.changed(); return n;
  }
  back() { const was = this.past.pop(); if (!was) return false; [this.o.sand, this.o.veil] = was; this.changed(); return true; }
  again() { const { sand, veil } = deal(this.level); this.past.push([this.sand, this.veil]); Object.assign(this.o, { sand, veil }); this.changed(); }
  hint() { return solve(this.sand)?.[0] ?? null; }
  // is there anything left to do?
  get stuck() { return !this.won && !this.sand.some((_, a) => this.places(a).length); }

  // ---------- the boxes ----------
  // the number of the tune the TINY TUNE has now, 0 = the player's own
  // tunes the player has: won with sand (up to `best`), or passed on a track of RIDE (`tunes`, a bit each)
  has(n) { return n <= this.o.best || !!((this.o.tunes ?? 0) >> n & 1); }
  get known() { return Math.max(this.level, this.o.best, 31 - Math.clz32(this.o.tunes ?? 0)); }
  get playing() { const t = this.boxes('tinytune')[0]; if (t) for (let n = 1; n <= this.known; n++) if (Object.entries(partsOfTune(n).tinytune).every(([k, v]) => t.p[k].base === v)) return n; return 0; }
  get whole() { return fullRow(this.host) ?? []; }
  boxes(type) { return (fullRow(this.host) ?? []).filter(i => i.type === type); }
  // the player's own part is kept: anything that isn't from one of the tunes
  keep(type, box) {
    const now = Object.fromEntries(Object.keys(partsOfTune(1)[type]).map(k => [k, box.p[k].base])), same = p => Object.entries(p).every(([k, v]) => now[k] === v);
    for (let n = 1; n <= this.known; n++) if (same(partsOfTune(n)[type])) return;
    this.o.mine = { ...this.o.mine, [type]: now };
  }
  give(type, part) {
    const row = fullRow(this.host); if (!row || !part) return; const list = row.filter(i => i.type === type); if (!list.length) return; this.keep(type, list[0]);
    for (const i of list) for (const k of Object.keys(partsOfTune(1)[type])) if (Number.isFinite(part[k])) i.p[k].set(part[k], 'ui');
    if (type === 'tinytune' && Number.isFinite(part.major)) for (const i of row) i.p.major?.set(part.major, 'ui');      // one scale for the whole row
  }
  next() { this.start(this.level + 1); this.changed(); }
  // what is due at the start of a half bar: a tune picked from the list, parts for the bottles that are full, and a moment after the last of them the next level. → did anything happen
  bar() {
    if (this.queue != null) { const n = this.queue, parts = n ? partsOfTune(n) : { ...this.o.mine }; this.queue = null; for (const t of COLORS) this.give(t, parts[t]); this.changed(); this.host.say(n ? tuneName(n) : 'your own tune', 'is playing', 1800); return true; }
    if (this.complete) { if (performance.now() - (this.wonAt ?? 0) < 1100) return false; this.next(); return true; }
    const w = this.waiting; if (!w) return false; const parts = partsOfTune(this.level), names = [];
    for (let c = 0; c < COUNT; c++) if (w >> c & 1) { this.give(COLORS[c], parts[COLORS[c]]); names.push(kindName(c)); }
    this.o.got = this.given | w; this.had.bits |= w; const all = this.complete; if (all) { this.o.best = Math.max(this.o.best, this.level); this.wonAt = performance.now(); } this.changed();
    this.host.say(all ? `new tune: ${tuneName(this.level)}` : `new ${names.join(' + ')}`, all ? `level ${this.level} is done` : 'sorted, so it plays something new', 2600); return true;
  }
  pick(n) { this.queue = n; if (!this.inst.on()) this.bar(); }

  // ---------- sound: only while the rack runs, on its 16ths ----------
  // the time of the k-th 16th from about `wait` seconds on
  soon(wait = 0) { const { host } = this, now = host.ac.currentTime, dur = 15 / host.tempo.value, pos = host.position(now), s = Math.ceil(pos + wait / dur); return k => ({ t: now + (s + k - pos) * dur, dur, i: ((Math.floor(s + k) % 16) + 16) % 16 }); }
  sing(n, low) {
    const box = this.boxes('tinytune')[0]; if (!this.inst.on() || !box?.dev) return; const at = this.soon(0.12), dev = box.dev;
    for (let k = 0; k < n * 2 + 1; k++) { const { t, dur, i } = at(k / 2), r = dev.root((dev.now ?? 0) + 1, i >> 3); dev.note(r % 7 + [0, 2, 4, 7, 9, 11, 14, 16, 18][Math.min(8, low + k)], t, dur * 0.42, 0.3, i); }      // it rises as the bottle fills
  }
  cheer() { const box = this.boxes('tinynoise')[0]; if (this.inst.on() && box?.dev && box.p.on.value) box.dev.hit(5, this.soon(0.35)(0).t, 0.7); }
  fill(s, t, dur) { const i = s % 8, box = this.boxes('tinydrums')[0]; if (i >= 4 && this.won && this.waiting && box?.dev && box.p.on.value) { box.dev.hit(1, t, 0.45 + (i - 4) * 0.15, dur); if (i % 2 === 0) box.dev.hit(3, t + dur / 2, 0.6, dur); } }
}

export class TinyGame extends Device {
  static type = 'tinygame';
  static family = 'tool';
  static params() { return []; }
  get match() { return this.host.inst.get(this.id)?.match; }
  before(s) { if (this.match?.ride) this.match.ride.before(s); else if (s % 8 === 0) this.match?.bar(); }      // before any box plays this step
  step(s, t, dur) { this.match?.fill(s, t, dur); this.match?.ride?.step(s, t, dur); }      // ride: while the second cartridge is being played (ride.js)
}
