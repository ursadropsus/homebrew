// DEMOS: tracks the studio plays by itself. Each is a file in demos/, two things, no DOM: a rack, and a score that turns its knobs, moves
// its cables and writes its SEQUENCERs' steps while it plays. Every sound comes from modules you can see; nothing is played back.
// A demo: { title, about, rack, bars, score, page(bar) → { set: knobs, lines, wow }, gate, bite, ready(studio) }, the last three optional.
//   score   [{ at: bar, name, show: the module to look at, set: knobs that jump, turn: { knob: [to, over how many bars] }, plays: { seq1: [who it plays] } }]
//   gate, bite, lines, wow   accents and slides note by note (see boots.js)
//   ready   a promise: wait for it, a few seconds at most, before the first bar
import { getParam } from '../../kit/params.js';
import { SILENT, tokens } from './demos/notes.js';
import boots from './demos/boots.js';
import orchestra from './demos/orchestra.js';

export const DEMOS = [boots, orchestra];
const BAR = 16;
// how long it is, in seconds
export const lengthOf = d => d.bars * BAR * 15 / d.rack.panel.tempo;

// Plays a demo on a studio that holds its rack. The studio's clock calls step() just before its devices get the same step, so
// what is written here is what they play. onPart(part), onEnd() come when that moment is heard. A hand on a knob wins.
export function createConductor(studio, { score: SCORE, bars: BARS, gate: GATE = {}, bite: BITE = {}, page }, { onPart, onEnd } = {}) {
  const hands = new Set(), turns = new Map(), aimed = new Map(), timers = new Set(), offs = [];
  const ids = new Set([...SCORE.flatMap(c => [...Object.keys(c.set), ...Object.keys(c.turn)]), ...Object.values(BITE).map(b => b[0]), ...Object.keys(GATE).map(id => `${id}.gate`)]);
  for (let b = 0; b < BARS; b++) Object.keys(page(b).set).forEach(id => ids.add(id));
  for (const id of ids) offs.push(getParam(id).on((v, p, src) => { if (src !== 'demo' && src !== 'mod') { hands.add(id); turns.delete(id); } }));
  let lines = {}, wow = [0, 0];
  const put = (id, v) => {
    const p = getParam(id);
    if (!p || hands.has(id)) return;
    p.quiet = true;                      // the display is for the player and the names of the parts
    try { p.set(v, 'demo'); } finally { p.quiet = false; }
  };
  const heard = (t, fn) => { const id = setTimeout(() => { timers.delete(id); fn(); }, Math.max(0, (t - studio.ac.currentTime) * 1000)); timers.add(id); };
  const turning = setInterval(() => {
    const now = studio.ac?.currentTime ?? 0;
    for (const [id, { from, to, at, long }] of turns) {
      const k = Math.min(1, (now - at) / long);
      if (k < 0) continue;
      const p = getParam(id);
      if (p) put(id, p.fromNorm(from + (p.toNorm(to) - from) * k));
      if (k === 1 || !p) turns.delete(id);
    }
  }, 40);
  // cables change with the music too, unless the player has moved them
  const now = id => studio.seqTargets(id).map(x => x.id).join();
  function plug(id, to) { if (!studio.inst.has(id) || (aimed.has(id) && aimed.get(id) !== now(id))) return; studio.aim(id, to); aimed.set(id, now(id)); }
  function turnPage(bar, t, dur) {
    const part = SCORE.find(c => c.at === bar), sheet = page(bar);
    ({ lines = {}, wow = [0, 0] } = sheet);
    for (const id in part?.set) turns.delete(id);      // a turn that ends right here would undo the jump
    for (const [id, v] of Object.entries({ ...part?.set, ...sheet.set })) put(id, v);
    if (!part) return;
    for (const [id, [to, bars]] of Object.entries(part.turn)) if (!hands.has(id)) turns.set(id, { from: getParam(id)?.norm ?? 0, to, at: t, long: bars * BAR * dur });
    for (const [id, to] of Object.entries(part.plays ?? {})) plug(id, to);
    heard(t, () => onPart?.(part));
  }
  return {
    step(s, t, dur) {
      const bar = Math.floor(s / BAR), i = s % BAR;
      if (bar >= BARS) { if (s === BARS * BAR) heard(t, () => onEnd?.()); return; }
      if (!i) turnPage(bar, t, dur);
      // how this one note is played: the SEQUENCER reads its note length now, the LEAD its colour just before the note
      for (const [id, gate] of Object.entries(GATE)) {
        const line = tokens(lines[id] ?? SILENT), note = line[i];
        if (note === '.') continue;
        put(`${id}.gate`, note.includes('~') || line[i + 1]?.startsWith('-') ? 1 : gate);
        if (!BITE[id] || note.startsWith('-')) continue;
        const [knob, ...fixed] = BITE[id], [plain, loud] = fixed.length ? fixed : wow;
        heard(t - 0.045, () => put(knob, note.includes('!') ? loud : plain));
      }
    },
    stop() { clearInterval(turning); timers.forEach(clearTimeout); offs.forEach(f => f()); turns.clear(); },
  };
}
