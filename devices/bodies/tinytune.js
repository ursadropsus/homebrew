// TINY TUNE by Platinchen: sixteen steps, each a note. A click sets one or takes it away; press and drag up or down (or the wheel) picks how high.
import { tiny, noteKeys, art, box, INK, PALE } from './platinchen.js';
import { pixelText } from '../../kit/pixel.js';
import { WAYS, noteAt } from '../tiny.js';

const BIRD = { shut: ['..###..', '.##.###', '.#####.', '######.', '.####..', '..#.#..'], sings: ['..###.#', '.##.##.', '.######', '######.', '.####..', '..#.#..'] };
export default await tiny('tinytune', 'TINY TUNE', {
  tips: { tune: 'plays the notes as they are', arp: 'runs up the chord of each half bar; your notes are its accents', chords: 'every note you set strikes the chord of its half bar', major: 'lit: major, brighter · dark: minor', step: n => `step ${n}: click for a note or none · drag up or down for how high · the first note of each half bar says the chord` }, face: k => (/^k\d/.test(k) ? '<i class="high"></i>' : k), fresh: 'a new tune in this pattern',
  setup(ctx) {
    const { inst, p, keys, all } = ctx;
    const lit = noteKeys(ctx, (i, v) => { const d = inst.dev; d.note(v - 1, d.ac.currentTime + 0.004, 0.14, 0.7, i); });
    WAYS.forEach((k, i) => keys[k].addEventListener('click', () => p.way.set(i, 'ui'))); keys.major.addEventListener('click', () => { const v = p.major.value ? 0 : 1; all(q => q.major?.set(v, 'ui')); });      // the whole row's scale
    return {
      light: id => (id[0] === 'k' ? lit(id) : id === 'major' ? !!p.major.value : WAYS[p.way.value] === id),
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
