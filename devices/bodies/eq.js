// EQ: a cast iron slab by Grundwerk. Where the three sliders stand is the shape of the sound. The bulb over each
// glows with how much sound there is in its part, so turning MID PITCH shows where something sits.
import { makeBody } from './body.js';
import { frames } from './grundwerk.js';

// each band: from and to in Hz. LIFT: higher sounds carry less energy; this many dB makes the bulbs compare
const LIFT = { low: 0, mid: 8, high: 8 };
const BANDS = { low: () => [30, 250], mid: p => [p.midhz.value / 1.6, p.midhz.value * 1.6], high: () => [4000, 14000] };
export default await makeBody('eq', [10, 8], {
  extra: (L, n) => L.knobs.filter(k => BANDS[k.id]).map(k => `<i class="bulb" data-band="${k.id}" style="left:${k.x - 20}px;top:${L.bulbs - 20}px"></i>`).join('')
    + `<span class="number" aria-label="EQ ${n}" style="left:176px;top:194px">no. ${n}</span>`,
  mount(el, inst) {
    const bulbs = [...el.querySelectorAll('.bulb')].map(b => ({ b, band: BANDS[b.dataset.band], lift: LIFT[b.dataset.band], now: 0, shown: null }));
    let spec;
    frames(inst, dt => {
      const an = inst.on() ? inst.dev.analyser : null;
      if (an) an.getFloatFrequencyData(spec ??= new Float32Array(an.frequencyBinCount));
      for (const k of bulbs) {
        let sum = 1e-12;
        if (an) { const hz = an.context.sampleRate / an.fftSize, [a, z] = k.band(inst.p); for (let i = Math.max(1, Math.round(a / hz)); i <= Math.min(spec.length - 1, Math.round(z / hz)); i++) sum += 10 ** (spec[i] / 10); }
        const goal = Math.min(1, Math.max(0, (10 * Math.log10(sum) + k.lift + 75) / 50));
        k.now += (goal - k.now) * (1 - Math.exp(-dt / 0.09));            // a filament warms up and cools down
        const s = k.now.toFixed(2);
        if (s !== k.shown) { k.shown = s; k.b.style.opacity = s; }
      }
    });
  },
});
