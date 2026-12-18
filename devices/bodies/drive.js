// DRIVE: a cast iron slab by Grundwerk. No screen: a needle shows how hard the sound is pushed, and the
// pointer knob turns to the name of the distortion. 0 on the meter is where it starts to bend the sound.
import { makeBody } from './body.js';
import { DRIVES } from '../effects.js';

const LOW = -24, HIGH = 12, SPREAD = 46;                      // dB at both ends of the scale; degrees to each side
const angle = db => (Math.min(HIGH + 2, Math.max(LOW - 1, db)) - LOW) / (HIGH - LOW) * 2 * SPREAD - SPREAD;

function meter({ x, y, w, h }) {
  const cx = w / 2, cy = h + 26, r = 66, pt = (db, q) => { const a = angle(db) * Math.PI / 180; return [(cx + q * Math.sin(a)).toFixed(1), (cy - q * Math.cos(a)).toFixed(1)]; };
  const arc = (a, b, q) => `M${pt(a, q)}A${q} ${q} 0 0 1 ${pt(b, q)}`;
  const marks = [-24, -18, -12, -6, 0, 6, 12];
  return `<svg class="meter" viewBox="0 0 ${w} ${h}" aria-hidden="true" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">
    <path d="${arc(LOW, 0, r)}" stroke="#2b2924" stroke-width="1.2"/><path d="${arc(0, HIGH, r + 1.5)}" stroke="#b3321f" stroke-width="4"/>
    <path d="${marks.map(d => `M${pt(d, r)}L${pt(d, r + 6)}`).join('')}" stroke="#2b2924" stroke-width="1.3"/>
    ${[-24, -12, 0, 12].map(d => { const [a, b] = pt(d, r + 9); return `<text x="${a}" y="${b}"${d > 0 ? ' class="hot"' : ''}>${d > 0 ? '+' + d : d}</text>`; }).join('')}
    <text x="${cx}" y="${h - 12}">dB</text>
    <g class="needle" style="transform-origin:${cx}px ${cy}px;transform:rotate(${angle(-99)}deg)"><path d="M${cx + 2.5} ${cy + 2}V${cy - r - 1}" stroke="rgba(0,0,0,.22)" stroke-width="1.6"/><path d="M${cx} ${cy}V${cy - r - 4}" stroke="#1a1916" stroke-width="1.5"/></g>
  </svg>`;
}
export default await makeBody('drive', [12, 8], {
  extra: (L, n) => {
    const k = L.knobs.find(k => k.id === 'shape'), far = L.kinds[k.kind].r + 14;
    return meter(L.meter) + Object.keys(DRIVES).map((name, i, all) => {
      const a = (L.sweep[0] + L.sweep[1] * i / (all.length - 1)) * Math.PI / 180, side = Math.sin(a) < 0;
      return `<span class="option" data-i="${i}" style="${side ? `right:${L.size[0] - k.x - far * Math.sin(a)}px` : `left:${k.x + far * Math.sin(a)}px`};top:${k.y - far * Math.cos(a)}px">${name}</span>`;
    }).join('') + `<span class="number" aria-label="DRIVE ${n}" style="left:238px;top:194px">no. ${n}</span>`;
  },
  mount(el, inst) {
    const { p } = inst, needle = el.querySelector('.needle'), options = [...el.querySelectorAll('.option')];
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), buf = new Float32Array(1024);
    const name = () => options.forEach((o, i) => o.classList.toggle('picked', i === p.shape.value));
    inst.unsubs.push(p.shape.on(name)); name();
    // the needle has weight: it needs a moment to rise, and falls more slowly
    let now = angle(-99), last = 0, shown = null, frame = requestAnimationFrame(function move(t) {
      frame = requestAnimationFrame(move);
      const dt = Math.min(0.1, (t - last) / 1000); last = t;
      let peak = 0;
      const an = inst.on() ? inst.dev.push : null;
      if (an) { an.getFloatTimeDomainData(buf); for (const v of buf) peak = Math.max(peak, Math.abs(v)); }
      const goal = angle(20 * Math.log10(peak * 8 + 1e-6));
      now += (goal - now) * (1 - Math.exp(-dt / (calm.matches ? 0.6 : goal > now ? 0.07 : 0.28)));
      const s = now.toFixed(1);
      if (s !== shown) { shown = s; needle.style.transform = `rotate(${s}deg)`; }
    });
    inst.unsubs.push(() => cancelAnimationFrame(frame));
  },
});
