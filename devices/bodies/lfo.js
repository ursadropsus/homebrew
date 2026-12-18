// LFO: a signal generator by Institut K. A round oscilloscope tube shows two cycles of the shape, and the spot
// where it is now; SYNC swaps the big speed dial for the CYCLE knob.
import { makeBody } from './body.js';
import { around, number, pick, jewel } from './institut.js';
import { SHAPES } from '../lfo.js';

const icon = d => `<svg viewBox="0 0 16 10" width="16" height="10" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONS = { sine: 'M1 5C3 -1 6 -1 8 5S13 11 15 5', triangle: 'M1 5L4.5 1L11.5 9L15 5', 'ramp up': 'M1 9L13 1V9H15', 'ramp down': 'M1 9H3V1L15 9', square: 'M1 9V1H8V9H15V5', 'random steps': 'M1 6H4V2H7V8H10V4H13V7H15', 'random drift': 'M1 6C3 0 5 2 6.5 5S9 10 11 6S13 2 15 4' };

export default await makeBody('lfo', [13, 13], {
  extra: (L, n) => {
    const { x, y, r } = L.tube, k = L.knobs.find(k => k.id === 'rate');
    // the dial's scale: where 50 s, 10 s, 1 s and 8 Hz are on its turn
    const scale = [[0.02, '50 s'], [0.1, '10 s'], [1, '1 s'], [8, '8 Hz']].map(([hz, t]) => { const a = (Math.log(hz / 0.02) / Math.log(400) * 270 - 135) * Math.PI / 180; return `<span class="scale" style="left:${(k.x + 47 * Math.sin(a)).toFixed(1)}px;top:${(k.y - 47 * Math.cos(a)).toFixed(1)}px">${t}</span>`; }).join('');
    return `<hb-screen class="tube" style="left:${x - r}px;top:${y - r}px;width:${r * 2}px;height:${r * 2}px"></hb-screen>${scale}${around(L, 'shape', Object.keys(SHAPES).map(s => icon(ICONS[s])), 26)}${number(L, 'LFO', n)}`;
  },
  mount(el, inst) {
    const { p } = inst, lamp = jewel(el, inst), names = Object.keys(SHAPES), calm = matchMedia('(prefers-reduced-motion: reduce)');
    pick(el, inst, 'shape');
    const dim = () => { for (const [id, off] of [['rate', p.sync.value], ['cycle', !p.sync.value]]) el.querySelector(`hb-knob[param="${p[id].id}"]`).classList.toggle('inactive', !!off); };
    inst.unsubs.push(p.sync.on(dim)); dim();
    el.querySelector('.tube').paint = (cx, w, h, u) => {
      const dev = inst.on() ? inst.dev : null, on = dev && p.on.value, f = SHAPES[p.shape.option], turns = dev?.turns ?? 0, n = Math.floor(turns), base = n - (n % 2), seed = inst.n;
      const X = t => w * (0.09 + 0.82 * t), Y = v => h / 2 - v * h * 0.27;
      // the printed grid in the glass
      cx.lineWidth = u * 0.6; cx.strokeStyle = '#1d4a35'; cx.beginPath();
      for (let i = 1; i < 8; i++) { cx.moveTo(w * i / 8, 0); cx.lineTo(w * i / 8, h); cx.moveTo(0, h * i / 8); cx.lineTo(w, h * i / 8); }
      cx.stroke(); cx.strokeStyle = '#2f7552'; cx.beginPath(); cx.moveTo(0, h / 2); cx.lineTo(w, h / 2); cx.moveTo(w / 2, 0); cx.lineTo(w / 2, h); cx.stroke();
      // two cycles of the shape: a soft wide line under a thin bright one
      cx.beginPath();
      for (let i = 0; i <= 120; i++) { const t = i / 60, k = Math.min(1, Math.floor(t)), y = Y(f(Math.min(0.9999, t - k), base + k, seed)); if (i) cx.lineTo(X(i / 120), y); else cx.moveTo(X(0), y); }
      cx.lineJoin = 'round'; cx.strokeStyle = on ? '#5dffa0' : '#2d6b4a';
      if (on) { cx.globalAlpha = 0.22; cx.lineWidth = u * 6; cx.stroke(); cx.globalAlpha = 1; }
      cx.lineWidth = u * 1.7; cx.stroke();
      if (on) {
        const x = X((turns - base) / 2), y = Y(dev.value), g = cx.createRadialGradient(x, y, 0, x, y, u * 11);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, '#d8ffe6'); g.addColorStop(1, 'rgba(93, 255, 160, 0)'); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, u * 11, 0, 7); cx.fill();
      }
      cx.font = `${Math.round(u * 8)}px "institut label"`; cx.textAlign = 'center'; cx.fillStyle = on ? '#9dffc6' : '#3f8560';
      cx.fillText(names[p.shape.value].toUpperCase(), w / 2, h * 0.91);
      lamp(on ? (dev.value + 1) / 2 : 0);
    };
  },
});
