// Undo/redo for the whole parameter state, with no per-control bookkeeping.
// Any burst of changes (a knob drag, a wheel spin, Surprise, a slot load) becomes one
// step: the state is snapshotted once it has been still for SETTLE_MS, and the first
// change after that pushes the last still state onto the undo stack.
import { bus, snapshot, restore } from './params.js';

const SETTLE_MS = 500;

export function createHistory({ exclude = [], limit = 100, onSettle } = {}) {
  const snap = () => { const s = snapshot(); exclude.forEach(id => delete s[id]); return s; };
  let past = [], future = [], stable = snap(), timer = null, muted = false;

  const settle = () => { clearTimeout(timer); timer = null; stable = snap(); onSettle?.(stable); };
  bus.addEventListener('change', e => {
    if (muted || exclude.includes(e.detail.id)) return;
    if (!timer) {
      past.push(stable);
      if (past.length > limit) past.shift();
      future = [];
    }
    clearTimeout(timer);
    timer = setTimeout(settle, SETTLE_MS);
  });
  const jump = (from, to) => {
    if (timer) settle();
    if (!from.length) return false;
    to.push(snap());
    muted = true;
    restore(from.pop());
    muted = false;
    settle();
    return true;
  };
  return {
    undo: () => jump(past, future),
    redo: () => jump(future, past),
    get canUndo() { return past.length > 0 || !!timer; },
  };
}
