// SUGAR JAR by Casa Lumen: a glass under the ANT FARM's hole. Between the body's picture and the glass (sugar/glass.webp) one canvas draws what is in it: sugar in layers, like sand in a bottle, and the grains that fall.
// The cubes lie in the tray; dragged onto a SLIME they are eaten (`eat` in ../slime.js). The noises are switch sounds (clicks.js), so CLICKS turns them off and no recording has them.
import { makeBody } from './body.js';
import { place, raised } from './names.js';
import { frames } from './grundwerk.js';
import { SUGARS, FULL, CUBES, mixName, sugarAt } from '../sugars.js';
import { under } from '../sugar.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)'), noise = (type, x) => document.dispatchEvent(new CustomEvent('hb-small', { detail: { type, x } }));
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// a sugar's surface close up: one small tile each, painted once
const tiles = [];
function tile(i) {
  if (tiles[i]) return tiles[i]; const c = document.createElement('canvas'), g = c.getContext('2d'), q = SUGARS[i]; c.width = c.height = 64; g.fillStyle = q.color; g.fillRect(0, 0, 64, 64);
  for (let n = 0; n < 900; n++) { const v = hash(n, i + 5); g.globalAlpha = 0.25 + v * 0.5; g.fillStyle = v < 0.55 ? q.dark : v < 0.9 ? q.color : q.fleck; const s = v > 0.97 ? 2.4 : 1.3; g.fillRect(hash(n, i) * 64, hash(n, i + 1) * 64, s, s); }
  return (tiles[i] = c);
}
// a cube, seen like everything on the rack: its front, its top and its right side, in the layers it was pressed from
export function drawCube(c, mix, size) {
  const k = Math.min(3, Math.max(2, devicePixelRatio || 1)), g = c.getContext('2d'), s = size * 0.76, d = size * 0.2, all = mix.reduce((a, [, n]) => a + n, 0); c.width = c.height = Math.round(size * k); g.scale(k, k);
  const wide = s * (0.72 + 0.28 * Math.min(1, all)), x = (size - wide - d) / 2, y = size - wide - 1; let at = y + wide;
  for (const [i, n] of mix) {
    const h = wide * n / all, p = g.createPattern(tile(i), 'repeat'), top = at - h;
    g.fillStyle = p; g.fillRect(x, top, wide, h + 0.4); g.beginPath(); g.moveTo(x + wide, top); g.lineTo(x + wide + d, top - d * 0.65); g.lineTo(x + wide + d, at - d * 0.65 + 0.4); g.lineTo(x + wide, at + 0.4); g.fill(); g.fillStyle = 'rgba(0, 0, 0, .34)'; g.fill(); at = top;
  }
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + d, y - d * 0.65); g.lineTo(x + wide + d, y - d * 0.65); g.lineTo(x + wide, y); g.closePath(); g.fillStyle = g.createPattern(tile(mix.at(-1)[0]), 'repeat'); g.fill(); g.fillStyle = 'rgba(255, 255, 255, .28)'; g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, .5)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y + wide); g.lineTo(x, y); g.lineTo(x + wide, y); g.stroke();
}
const SIZE = 25;
export default await makeBody('sugar', [7, 12], {
  extra: L => {
    const [x, y, x1, y1] = L.extras[0].rect, at = `left:${x}px;top:${y}px;width:${x1 - x}px;height:${y1 - y}px`, b = L.buttons[0];
    return `<canvas class="sugarwork" style="${at}" aria-hidden="true"></canvas><img class="glassover" src="${new URL('sugar/glass.webp', import.meta.url).href}" alt="" draggable="false" style="${at}">
    <div class="sugartray" style="${place(L.tray)}">${Array.from({ length: CUBES }, (_, i) => `<button class="sugarcube" data-n="${i}" hidden><canvas></canvas></button>`).join('')}<span></span></div>
    <button class="antkey sugarpress" title="presses what is in the glass into a cube, from a quarter full on. A full glass presses itself" style="${place(b)};${raised(L, b.lift)}"><span>${b.label}</span></button>`;
  },
  mount(el, inst, host, L) {
    const { p } = inst, canvas = el.querySelector('.sugarwork'), c = canvas.getContext('2d'), I = L.inside, [X, Y, X1, Y1] = I.rect, W = X1 - X, H = Y1 - Y, box = host.pantry, still = document.createElement('canvas');
    const layers = () => box?.layers ?? [], high = n => I.high * Math.min(1, n / FULL), sum = l => l.reduce((a, [, n]) => a + n, 0);
    el.querySelectorAll('.option').forEach(o => o.remove());

    // ---------- the tray ----------
    const cubes = [...el.querySelectorAll('.sugarcube')], words = el.querySelector('.sugartray span'), press = el.querySelector('.sugarpress');
    function tray(what) {
      const list = box?.cubes ?? [];
      cubes.forEach((b, i) => {
        b.hidden = !list[i]; if (!list[i]) return; drawCube(b.firstChild, list[i], SIZE); const name = `a cube of ${mixName(list[i])}`;
        b.title = `${name}\ndrag it onto a SLIME`; b.setAttribute('aria-label', name + ': feed it to a SLIME'); b.classList.toggle('new', what === 'press' && i === list.length - 1);
      });
      press.classList.toggle('ready', !!box?.ready); say();
    }
    const farm = () => [...host.inst.values()].find(f => f.type === 'ants' && under(f, inst));
    function say() {
      const f = farm(), full = box?.full && !box.room, n = box?.cubes.length;
      words.textContent = n && !full ? '' : full ? 'full: feed a slime' : !f ? 'hang me under ants' : f.p.mode.value !== 1 ? 'set ants to carry' : SUGARS[sugarAt(host.place?.())].name; words.classList.toggle('over', !!n);
    }
    press.addEventListener('click', () => { if (!box) return; if (!box.press()) host.say(box.room ? 'not enough sugar yet' : 'the tray is full', box.room ? 'from a quarter full on it can be pressed' : 'feed a cube to a SLIME first', 2400); });

    // ---------- feeding ----------
    const slimes = () => [...host.inst.values()].filter(i => i.type === 'slime'), face = i => document.querySelector(`.dev[data-id="${i.id}"] .critter`), offer = (x, y) => { for (const i of slimes()) { const r = x == null ? null : face(i)?.getBoundingClientRect(); i.offer = r?.width ? Math.max(0, Math.min(1, 1.35 - Math.hypot(x - r.x - r.width / 2, y - r.y - r.height * 0.55) / (r.width * 0.95))) : 0; } };
    function feed(n, to) {
      if (!to) { host.say('nobody to feed', 'add a SLIME: it loves sugar', 2600); return false; }
      if (!host.running || !to.dev) { host.say('SLIME is asleep', 'start the rack first', 2400); return false; }
      if (!to.p.on.value) { host.say('SLIME is switched off', 'switch it on first', 2400); return false; }
      const mix = box.take(n); if (!mix) return false; to.dev.eat(mix); noise('gulp', innerWidth / 2);
      const does = mix.map(([i]) => SUGARS[i].does).filter(Boolean); host.say(`SLIME ate ${mixName(mix)}`, `${does.length ? does.join(' · ') + ' · ' : ''}twice the points · ${to.p.keep.value ? 'KEEP holds the sound' : 'for 32 bars'}`, 4200); return true;
    }
    cubes.forEach((b, n) => {
      b.addEventListener('click', e => { if (!e.detail) feed(n, slimes()[0]); });      // from the keyboard: the first SLIME gets it
      b.addEventListener('pointerdown', e => {
        if (e.button) return; e.preventDefault(); b.focus({ preventScroll: true }); const mix = box.cubes[n], r = b.getBoundingClientRect(), big = r.width * 1.25, hand = document.createElement('div'); let moved = false, last = e;
        hand.className = 'sugarhand'; hand.innerHTML = '<canvas></canvas>'; hand.style.width = hand.style.height = big + 'px'; drawCube(hand.firstChild, mix, big); b.setPointerCapture(e.pointerId);
        const at = ev => { hand.style.transform = `translate(${ev.clientX - big / 2}px, ${ev.clientY - big / 2}px)`; };
        const move = ev => { last = ev; if (!moved) { if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 5) return; moved = true; document.body.append(hand); b.classList.add('held'); if (slimes().length) host.say('drop it on a SLIME', mixName(mix), 1800); } at(ev); offer(ev.clientX, ev.clientY); };
        const up = ev => {
          for (const k of ['pointermove', 'pointerup', 'pointercancel']) b.removeEventListener(k, k === 'pointermove' ? move : up); offer(null);
          if (!moved) { if (ev.type === 'pointerup') host.say(`a cube of ${mixName(mix)}`, slimes().length ? 'drag it onto a SLIME' : 'a SLIME would love it', 2600); return; }
          const over = ev.type === 'pointerup' && document.elementsFromPoint(ev.clientX, ev.clientY).map(o => o.closest?.('.dev[data-type="slime"]')).find(Boolean), to = over && host.inst.get(over.dataset.id), now = box.cubes.indexOf(mix);
          b.classList.remove('held'); if (over && now >= 0 && feed(now, to)) { hand.remove(); return; }
          const home = b.getBoundingClientRect(); if (calm.matches) { hand.remove(); return; }
          b.classList.add('held'); hand.animate([{ transform: hand.style.transform }, { transform: `translate(${home.x}px, ${home.y}px) scale(.8)` }], { duration: 260, easing: 'ease-in-out' }).onfinish = () => { hand.remove(); b.classList.remove('held'); };
        };
        for (const k of ['pointermove', 'pointerup', 'pointercancel']) b.addEventListener(k, k === 'pointermove' ? move : up);
      });
    });

    // ---------- the glass ----------
    // a place on a level disc in the glass, as the bodies' shifted view shows it: a = round it (0 right, 90 degrees towards you), r = how far out, h = how high
    const spot = (a, r, h) => [I.x + r * Math.cos(a) - L.view.side * r * Math.sin(a), I.floor + L.view.top * r * Math.sin(a) - h], LEFT = Math.PI + 0.25, RIGHT = 0.25;
    const wave = (a, i, h) => (h > 1 ? (Math.sin(a * 3 + i * 2.1) * 1.5 + Math.sin(a * 7 + i * 5.3) * 0.7) * Math.min(1, h / 8) : 0);
    let list = [], shown = -1, dirty = true, squash = null, seen = true, heard = 0, wait = 0; const grains = [], dust = [];
    function fill(k) {      // all layers, on a canvas of their own: only when something changed
      still.width = Math.round(W * k); still.height = Math.round(H * k); const g = still.getContext('2d'); g.setTransform(k, 0, 0, k, -X * k, -Y * k); let n = 0, h0 = 0; const ring = (h, i) => { const q = []; for (let s = 0; s <= 40; s++) { const a = LEFT + (RIGHT - LEFT) * s / 40; q.push(spot(a, I.r, h + wave(a, i, h))); } return q; };
      for (const [i, much] of list) {
        const h1 = high(n + much), low = ring(h0, n ? list.findIndex(q => q[0] === i) + 7 * n : 0), up = ring(h1, 1 + n + much); n += much;
        g.fillStyle = g.createPattern(tile(i), 'repeat'); g.beginPath(); low.forEach((q, s) => g[s ? 'lineTo' : 'moveTo'](q[0], q[1] + (h0 ? 3 : 0))); up.reverse().forEach(q => g.lineTo(...q)); g.closePath(); g.fill(); h0 = h1;
      }
      if (n) {      // round: dark at the edges, light from the left
        const s = g.createLinearGradient(I.x - I.r, 0, I.x + I.r, 0); for (const [a, col] of [[0, 'rgba(20, 8, 4, .55)'], [.16, 'rgba(20, 8, 4, .08)'], [.3, 'rgba(255, 246, 226, .16)'], [.55, 'rgba(20, 8, 4, .04)'], [.85, 'rgba(20, 8, 4, .36)'], [1, 'rgba(20, 8, 4, .66)']]) s.addColorStop(a, col);
        g.globalCompositeOperation = 'source-atop'; g.fillStyle = s; g.fillRect(X, Y, W, H); g.globalCompositeOperation = 'source-over';
        // the top, with a small heap in the middle
        const i = list.at(-1)[0], disc = (r, up) => { g.beginPath(); for (let s = 0; s <= 48; s++) { const q = spot(s / 48 * Math.PI * 2, r, h0 + up); g[s ? 'lineTo' : 'moveTo'](...q); } g.closePath(); };
        g.fillStyle = g.createPattern(tile(i), 'repeat'); disc(I.r, 0); g.fill(); g.fillStyle = 'rgba(255, 250, 238, .2)'; g.fill(); const heap = Math.min(7, n * 0.5), [mx, my] = spot(0, 0, h0);
        for (let s = 5; s >= 0; s--) { disc(I.r * (0.12 + s * 0.12), heap * (1 - s / 6)); g.fillStyle = g.createPattern(tile(i), 'repeat'); g.fill(); g.fillStyle = `rgba(255, 252, 244, ${0.05 + (5 - s) * 0.035})`; g.fill(); }
        const l = g.createLinearGradient(mx - I.r, my, mx + I.r, my); l.addColorStop(0, 'rgba(255, 250, 235, .14)'); l.addColorStop(1, 'rgba(20, 8, 4, .3)'); g.fillStyle = l; disc(I.r, 0); g.fill();
      }
    }
    const read = what => { if (what === 'press') { squash = { list, t: 0 }; noise('crunch', innerWidth / 2); } list = layers().map(q => [...q]); shown = sum(list); dirty = true; tray(what); };
    if (box) inst.unsubs.push(box.on(read)); read();
    const links = () => say(); host.addEventListener('change', links); const timer = setInterval(say, 1500); inst.unsubs.push(() => { host.removeEventListener('change', links); clearInterval(timer); });
    const eye = new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; dirty = true; }); eye.observe(canvas); inst.unsubs.push(() => eye.disconnect());
    let lit = 0; inst.level = () => lit;
    frames(inst, dt => {
      const now = host.running && inst.dev ? host.ac.currentTime : 0; lit = Math.max(0, lit - dt * 3);
      if (now) { for (const q of inst.dev.log) if (q.land > heard && q.land <= now) { lit = 0.7; noise('grain', canvas.getBoundingClientRect().x + W / 2); if (seen) for (let n = 0; n < 7; n++) dust.push({ i: q.kind, x: (hash(q.land, n) - 0.5) * 16, vx: (hash(q.land, n + 9) - 0.5) * 60, y: 0, vy: 30 + hash(q.land, n + 20) * 40, t: 0 }); } heard = now; }
      if (!seen) return; const falling = now ? inst.dev.log.filter(q => q.land + 0.12 > now) : []; if (!dirty && !falling.length && !dust.length && !squash) return;
      const k = Math.min(3, Math.max(1.5, devicePixelRatio || 1)); if (canvas.width !== Math.round(W * k)) { canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); dirty = true; }
      if (squash) {
        const q = squash, mine = list; q.t += dt; const f = Math.min(1, q.t / 0.5); if (!q.made) { list = q.list; fill(k); q.made = true; list = mine; }
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); const s = Math.max(0.02, 1 - f * f), foot = (I.floor - Y + 8) * k; c.globalAlpha = 1 - f ** 4; c.drawImage(still, 0, foot * (1 - s), canvas.width, canvas.height * s); c.globalAlpha = 1; if (f >= 1) { squash = null; dirty = true; } return;
      }
      if (dirty) { fill(k); dirty = false; }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.drawImage(still, 0, 0); c.setTransform(k, 0, 0, k, -X * k, -Y * k);
      const top = I.floor - high(shown), from = I.mouth;
      // the grains of a load fall one after another: in sight from the lid down, the last 60 % of the way
      for (const q of falling) for (let n = 0; n < 16; n++) {
        const long = q.land - q.t, off = n * 0.007, u = (now - off - q.t) / long; if (u < 0.4 || u > 1) continue; const f = (u - 0.4) / 0.6, y = from + (top - from) * f * f, x = I.x + (hash(n, q.land) - 0.5) * (6 + f * 9); c.fillStyle = hash(n, 3) > 0.75 ? SUGARS[q.kind].fleck : hash(n, 4) > 0.4 ? SUGARS[q.kind].color : SUGARS[q.kind].dark; const s = 1.5 + hash(n, 5) * 1.4; c.fillRect(x, y, s, s * (1 + f * (calm.matches ? 0 : 1.6))); }
      for (const d of dust) { d.t += dt; c.fillStyle = SUGARS[d.i].fleck; c.globalAlpha = Math.max(0, 1 - d.t / 0.35); c.fillRect(I.x + d.x + d.vx * d.t, top - d.vy * d.t + 160 * d.t * d.t, 1.6, 1.6); } c.globalAlpha = 1;
      for (let i = dust.length - 1; i >= 0; i--) if (dust[i].t > 0.35) dust.splice(i, 1); if (!dust.length && !falling.length) dirty = true;
    });
  },
});
