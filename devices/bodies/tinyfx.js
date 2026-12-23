// TINY EFFECTS by Platinchen: sixteen effects to hold down. HOLD keeps them on until the next press, REC writes what you do into the pattern.
import { tiny, box, INK } from './platinchen.js';
import { pixelText } from '../../kit/pixel.js';
import { EFFECTS, cutAt } from '../tiny.js';

export default await tiny('tinyfx', 'TINY EFFECTS', {
  tips: { hold: 'lit: an effect stays on until you press it again, so several can be on at once', rec: 'lit: what you hold is written into this pattern and plays again next time round', wipe: 'takes all effects out of this pattern', step: n => `${EFFECTS[n - 1][0]}: ${EFFECTS[n - 1][1]} · hold it` },
  face: k => (/^k\d/.test(k) ? EFFECTS[+k.slice(1) - 1][0].replace(' ', '<br>') : k === 'wipe' ? 'clear' : k), fresh: 'new cuts in this pattern',
  setup({ inst, p, keys, now, awake, host, heard }) {
    const mine = new Set(), end = () => { for (const k of mine) inst.dev?.press(k, false); mine.clear(); }, start = (k, e) => { if (!awake()) return; if (!inst.dev.p.on.value) { host.say('it is off', 'the switch at the top turns it on', 2000); return; } if (p.hold.value) { inst.dev.press(k, !inst.dev.down.has(k)); return; } mine.add(k); inst.dev.press(k, true); };
    for (let k = 0; k < 16; k++) { const b = keys['k' + (k + 1)]; b.addEventListener('pointerdown', e => { if (!e.button) start(k); }); b.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); start(k); } }); b.addEventListener('keyup', e => { if (e.key === 'Enter') end(); }); b.addEventListener('blur', end); }
    addEventListener('pointerup', end); addEventListener('pointercancel', end); inst.unsubs.push(() => { removeEventListener('pointerup', end); removeEventListener('pointercancel', end); });
    inst.unsubs.push(p.hold.on(() => { if (!p.hold.value) for (const k of [...inst.dev?.down ?? []]) inst.dev.press(k, false); })); keys.hold.addEventListener('click', () => p.hold.set(p.hold.value ? 0 : 1, 'ui'));
    keys.rec.addEventListener('click', () => { if (!awake()) return; inst.dev.rec = !inst.dev.rec; if (inst.dev.rec) host.say('recording', 'hold some effects: they go into the pattern', 2600); }); keys.wipe.addEventListener('click', () => { inst.dev ? inst.dev.wipe(now()) : host.say('press space', 'to start'); });
    const active = () => { const d = inst.on() ? inst.dev : null; if (!d || !p.on.value) return []; if (d.down.size) return [...d.down]; const { i, n } = heard(), c = i < 0 ? 0 : cutAt(p, n + 1, i); return c ? [c - 1] : []; };
    return {
      pads: true, light: id => (id[0] === 'k' ? active().includes(+id.slice(1) - 1) : id === 'hold' ? !!p.hold.value : id === 'rec' && !!inst.dev?.rec),
      // a face on a little television: it feels what is done to the sound
      scene(cx, w, h, { i, n, pos, ms, d }) {
        const on = active(), k = on.at(-1), x = 32, y = 7; pixelText(cx, k == null ? 'ready' : EFFECTS[k][0], 2, 2, 1, INK); if (d?.rec && ms % 700 < 450) { box(cx, w - 6, 2, 4, 4); }
        box(cx, x, y + 3, 26, 20); box(cx, x + 2, y + 5, 22, 16, '#b9c79f'); box(cx, x + 8, y, 1, 3); box(cx, x + 17, y, 1, 3); box(cx, x + 4, y + 23, 2, 2); box(cx, x + 20, y + 23, 2, 2);
        const ex = x + 7, ey = y + 9, blink = ms % 3100 < 140, big = k != null; for (const q of [0, 9]) box(cx, ex + q, ey + (blink ? 2 : 0), big ? 4 : 3, blink ? 1 : big ? 5 : 4); if (big) for (const q of [0, 9]) box(cx, ex + q + 1 + (Math.floor(pos) & 1), ey + 2, 1, 1, '#b9c79f'); box(cx, x + (big ? 11 : 9), y + 17, big ? 4 : 8, big ? 3 : 1);
        for (let q = 0; q < 16; q++) { const c = cutAt(p, n, q); box(cx, 4 + q * 5, 33, 4, 1, c ? INK : 'rgba(27, 42, 31, .22)'); if (q === i) box(cx, 4 + q * 5, 31, 4, 1); }
      },
      // and so does everything on the screen: strips of it slide about, in time
      over(cx, w, h, { pos, calm }) {
        const on = active(); if (!on.length || calm) return; const c = cx.canvas, s = Math.floor(pos * (on.some(k => k < 4) ? 2 : 1)); for (let q = 0; q < 4; q++) { const r = Math.abs(Math.sin(s * 12.9898 + q * 78.233) * 43758.5453) % 1, y = 8 + Math.floor(r * (h - 14)), tall = 2 + Math.floor((r * 97) % 4), by = Math.round(((r * 31) % 1 - 0.5) * 14); const strip = cx.getImageData(0, y, w, tall); cx.clearRect(0, y, w, tall); cx.putImageData(strip, by, y); }
      },
    };
  },
});
