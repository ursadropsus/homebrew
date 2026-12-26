// Measures how paint sounds (kit/worklets/strokes.js), in the listening room's page: const L = await import('./strokes.js'); await L.levels()
// levels(): every sound of a small rack with the PAINT knob at each setting: how much louder or quieter than bare (dB), how wide its peaks are,
// and the largest jump from one sample to the next against bare (a click would be many times larger)
import { render, rackOf } from './room/room.js';
export const RACK = `tempo 92  key A1
blip1 = DRONE level=50%
drums1 = DRUMS level=55%
beat drums1.kick: X... ..x. x... ....
beat drums1.snare: .... X... .... X...
beat drums1.hat: x.x. x.x. x.x. x.xx
bass1 = BASS level=60%
melody1 = LEAD
guitar1 = ACOUSTIC GUITAR
seq1 = SEQUENCER rate=1/8
tune seq1: 1! . 1 . 4 . 3? .
seq1 ~ bass1
seq2 = SEQUENCER rate=1/8
tune seq2: 1 3 5 . 6 5 3 .
seq2 ~ melody1
chords1 = CHORDS
chords1 ~ guitar1`;
const both = o => Math.sqrt((rms(o.l) ** 2 + rms(o.r) ** 2) / 2), rms = x => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length), db = v => +(20 * Math.log10(v + 1e-9)).toFixed(1), jump = x => { let m = 0; for (let i = 1; i < x.length; i++) m = Math.max(m, Math.abs(x[i] - x[i - 1])); return m; }, peak = x => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); return m; };
export async function painted(heard, { rack = RACK, cover = 1, bars = 4, only = null, ...more } = {}) {
  const doc = structuredClone(await rackOf(rack)); for (const d of doc.devices) if (!only || only.includes(d.id)) (d.opts ??= {}).cover = cover; doc.panel = { ...doc.panel, heard }; return render(doc, { bars, lead: 1, ...more });
}
export async function levels(at = [0.25, 0.5, 1], options) {
  const bare = await painted(0, options), out = { took: { 0: bare.took }, errors: bare.errors };
  for (const h of at) {
    const o = await painted(h, options); out.took[h] = o.took; out.errors.push(...o.errors); if ([...o.l, ...o.r].some(v => !Number.isFinite(v))) out.errors.push('not a number at ' + h);
    for (const id of ['mix', ...Object.keys(o.stems)]) { const a = id === 'mix' ? bare.l : bare.stems[id], b = id === 'mix' ? o.l : o.stems[id]; if (rms(a) < 1e-5) continue; (out[id] ??= {})[h] = { louder: +(id === 'mix' ? db(both(o)) - db(both(bare)) : db(rms(b)) - db(rms(a))).toFixed(1), peak: +(db(peak(b)) - db(peak(a))).toFixed(1), jump: +(jump(b) / jump(a)).toFixed(2) }; }
  }
  return out;
}
