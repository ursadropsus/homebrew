// Pacing: a new machine starts with one voice and one goal. Each goal is either a first
// step (power, a knob, a second voice) or a phenomenon; reaching it may unlock a new kind of
// specimen for ordering. Only one goal shows at a time, so there's always exactly one thing to try.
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
export const GOALS = [
  { id: 'wake', title: 'Wake the specimen', aim: ['power'], text: 'BLIP-1 arrived asleep. Press space, or the start key up top.',
    done: c => c.studio.running },
  { id: 'tune', title: 'Move its pitch', aim: ['knob', 'blip', 'pitch', 'first'], text: 'Drag the big orange knob up or down. Anywhere is fine; nothing here is graded.',
    done: c => { const b = c.studio.inst.get('blip1'); return !!b && Math.abs(b.p.pitch.value - b.p.pitch.default) > 3; } },
  { id: 'company', title: 'Order a second specimen', aim: ['order', 'blip'], text: 'Click BLIP on the specimen list (left) to have another one delivered.',
    done: c => [...c.studio.inst.values()].filter(i => i.type === 'blip').length >= 2, unlocks: [] },
  { id: 'two-moons', phenomenon: 'two-moons', title: 'Make them agree', aim: ['knob', 'blip', 'pitch', 'last'],
    text: 'Tune the newcomer a very friendly distance from the first, and hold it there. Listen for the beating to stop.', unlocks: ['puff'] },
  { id: 'agitated-puff', phenomenon: 'agitated-puff', title: 'Annoy the filter', aim: ['knob', 'puff', 'res', 'last'],
    text: 'Order a PUFF: it lands on your voices. Push its reso way up, then let it breathe deeply (depth).', unlocks: ['nebula'] },
  { id: 'cathedral', phenomenon: 'cathedral', title: 'Build a cathedral', aim: ['knob', 'nebula', 'shimmer', 'last'],
    text: 'Order a NEBULA: it lives on the space bus. Give it a very long decay and turn the shimmer almost all the way up.', unlocks: ['sprout'] },
  { id: 'overgrown', phenomenon: 'overgrown', title: 'Let it grow', aim: ['order', 'sprout'],
    text: 'Order SPROUT specimens and switch three of them on at the same time.', unlocks: ['melody'] },
  { id: 'busy', phenomenon: 'busy-habitat', title: 'Throw a party', aim: ['order', 'melody'],
    text: 'Get six specimens sounding at once. A MELODY counts while you play it (keys A to L).', unlocks: ['zap'] },
];
// how much of the page shows at each point on the path: less is more at the start
export const REVEAL = {
  shelf: 'company',          // the specimen list, from the goal with this id onwards
  display: 'tune',
  mixer: 'agitated-puff',
  tools: 'agitated-puff',    // key knob, new machine
  help: 'cathedral',         // the how-to line under the specimen list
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
