// CHANCE by Rattle & Son: two dice in a felt tray, thrown again for every note that comes by (a little cube of HTML each). Under it the last throws:
// lit = the note was played, dark = it was left out.
import { makeBody } from './body.js';
import { number, place, plays, raised } from './names.js';

const PIPS = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];      // on a grid of nine
const SIDES = { 1: 'rotateY(0deg)', 2: 'rotateY(90deg)', 3: 'rotateX(90deg)', 4: 'rotateX(-90deg)', 5: 'rotateY(-90deg)', 6: 'rotateY(180deg)' };
const SHOW = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };          // turned about x and y so that this side is in front
const cube = k => `<div class="die die${k}"><div class="cube">${Object.entries(SIDES).map(([n, turn]) => `<i style="transform:${turn} translateZ(16px)">${[...Array(9)].map((_, i) => `<b${PIPS[n].includes(i) ? ' class="pip"' : ''}></b>`).join('')}</i>`).join('')}</div></div>`;

export default await makeBody('chance', [12, 10], {
  extra: (L, n) => { const b = L.buttons[0]; return `<div class="dicetray" style="${place(L.tray)}" aria-hidden="true">${cube(0)}${cube(1)}</div><hb-screen px="2" style="${place(L.screen)}"></hb-screen>
    <button class="tinkey" data-newdice title="other dice. With ROUND they stay the same every time round, so a throw you like can stay" style="${place(b)};${raised(L, 6)}">${b.label}</button>
    <div class="plays" style="left:130px;top:241px;width:180px"></div>${number('CHANCE', n, 'left:250px;top:256px')}`; },
  mount(el, inst, host) {
    const $ = s => el.querySelector(s), { p } = inst, calm = matchMedia('(prefers-reduced-motion: reduce)'), dice = [...el.querySelectorAll('.die')], throws = [];
    const told = $('.plays'), follow = () => plays(told, host, inst.id, 'plug it into a synth');
    host.addEventListener('change', follow); inst.unsubs.push(() => host.removeEventListener('change', follow)); follow();
    const turns = dice.map(() => ({ x: 0, y: 0, z: 0 }));
    const show = (i, side, fast) => {
      const t = turns[i], [x, y] = SHOW[side], spin = calm.matches ? 0 : 360, near = (now, want) => now + ((want - now) % 360 + 360) % 360;
      t.x = near(t.x, x) + (Math.random() < 0.5 ? spin : 0); t.y = near(t.y, y) + (Math.random() < 0.5 ? spin : 0); t.z = calm.matches ? 0 : Math.random() * 50 - 25;
      const c = dice[i].firstChild; c.style.transitionDuration = calm.matches ? '0s' : `${fast}ms`;
      c.style.transform = `rotateX(-16deg) rotateY(12deg) rotateZ(${t.z.toFixed(0)}deg) rotateX(${t.x}deg) rotateY(${t.y}deg)`;
      if (!calm.matches) dice[i].style.transform = `translate(${(Math.random() * 14 - 7).toFixed(1)}px, ${(Math.random() * 10 - 5).toFixed(1)}px)`;
    };
    show(0, 5, 0); show(1, 3, 0);
    $('[data-newdice]').addEventListener('click', () => { p.seed.set(1 + Math.floor(Math.random() * 9999), 'ui'); show(0, 1 + Math.floor(Math.random() * 6), 300); show(1, 1 + Math.floor(Math.random() * 6), 300); });
    let seen = 0, last = 0;
    $('hb-screen').paint = (cx, w, h, u, now) => {
      const d = inst.on() ? inst.dev : null;
      if (d) {
        let hit = null;
        while (d.casts.length && d.casts[0].at <= d.ac.currentTime) { hit = d.casts.shift(); throws.push(hit.plays); if (throws.length > 15) throws.shift(); }
        if (hit) { const fast = Math.max(60, Math.min(260, (now - last) * 0.8)); last = now; seen++; show(0, hit.a, fast); show(1, hit.b, fast); for (const q of dice) q.classList.toggle('misses', !hit.plays); }
      }
      cx.fillStyle = '#0d0b09'; cx.fillRect(0, 0, w, h);
      for (let i = 0; i < 15; i++) { const v = throws[throws.length - 15 + i]; cx.fillStyle = v == null ? '#1d1813' : v ? (i === 14 ? '#fff2cc' : '#ffb84a') : '#4a2a1e'; cx.fillRect(i * 5, v ? 1 : 3, 4, v ? h - 2 : 2); }
    };
  },
});
