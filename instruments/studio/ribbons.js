// TINY boxes (devices/tiny.js) that stand side by side click together: a ribbon between them, which is an ordinary cable from the left one's OUT into the right one's IN.
// Only a drop by hand joins or parts them; loading and undo bring the cable along. So a ribbon is drawn wherever two neighbours have that cable.
import { TINY } from '../../devices/tiny.js';

const isTiny = i => TINY.includes(i.type);
export function createRibbons({ studio, sizeOf, caseEl, G, say, nameOf, fits }) {
  const drawn = new Map(), still = matchMedia('(prefers-reduced-motion: reduce)');
  const pairs = () => { const all = [...studio.inst.values()].filter(i => isTiny(i) && i.x != null); return all.flatMap(a => all.filter(b => b !== a && a.y === b.y && a.x + sizeOf(a)[0] === b.x).map(b => [a.id, b.id])); };
  const wired = (a, b) => studio.wires.some(w => w[0] === a && w[1] === b), joined = (a, b) => drawn.has(`${a}>${b}`);
  // a spot next to another one, if the hand is close enough to it: { x, y } or null
  function near(inst, x, y, cols) {
    if (!isTiny(inst)) return null; const [w, h] = sizeOf(inst); let best = null, far = 9;
    for (const o of studio.inst.values()) if (o !== inst && isTiny(o) && o.x != null) for (const at of [o.x + sizeOf(o)[0], o.x - w]) { const dx = Math.abs(at - x), dy = Math.abs(o.y - y); if (dx <= 1 && dy <= 2 && at >= 0 && at + w <= cols && dx + dy < far && fits({ x: at, y: o.y, w, h }, inst)) { far = dx + dy; best = { x: at, y: o.y }; } }
    return best;
  }
  function join(a, b) {
    const why = studio.whyNot(a, b); if (why) { say('not joined', why, 2600); return false; }
    if (wired(a, b)) return true;
    // the last box carries the row's sound: effects the left one was plugged into now get it from there
    const on = studio.outsOf(a).filter(o => studio.inst.has(o)), loose = !studio.outsOf(b).some(o => studio.inst.has(o));
    studio.plug(a, b); if (loose) for (const o of on) if (!studio.whyNot(b, o)) studio.plug(b, o, { add: studio.outsOf(b).some(x => studio.inst.has(x)) });
    const p = studio.inst.get(a).p, q = studio.inst.get(b).p; for (const k of ['song', 'pat']) q[k].set(p[k].base, 'ui');
    return true;
  }
  // after a drop. were: the pairs before it. Whoever isn't a neighbour any more is unplugged, new neighbours of the moved one are joined
  function moved(were, id) {
    if (!isTiny(studio.inst.get(id)) && !were.length) return; const key = p => p.join('>'), now = pairs(), has = new Set(now.map(key)), had = new Set(were.map(key));
    const off = were.filter(p => !has.has(key(p)) && wired(...p)), on = now.filter(p => !had.has(key(p)) && p.includes(id)); if (!off.length && !on.length) return;
    let done = 0; studio.batch(() => { for (const [a, b] of off) studio.unplug(a, b); for (const [a, b] of on) if (join(a, b)) done++; });
    const c = caseEl.getBoundingClientRect(), i = studio.inst.get(id); document.dispatchEvent(new CustomEvent('hb-cable', { detail: { on: !!done, x: c.x + i.x * G } }));
    if (done) say('clicked together', on.map(([a, b]) => `${nameOf(studio.inst.get(a))} + ${nameOf(studio.inst.get(b))}`).join(', '), 2400); else if (off.length) say('pulled apart', `${nameOf(i)} is on its own again`, 2000);
  }
  function render() {
    const seen = new Set();
    for (const [a, b] of pairs()) if (wired(a, b)) {
      const key = `${a}>${b}`, right = studio.inst.get(b); seen.add(key); let el = drawn.get(key);
      if (!el) { el = document.createElement('div'); el.className = 'tinyribbon snap'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i>'; el.from = a; caseEl.append(el); drawn.set(key, el); }
      Object.assign(el.style, { left: right.x * G - 9 - 35 + 'px', top: right.y * G + 11 + 256 + 'px' });
    }
    for (const [key, el] of drawn) if (!seen.has(key)) { el.remove(); drawn.delete(key); }
  }
  // a light runs across with every beat, as bright as what goes through
  const lamp = () => { requestAnimationFrame(lamp); if (!drawn.size) return; const on = studio.running && !still.matches, at = on ? studio.position(studio.ac.currentTime) / 4 % 1 : 0; for (const el of drawn.values()) { const i = el.firstChild; i.style.opacity = on ? (Math.sin(Math.PI * Math.min(1, at * 1.6)) * Math.min(1, Math.sqrt(studio.level(el.from)) * 1.6)).toFixed(2) : 0; i.style.transform = `translateX(${(Math.min(1, at * 1.6) * 34).toFixed(1)}px)`; } };
  lamp();
  return { pairs, near, moved, render, joined, isTiny };
}
