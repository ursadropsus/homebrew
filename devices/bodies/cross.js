// CROSSFADER: a cast iron slab by Grundwerk. The keys A and B send the fader to that end, as slowly as GLIDE says.
// Each key glows with how much of its sound is heard.
import { makeBody } from './body.js';
import { around, pick, place, raised } from './names.js';
import { frames } from './grundwerk.js';
import { trackLevel } from '../painters.js';
import { SWAPS, BLENDS, shares } from '../crossfader.js';

export default await makeBody('cross', [20, 8], {
  extra: (L, n) => L.keys.map(k => `<button class="endkey" data-to="${k.side}" aria-label="fade to ${k.side}" title="slides the fader to ${k.side}" style="${place(k)};${raised(L, L.keylift)}"></button>`).join('')
    + around(L, 'blend', BLENDS, 27) + around(L, 'swap', ['off', '1/16', '1/8', 'beat', '2', 'bar'], 27)
    + `<span class="number" aria-label="CROSSFADER ${n}" style="left:404px;top:181px">no. ${n}</span>`,
  mount(el, inst, host) {
    const { p } = inst, keys = [...el.querySelectorAll('.endkey')];
    pick(el, inst, 'blend'); pick(el, inst, 'swap');
    // the fader travels by itself, until it's there or someone takes hold of it
    let trip = null;
    const stop = () => { clearInterval(trip); trip = null; };
    const go = to => {
      stop();
      const from = p.fade.base, t0 = performance.now(), ms = p.glide.value * 1000 * Math.abs(to - from) / 2;
      let sent = from;
      trip = setInterval(() => {
        if (p.fade.base !== sent) { stop(); return; }
        const x = ms < 20 ? 1 : Math.min(1, (performance.now() - t0) / ms);
        p.fade.set(from + (to - from) * x, 'ui'); sent = p.fade.base;
        if (x >= 1) stop();
      }, 16);
    };
    for (const b of keys) b.addEventListener('click', () => go(b.dataset.to === 'A' ? -1 : 1));
    el.addEventListener('pointerdown', e => { if (e.target.closest('hb-knob')?.p === p.fade) stop(); }, true);
    const levels = [0, 1].map(i => trackLevel(() => (inst.on() ? inst.dev.taps[i] : null))), shown = [];
    inst.unsubs.push(stop, () => levels.forEach(l => l.stop()));
    frames(inst, () => {
      const n = SWAPS[p.swap.option], other = n && inst.on() && Math.floor(host.heardStep() / n) % 2 === 1;
      const part = shares(p.blend.option, (p.fade.value * (other ? -1 : 1) + 1) / 2);
      keys.forEach((b, i) => {
        const v = (inst.on() ? part[i] * (0.25 + 0.75 * levels[i]()) : 0).toFixed(2);
        if (v !== shown[i]) { shown[i] = v; b.style.setProperty('--lit', v); }
      });
    });
  },
});
