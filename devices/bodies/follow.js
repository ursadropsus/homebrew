// VOLUME FOLLOWER: a chart recorder by Institut K. No screen: a pen writes how loud it is on a running strip of paper.
import { makeBody } from './body.js';
import { number, jewel } from './institut.js';

const SPEED = 34;                                             // paper, px a second
export default await makeBody('follow', [14, 13], {
  extra: (L, n) => `
    <hb-screen class="paper" style="left:${L.paper.x}px;top:${L.paper.y}px;width:${L.paper.w}px;height:${L.paper.h}px"></hb-screen>${number(L, 'VOLUME FOLLOWER', n)}`,
  mount(el, inst, host, L) {
    const { p } = inst, lamp = jewel(el, inst), { w: PW, h: PH } = L.paper, calm = matchMedia('(prefers-reduced-motion: reduce)');
    const ink = [];                                           // what is written: [place on the strip, height 0..1]
    let run = 0, last = 0, pen = 0;
    el.querySelector('.paper').paint = (cx, w, h, u, now) => {
      const k = w / PW, dt = Math.min(0.1, (now - last) / 1000), dev = inst.on() && p.on.value ? inst.dev : null; last = now;
      pen = dev ? dev.value : pen * Math.exp(-dt / 0.2);
      if (dev) { run += SPEED * dt * (calm.matches ? 0.3 : 1); ink.push([run, pen]); while (ink.length && ink[0][0] < run - PW) ink.shift(); }
      const tip = PW - 34, Y = v => PH - 12 - v * (PH - 26);
      cx.setTransform(k, 0, 0, k, 0, 0);
      cx.fillStyle = '#f3ecd9'; cx.fillRect(0, 0, PW, PH);
      // the printed grid runs along with the paper
      cx.lineWidth = 0.6; cx.strokeStyle = '#b9d2c8'; cx.beginPath();
      for (let x = tip - (run % 8); x < PW; x += 8) { cx.moveTo(x, 6); cx.lineTo(x, PH - 6); }
      for (let x = tip - (run % 8) - 8; x > 0; x -= 8) { cx.moveTo(x, 6); cx.lineTo(x, PH - 6); }
      for (let i = 0; i <= 8; i++) { const y = Y(i / 8); cx.moveTo(0, y); cx.lineTo(PW, y); }
      cx.stroke();
      cx.fillStyle = '#5b5f5c'; for (let x = PW + 8 - (run % 16); x > -8; x -= 16) { cx.beginPath(); cx.arc(x, 3, 1.3, 0, 7); cx.arc(x, PH - 3, 1.3, 0, 7); cx.fill(); }
      // the ink
      cx.lineWidth = 1.5; cx.lineJoin = 'round'; cx.strokeStyle = '#c22a38'; cx.beginPath();
      ink.forEach(([at, v], i) => { const x = tip - (run - at); if (i) cx.lineTo(x, Y(v)); else cx.moveTo(x, Y(v)); });
      cx.stroke();
      // the pen on its arm, and its shadow
      const y = Y(pen), px = PW + 6, py = PH / 2;
      for (const [d, col, lw] of [[3, 'rgba(0, 0, 0, .18)', 3], [0, '#2b3233', 2.4]]) { cx.strokeStyle = col; cx.lineWidth = lw; cx.beginPath(); cx.moveTo(px, py + d); cx.lineTo(tip + 3, y + d); cx.stroke(); }
      cx.fillStyle = '#c22a38'; cx.beginPath(); cx.moveTo(tip - 1, y); cx.lineTo(tip + 8, y - 3.4 + (py - y) * 0.15); cx.lineTo(tip + 8, y + 3.4 + (py - y) * 0.15); cx.fill();
      // written in the corner: what it listens to
      cx.font = '8px "institut label"'; cx.textAlign = 'left'; cx.fillStyle = '#6a716d'; cx.fillText(p.from.format().toUpperCase(), 6, 16);
      cx.setTransform(1, 0, 0, 1, 0, 0);
      lamp(pen);
    };
  },
});
