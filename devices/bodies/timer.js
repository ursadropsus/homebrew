// TIMER by Harz & Draht: the tube of light round the knob is the time that's left. It fills as the timer starts and runs out towards the middle.
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { frames } from './grundwerk.js';
import { pixelText } from '../../kit/pixel.js';
import { LONGS, neat, clockOf } from '../timer.js';

const KEYS = { unit: ['counts', ['seconds', 'bars']], lands: ['ends on', ['now', 'beat', 'bar']], begin: ['begins', ['by wire', 'start']] };
const heard = d => d.ac.currentTime - (d.ac.outputLatency || 0);      // what comes out of the speaker now
const LIT = '#8dffc8', DIM = '#3d7a62';
const lit = new Image(); lit.src = new URL('./timer/lit.webp', import.meta.url).href;
export default await makeBody('timer', [7, 11], {
  extra: (L, n, q) => {
    const S = L.spiral, r = S.to + 6;
    return `<button class="ring" aria-label="start the timer" title="click the light: it starts now, from the beginning" style="${place({ x: S.x - r, y: S.y - r, w: r * 2, h: r * 2 })}"></button>
    <hb-screen class="left" px="2" style="${place(L.screen)}"></hb-screen>
    ${L.keys.map(k => `<i class="what" style="left:${k.x + k.w / 2}px;top:${k.y - 11}px">${KEYS[k.id][0]}</i><button class="reskey" data-steps="${q(k.id)}" style="${place(k)};${raised(L, L.keylift)}"></button>`).join('')}` + number('TIMER', n, 'right:16px;top:22px');
  },
  mount(el, inst, host, L, pick) {
    const $ = s => el.querySelector(s), { p } = inst, S = L.spiral;
    // the two knobs are one: bars or seconds
    const shown = () => pick(p.unit.value); inst.unsubs.push(p.unit.on(shown)); shown();
    for (const b of el.querySelectorAll('.reskey')) {
      const q = p[b.dataset.steps.split('.')[1]], [what, names] = KEYS[q.id.split('.')[1]];
      const write = () => { b.textContent = names[q.value]; b.setAttribute('aria-label', `${what} ${names[q.value]}`); };
      b.addEventListener('click', e => q.set((q.value + (e.shiftKey ? q.options.length - 1 : 1)) % q.options.length, 'ui'));
      inst.unsubs.push(q.on(write)); write();
    }
    $('.ring').addEventListener('click', () => { if (!host.running || !inst.dev) return host.say('the rack is stopped', p.begin.value ? 'press START: this TIMER begins with it' : 'press START first', 2200); inst.dev.start(); host.say('TIMER started', 'from the beginning', 1200); });
    // the light: a picture with the whole tube on, of which a soft brush along the tube lets through what is left
    const [x0, y0, x1, y1] = L.extras[0].rect, glow = document.createElement('canvas'), k = 2, g = glow.getContext('2d'), shell = $('.shell'), front = $('.front');
    glow.className = 'tubelight'; glow.width = (x1 - x0) * k; glow.height = (y1 - y0) * k; glow.style.cssText = `left:${front.offsetLeft || parseFloat(front.style.left)}px;top:${parseFloat(front.style.top)}px;width:${x1 - x0}px;height:${y1 - y0}px;margin:${y0}px 0 0 ${x0}px`; shell.after(glow);
    const dx = -S.z * -L.view.side, dy = S.z * L.view.top, at = t => { const a = Math.PI / 2 - Math.PI * 2 * S.turns * t, r = S.from + (S.to - S.from) * t; return [S.x - x0 - dx + r * Math.cos(a), S.y - y0 + dy - r * Math.sin(a)]; };
    let was = -1;
    const draw = f => {
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, glow.width, glow.height); if (f <= 0 || !lit.naturalWidth) return;
      g.save(); g.scale(k, k); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); const n = Math.max(2, Math.ceil(f * 220)); for (let i = 0; i <= n; i++) { const [x, y] = at(f * i / n); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      for (const [w, a] of [[30, .10], [20, .18], [12, .35], [5.6, 1]]) { g.lineWidth = w; g.strokeStyle = `rgba(0,0,0,${a})`; g.stroke(); }
      g.restore(); g.globalCompositeOperation = 'source-in'; g.drawImage(lit, 0, 0, glow.width, glow.height);
    };
    frames(inst, () => { const d = host.running && inst.dev, f = d ? d.seen(heard(d)).f : 0; if (Math.abs(f - was) > .0008 || (!f && was)) { was = f; draw(f); } });
    $('.left').paint = (cx, w, h) => {
      const d = host.running && inst.dev, now = d ? d.seen(heard(d)) : null, bars = p.unit.value, run = now?.run;
      cx.clearRect(0, 0, w, h);
      const long = bars ? LONGS[p.barLong.value][1] : clockOf(neat(p.secLong.value));
      if (!run) { pixelText(cx, long, 3, 3, 1, LIT); return; }
      const r = now.rest, beats = Math.ceil(r * host.tempo.value / 60 - .02), t = bars ? (beats > 4 ? `${Math.ceil(beats / 4)} bars` : `${beats} beat${beats === 1 ? '' : 's'}`) : clockOf(Math.ceil(r - .02));
      pixelText(cx, t, 3, 3, 1, LIT); pixelText(cx, 'left', w - 3, 3, 1, DIM, 'right');
    };
  },
});
