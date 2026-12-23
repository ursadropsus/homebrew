// TINY DRUMS by Platinchen: four sounds, sixteen steps. A key at the top picks the sound (and plays it), the sixteen say when. Drag over them to set or clear several.
import { tiny, art, box, INK, PALE } from './platinchen.js';
import { pixelText } from '../../kit/pixel.js';
import { DRUMS } from '../tiny.js';

const CAT = ['#.......#', '##.....##', '#########', '#.##.##.#', '#########', '####.####', '.#######.'], BLINK = 3;
export default await tiny('tinydrums', 'TINY DRUMS', {
  tips: { ...Object.fromEntries(DRUMS.map(d => [d, `${d}: hear it, and set its steps below`])), step: n => `step ${n}: does this sound play here? Drag to set several` }, face: k => (DRUMS.includes(k) ? k : ''), fresh: 'a new beat in this pattern',
  setup({ inst, p, keys, now, host }) {
    let sel = 0, paint = null; const on = i => p[DRUMS[sel] + now()].base >> i & 1, set = (i, v) => { const q = p[DRUMS[sel] + now()]; q.set(v ? q.base | 1 << i : q.base & ~(1 << i), 'ui'); };
    DRUMS.forEach((d, k) => keys[d].addEventListener('pointerdown', e => { if (!e.button) choose(k); })); DRUMS.forEach((d, k) => keys[d].addEventListener('keydown', e => { if (e.key === 'Enter' && !e.repeat) choose(k); }));
    const choose = k => { sel = k; if (inst.on()) inst.dev.hit(k, inst.dev.ac.currentTime + 0.004); };
    const at = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.tkey.step'), index = b => (b && b === keys[b.dataset.k] ? +b.dataset.k.slice(1) - 1 : -1);
    const move = e => { const i = index(at(e)); if (paint && i >= 0 && !!on(i) !== paint.v) set(i, paint.v); }, up = () => { paint = null; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    for (let i = 0; i < 16; i++) { const b = keys['k' + (i + 1)]; b.addEventListener('pointerdown', e => { if (e.button) return; paint = { v: !on(i) }; set(i, paint.v); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); }); b.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); set(i, !on(i)); } }); }
    inst.unsubs.push(up);
    return {
      light: id => (id[0] === 'k' && +id.slice(1) ? !!on(+id.slice(1) - 1) : DRUMS[sel] === id),
      scene(cx, w, h, { age, ms, i, n }) {
        pixelText(cx, p.kit.option, 2, 2, 1, INK); pixelText(cx, DRUMS[sel], w - 2, 2, 1, INK, 'right');
        const hit = k => age(k) < 0.09, g = 27, bob = hit(0) ? 1 : 0; box(cx, 0, g, w, 1);
        art(cx, ms % 2600 < 130 ? CAT.map((r, k) => (k === BLINK ? '#########' : r)) : CAT, 40, 8 + bob);
        for (const [k, x, s] of [[1, 39, -1], [2, 49, 1]]) { const down = hit(k) || (k === 2 && hit(3)); for (let q = 0; q < 6; q++) box(cx, x + s * q, 16 - (down ? -q * 0.7 : q * 0.9), 1, 1); }
        const r = hit(0) ? 7 : 6; cx.strokeStyle = INK; cx.lineWidth = 1; cx.beginPath(); cx.arc(44.5, g - 6, r, 0, 7); cx.fillStyle = hit(0) ? INK : '#b9c79f'; cx.fill(); cx.stroke();
        box(cx, 24, g - 8 + (hit(1) ? 1 : 0), 11, 4); box(cx, 29, g - 4, 1, 4); box(cx, 62, g - 13, 1, 13); box(cx, 57, g - 14 + (hit(2) ? 1 : 0), 11, 1); box(cx, 57, g - 12, 11, 1); box(cx, 73, g - 6 - (hit(3) ? 1 : 0), 6, 5); if (hit(3)) { box(cx, 71, g - 9, 2, 1); box(cx, 80, g - 9, 2, 1); }
        for (let k = 0; k < 4; k++) for (let q = 0; q < 16; q++) { const v = p[DRUMS[k] + n].base >> q & 1; box(cx, 13 + q * 4, 30 + k * 2, v ? 3 : 1, 1, v ? INK : PALE); } if (i >= 0) box(cx, 13 + i * 4, 29, 3, 1);
      },
    };
  },
});
