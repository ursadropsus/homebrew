// Undo/redo for a whole state, with no per-control bookkeeping.
// Any burst of changes (a knob drag, a wheel spin, Surprise, a slot load) becomes one
// step: the state is snapshotted once it has been still for SETTLE_MS, and the first
// change after that pushes the last still state onto the undo stack.
// The state is every parameter, unless take() → state and put(state) say otherwise (the studio
// uses its whole rack). Call touch() after changes that aren't parameters: one step each.
import { bus, snapshot, restore } from './params.js';

const SETTLE_MS = 500;

export function createHistory({ exclude = [], limit = 100, onSettle, take, put = restore } = {}) {
  const snap = take ?? (() => { const s = snapshot(); exclude.forEach(id => delete s[id]); return s; });
  let past = [], future = [], stable = snap(), timer = null, muted = false, queued = false;

  const still = () => { clearTimeout(timer); timer = null; };
  const settle = () => { still(); stable = snap(); onSettle?.(stable); };
  const push = () => { past.push(stable); if (past.length > limit) past.shift(); future = []; };
  bus.addEventListener('change', e => {
    if (muted || exclude.includes(e.detail.id)) return;
    if (!timer) push();
    clearTimeout(timer);
    timer = setTimeout(settle, SETTLE_MS);
  });
  // everything done in one go (one click) is one step
  const touch = () => {
    if (muted || queued) return;
    queued = true;
    queueMicrotask(commit);
  };
  const commit = () => {
    if (!queued) return;
    queued = false;
    const now = snap();
    if (!timer && JSON.stringify(now) === JSON.stringify(stable)) return;
    if (!timer) push();
    still();
    stable = now;
    onSettle?.(stable);
  };
  // → [the state left, the state reached], or false
  const jump = (from, to) => {
    commit();
    if (timer) settle();
    if (!from.length) return false;
    const before = snap(), after = from.pop();
    to.push(before);
    muted = true;
    try { put(after); } finally { muted = false; }
    settle();
    return [before, after];
  };
  return {
    touch,
    undo: () => jump(past, future),
    redo: () => jump(future, past),
    // while held nothing is recorded: for a state that comes and goes by itself (the studio's demo). Put the old state back before letting go
    hold(on) { if (on) { commit(); if (timer) settle(); } muted = on; },
    // for a state inside another one (a jar that is open): park() → this list, to be handed back() when the outer state is there again. back() then takes
    // what it was as the last still state, so a touch() records what the visit changed
    park() { commit(); if (timer) settle(); return { past, future, stable }; },
    back(list) { still(); queued = false; ({ past, future, stable } = list); },
    // something changed by itself that isn't a step (a recording that got ready)
    amend() { if (!timer && !queued) stable = snap(); },
    reset() { past = []; future = []; queued = false; still(); stable = snap(); },
    get canUndo() { return past.length > 0 || !!timer; },
  };
}
