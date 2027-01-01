// DEMOS: tracks the studio plays by itself. Each is a file in demos/, two things, no DOM: a rack, and a score that turns its knobs, moves
// its cables and writes its SEQUENCERs' steps while it plays. Every sound comes from modules you can see; nothing is played back.
// A demo: { title, about, rack, bars, score, page(bar) → { set: knobs, lines, wow }, gate, bite, ready(studio) }, the last three optional.
//   score   [{ at: bar, name, show: the module to look at, scene: the place to go to (the player's own comes back afterwards), set: knobs that jump, turn: { knob: [to, over how many bars] }, plays: { seq1: [who it plays] },
//             build: [GROOVE MAKERs whose BUILD is pressed: from this bar to the next four-bar line at least two bars on, then the drop] }]
//   gate, bite, lines, wow   accents and slides note by note: gate { seq1: 0.5 } = a SEQUENCER's usual gate (a ~ or a following - holds it open), bite { seq1: [knob, plain, loud] } = a knob
//                            pushed on notes with a ! (from wow when plain/loud are left out)
//   roll, halt, cuts   for a VIDEO. roll: { video1: cue } starts it there; halt: ['video1'] stops it; page(bar).cuts: { video1: [the cue on each beat, or on each 16th, null = plays on] }
//   notes   [[step, who, note (60 = middle C), how many steps, how loud]]: played on an instrument directly, for long notes a SEQUENCER would start again
//   beam   the film thrown over the rack, with words and effects (projector.js)
//   jam   true = somebody plays it: it goes on until it's stopped, and `play them all` leaves it out. `hands` = with what ('mouse', 'controller')
//   about   one short line for the list, 38 letters at most
//   passages   in place of a score: parts that somebody calls up while playing (passages.js)
//   tries   large buttons that change it while it plays (tryit.js), in place of a score
//   battle   true = it is played over the whole window (piper/battle.view.js)
//   ready   a promise: wait for it, a few seconds at most, before the first bar
import { getParam } from '../../kit/params.js';
import { SILENT, tokens } from './demos/notes.js';
import undead from './demos/undead.js';
import flower from './demos/flower.js';
import flicker from './demos/flicker.js';
import samiya from './demos/samiya.js';
import astra from './demos/astra.js';
import liquid from './demos/liquid.js';
import marbles from './demos/marbles.js';
import shift from './demos/shift.js';
import bubbles from './demos/bubbles.js';
import farside from './demos/farside.js';
import sandbox from './demos/sandbox.js';
import chaos from './demos/chaos.js';
import ghost from './demos/ghost.js';
import pipers from './demos/pipers.js';
import weepiper from './demos/weepiper.js';

// played by the engine alone first, then the ones written around a film (FILMS: a column of their own in the list, a VIDEO plays a clip in them)
export const FILMS = [undead, flower, flicker, samiya, astra];
export const DEMOS = [liquid, marbles, shift, bubbles, farside, sandbox, chaos, ghost, pipers, weepiper, ...FILMS];
const BAR = 16;
// how long it is, in seconds
export const lengthOf = d => d.bars * BAR * 15 / d.rack.panel.tempo;

// Plays a demo on a studio that holds its rack. The studio's clock calls step() just before its devices get the same step, so
// what is written here is what they play. onPart(part), onEnd() come when that moment is heard. A hand on a knob wins.
export function createConductor(studio, { score: SCORE, bars: BARS, gate: GATE = {}, bite: BITE = {}, notes = [], page }, { onPart, onEnd } = {}) {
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
  // a VIDEO, from one of its cues, exactly at t. Standing still, it starts a moment earlier, just before the cue: it needs a little to get going
  const RUN = 0.06;
  function roll(id, i, s, t) {
    const inst = studio.inst.get(id), dev = inst?.dev;
    if (!dev?.clip || dev.cues[i] == null) return;
    if (!inst.p.play.value && !rolling.has(id)) {
      rolling.add(id);
      dev.node.port.postMessage({ jump: Math.max(0, dev.cues[i] - RUN), at: t - RUN });
      heard(t - RUN, () => { put(`${id}.play`, 1); rolling.delete(id); });
    }
    dev.go(i, t, s);
  }
  const rolling = new Set();
  let cuts = null;
  function turnPage(bar, t, dur) {
    const part = SCORE.find(c => c.at === bar), sheet = page(bar);
    ({ lines = {}, wow = [0, 0] } = sheet);
    cuts = sheet.cuts;
    for (const id in part?.set) turns.delete(id);      // a turn that ends right here would undo the jump
    for (const [id, v] of Object.entries({ ...part?.set, ...sheet.set })) put(id, v);
    if (!part) return;
    for (const [id, [to, bars]] of Object.entries(part.turn)) if (!hands.has(id)) turns.set(id, { from: getParam(id)?.norm ?? 0, to, at: t, long: bars * BAR * dur });
    for (const [id, to] of Object.entries(part.plays ?? {})) plug(id, to);
    for (const [id, i] of Object.entries(part.roll ?? {})) roll(id, i, bar * BAR, t);
    for (const id of part.halt ?? []) heard(t, () => put(`${id}.play`, 0));
    for (const id of part.build ?? []) studio.inst.get(id)?.dev?.build?.();
    heard(t, () => onPart?.(part));
  }
  const played = Map.groupBy(notes.map((n, i) => [...n, `score${i}`]), n => n[0]);
  function sing([, who, note, long, loud, id], t, dur) {
    const to = studio.inst.get(who)?.dev;
    if (!to) return;
    to.noteOn(id, 440 * 2 ** ((note - 69) / 12), t, loud);
    heard(t + long * dur - 0.05, () => studio.inst.get(who)?.dev?.noteOff(id, t + long * dur));
  }
  return {
    step(s, t, dur) {
      played.get(s)?.forEach(n => sing(n, t, dur));
      const bar = Math.floor(s / BAR), i = s % BAR;
      if (bar >= BARS) { if (s === BARS * BAR) heard(t, () => onEnd?.()); return; }
      if (!i) turnPage(bar, t, dur);
      for (const [id, list] of Object.entries(cuts ?? {})) { const k = i * list.length / BAR; if (Number.isInteger(k) && list[k] != null) roll(id, list[k], s, t); }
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
