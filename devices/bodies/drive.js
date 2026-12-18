// DRIVE: a cast iron slab by Grundwerk. No screen: a needle shows how hard the sound is pushed, and the
// pointer knob turns to the name of the distortion. 0 on the meter is where it starts to bend the sound.
import { makeBody } from './body.js';
import { meter, swing } from './grundwerk.js';
import { DRIVES } from '../effects.js';

const LOW = -24, HIGH = 12, SPREAD = 46;                      // dB at both ends of the scale; degrees to each side
const angle = db => (Math.min(HIGH + 2, Math.max(LOW - 1, db)) - LOW) / (HIGH - LOW) * 2 * SPREAD - SPREAD;

const SCALE = { angle, arc: [LOW, 0], hot: [0, HIGH], marks: [-24, -18, -12, -6, 0, 6, 12], names: [[-24, '-24'], [-12, '-12'], [0, '0'], [12, '+12']], unit: 'dB', rest: -99 };

export default await makeBody('drive', [12, 8], {
  extra: (L, n) => {
    const k = L.knobs.find(k => k.id === 'shape'), far = L.kinds[k.kind].r + 14;
    return meter(L.meter, SCALE) + Object.keys(DRIVES).map((name, i, all) => {
      const a = (L.sweep[0] + L.sweep[1] * i / (all.length - 1)) * Math.PI / 180, side = Math.sin(a) < 0;
      return `<span class="option" data-i="${i}" style="${side ? `right:${L.size[0] - k.x - far * Math.sin(a)}px` : `left:${k.x + far * Math.sin(a)}px`};top:${k.y - far * Math.cos(a)}px">${name}</span>`;
    }).join('') + `<span class="number" aria-label="DRIVE ${n}" style="left:238px;top:194px">no. ${n}</span>`;
  },
  mount(el, inst) {
    const { p } = inst, options = [...el.querySelectorAll('.option')];
    const buf = new Float32Array(1024);
    const name = () => options.forEach((o, i) => o.classList.toggle('picked', i === p.shape.value));
    inst.unsubs.push(p.shape.on(name)); name();
    swing(el, inst, SCALE, () => {
      let peak = 0;
      const an = inst.on() ? inst.dev.push : null;
      if (an) { an.getFloatTimeDomainData(buf); for (const v of buf) peak = Math.max(peak, Math.abs(v)); }
      return 20 * Math.log10(peak * 8 + 1e-6);
    });
  },
});
