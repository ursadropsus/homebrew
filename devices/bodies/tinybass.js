// TINY BASS by Platinchen: sixteen notes that count from the chord. With FOLLOW it goes along with the TINY TUNE in its row.
import { tiny, noteKeys, art, box, INK, PALE } from './platinchen.js';
import { pixelText } from '../../kit/pixel.js';
import { noteAt } from '../tiny.js';

const WHALE = ['....######......#.#', '..##########....###', '.############..###.', '##.###############.', '################...', '.....########......', '..##########.......'], SHUT = WHALE.map((r, i) => (i === 5 ? '..###########......' : r));
export default await tiny('tinybass', 'TINY BASS', {
  tips: { follow: 'lit: goes along with the chords of the TINY TUNE in its row, or of anything else in the rack that has some', slide: 'notes run on into each other', jump: 'notes on the off-beat an octave higher', major: 'lit: major, brighter · dark: minor · for the whole row', step: n => `step ${n}: click for a note or none · drag up or down for how high · the lowest is the chord's own note` }, face: k => (/^k\d/.test(k) ? '<i class="high"></i>' : k), fresh: 'a new bass line in this pattern',
  setup(ctx) {
    const { inst, p, keys, now, all } = ctx, flip = k => () => p[k].set(p[k].value ? 0 : 1, 'ui'); let deep = 0.5;
    const lit = noteKeys(ctx, (i, v) => { const d = inst.dev, s = Math.max(0, ctx.host.heardStep()); d.note(v - 1, s - (s % 16) + i, d.ac.currentTime + 0.004, 0.2, 0.85, i, now()); });
    for (const k of ['follow', 'slide', 'jump']) keys[k].addEventListener('click', flip(k)); keys.major.addEventListener('click', () => { const v = p.major.value ? 0 : 1; all(q => q.major?.set(v, 'ui')); });
    return {
      light: id => (id[0] === 'k' ? lit(id) : !!p[id].value),
      // a whale: the lower the note, the deeper it swims; it opens its mouth when it sings
      scene(cx, w, h, { i, d, t, ms, n, calm }) {
        pixelText(cx, p.sound.option, 2, 2, 1, INK); pixelText(cx, p.follow.value ? 'follows' : p.major.value ? 'major' : 'minor', w - 2, 2, 1, INK, 'right');
        const m = d?.log.findLast(q => q.t <= t), sings = m && t - m.t < Math.min(0.3, m.len); if (m) deep += (1 - Math.min(1, m.d / 9) - deep) * (calm ? 1 : 0.12); const go = calm ? 0 : ms / 420;
        for (let x = 0; x < w; x++) box(cx, x, 9 + Math.round(Math.sin(x / 5 + go) * 0.8), 1, 1);
        const y = 12 + deep * 9 + (calm ? 0 : Math.sin(ms / 700) * 0.8); art(cx, sings ? WHALE : SHUT, 34, y); if (sings) for (const [r, x] of [[2, 30], [4, 27], [6, 24]]) box(cx, x - (t - m.t) * 14, y + 4 - r / 2, 1, r); else if (!d) pixelText(cx, 'z', 52 + (ms / 900 | 0) % 2, y - 5, 1, INK);
        for (let k = 0; k < 16; k++) { const v = noteAt(p, n, k), x = 4 + k * 5; box(cx, x, h - 8 - Math.ceil(v / 3), 4, Math.max(1, Math.ceil(v / 3)), k === i ? INK : v ? 'rgba(27, 42, 31, .6)' : PALE); }
      },
    };
  },
});
