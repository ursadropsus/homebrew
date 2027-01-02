// Wires that press buttons (docs/automation.md). A wire is on or off. Boxes (devices with `static box`) say which of their OUTs are on,
// and whatever a wire leads to follows: another box's IN, or a setting that says `wired: true` (MUTE, SOLO).
// Who leads where is opts.presses of the box it starts from: [[out, end]...], end = 'timer2:in' or a setting's full name ('ch1.mute').
//
// Once per step, before anybody plays (host.js clock): every box thinks once, then those whose IN changed think again, still in the same step.
// So a chain of TIMERs keeps the bar line, however long it is. In a circle nobody thinks more than MOST times a step, so it can't hang.
// A setting is only touched when what reaches it changes: in between a hand can overrule it (Param.auto). Several wires on one thing: any of them is enough.
import { getParam } from '../../kit/params.js';

const MOST = 4, KEEP = 24;
export const isInput = end => end.includes(':');

export class Signals {
  constructor(studio) { this.studio = studio; this.reset(); }
  reset() {
    this.out = new Map();        // 'timer1:on' → is it on
    this.down = new Map();       // setting → what its wires last said
    this.log = new Map();        // 'timer1:on' → [[when it's heard (performance.now), on]...], for the picture
    this.first = true;           // the first step since START
  }
  boxes() { return [...this.studio.inst.values()].filter(i => i.dev?.think); }
  ins(boxes) {                   // what reaches each end, from what is on now
    const at = new Map();
    for (const i of boxes) for (const [o, end] of i.opts.presses ?? []) at.set(end, (at.get(end) ?? false) || !!this.out.get(`${i.id}:${o}`));
    return at;
  }
  step(s, t, dur) {
    const boxes = this.boxes(), { studio } = this; if (!boxes.length && !this.down.size) { this.first = false; return; }
    const before = new Map(this.out), count = new Map(), queue = [];
    const think = (i, tick) => {
      const got = i.dev.think({ s, t, dur, tick, first: this.first && tick, ins: k => this.ins(boxes).get(`${i.id}:${k}`) ?? false });
      for (const [k, on] of Object.entries(got)) {
        const key = `${i.id}:${k}`; if (!!this.out.get(key) === !!on) continue;
        this.out.set(key, !!on);
        for (const [o, end] of i.opts.presses ?? []) if (o === k && isInput(end)) { const b = studio.inst.get(end.split(':')[0]); if (b?.dev?.think && !queue.includes(b)) queue.push(b); }
      }
    };
    for (const i of boxes) think(i, true);
    while (queue.length) { const i = queue.shift(), n = count.get(i) ?? 0; if (n < MOST) { count.set(i, n + 1); think(i, false); } }
    this.first = false;
    for (const key of this.out.keys()) if (!studio.inst.has(key.split(':')[0])) this.out.delete(key);
    const heard = studio.heardAt(t);
    for (const [key, on] of this.out) if (on !== !!before.get(key)) { const l = this.log.get(key) ?? []; l.push([heard, on]); if (l.length > KEEP) l.shift(); this.log.set(key, l); }
    for (const key of this.log.keys()) if (!this.out.has(key)) this.log.delete(key);
    // what they press, exactly at t
    const at = this.ins(boxes); studio.when = t;
    try {
      for (const id of [...this.down.keys()]) if (!at.has(id)) { getParam(id)?.auto(undefined, heard - performance.now()); this.down.delete(id); }      // its last wire is out: the player's own setting again
      for (const [id, on] of at) { if (isInput(id) || on === (this.down.get(id) ?? false)) { if (!isInput(id) && !this.down.has(id)) this.down.set(id, on); continue; } this.down.set(id, on); getParam(id)?.auto(on ? 1 : 0, heard - performance.now()); }
    } finally { studio.when = 0; }
  }
  // STOP: everything off, and every setting is the player's own again
  stop() { for (const id of this.down.keys()) getParam(id)?.auto(undefined); for (const i of this.boxes()) i.dev.halt?.(); this.reset(); }
  // is this OUT on at that moment (performance.now)
  lit(key, now) { const l = this.log.get(key); if (!l) return false; for (let i = l.length - 1; i >= 0; i--) if (l[i][0] <= now) return l[i][1]; return l.length ? !l[0][1] : false; }
}
