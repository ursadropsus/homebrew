// TINY boxes (devices/tiny.js) that stand side by side click together: a ribbon between them, which is an ordinary cable from the left one's OUT into the right one's IN.
// Four fill the width of the rack, so a row can fold: a box right above or below another joins too, if one of them is the row's last and the other a row's first.
// Only a drop by hand joins or parts them; loading and undo bring the cable along. So a ribbon is drawn wherever two neighbours have that cable.
import { raf } from '../../kit/frames.js';
import { TINY, rowOf } from '../../devices/tiny.js';
import { touches } from '../../devices/tinygame.js';
import { count } from '../../kit/pads.js';

const isTiny = i => TINY.includes(i.type);
export function createRibbons({ studio, sizeOf, caseEl, G, say, nameOf, fits, settled = () => {} }) {
  const drawn = new Map(), hidden = new Set(), still = matchMedia('(prefers-reduced-motion: reduce)');
  const all = () => [...studio.inst.values()].filter(i => isTiny(i) && i.x != null), tiny = id => { const i = studio.inst.get(id); return !!i && isTiny(i); };
  // who touches whom: [left, right] first, then [upper, lower, 'v']
  const pairs = () => { const l = all(), find = (f, ...v) => l.flatMap(a => l.filter(b => b !== a && f(a, b)).map(b => [a.id, b.id, ...v])); return [...find((a, b) => a.y === b.y && a.x + sizeOf(a)[0] === b.x), ...find((a, b) => a.x === b.x && a.y + sizeOf(a)[1] === b.y, 'v')]; };
  // a GAMEPAD that touches TINY GAME plays it: a ribbon too, but no cable
  const some = type => [...studio.inst.values()].filter(i => i.type === type && i.x != null), plugs = () => some('tinygame').flatMap(g => some('gamepad').filter(p => touches(p, g)).map(p => [p.id, g.id]));
  const wired = (a, b) => studio.wires.some(w => w[0] === a && w[1] === b), joined = (a, b) => hidden.has(`${a}>${b}`), linked = (a, b, v) => (wired(a, b) ? [a, b] : v && wired(b, a) ? [b, a] : null);
  const first = id => !studio.wires.some(w => w[1] === id && tiny(w[0])), last = id => !studio.wires.some(w => w[0] === id && tiny(w[1]));
  // which way the sound goes between an upper and a lower box: down if it can, else up, else not at all
  // (never with TINY EFFECTS at the very front: there it would have nothing to work on)
  const idle = id => studio.inst.get(id).type === 'tinyfx' && !studio.wires.some(w => w[1] === id), fold = (up, low) => (last(up) && first(low) && !idle(up) ? [up, low] : last(low) && first(up) && !idle(low) ? [low, up] : null);
  // a spot next to another one, if the hand is close enough to it: { x, y } or null
  function near(inst, x, y, cols) {
    const other = { gamepad: 'tinygame', tinygame: 'gamepad' }[inst.type]; if (!isTiny(inst) && !other) return null; const [w, h] = sizeOf(inst); let best = null, far = 9;
    const put = (px, py, dx, dy) => { const a = Math.abs(px - x), b = Math.abs(py - y); if (a <= dx && b <= dy && px >= 0 && py >= 0 && px + w <= cols && a + b < far && fits({ x: px, y: py, w, h }, inst)) { far = a + b; best = { x: px, y: py }; } };
    if (other) { for (const o of some(other)) { put(o.x, o.y + sizeOf(o)[1], 4, 3); put(o.x, o.y - h, 4, 3); } return best; }
    for (const o of all()) if (o !== inst) { const [ow, oh] = sizeOf(o); put(o.x + ow, o.y, 1, 2); put(o.x - w, o.y, 1, 2); put(o.x, o.y + oh, 2, 1); put(o.x, o.y - h, 2, 1); }
    return best;
  }
  function join(a, b) {
    const why = studio.whyNot(a, b); if (why) { say('not joined', why, 2600); return false; }
    if (wired(a, b)) return true;
    // the last box carries the row's sound: effects the left one was plugged into now get it from there
    const on = studio.outsOf(a).filter(o => studio.inst.has(o)), loose = !studio.outsOf(b).some(o => studio.inst.has(o));
    studio.plug(a, b); if (loose) for (const o of on) if (!studio.whyNot(b, o)) studio.plug(b, o, { add: studio.outsOf(b).some(x => studio.inst.has(x)) });
    // one row, one pattern and one scale
    const p = studio.inst.get(a).p, major = rowOf(studio, a).find(i => i.p.major)?.p.major.base; for (const i of rowOf(studio, b)) { for (const k of ['song', 'pat']) i.p[k].set(p[k].base, 'ui'); if (major != null) i.p.major?.set(major, 'ui'); }
    return true;
  }
  // after a drop. were: the pairs before it. Whoever isn't a neighbour any more is unplugged, new neighbours of the moved one are joined
  function moved(were, id) {
    if (!isTiny(studio.inst.get(id)) && !were.length) return; const key = p => p.join('>'), now = pairs(), has = new Set(now.map(key)), had = new Set(were.map(key));
    const off = were.map(p => (has.has(key(p)) ? null : linked(...p))).filter(Boolean), on = now.filter(p => !had.has(key(p)) && p.includes(id)); if (!off.length && !on.length) return;
    let done = 0; studio.batch(() => { for (const [a, b] of off) studio.unplug(a, b); for (const [a, b, v] of on) {
      if (!v) { if (join(a, b)) done++; continue; } if (linked(a, b, v)) { done++; continue; }
      const way = rowOf(studio, a).some(i => i.id === b) ? null : fold(a, b); if (way && join(...way)) done++; else if (!way && !done) say('not joined', idle(a) || idle(b) ? 'effects go at the end of a row: beside, above or below its last box' : 'above and below, only the ends of a row join', 3000);
    } });
    const c = caseEl.getBoundingClientRect(), i = studio.inst.get(id); document.dispatchEvent(new CustomEvent('hb-cable', { detail: { on: !!done, x: c.x + i.x * G } }));
    if (done && settled()) return;
    if (done) say('clicked together', on.map(([a, b]) => `${nameOf(studio.inst.get(a))} + ${nameOf(studio.inst.get(b))}`).join(', '), 2400); else if (off.length) say('pulled apart', `${nameOf(i)} is on its own again`, 2000);
  }
  // the same for a GAMEPAD and TINY GAME. were: plugs() before the drop
  function plugged(were) {
    const now = plugs(), key = p => p.join('>'), on = now.some(p => !were.some(q => key(q) === key(p))), off = were.some(p => !now.some(q => key(q) === key(p))); if (!on && !off) return;
    document.dispatchEvent(new CustomEvent('hb-cable', { detail: { on, x: innerWidth / 2 } }));
    if (on) say('GAMEPAD plays TINY GAME', count() ? 'stick or arrows pick, cross / A pours, circle / B takes it back' : 'press a button on a controller', 4200); else say('pulled apart', 'the GAMEPAD is only an instrument again', 2200);
  }
  function render() {
    const seen = new Set(); hidden.clear();
    for (const [a, b, v] of pairs()) {
      const way = linked(a, b, v); if (!way) continue; hidden.add(way.join('>'));
      const key = `${a}>${b}`, to = studio.inst.get(b); seen.add(key); let el = drawn.get(key);
      if (!el) { el = document.createElement('div'); el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i>'; caseEl.append(el); drawn.set(key, el); el.className = 'tinyribbon snap'; }
      el.from = way[0]; el.classList.toggle('down', !!v && way[0] === a); el.classList.toggle('up', !!v && way[0] !== a);
      Object.assign(el.style, v ? { left: to.x * G + 4 + 107 - 35 + 'px', top: to.y * G - 2 - 40 + 'px' } : { left: to.x * G - 9 - 35 + 'px', top: to.y * G + 11 + 256 + 'px' });
    }
    for (const [p, g] of plugs()) {
      const key = `${p}>${g}`, pad = studio.inst.get(p), game = studio.inst.get(g), above = pad.y < game.y; seen.add(key); let el = drawn.get(key);
      if (!el) { el = document.createElement('div'); el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i>'; el.className = 'tinyribbon snap'; el.pad = true; caseEl.append(el); drawn.set(key, el); }
      el.classList.toggle('down', above); el.classList.toggle('up', !above); Object.assign(el.style, { left: game.x * G + 347 - 35 + 'px', top: (above ? game.y : pad.y) * G - 2 - 40 + 'px' });
    }
    for (const [key, el] of drawn) if (!seen.has(key)) { el.remove(); drawn.delete(key); }
  }
  // a light runs across with every beat, as bright as what goes through
  const lamp = () => { raf(lamp); if (!drawn.size) return; const on = studio.running && !still.matches, at = on ? studio.position(studio.ac.currentTime) / 4 % 1 : 0; for (const el of drawn.values()) { const i = el.firstChild; i.style.opacity = on ? (Math.sin(Math.PI * Math.min(1, at * 1.6)) * (el.pad ? (count() ? 0.8 : 0) : Math.min(1, Math.sqrt(studio.level(el.from)) * 1.6))).toFixed(2) : 0; i.style.transform = `translateX(${(Math.min(1, at * 1.6) * 34).toFixed(1)}px)`; } };
  lamp();
  return { pairs, plugs, near, moved, plugged, render, joined, isTiny };
}
