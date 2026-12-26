// BARN CROWD by Levee & Daughters: a boot on the boards, clapping hands, beer mugs and hollers, all of them recordings. Every note that comes in is one of the four, by its step in the scale: boot, hands, mugs, holler, and round
// again. BEAT lets the crowd keep time by itself, along with a FIDDLE's tune if there is one. PEOPLE = how many; each has a place, a pitch and a habit of being early or late, always the same: a crowd, not chance.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { recordPorch } from '../kit/recordings.js';
import { SCALES } from './melody.js';
import { LILT, TUNES, dice, parlour, placeOf, session, weigh } from './hoedown.js';

export const GROUPS = ['stomp', 'clap', 'mug', 'holler'], KNOBS = { stomp: 'stomps', clap: 'claps', mug: 'mugs', holler: 'hollers' };
// one bar of eight places (or of six, a jig), two bars each: X loud, x plain, o soft. Grows at the END
const beat = (a, b) => ({ 8: a, 6: b });
export const BEATS = {
  'as sent': null,
  hoedown: beat({ stomp: 'X...x... X...x...', clap: '..x...x. ..x...x.' }, { stomp: 'X..x.. X..x..', clap: '..x..x ..x..x' }),
  'clap along': beat({ clap: 'X...x... X...x...' }, { clap: 'X..x.. X..x..' }),
  'stomp stomp clap': beat({ stomp: 'X.x..... X.x.....', clap: '....X... ....X...' }, { stomp: 'X.x... X.x...', clap: '...X.. ...X..' }),
  'last orders': beat({ stomp: 'X...x... X...x...', mug: '....X... ..x.X...', clap: '......o. ........' }, { stomp: 'X..x.. X..x..', mug: '...X.. ..xX..', clap: '.....o ......' }),
  'whole barn': beat({ stomp: 'X...x..x X...x.x.', clap: '..X...X. ..X..xX.', mug: 'x....... ....x...' }, { stomp: 'X..x.x X..x..', clap: '..X..X ..X.xX', mug: 'x..... ...x..' }),
};
for (const b of Object.values(BEATS)) if (b) for (const per of [8, 6]) for (const k in b[per]) b[per][k] = b[per][k].replace(' ', '');
const FILL = { 8: ['x.x.xxX.', 'x.xxx.X.', 'xxx.x.X.'], 6: ['x.xxxX', 'x.xX.X', 'xxxX..'] }, HARD = { X: 1, x: 0.74, o: 0.5 }, HIT = { stomp: 'kick', clap: 'snare', mug: 'hat' }, LOUD = { stomp: 1.5, clap: 0.62, mug: 0.55, holler: 0.8 };
const mod = (a, n) => ((a % n) + n) % n;
export const CROWD = 12;

export class Crowd extends Device {
  static type = 'crowd';
  static family = 'instrument';
  static worklets = [];
  static beats = i => i.p.beat.value > 0;
  many = true;
  static params() {
    const pct = (id, label, d) => ({ id, label, min: 0, max: 1, default: d, fmt: v => (v < 0.01 ? 'none' : fmt.pct(v)) });
    return [
      { id: 'beat', label: 'beat', options: Object.keys(BEATS), default: 0 },
      { id: 'count', label: 'count', options: ['in fours', 'in threes'], mod: true, default: 0 },
      { id: 'pace', label: 'pace', options: ['quick', 'half'], mod: true, default: 0 },
      pct('stomps', 'stomps', 0.7), pct('claps', 'claps', 0.7), pct('mugs', 'mugs', 0.7), pct('hollers', 'hollers', 0.7),
      { id: 'people', label: 'people', min: 1, max: CROWD, step: 1, mod: true, default: 5, fmt: v => (v < 2 ? 'just one' : `${v}`) },
      { id: 'loose', label: 'loose', min: 0, max: 1, default: 0.35, fmt: fmt.pct },
      pct('rowdy', 'rowdy', 0.4),
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'room', label: 'barn', min: 0, max: 1, default: 0.45, fmt: fmt.pct },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); this.mix = this.gain(1); this.sheen = this.track(this.biquad('highshelf', 1800)); this.place_ = parlour(this); this.lvl = this.gain(0); this.group = {}; for (const k of GROUPS) { const g = this.group[k] = this.gain(0); g.connect(this.mix); }
    this.mix.connect(this.sheen); this.sheen.connect(this.place_.in); this.place_.out.connect(this.lvl); this.outs.out = { kind: 'audio', node: this.lvl }; this.ins.notes = { kind: 'note', node: this };
    this.count = Object.fromEntries(GROUPS.map(k => [k, 0])); this.log = []; this.going = new Set(); this.quiet = 0; this.loading = true; recordPorch('crowd').then(tape => { this.tape = tape; this.loading = false; }); this.watch();
  }
  apply() { const { p } = this; for (const k of GROUPS) this.to(this.group[k].gain, (p[KNOBS[k]].value / 0.7) ** 2 * LOUD[k], 0.05); this.to(this.sheen.gain, (p.tone.value - 0.5) * 18, 0.05); this.place_.set(p.room.value * 1.3); this.to(this.lvl.gain, p.level.value ** 2 * 5, 0.05); }

  // ---------- one of the four, by everybody ----------
  hit(k, t, loud = 0.8, alone = false) {
    const { ac, p, tape } = this, now = ac.currentTime, n = this.count[k]++, all = alone ? 1 : k === 'holler' ? 1 + (p.people.value > 3 && loud > 0.8 ? 1 : 0) : k === 'mug' ? Math.min(4, Math.ceil(p.people.value / 2)) : p.people.value; if (p[KNOBS[k]].value < 0.01) return; t = Math.max(t, now + 0.003);
    this.log.push({ k, t, loud }); if (this.log.length > 60) this.log.shift(); if (k === 'holler') { this.host.noted?.(this.id, true, t); this.host.noted?.(this.id, false, t + 0.8); } else this.host.struck?.(HIT[k], t, this.id); if (!tape) return;
    const list = tape[k], many = 1 / Math.sqrt(all) ** 0.85;
    for (let i = 0; i < all; i++) {
      // who: 0 stands in front and is on the beat; the others each have a habit, and wander a little round it
      const who = k === 'holler' ? Math.floor(dice(n, 20 + i) * CROWD) : i, own = x => dice(who * 7 + 3, 30 + x), late = i ? p.loose.value * ((own(1) - 0.32) * 0.075 + (dice(n, 40 + i) - 0.5) * 0.02) : 0, take = list[mod(n * (k === 'holler' ? 5 : 1) + i * 3 + Math.floor(own(2) * 5), list.length)], [at, long, on = 0] = take;
      const rate = k === 'holler' ? 0.88 + 0.26 * own(3) : (k === 'clap' ? 0.88 : 0.92) + (k === 'clap' ? 0.26 : 0.18) * own(3) + (dice(n, 60 + i) - 0.5) * 0.03, want = t + late + (k === 'holler' ? i * 0.09 : 0) - on / rate, start = Math.max(want, now + 0.003), skip = Math.min(on, Math.max(0, start - want) * rate);      // a holler begins early, so that its HAW is on the beat; if there's no time for that, it begins further in
      const src = ac.createBufferSource(), g = ac.createGain(), pan = ac.createStereoPanner(), v = loud ** 1.4 * many * (i ? 0.6 + 0.35 * own(4) : 1) * (k === 'holler' && i ? 0.6 : 1); src.buffer = tape.buffer; src.playbackRate.value = rate; pan.pan.value = all < 2 && k !== 'holler' ? 0 : (own(5) * 2 - 1) * (i || k === 'holler' ? 0.75 : 0.12);
      if (skip > 0.01) { g.gain.setValueAtTime(0, start); g.gain.linearRampToValueAtTime(v, start + 0.02); } else g.gain.value = v; src.connect(g); g.connect(pan); pan.connect(this.group[k]); const one = { src, g, k }; this.going.add(one); src.onended = () => { pan.disconnect(); this.going.delete(one); }; src.start(start, at + skip, long - skip);
    }
  }
  hush(t = this.ac.currentTime) { for (const { src, g } of this.going) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.02); try { src.stop(t + 0.15); } catch {} } }

  // ---------- notes from outside ----------
  // which of the four a note is: by its step in the scale, counted from the key
  which(f) { const scale = SCALES[this.host.tuning?.(this.self ??= { type: 'crowd', p: this.p })?.scale?.option] ?? SCALES['minor pent'] ?? [0, 3, 5, 7, 10], x = Math.round(12 * Math.log2(f / this.host.home())), o = Math.floor(x / 12), r = mod(x, 12); let i = 0; scale.forEach((c, k) => { if (Math.abs(c - r) < Math.abs(scale[i] - r)) i = k; }); return GROUPS[mod(o * scale.length + i, 4)]; }
  noteOn(id, f, at = 0, loud) {
    if (!this.host.running) return false; const t = Math.max(at, this.ac.currentTime + 0.003), k = this.which(f); if (this.last?.k === k && Math.abs(this.last.t - t) < 0.012) return true; this.last = { k, t }; this.quiet = t + 1.2; this.hit(k, t, loud ?? weigh(this.host, t)); return true;
  }
  noteOff() {}
  allNotesOff() { this.hush(); }

  // ---------- on the clock ----------
  metre() { const { p } = this, tune = session(this.host, this.id); return tune ? { per: TUNES[tune].per, U: placeOf(TUNES[tune].per, this.host.tempo.value) } : { per: p.count.value ? 6 : 8, U: placeOf(p.count.value ? 6 : 8, 100) * (p.pace.value ? 2 : 1) }; }
  // everything that starts at place u: [which, how loud]. Chance as a hash of the place
  at(u, per) {
    const way = BEATS[this.p.beat.option]?.[per], out = []; if (!way) return out; const i = mod(u, per), bar = Math.floor(u / per), rowdy = this.p.rowdy.value, end = mod(bar, 4) === 3, fill = end && dice(bar, 70) < rowdy * (mod(bar, 8) === 7 ? 1.1 : 0.5) ? FILL[per][Math.floor(dice(bar, 71) * 3)] : null;
    for (const k in way) { const c = way[k][i + (mod(bar, 2) ? per : 0)], hard = HARD[k === 'clap' && fill ? fill[i] : c]; if (hard) out.push([k, hard * (mod(bar, 4) === 0 && i === 0 ? 1 : 0.93)]); } if (fill && !way.clap && HARD[fill[i]]) out.push(['clap', HARD[fill[i]] * 0.9]);
    // hollers: at the turn of eight bars, now and then in between; never two close together
    const big = mod(bar, 8) === 7 && i === per / 2, small = mod(bar, 4) === 1 && i === per / 2; if ((big && dice(bar, 72) < 0.25 + rowdy) || (small && dice(bar, 73) < rowdy * 0.45)) if (rowdy > 0.01) out.push(['holler', big ? 0.95 : 0.72]);
    if (mod(bar, 16) === 0 && i === 0 && rowdy > 0.3 && !way.mug) out.push(['mug', 0.8]); return out;
  }
  step(s, t, dur) {
    if (!this.p.beat.value) return; const { per, U } = this.metre();
    for (let u = Math.ceil(s / U - 1e-6); u * U < s + 1 - 1e-6; u++) {
      const at = t + (u * U - s) * dur + LILT[per][mod(u, per)] * U * dur; for (const [k, g] of this.at(u, per)) if (k !== 'holler') this.hit(k, at, g);
    }
    const ahead = Math.ceil(0.95 / dur); for (let u = Math.ceil((s + ahead) / U - 1e-6); u * U < s + ahead + 1 - 1e-6; u++) for (const [k, g] of this.at(u, per)) if (k === 'holler') this.hit(k, t + (u * U - s) * dur, g);      // hollers are decided a second early: they have to breathe in
  }
  dispose() { this.hush(); super.dispose(); }
}
