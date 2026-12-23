// What the TINY boxes by Platinchen share on the page: sixteen keys, four patterns, SONG, NEW, and a screen like an old game's, where somebody walks from box to box along the row.
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { frames } from './grundwerk.js';
import { pixelText } from '../../kit/pixel.js';
import { rowOf, noteAt, setNote } from '../tiny.js';

const INK = '#1b2a1f', PALE = 'rgba(27, 42, 31, .22)', DOG = [['......##.', '#....####', '#.#######', '.#######.', '.######..', '.#.#.#.#.'], ['......##.', '.#...####', '#.#######', '.#######.', '.######..', '..#.#.#.#']], ASLEEP = ['.........', '.........', '...####..', '.#######.', '#########', '#########'];
export const art = (cx, rows, x, y, ink = INK) => { cx.fillStyle = ink; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') cx.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1); }); };
export const box = (cx, x, y, w, h, ink = INK) => { cx.fillStyle = ink; cx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const KEYS = { p1: 'pattern 1', p2: 'pattern 2', p3: 'pattern 3', p4: 'pattern 4', song: 'patterns 1 to 4 one after another, a bar each · off: the one you pick goes round' };

// what a box gives: name, tips { key id: text }, face(key id) = what is written on it, mount(ctx) → { light(id) = is this key lit, scene(cx, w, h, q) }
export const tiny = (type, name, { tips, face = () => '', fresh, setup }) => makeBody(type, [8, 14], {
  extra: (L, n) => `<hb-screen class="game" px="2" led="lcd" aria-hidden="true" style="${place(L.screen)}"></hb-screen>
    ${L.keys.map(k => { const tip = tips[k.id] ?? KEYS[k.id] ?? (k.id === 'new' ? fresh : tips.step?.(+k.id.slice(1))); return `<button class="tkey ${/^k\d/.test(k.id) ? 'step' : 'small'}" data-k="${k.id}" aria-label="${tip}" title="${tip}" style="${place(k)};${raised(L, k.lift)}">${/^p\d/.test(k.id) ? k.id[1] : k.id === 'song' || k.id === 'new' ? k.id : face(k.id)}</button>`; }).join('')}${number(name, n, 'left:86px;top:36px')}`,
  mount(el, inst, host, L) {
    const { p } = inst, keys = Object.fromEntries([...el.querySelectorAll('.tkey')].map(b => [b.dataset.k, b])), still = matchMedia('(prefers-reduced-motion: reduce)'), all = f => rowOf(host, inst.id).forEach(i => f(i.p));
    const ctx = { all, el, inst, host, L, p, keys, awake: () => { if (inst.on()) return true; host.say('press space', 'to start'); return false; }, now: () => (inst.on() && inst.dev.now != null ? heard().n : p.song.value ? 0 : p.pat.value) + 1 };
    // the step that is heard, and its pattern
    const heard = () => { const s = inst.on() ? host.heardStep() : -1; return { s, i: s < 0 ? -1 : s % 16, n: s < 0 ? p.pat.value : p.song.value ? (s >> 4) % 4 : inst.dev.now ?? p.pat.value }; }; ctx.heard = heard;
    const it = setup(ctx);
    for (const n of [0, 1, 2, 3]) keys['p' + (n + 1)].addEventListener('click', () => all(q => { q.song.set(0, 'ui'); q.pat.set(n, 'ui'); }));
    keys.song.addEventListener('click', () => { const on = p.song.value ? 0 : 1, n = ctx.now() - 1; all(q => { q.song.set(on, 'ui'); if (!on) q.pat.set(n, 'ui'); }); });
    keys.new.addEventListener('click', () => { inst.dev ? inst.dev.fresh(ctx.now()) : host.say('press space', 'to start'); });
    const shown = {}; frames(inst, () => {
      const h = heard(), n = ctx.now() - 1, wait = !p.song.value && h.s >= 0 && h.n !== p.pat.value;
      for (const id in keys) {
        const lit = /^p\d/.test(id) ? n === +id[1] - 1 : id === 'song' ? !!p.song.value : id === 'new' ? false : it.light(id), at = /^k\d/.test(id) && !it.pads && h.i === +id.slice(1) - 1, next = wait && id === 'p' + (p.pat.value + 1), v = `${lit ? 'on ' : ''}${at ? 'at ' : ''}${next ? 'next' : ''}`;
        if (shown[id] !== v) { shown[id] = v; const c = keys[id].classList; c.toggle('hot', lit); c.toggle('at', at); c.toggle('next', next); }
      }
    });
    el.querySelector('.game').paint = (cx, w, h, u, ms) => {
      const q = heard(), row = rowOf(host, inst.id), me = row.indexOf(inst), d = inst.on() ? inst.dev : null, t = d ? d.ac.currentTime - (d.ac.outputLatency || 0) : 0, pos = d ? host.position(t) : 0;
      const age = k => { const x = d?.log.findLast(m => (m.k ?? 0) === k && m.t <= t); return x ? t - x.t : 9; }; cx.clearRect(0, 0, w, h);
      it.scene(cx, w, h, { ...q, t, pos, age, ms, d, n: ctx.now(), calm: still.matches });
      // the one who walks: over all screens of the row, there and back again
      const wide = row.length * (w + 14) + 12, go = pos * 1.6, x = ((go % (wide * 2)) + wide * 2) % (wide * 2), back = x > wide, at = (back ? wide * 2 - x : x) - 12 - me * (w + 14), y = h - 7;
      if (d && !still.matches) { if (at > -9 && at < w) art(cx, back ? DOG[Math.floor(pos) & 1].map(r => [...r].reverse().join('')) : DOG[Math.floor(pos) & 1], at, y); }
      else if (!me) { art(cx, ASLEEP, 4, y); if (!still.matches) pixelText(cx, 'z', 15 + (ms / 900 | 0) % 2, y - 5 - (ms / 900 | 0) % 3, 1, INK); }
      it.over?.(cx, w, h, { pos, ms, calm: still.matches });
    };
  },
});
// sixteen keys that are notes (TINY TUNE, TINY BASS): a click sets one or takes it away; press and drag up or down, or the wheel, picks how high. hear(i, v) plays it
export function noteKeys({ inst, p, keys, now }, hear) {
  let last = 1, held = null; const get = i => noteAt(p, now(), i), set = (i, v) => { setNote(p, now(), i, v); if (v) { last = v; if (inst.on()) hear(i, v); } };
  const move = e => { const v = Math.max(1, Math.min(15, held.v + Math.round((held.y - e.clientY) / 7))); if (Math.abs(e.clientY - held.y) > 4) held.moved = true; if (held.moved && v !== get(held.i)) set(held.i, v); };
  const up = e => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (held && !held.moved && !held.fresh && e) set(held.i, 0); held = null; };
  for (let i = 0; i < 16; i++) {
    const b = keys['k' + (i + 1)]; b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); b.focus({ preventScroll: true }); held = { i, y: e.clientY, v: get(i) || last, fresh: !get(i) }; if (held.fresh) set(i, held.v); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); });
    b.addEventListener('wheel', e => { if (!get(i)) return; e.preventDefault(); e.stopPropagation(); set(i, Math.max(1, Math.min(15, get(i) - Math.sign(e.deltaY)))); }, { passive: false });
    b.addEventListener('keydown', e => { const by = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (by && get(i)) { e.preventDefault(); e.stopPropagation(); set(i, Math.max(1, Math.min(15, get(i) + by))); } else if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); set(i, get(i) ? 0 : last); } });
  }
  inst.unsubs.push(() => up()); const bars = [...Array(16)].map((_, i) => keys['k' + (i + 1)].querySelector('.high')), was = [];
  return id => { const i = +id.slice(1) - 1, v = get(i); if (was[i] !== v) { was[i] = v; bars[i].style.setProperty('--v', v); } return !!v; };      // is this key lit? (and its line as high as the note)
}
// sixteen pads to hold (TINY EFFECTS, TINY NOISES): start(k) presses, whatever is held is let go wherever the mouse goes up
export function pads({ inst, keys, awake, host }, press = (d, k) => { d.press(k, true); return true; }) {
  const mine = new Set(), end = () => { for (const k of mine) inst.dev?.press(k, false); mine.clear(); }, start = k => { if (!awake()) return; if (!inst.dev.p.on.value) { host.say('it is off', 'the switch at the top turns it on', 2000); return; } if (press(inst.dev, k)) mine.add(k); };
  for (let k = 0; k < 16; k++) { const b = keys['k' + (k + 1)]; b.addEventListener('pointerdown', e => { if (!e.button) start(k); }); b.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); start(k); } }); b.addEventListener('keyup', e => { if (e.key === 'Enter') end(); }); b.addEventListener('blur', end); }
  addEventListener('pointerup', end); addEventListener('pointercancel', end); inst.unsubs.push(() => { removeEventListener('pointerup', end); removeEventListener('pointercancel', end); });
}
export { INK, PALE };
