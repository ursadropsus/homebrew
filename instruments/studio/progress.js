// Pacing: a new machine starts with one voice and one goal. Each goal is either a first
// step (power, a knob, a second voice) or a phenomenon; reaching it may unlock a new kind of
// device on the shelf. Only one goal shows at a time, so there's always exactly one thing to try.
// Unlocks follow from what's been discovered, so they persist with the catalogue.
// Sandbox mode unlocks everything.

const KEY = 'homebrew.studio.progress';
export const readProgress = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
export const writeProgress = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };

// the main path, in order. `done(ctx)` for steps; `phenomenon` for discoveries.
// ctx: { studio, found, steps }
export const GOALS = [
  { id: 'wake', title: 'Wake the machine', text: 'Press space (or start, up top). BLIP-1 has been asleep a long time.',
    done: c => c.studio.running },
  { id: 'tune', title: 'Find BLIP-1 a note', text: 'Drag its big pitch knob up or down until it hums somewhere you like.',
    done: c => { const b = c.studio.inst.get('blip1'); return !!b && Math.abs(b.p.pitch.value - b.p.pitch.default) > 3; } },
  { id: 'company', title: 'Give it company', text: 'Click BLIP on the shelf to add a second voice.',
    done: c => [...c.studio.inst.values()].filter(i => i.type === 'blip').length >= 2, unlocks: [] },
  { id: 'two-moons', phenomenon: 'two-moons', title: 'Make them agree',
    text: 'Tune the two voices a very friendly distance apart, and hold it there. Listen for the beating to stop.', unlocks: ['puff'] },
  { id: 'agitated-puff', phenomenon: 'agitated-puff', title: 'Annoy the filter',
    text: 'PUFF now filters your voices. Push its reso way up, then let it breathe deeply (depth).', unlocks: ['nebula'] },
  { id: 'cathedral', phenomenon: 'cathedral', title: 'Build a cathedral',
    text: 'NEBULA sits on the space bus. Give it a very long decay and turn the shimmer almost all the way up.', unlocks: ['sprout'] },
  { id: 'overgrown', phenomenon: 'overgrown', title: 'Let it grow',
    text: 'Add SPROUT layers and switch three of them on at the same time.', unlocks: ['melody'] },
  { id: 'busy', phenomenon: 'busy-habitat', title: 'Throw a party',
    text: 'Get six things sounding at once. MELODY counts while you play it (keys A to L).', unlocks: ['zap'] },
];
// side discoveries that also open things up, found whenever
export const SIDE_UNLOCKS = { 'three-become-one': ['ensemble'], 'whale-floor': ['air'] };
export const START = ['blip'];

export function unlockedTypes(found, sandbox, allTypes) {
  if (sandbox) return new Set(allTypes);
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
