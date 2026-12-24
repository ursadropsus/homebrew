// GROOVE MAKER: the glass floor lights up under each drum as it sounds (click a tile to hit that drum), the lamps below count the bars of
// the four-bar phrase, and the section keys glow for what plays now and blink for what comes next. BUILD blinks while it waits for
// its bar and stays lit while it rolls.
import { raf as nextFrame, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { around, number, pick } from './names.js';
import { VOICES, STYLES, SECTIONS } from '../house.js';

// each drum's colour on the floor
const GLOW = ['#ff4fb8', '#ffd23f', '#ffb347', '#7cf0ff', '#9be7ff', '#5ad1ff', '#b28cff', '#e8d7ff', '#7dffb0', '#ff7a4d', '#ff9f6b', '#ffe066'];
const SHORT = ['kick', 'clap', 'snare', 'rim', 'hat', 'open', 'tamb', 'crash', 'shaker', 'snap', 'scrape', 'zap'];

export default await makeBody('house', [26, 10], {
  extra: (L, n) => {
    const F = L.floor, tile = (i) => { const c = i % F.cols, r = Math.floor(i / F.cols); return { x: F.x + c * (F.tile + F.gap), y: F.y + r * (F.tile + F.gap) }; };
    return `<canvas class="floor" style="left:${F.x - 8}px;top:${F.y - 8}px;width:${F.cols * (F.tile + F.gap) - F.gap + 16}px;height:${F.rows * (F.tile + F.gap) - F.gap + 16}px"></canvas>
    ${VOICES.map((name, i) => { const t = tile(i); return `<button class="tile" data-v="${i}" title="${name}: click to hit it" aria-label="hit the ${name}" style="left:${t.x}px;top:${t.y}px;width:${F.tile}px;height:${F.tile}px"><i>${SHORT[i]}</i></button>`; }).join('')}
    ${Array.from({ length: F.cols }, (_, c) => `<span class="bar" style="left:${F.x + c * (F.tile + F.gap) + F.tile / 2 - 6}px;top:${L.lamps.y - 6}px"></span>`).join('')}
    ${L.keys.map(k => `<button class="sec" data-sec="${k.id}" title="${k.id === 'build' ? 'a roll that rises to the next four-bar line, then the drop · press again to call it off' : `play the ${k.id} from the next bar`}" style="left:${k.x - k.w / 2}px;top:${k.y - k.h / 2}px;width:${k.w}px;height:${k.h}px">${k.id}</button>`).join('')}
    ${around(L, 'style', Object.keys(STYLES), 32)}${number('GROOVE MAKER', n, 'left:224px;top:56px')}`;
  },
  mount(el, inst, host, L) {
    pick(el, inst, 'style');
    const tiles = [...el.querySelectorAll('.tile')], bars = [...el.querySelectorAll('.bar')], keys = [...el.querySelectorAll('.sec')];
    for (const t of tiles) t.addEventListener('click', () => {
      if (!inst.dev) { host.say?.('press space', 'start the sound first'); return; }
      inst.dev.hit(+t.dataset.v, undefined, 0.95);
    });
    for (const k of keys) k.addEventListener('click', () => {
      const s = k.dataset.sec;
      if (s !== 'build') { inst.p.section.set(SECTIONS.indexOf(s), 'ui'); return; }
      if (!inst.dev || inst.dev.lastS == null) { host.say?.('press space', 'start the sound first'); return; }
      // a build lands on the groove: from a break or an intro it is queued at once (one step to undo)
      if (inst.dev.build() && inst.p.section.option !== 'groove') inst.p.section.set(SECTIONS.indexOf('groove'), 'ui');
    });
    live(el.querySelector('canvas.floor'), tiles, bars, keys, inst, L);
  },
});

function live(canvas, tiles, bars, keys, inst, L) {
  const F = L.floor, cx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const w = F.cols * (F.tile + F.gap) - F.gap + 16, h = F.rows * (F.tile + F.gap) - F.gap + 16;
  const light = new Float32Array(VOICES.length);
  let raf = 0, dpr = 0, seen = 0, last = performance.now(), was = '';
  const frame = () => {
    raf = nextFrame(frame);
    const dev = inst.dev, now = dev?.ac.currentTime ?? 0, ms = performance.now(), dt = Math.min(0.1, (ms - last) / 1000); last = ms;
    for (let i = 0; i < light.length; i++) light[i] *= Math.exp(-dt / 0.14);
    for (const p of dev?.played ?? []) if (p.t <= now && p.t > seen) { seen = p.t; light[p.v] = Math.max(light[p.v], Math.min(1, 0.45 + 0.5 * p.loud)); }
    // the keys and the lamps: what plays, what comes next, where in the phrase it is
    const on = !!dev && inst.on(), bar = on && dev.lastS != null ? Math.floor(dev.lastS / 16) : -1, b = dev?.building;
    const state = `${on}|${dev?.sec}|${inst.p.section.option}|${b ? (bar >= b.from ? 'rolling' : 'waiting') : ''}|${bar % 4}`;
    if (state !== was) {
      was = state;
      for (const k of keys) {
        const s = k.dataset.sec, playing = s === 'build' ? !!b && bar >= b.from : !b || bar < b.from ? dev?.sec === s : false;
        k.classList.toggle('playing', on && playing);
        k.classList.toggle('next', on && (s === 'build' ? !!b && bar < b.from : inst.p.section.option === s && (dev?.sec !== s || (!!b && bar >= b.from))));
        k.classList.toggle('picked', !on && s === inst.p.section.option);
      }
      bars.forEach((x, i) => x.classList.toggle('playing', on && bar >= 0 && ((bar % 4) + 4) % 4 === i));
    }
    // the floor
    const d = devicePixelRatio || 1;
    if (d !== dpr) { dpr = d; canvas.width = w * d; canvas.height = h * d; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, w, h);
    for (let i = 0; i < VOICES.length; i++) {
      const a = calm.matches ? (light[i] > 0.3 ? 0.7 : 0) : light[i];
      tiles[i].classList.toggle('glow', a > 0.25);
      if (a < 0.02) continue;
      const x = 8 + (i % F.cols) * (F.tile + F.gap), y = 8 + Math.floor(i / F.cols) * (F.tile + F.gap), m = F.tile / 2;
      const g = cx.createRadialGradient(x + m, y + m, 2, x + m, y + m, m * 1.25);
      g.addColorStop(0, GLOW[i]); g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      cx.globalAlpha = a; cx.fillStyle = g;
      cx.beginPath(); cx.roundRect(x - 2, y - 2, F.tile + 4, F.tile + 4, 6); cx.fill();
    }
    cx.globalAlpha = 1;
  };
  raf = nextFrame(frame);
  inst.unsubs.push(() => caf(raf));
}
