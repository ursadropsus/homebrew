// TINY NOISES by Platinchen: sixteen odd noises under sixteen keys. REC writes what you play into the pattern, ROLL repeats what you hold.
import { tiny, pads, art, box, INK } from './platinchen.js';
import { pixelText } from '../../kit/pixel.js';
import { cutAt, noiseName } from '../tiny.js';

const MONSTER = ['#..........#', '.#........#.', '..########..', '.##########.', '.##..##..##.', '.##.###.###.', '.##########.', '.####..####.', '.##########.', '..##.##.##..'], ROARS = MONSTER.map((r, i) => (i === 7 || i === 8 ? '.###....###.' : i < 2 ? MONSTER[1 - i] : r));
export default await tiny('tinynoise', 'TINY NOISES', {
  tips: { roll: 'lit: a noise you hold repeats on every step', rec: 'lit: what you play is written into this pattern, on the nearest step', wipe: 'takes all noises out of this pattern', step: n => `noise ${n}: hear it. SET changes all sixteen` },
  face: k => (/^k\d/.test(k) ? '' : k === 'wipe' ? 'clear' : k), fresh: 'new places for a few noises in this pattern',
  setup(ctx) {
    const { inst, p, keys, now, awake, host } = ctx; pads(ctx); let shown = -1;
    keys.roll.addEventListener('click', () => p.roll.set(p.roll.value ? 0 : 1, 'ui')); keys.rec.addEventListener('click', () => { if (!awake()) return; inst.dev.rec = !inst.dev.rec; if (inst.dev.rec) host.say('recording', 'play some noises: they go into the pattern', 2600); }); keys.wipe.addEventListener('click', () => { inst.dev ? inst.dev.wipe(now()) : host.say('press space', 'to start'); });
    const names = () => { if (shown === p.set.value) return; shown = p.set.value; for (let k = 0; k < 16; k++) { const b = keys['k' + (k + 1)], name = noiseName(shown, k); b.textContent = name; b.setAttribute('aria-label', name); } }; names();
    const latest = () => { const d = inst.on() ? inst.dev : null, t = d ? d.ac.currentTime - (d.ac.outputLatency || 0) : 0, m = d?.log.findLast(q => q.t <= t); return m ? { k: m.k, age: t - m.t } : null; };
    return {
      pads: true, light: id => { if (id === 'roll') { names(); return !!p.roll.value; } if (id === 'rec') return !!inst.dev?.rec; if (id === 'wipe') return false; const k = +id.slice(1) - 1, m = latest(); return !!inst.dev?.down.has(k) || (m?.k === k && m.age < 0.16); },
      // a small monster says them all
      scene(cx, w, h, { i, n, ms, calm }) {
        const m = latest(), loud = m && m.age < 0.3, x = 14, y = 15 - (loud && !calm ? Math.round(Math.sin(Math.min(1, m.age / 0.3) * Math.PI) * 4) : 0); pixelText(cx, p.set.option, 2, 2, 1, INK); if (inst.dev?.rec && ms % 700 < 450) box(cx, w - 6, 2, 4, 4);
        art(cx, loud ? ROARS : MONSTER, x, y); if (!loud && ms % 2900 < 140) { box(cx, x + 3, y + 4, 2, 2); box(cx, x + 7, y + 4, 2, 2); }
        if (m && m.age < 0.9) { const word = noiseName(p.set.value, m.k), wide = word.length * 8 + 5, by = 11; box(cx, 34, by, wide, 15); box(cx, 35, by + 1, wide - 2, 13, '#b9c79f'); box(cx, 31, by + 9, 3, 1); box(cx, 32, by + 8, 2, 1); pixelText(cx, word, 37, by + 3, 2, INK); }
        for (let q = 0; q < 16; q++) { const c = cutAt(p, n, q); box(cx, 4 + q * 5, 32, 4, 1, c ? INK : 'rgba(27, 42, 31, .22)'); if (q === i) box(cx, 4 + q * 5, 30, 4, 1); }
      },
    };
  },
});
