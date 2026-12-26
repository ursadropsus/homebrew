// TRACK WORLD by Kleinkram: a window onto the canyon in miniature, lit by what the rack plays right now, and the key that opens the real one (world.view.js, through main.js: `hb-world`)
import { makeBody } from './body.js';
import { frames } from './grundwerk.js';
import { number, place, raised } from './names.js';

const BANDS = 28, LOW = 45, HIGH = 9000;      // across the window as in the canyon: bass on the left, treble on the right
const art = f => new URL(`./world/${f}.webp`, import.meta.url).href;
let fetched = false;
function fetchAhead() {
  if (fetched) return; fetched = true;
  for (const f of ['./world.view.js', '../../kit/three/three.module.js', '../../kit/three/three.core.js', '../world/song.js', '../world.js', '../../lab/room/offline.js']) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: new URL(f, import.meta.url).href }));
}
export default await makeBody('world', [8, 7], {
  extra: (L, n) => `<img class="canyon" src="${art('canyon')}" alt="" draggable="false" style="${place(L.window)}"><canvas class="canyonlight" width="${L.window.w * 2}" height="${L.window.h * 2}" style="${place(L.window)}"></canvas>
    <button class="smallkey enterworld" title="your track as a place to walk about in, built out of its sound. esc brings you back" style="${place(L.keys[0])};${raised(L, L.keylift)}">walk in</button>` + number('TRACK WORLD', n, 'left:102px;top:53px'),
  mount(el, inst, host, L) {
    el.querySelector('.enterworld').addEventListener('click', e => el.dispatchEvent(new CustomEvent('hb-world', { bubbles: true, detail: { key: e.currentTarget } })));
    // What the key needs is fetched while nobody waits for it. The page that renders the track starts up only when the rack is stopped or the mouse is at the key: starting is work, and music that plays comes first
    const near = () => el.dispatchEvent(new CustomEvent('hb-world-near', { bubbles: true })), key = el.querySelector('.enterworld'); key.addEventListener('pointerenter', near); key.addEventListener('focus', near);
    const soon = setTimeout(() => { fetchAhead(); if (!inst.on()) near(); }, 5000); inst.unsubs.push(() => clearTimeout(soon));
    const c = el.querySelector('.canyonlight'), cx = c.getContext('2d'), lit = new Image(), now = new Float32Array(BANDS); lit.src = art('canyon-lit');
    let bins = null, last = '', wait = 0;
    frames(inst, dt => {
      if ((wait += dt) < 0.03) return; const past = wait; wait = 0;
      const an = inst.on() && host.analyser; let far = 0;
      if (an) { if (bins?.length !== an.frequencyBinCount) bins = new Uint8Array(an.frequencyBinCount); an.getByteFrequencyData(bins); far = an.context.sampleRate / 2 / bins.length; }
      for (let i = 0; i < BANDS; i++) {
        let v = 0;
        if (an) { const a = Math.floor(LOW * (HIGH / LOW) ** (i / BANDS) / far), b = Math.max(a + 1, Math.ceil(LOW * (HIGH / LOW) ** ((i + 1) / BANDS) / far)); for (let k = a; k < b; k++) v = Math.max(v, bins[k] ?? 0); v = Math.min(1, Math.max(0, (v / 255 - 0.36 + 0.16 * i / BANDS) * 2)); }
        now[i] += (v - now[i]) * (1 - Math.exp(-past / (v > now[i] ? 0.05 : 0.4)));      // comes quickly, goes softly: light that glows, never flashes
      }
      const key = lit.complete && lit.naturalWidth ? Array.from(now, v => Math.round(v * 40)).join() : ''; if (key === last) return; last = key;
      const { width: w, height: h } = c; cx.globalCompositeOperation = 'copy'; const g = cx.createLinearGradient(0, 0, w, 0); now.forEach((v, i) => g.addColorStop((i + 0.5) / BANDS, `rgba(0,0,0,${v.toFixed(3)})`)); cx.fillStyle = g; cx.fillRect(0, 0, w, h);
      if (key) { cx.globalCompositeOperation = 'source-in'; cx.drawImage(lit, 0, 0, w, h); }
    });
  },
});
