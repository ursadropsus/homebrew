// SCALER by Kleinkram: twelve bars, one per half-tone from the rack's KEY upwards; those in the scale stand up. A note that comes by lights its bar;
// one that had to move shows red where it came from and light where it went.
import { makeBody } from './body.js';
import { number, place } from './names.js';
import { lampKeys } from './kleinkram.js';
import { pixelText } from '../../kit/pixel.js';
import { fmt } from '../../kit/params.js';
import { SCALES } from '../melody.js';

const ALSO = { major: 'major = ionian', minor: 'minor = aeolian' }, FADE = 0.45, mod = (a, n) => ((a % n) + n) % n;
export default await makeBody('scaler', [8, 9], {
  extra: (L, n, q) => `<hb-screen class="steps12" px="2" style="${place(L.screen)}"></hb-screen>`
    + lampKeys(L, q, () => 'scaler on', 'a click lets every note through as it comes, another puts them in the scale again') + number('SCALER', n, 'left:158px;top:54px'),
  mount(el, inst, host) {
    const $ = s => el.querySelector(s), { p } = inst, key = $('.glowkey'), lit = [];
    let glow = '';
    $('.steps12').paint = (cx, w, h) => {
      const d = inst.on() ? inst.dev : null, now = d ? d.ac.currentTime : 0, on = !!p.on.value, scale = on ? SCALES[p.scale.option] : null, name = p.scale.option;
      while (d?.log.length && d.log[0].at <= now) lit.push(d.log.shift()); while (lit.length && (!d || now - lit[0].at > FADE)) lit.shift();
      const came = Array(12).fill(0), went = Array(12).fill(0);
      for (const q of lit) { const v = 1 - (now - q.at) / FADE, a = mod(Math.round(q.from), 12), b = q.to == null ? null : mod(Math.round(q.to), 12); if (b !== null) went[b] = Math.max(went[b], v); if (a !== b) came[a] = Math.max(came[a], v); }
      cx.clearRect(0, 0, w, h);
      pixelText(cx, on ? ALSO[name] ?? name : 'off', 1, 1, 1, on ? '#ffcf3a' : '#6b5a2a'); pixelText(cx, fmt.note(host.home()).split(' ')[0].replace(/-?\d+$/, ''), w - 1, 1, 1, '#8fd0ff', 'right');
      for (let i = 0; i < 12; i++) {
        const x = 1 + i * 7, has = !scale || scale.includes(i), tall = has ? h - 9 : 3;
        cx.fillStyle = has ? (i ? '#a8781c' : '#3f86b8') : '#3a2f16'; cx.fillRect(x, h - 1 - tall, 6, tall);
        if (went[i]) { cx.globalAlpha = went[i]; cx.fillStyle = '#fff3c4'; cx.fillRect(x, h - 1 - tall, 6, tall); }
        if (came[i]) { cx.globalAlpha = came[i]; cx.fillStyle = '#ff5a3a'; cx.fillRect(x, h - 1 - Math.max(tall, 6), 6, Math.max(tall, 6)); }
        cx.globalAlpha = 1;
      }
      const g = (on ? 0.55 + 0.45 * Math.max(0, ...went) : 0).toFixed(1); if (g !== glow) { glow = g; key.style.setProperty('--loud', g); }      // the lamp: on, and brighter with every note
    };
  },
});
