import { fmt } from '../../kit/params.js';

// Pacing: a new machine starts with one voice and one goal. Each goal is either a first
// step (power, a knob, a second voice) or a phenomenon; reaching it may unlock a new kind of
// device to add. Only one goal shows at a time, so there's always exactly one thing to try.
// `aim` names what the goal points at (main.js turns it into an element and puts a beacon on it).
// Unlocks follow from what's been discovered, so they persist with the catalogue.
// Sandbox mode unlocks everything.

// ?bench in the URL keeps test runs in their own storage, away from the player's
export const storeKey = k => (new URLSearchParams(location.search).has('bench') ? 'bench.' : '') + k;
const KEY = storeKey('homebrew.studio.progress');
export const readProgress = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
export const writeProgress = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };

// the main path, in order. `done(ctx)` for steps; `phenomenon` for discoveries.
// ctx: { studio, found, steps }
// Each goal: a plain title, one sentence of what to do, and (for the longer ones) `checks(ctx)`:
// a live checklist [{ label, ok }] with the real numbers to aim for.
// `settle(ctx)` → { note, moves: [[param, value]] }: once a step is done, the machine turns these
// knobs itself (visibly, like motorised knobs) to ease the patch from the extreme the step asked
// for into a musical place. Values come from a patch that sounded good at this point in the path.
const allOf = (c, type) => [...c.studio.inst.values()].filter(i => i.type === type);
const blips = c => [...c.studio.inst.values()].filter(i => i.type === 'blip');
const lastOf = (c, type) => [...c.studio.inst.values()].filter(i => i.type === type).at(-1);
const semis = (hz, n) => hz * 2 ** (n / 12);
const above = (p, goal, show) => ({ label: `${p.label.replace(/ \d+$/, '').toUpperCase()} above ${show(goal)} (now ${show(p.value)})`, ok: p.value > goal });
const pct = v => Math.round(v * 100) + '%';
export const GOALS = [
  { id: 'wake', title: 'Start the sound', aim: ['power'],
    text: 'Press Space, or the START key at the top left. DRONE 1 starts to hum.',
    done: c => c.studio.running },
  { id: 'tune', title: 'Change the pitch', aim: ['knob', 'blip', 'pitch', 'first'],
    text: 'Drag the big orange PITCH knob up or down. The note under it changes in semitone steps.',
    done: c => { const b = c.studio.inst.get('blip1'); return !!b && Math.abs(b.p.pitch.value - b.p.pitch.default) > 3; } },
  { id: 'company', title: 'Add a second voice', aim: ['order', 'blip'],
    text: 'Click DRONE in the list on the left. DRONE 2 appears next to DRONE 1.',
    done: c => blips(c).length >= 2, unlocks: [] },
  { id: 'two-moons', phenomenon: 'two-moons', title: 'Tune a fifth', aim: ['knob', 'blip', 'pitch', 'last'],
    text: 'Two notes a fifth apart blend into one. Set DRONE 2\'s PITCH to one of the notes below and leave it there.',
    checks: c => {
      const [a, b] = blips(c);
      if (!b) return [{ label: 'DRONE 2 on the rack', ok: false }];
      const hz = a.p.pitch.value, opts = [7, 5, -5, -7].map(n => fmt.note(semis(hz, n)).split(' ')[0]);
      return [{ label: `DRONE 1 is on ${fmt.note(hz)}: set DRONE 2 to ${opts.slice(0, 2).join(' or ')} (or ${opts.slice(2).join(' / ')} below)`, ok: null },
              { label: `DRONE 2 is on ${fmt.note(b.p.pitch.value)}`, ok: c.hit }];
    },
    settle: c => { const [a, b] = blips(c); return { note: 'balancing the two voices', moves: [[a?.p.level, 0.62], [b?.p.level, 0.42]] }; },
    unlocks: ['puff'] },
  { id: 'agitated-puff', phenomenon: 'agitated-puff', title: 'Push a filter hard', aim: ['knob', 'puff', 'res', 'last'],
    text: 'A FILTER removes part of a sound. Add one; it goes on your drones. Then turn these two knobs up:',
    checks: c => {
      const f = lastOf(c, 'puff');
      return f ? [above(f.p.res, 14, v => v.toFixed(1)), above(f.p.depth, 0.6, pct)] : [{ label: 'click FILTER in the list on the left', ok: false }];
    },
    settle: c => { const f = lastOf(c, 'puff'); return { note: 'easing the filter into a slow, singing sweep', moves: [[f?.p.res, 12.5], [f?.p.depth, 0.6], [f?.p.cutoff, 900], [f?.p.breath, 0.07]] }; },
    unlocks: ['nebula'] },
  { id: 'cathedral', phenomenon: 'cathedral', title: 'Make a huge reverb', aim: ['knob', 'nebula', 'shimmer', 'last'],
    text: 'A REVERB makes it sound like a big room. Add one; it goes on the reverb bus. Then turn these up:',
    checks: c => {
      const n = lastOf(c, 'nebula');
      return n ? [above(n.p.decay, 12, v => v.toFixed(1) + ' s'), above(n.p.shimmer, 0.85, pct), above(n.p.reverb, 0.5, pct)] : [{ label: 'click REVERB in the list on the left', ok: false }];
    },
    settle: c => { const n = lastOf(c, 'nebula'); return { note: 'bringing the reverb back to a warm room with echoes', moves: [[n?.p.decay, 6], [n?.p.shimmer, 0.6], [n?.p.reverb, 0.55], [n?.p.echo, 0.45], [n?.p.time, 0.36]] }; },
    unlocks: ['sprout'] },
  { id: 'overgrown', phenomenon: 'overgrown', title: 'Three texture layers', aim: ['order', 'sprout'],
    text: 'A TEXTURE is a background sound, like glass or a choir. Add three and press ON on each one.',
    checks: c => {
      const all = [...c.studio.inst.values()].filter(i => i.type === 'sprout'), on = all.filter(i => i.p.on.value).length;
      return [{ label: `TEXTUREs on the rack: ${all.length} of 3`, ok: all.length >= 3 }, { label: `switched ON: ${on} of 3`, ok: on >= 3 }];
    },
    settle: c => ({ note: 'mixing the three layers in under the voices', moves: allOf(c, 'sprout').slice(-3).flatMap((s, i) => [[s.p.level, [0.38, 0.3, 0.26][i]], [s.p.motion, 0.5]]) }),
    unlocks: ['melody'] },
  { id: 'busy', phenomenon: 'busy-habitat', title: 'Six sounds at once', aim: ['order', 'melody'],
    text: 'Get six sound sources playing together. DRONEs and TEXTUREs count when ON; a LEAD counts while you hold a key (A to L).',
    checks: c => [{ label: `playing now: ${c.sounding} of 6`, ok: c.sounding >= 6 }], unlocks: ['zap'] },
];
// how much of the page shows at each point on the path: less is more at the start
export const REVEAL = {
  shelf: 'company',          // the device list, from the goal with this id onwards
  display: 'tune',
  mixer: 'agitated-puff',
  tools: 'agitated-puff',    // key knob, new machine
  help: 'cathedral',         // the how-to line under the device list
};
// side discoveries that also open things up, found whenever
export const SIDE_UNLOCKS = { 'three-become-one': ['ensemble'], 'whale-floor': ['air'] };
export const START = ['blip'];

export function unlockedTypes(found, sandbox, allTypes) {
  // sandbox, or a finished tutorial: everything is on the list
  if (sandbox || GOALS.every(g => !g.phenomenon || found[g.phenomenon])) return new Set(allTypes);
  const u = new Set(START);
  for (const g of GOALS) if (g.phenomenon && found[g.phenomenon]) g.unlocks?.forEach(t => u.add(t));
  for (const [ph, ts] of Object.entries(SIDE_UNLOCKS)) if (found[ph]) ts.forEach(t => u.add(t));
  return u;
}
// which unlock opens a type (for the locked crate's label)
export function unlockedBy(type) {
  const g = GOALS.find(g => g.unlocks?.includes(type));
  if (g) return { goal: g };
  const ph = Object.keys(SIDE_UNLOCKS).find(k => SIDE_UNLOCKS[k].includes(type));
  return ph ? { phenomenon: ph } : null;
}
export function isGoalDone(g, ctx) { return g.phenomenon ? !!ctx.found[g.phenomenon] : !!ctx.steps[g.id]; }
export const currentGoal = ctx => GOALS.find(g => !isGoalDone(g, ctx)) ?? null;
// is a stage of the page open yet? (everything is, in sandbox or once the path is walked)
export function revealed(what, ctx, sandbox) {
  if (sandbox) return true;
  const g = currentGoal(ctx);
  return !g || GOALS.indexOf(g) >= GOALS.findIndex(x => x.id === REVEAL[what]);
}
