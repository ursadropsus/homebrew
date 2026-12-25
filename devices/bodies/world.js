// TRACK WORLD's panel, a stand-in until its modelled body: a small window with a tower for every sound that would stand there, and the key that opens it (world.view.js, through main.js: `hb-world`)
import { TYPES } from '../../instruments/studio/studio.js';
const sounds = host => [...host.inst.values()].filter(i => ['voice', 'instrument'].includes(TYPES[i.type].family) && i.p.on?.value !== 0 && !host.silent(i.id));
export default {
  size: [8, 7],
  html: () => `<hb-screen class="horizon" px="2" style="display:block;width:100%;height:92px"></hb-screen><button class="key enterworld" style="width:100%;margin-top:10px;padding:10px 0;display:flex;justify-content:center;font-size:13px" title="your track as a place: walk about in it, find every sound and wake it. esc brings you back">walk in</button>`,
  mount(el, inst, host) {
    el.querySelector('.enterworld').addEventListener('click', e => el.dispatchEvent(new CustomEvent('hb-world', { bubbles: true, detail: { key: e.currentTarget } })));
    el.querySelector('.horizon').paint = (cx, w, h) => {
      cx.fillStyle = '#070b18'; cx.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { cx.fillStyle = i % 3 ? '#46559a' : '#a9b9f5'; cx.fillRect((i * 47) % w, (i * 29) % Math.round(h * 0.6), 1, 1); }
      const list = sounds(host), n = Math.max(1, list.length), base = h - 6; cx.fillStyle = '#2c3a72'; cx.fillRect(0, base, w, 6);
      list.forEach((s, i) => { const x = Math.round((i + 0.5) * w / n), lvl = inst.on() ? Math.min(1, host.level(s.id) * 2) : 0, tall = 12 + (i * 7) % 11; cx.fillStyle = '#5468b0'; cx.fillRect(x - 2, base - tall, 4, tall); cx.fillStyle = lvl > 0.03 ? '#ffd98a' : '#93a6ee'; cx.fillRect(x - 3, base - tall - 2, 6, 2); if (lvl > 0.03) { cx.globalAlpha = 0.25 + lvl * 0.5; cx.fillRect(x - 1, base - tall - 4 - Math.round(lvl * 10), 2, 2 + Math.round(lvl * 10)); cx.globalAlpha = 1; } });
    };
  },
};
