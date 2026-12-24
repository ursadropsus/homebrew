// TABLA: the bayan and the dayan seen from above on a board of tun wood by Saaz Ghar. Drawn live: the taal's bols on the bone strip
// (sam marked X, khali 0, the other sections by number, as tabla players write them), the one sounding now lit, a fill's or a
// tihai's bols written in where they replace the theka, and a ripple on each head when it is struck.
import { raf as nextFrame, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { around, number, pick } from './names.js';
import { TAALS, BOLS } from '../tabla.js';

const DAYAN = ['na', 'tin', 'tun', 'ta', 'te', 're'], BAYAN = ['ge', 'ke'];

export default await makeBody('tabla', [24, 10], {
  extra: (L, n) => `<canvas class="heads" width="${L.size[0]}" height="${L.size[1]}" style="left:0;top:0;width:${L.size[0]}px;height:${L.size[1]}px"></canvas>
    <div class="bols" style="left:${L.strip.x}px;top:${L.strip.y}px;width:${L.strip.w}px;height:${L.strip.h}px"></div>
    ${around(L, 'taal', Object.keys(TAALS), 30)}${number('TABLA', n, 'left:500px;top:64px')}`,
  mount(el, inst, host, L) {
    pick(el, inst, 'taal');
    live(el.querySelector('canvas.heads'), el.querySelector('.bols'), inst, L);
  },
});

function live(canvas, strip, inst, L) {
  const cx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const at = (x, y, z) => [x - L.view.side * z, y + L.view.top * z];
  const head = d => { const [x, y] = at(d.x, d.y, d.h + 3); return { x, y, r: d.head }; };
  let taal = null, cells = [], lit = -1, raf = 0, dpr = 0, seen = 0;
  const rings = [];
  const build = name => {
    const T = TAALS[name], khali = T.parts.length > 1 ? T.parts[Math.floor(T.parts.length / 2)] : -1;
    let count = 1;
    strip.innerHTML = T.bols.map((b, m) => {
      const mark = m === 0 ? 'X' : m === khali ? '0' : T.parts.includes(m) ? String(++count) : '';
      return `<span class="bol${T.parts.includes(m) && m ? ' part' : ''}"><i>${mark}</i><b>${b}</b></span>`;
    }).join('');
    cells = [...strip.querySelectorAll('.bol')]; taal = name; lit = -1;
  };
  const frame = () => {
    raf = nextFrame(frame);
    const dev = inst.dev, now = dev?.ac.currentTime ?? 0;
    if (inst.p.taal.option !== taal) build(inst.p.taal.option);
    // what has sounded by now: light its matra, write in a bol that isn't the theka's, start ripples
    let last = null;
    for (const h of dev?.played ?? []) {
      if (h.t > now) break;
      last = h;
      if (h.t > seen) {
        seen = h.t;
        const strokes = BOLS[h.bol] ?? [h.bol];
        if (strokes.some(s => DAYAN.includes(s))) rings.push({ d: L.dayan, t: 0, dry: ['te', 're', 'ta'].some(s => strokes.includes(s)) });
        if (strokes.some(s => BAYAN.includes(s))) rings.push({ d: L.bayan, t: 0, dry: strokes.includes('ke') });
      }
    }
    const on = inst.on() && last && now - last.t < 2 ? last.matra : -1;
    if (on !== lit) {
      cells[lit]?.classList.remove('now'); cells[on]?.classList.add('now'); lit = on;
    }
    if (last && cells[last.matra] && last.k % 4 === 0) {
      const b = cells[last.matra].querySelector('b'), own = TAALS[taal].bols[last.matra];
      if (b.textContent !== last.bol) { b.textContent = last.bol; b.classList.toggle('other', last.bol !== own); }
    }
    for (const [m, c] of cells.entries()) if (m !== lit && c.querySelector('b.other')) { const b = c.querySelector('b'); b.textContent = TAALS[taal].bols[m]; b.classList.remove('other'); }
    // ripples
    const d = devicePixelRatio || 1;
    if (d !== dpr) { dpr = d; canvas.width = L.size[0] * d; canvas.height = L.size[1] * d; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, L.size[0], L.size[1]);
    for (const r of rings) r.t += 1 / 60;
    while (rings.length && rings[0].t > (rings[0].dry ? 0.25 : 0.7)) rings.shift();
    if (calm.matches) { rings.length = 0; return; }
    for (const r of rings) {
      const h = head(r.d), life = r.t / (r.dry ? 0.25 : 0.7), [sx, sy, sr] = r.d.syahi;
      cx.strokeStyle = `rgba(255, 214, 140, ${0.5 * (1 - life)})`; cx.lineWidth = 1.5;
      cx.beginPath(); cx.arc(h.x + sx, h.y - sy, sr + (h.r - sr) * life, 0, Math.PI * 2); cx.stroke();
    }
  };
  raf = nextFrame(frame);
  inst.unsubs.push(() => caf(raf));
}
