// TINY TUNE by Platinchen: sixteen steps, each a note. A click sets one or takes it away; press and drag up or down (or the wheel) picks how high.
import { tiny, art, box, INK, PALE } from './platinchen.js';
import { pixelText } from '../../kit/pixel.js';
import { WAYS, noteAt, setNote } from '../tiny.js';

const BIRD = { shut: ['..###..', '.##.###', '.#####.', '######.', '.####..', '..#.#..'], sings: ['..###.#', '.##.##.', '.######', '######.', '.####..', '..#.#..'] };
export default await tiny('tinytune', 'TINY TUNE', {
  tips: { tune: 'plays the notes as they are', arp: 'runs up the chord of each half bar; your notes are its accents', chords: 'every note you set strikes the chord of its half bar', major: 'lit: major, brighter · dark: minor', step: n => `step ${n}: click for a note or none · drag up or down for how high · the first note of each half bar says the chord` }, face: k => (/^k\d/.test(k) ? '<i class="high"></i>' : k), fresh: 'a new tune in this pattern',
  setup({ inst, p, keys, now }) {
    let last = 5, held = null; const get = i => noteAt(p, now(), i), set = (i, v) => { setNote(p, now(), i, v); if (v) { last = v; if (inst.on()) { const d = inst.dev; d.note(v - 1, d.ac.currentTime + 0.004, 0.14, 0.7, i); } } };
    WAYS.forEach((k, i) => keys[k].addEventListener('click', () => p.way.set(i, 'ui'))); keys.major.addEventListener('click', () => p.major.set(p.major.value ? 0 : 1, 'ui'));
    const move = e => { const v = Math.max(1, Math.min(15, held.v + Math.round((held.y - e.clientY) / 7))); if (Math.abs(e.clientY - held.y) > 4) held.moved = true; if (held.moved && v !== get(held.i)) set(held.i, v); };
    const up = e => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (held && !held.moved && !held.fresh && e) set(held.i, 0); held = null; };
    for (let i = 0; i < 16; i++) {
      const b = keys['k' + (i + 1)]; b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); b.focus({ preventScroll: true }); held = { i, y: e.clientY, v: get(i) || last, fresh: !get(i) }; if (held.fresh) set(i, held.v); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); });
      b.addEventListener('wheel', e => { if (!get(i)) return; e.preventDefault(); e.stopPropagation(); set(i, Math.max(1, Math.min(15, get(i) - Math.sign(e.deltaY)))); }, { passive: false });
      b.addEventListener('keydown', e => { const by = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (by && get(i)) { e.preventDefault(); e.stopPropagation(); set(i, Math.max(1, Math.min(15, get(i) + by))); } else if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); set(i, get(i) ? 0 : last); } });
    }
    inst.unsubs.push(() => up()); const bars = [...Array(16)].map((_, i) => keys['k' + (i + 1)].querySelector('.high')), was = [];
    return {
      light(id) { if (id[0] === 'k') { const i = +id.slice(1) - 1, v = get(i); if (was[i] !== v) { was[i] = v; bars[i].style.setProperty('--v', v); } return !!v; } return id === 'major' ? !!p.major.value : WAYS[p.way.value] === id; },
      // the notes are hills, and the bird sits on the one that is heard
      scene(cx, w, h, { i, d, t, ms, n }) {
        pixelText(cx, p.sound.option, 2, 2, 1, INK); pixelText(cx, p.major.value ? 'major' : 'minor', w - 2, 2, 1, INK, 'right'); let top = 0, at = 0;
        for (let k = 0; k < 16; k++) { const v = noteAt(p, n, k), x = 4 + k * 5; if (k <= Math.max(0, i) && v) { top = v; at = k; } box(cx, x, h - 8 - v, 4, v, k === i ? INK : 'rgba(27, 42, 31, .6)'); box(cx, x, h - 8, 4, 1, v ? INK : PALE); }
        const heard = d?.log.findLast(m => m.t <= t), sings = heard && t - heard.t < Math.min(0.2, heard.len), x = Math.max(1, Math.min(w - 8, 2 + at * 5)), y = h - 14 - top - (sings ? 1 : 0); art(cx, sings ? BIRD.sings : BIRD.shut, x, y);
        if (sings) { const a = (t - heard.t) * 40; pixelText(cx, '♪', Math.min(w - 4, x + 8), Math.max(8, y - 1 - a), 1, INK); } else if (!d && ms % 4000 < 300) box(cx, x + 3, y + 1, 1, 1);
      },
    };
  },
});
