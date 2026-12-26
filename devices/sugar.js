// SUGAR JAR: hangs under an ANT FARM and catches what its ants carry home (CARRY). A load falls through the hole and lands in the glass, as it comes or on the beat; every landing can be a note.
// Which sugar it is: the place behind the rack (sugars.js). What is in the glass, and the cubes pressed from it, belong to the player, not to the rack: host.pantry (instruments/studio/pantry.js),
// so they are in no code, file or undo. The farm tells the host (`brought`), the host finds the jar below it (`under`).
import { fmt } from '../kit/params.js';
import { Player } from './sequencer.js';
import { tuned } from './loom.js';
import { SUGARS, sugarAt } from './sugars.js';

export const UNDER = [6, 18];                 // where it goes, in rack cells from the farm's corner: its pipe is right below the hole
export const under = (farm, jar) => farm.x != null && jar.x === farm.x + UNDER[0] && jar.y === farm.y + UNDER[1];
// these grow at the END
const FALLS = { free: 0, '1/16': 1, '1/8': 2, 'on the beat': 4 };
export const PLAYS = ['fills up', 'round the chord', 'the root', 'any of the chord'];

export class SugarJar extends Player {
  static type = 'sugar';
  static params() {
    return [
      { id: 'on', label: 'notes', options: ['off', 'on'], default: 1 },
      { id: 'plays', label: 'plays', options: PLAYS, mod: true, default: 0 },
      { id: 'fall', label: 'lands', options: Object.keys(FALLS), mod: true, default: 3 },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, default: 1, fmt: v => (v > 0 ? '+' : '') + v },
    ];
  }
  constructor(host, p, opts) { super(host, p, opts); this.log = []; this.nth = 0; }      // log: { t, land, kind } for the picture
  // a load comes home at time t
  caught(t, loud = 0.7) {
    const { host, p } = this, box = host.pantry; if (box?.full) return;
    const kind = sugarAt(host.place?.()), div = FALLS[p.fall.option], dur = 15 / host.tempo.value; let land = t + SUGARS[kind].fall, s = Math.round(host.position(t));
    if (div) { const at = host.position(t); s = Math.ceil((at + SUGARS[kind].fall / dur) / div - 0.01) * div; land = t + (s - at) * dur + (s % 2 ? host.swing.value * dur * 0.66 : 0); }
    this.log.push({ t, land, kind }); if (this.log.length > 60) this.log.shift();
    this.later(land, () => { box?.add(kind); if (p.on.value) this.note(s, land, loud); });
  }
  note(s, t, loud) {
    const { host, p } = this, to = host.seqTarget(this.id); if (!to) return;
    const chord = host.chordFor?.(this.id, s)?.chord ?? null, semis = tuned(host.tuning(to).scale.option, chord, 24), own = chord?.length ? chord : [semis[0], semis[2], semis[4]], n = this.nth++;
    const up = p.plays.value === 0 ? semis[Math.round((host.pantry?.level ?? 0) * 11)] : own[p.plays.value === 1 ? n % own.length : p.plays.value === 2 ? 0 : Math.floor(Math.random() * own.length)];
    this.ring(host.home() * 2 ** (host.tuning(to).oct.value + p.oct.value + up / 12), t, t + 0.35, Math.min(1, 0.35 + loud * 0.5));
  }
  silence() { super.silence(); this.log = []; }
}
