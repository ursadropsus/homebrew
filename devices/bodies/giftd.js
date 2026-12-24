// SNOW GLOBE by Casa Lumen. Take the globe and shake it: how hard it is shaken is how much flies up. The flakes are drawn live between two pictures, what stands in the globe and its glass,
// as many as the worklet says are in the air (devices/giftd.js); where one lands with a ring of ice, it glints. The lights in the cabin follow how loud it is in there.
import { makeBody } from './body.js';
import { number } from './names.js';

const at = ([x0, y0, x1, y1]) => `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`, file = f => new URL(`giftd/${f}`, import.meta.url).href;
const MOST = 340, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export default await makeBody('giftd', [13, 14], {
  extra: (L, n) => { const [x0, y0] = L.globe.rect, X = L.globe.x - L.view.side * L.globe.z, Y = 147, R = L.globe.r; return `<div class="globe" style="${at(L.globe.rect)};transform-origin:${X - x0}px ${258 - y0}px">
      <img src="${file('inside.webp')}" alt="" draggable="false"><hb-screen class="snowing"></hb-screen><img class="pane" src="${file('glass.webp')}" alt="" draggable="false">
      <button class="shakeit" aria-label="shake the globe" title="take it and shake it: the harder, the more flies up · a click knocks on the glass" style="left:${X - R - x0}px;top:${Y - R - y0}px;width:${R * 2}px;height:${R * 2}px"></button></div>
    ${number('SNOW GLOBE', n, 'left:160px;top:357px')}`; },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), globe = $('.globe'), hand = $('.shakeit'), still = matchMedia('(prefers-reduced-motion: reduce)'), G = L.globe, [x0, y0] = G.rect, SIDE = L.view.side, TOP = L.view.top;
    const MID = G.h - 4 + Math.sqrt(G.r ** 2 - G.ring ** 2), LOW = MID + G.ground, R = G.r - 7, FLOOR = Math.sqrt(R * R - G.ground ** 2);
    // a place in the globe (right, up, towards you, from the middle of its foot) → in the picture
    const X = (x, z) => G.x - x0 + x - SIDE * (z + G.z), Y = (h, z) => L.base.y - y0 - h + TOP * (z + G.z);
    const flakes = Array.from({ length: MOST }, () => ({ up: false, x: 0, h: 0, z: 0, vx: 0, vh: 0, vz: 0, s: .85 + Math.random() ** 2 * 1.7, w: Math.random() * 7 })), glints = [];
    let e = 0, inAir = 0, then = 0, px = 0, py = 0, vx = 0, vy = 0, tx = 0, ty = 0, held = false, shown = '', glow = 0, spin = 0, wiggle = 0, kick = [0, 0], by = null, moving = false;

    // ---------- in the hand ----------
    const shake = (v, itself) => { e = Math.min(1, e + v * .75); if (!itself && host.running) inst.dev?.shake(v); };
    let last = null, way = [0, 0], told = 0;
    hand.addEventListener('pointerdown', ev => { if (ev.button) return; ev.preventDefault(); hand.setPointerCapture(ev.pointerId); held = true; last = { x: ev.clientX, y: ev.clientY, t: ev.timeStamp, x0: ev.clientX, y0: ev.clientY, far: 0 }; way = [0, 0]; globe.classList.add('held'); });
    hand.addEventListener('pointermove', ev => {
      if (!held) return; const dt = Math.max(4, ev.timeStamp - last.t) / 1000, v = [(ev.clientX - last.x) / dt, (ev.clientY - last.y) / dt], turn = Math.hypot(v[0] - way[0], v[1] - way[1]); way = way.map((w, i) => w + (v[i] - w) * .5); last.x = ev.clientX; last.y = ev.clientY; last.t = ev.timeStamp;
      const dx = ev.clientX - last.x0, dy = ev.clientY - last.y0; last.far = Math.max(last.far, Math.hypot(dx, dy)); const soft = (d, most) => most * Math.tanh(d / most / 1.5); tx = soft(dx, 46); ty = soft(dy, 26); kick = [clamp(v[0] / 900, -1, 1), clamp(-v[1] / 900, -1, 1)];
      if (turn > 700 && ev.timeStamp - told > 90) { told = ev.timeStamp; shake(clamp(turn / 5200, .08, .7)); }
    });
    const letGo = ev => { if (!held) return; held = false; tx = ty = 0; globe.classList.remove('held'); if (ev.type === 'pointerup' && last.far < 5) { shake(.35); wiggle = .5; } if (!host.running && last.far >= 5) host.say('press space', 'and it sounds as well'); };
    for (const k of ['pointerup', 'pointercancel']) hand.addEventListener(k, letGo);
    hand.addEventListener('click', ev => { if (ev.detail === 0) { shake(.9); wiggle = 1; } });      // with the keyboard

    // ---------- what is seen ----------
    const lift = (f, hard) => { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * FLOOR * .96; f.up = true; f.x = Math.cos(a) * r; f.z = Math.sin(a) * r; f.h = LOW + 4; f.vh = hard * (110 + Math.random() * 430); f.vx = (Math.random() - .5) * 200 * hard; f.vz = (Math.random() - .5) * 200 * hard; };
    const drop = f => { const a = Math.random() * 6.283, h = MID + R * (.35 + .55 * Math.random()), r = Math.sqrt(Math.random() * Math.max(0, R * R - (h - MID) ** 2)); Object.assign(f, { up: true, x: Math.cos(a) * r, z: Math.sin(a) * r, h, vx: 0, vh: -10, vz: 0 }); };
    $('.snowing').paint = (cx, w, h, u, now) => {
      const dt = Math.min(.05, Math.max(0, (now - then) / 1000)); then = now; const d = inst.on() && host.running ? inst.dev : null, s = d?.seen, p = inst.p, calm = still.matches;
      if (d && s && !held) e += (s.e - e) * Math.min(1, dt * 12); else e *= Math.exp(-dt / (.38 * p.settle.value)); if (e < .012) e = 0;
      if (d?.shaken && d.shaken !== by && d.ac.currentTime - (d.ac.outputLatency || 0) >= d.shaken.t) { by = d.shaken; wiggle = by.by; e = Math.max(e, .6 * by.by); }
      // the globe on its spring
      if (!calm) { wiggle *= Math.exp(-dt * 5); if (wiggle < .02) wiggle = 0; const wx = wiggle * 26 * Math.sin(now / 1000 * 42), wy = wiggle * 9 * Math.sin(now / 1000 * 57), k = held ? 1400 : 420, c = held ? 60 : 13; for (let i = 0; i < 3; i++) { const q = dt / 3; vx += ((tx + wx - px) * k - vx * c) * q; vy += ((ty + wy - py) * k - vy * c) * q; px += vx * q; py += vy * q; } }
      moving = Math.abs(px) + Math.abs(py) + Math.abs(vx) + Math.abs(vy) > .3; const pose = moving ? `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) rotate(${(px * .16).toFixed(2)}deg)` : ''; if (pose !== shown) globe.style.transform = shown = pose;
      const snows = p.on.value && s ? p.always.value * 46 * (s.inn > .0004 ? 1 : .35) : 0, want = Math.round(Math.min(MOST, snows + (MOST - 40) * Math.min(1, e * 1.25) ** .8));
      if (inAir < want) { let n = Math.min(want - inAir, e > .2 ? 26 : 1 + (Math.random() < .1)); for (const f of flakes) { if (!n) break; if (!f.up) { if (e > .2) lift(f, e); else drop(f); n--; } } }
      spin += (2.2 * e * Math.sin(now / 1900) + 3.4 * e * e - spin) * Math.min(1, dt * 3); inAir = 0;
      const z = w / globe.offsetWidth || 1; cx.setTransform(z, 0, 0, z, 0, 0); const gone = Math.exp(-dt * 1.9);
      const pull = 30 + 24 * (1 - e);
      for (const f of flakes) if (f.up) {
        inAir++; f.w += dt * 2; const wild = 420 * e * e;
        f.vx += (-f.z * spin * 3.2 + (Math.random() - .5) * wild * 3 + kick[0] * 500 * (held ? 1 : 0)) * dt; f.vz += (f.x * spin * 3.2 + (Math.random() - .5) * wild * 3) * dt; f.vh += ((Math.random() - .5 + .12 * e) * wild * 3 + kick[1] * 420 * (held ? 1 : 0) - pull * 1.9 * (1 - .75 * e)) * dt;
        f.vx *= gone; f.vz *= gone; f.vh *= gone; f.x += (f.vx + Math.sin(f.w) * 7) * dt; f.z += (f.vz + Math.cos(f.w * .8) * 5) * dt; f.h += f.vh * dt;
        const q = Math.hypot(f.x, f.h - MID, f.z); if (q > R) { const k = R / q, nx = f.x / q, nh = (f.h - MID) / q, nz = f.z / q, out = f.vx * nx + f.vh * nh + f.vz * nz; f.x *= k; f.z *= k; f.h = MID + (f.h - MID) * k; if (out > 0) { f.vx -= 1.3 * out * nx; f.vh -= 1.3 * out * nh; f.vz -= 1.3 * out * nz; } }
        const floor = LOW + 9 * Math.cos(Math.min(1, Math.hypot(f.x, f.z) / FLOOR) * 1.57); if (f.h < floor) { if (e > .35 && Math.random() < .7) { f.h = floor + 1; f.vh = Math.abs(f.vh) * .5 + e * 160 * Math.random(); } else { f.up = false; continue; } }
        const near = .62 + .38 * (f.z / R), r = f.s * near; cx.fillStyle = `rgba(${240 + 15 * near | 0},248,255,${(.5 + .45 * near).toFixed(2)})`; if (r < .9) cx.fillRect(X(f.x, f.z) - r, Y(f.h, f.z) - r, r * 2, r * 2); else { cx.beginPath(); cx.arc(X(f.x, f.z), Y(f.h, f.z), r, 0, 6.284); cx.fill(); }
      }
      kick = [kick[0] * .8, kick[1] * .8];
      // ice: a glint where it landed, when it is heard
      if (d) { const t = d.ac.currentTime - (d.ac.outputLatency || 0); while (d.lands[0]?.[0] <= t) { const [at_, pan, g] = d.lands.shift(); if (t - at_ < .3) { const x = pan * FLOOR * .9, q = (Math.random() - .35) * Math.sqrt(Math.max(0, FLOOR * FLOOR * .8 - x * x)); glints.push({ x: X(x, q), y: Y(LOW + 8 * Math.cos(Math.hypot(x, q) / FLOOR * 1.57), q) - 1, g, t: now }); } } }
      cx.globalCompositeOperation = 'lighter';
      while (glints[0] && now - glints[0].t > 900) glints.shift();
      for (const q of glints) { const k = (now - q.t) / 900, a = Math.exp(-k * 4.5) * (k < .05 ? k * 20 : 1), l = 5 + 15 * q.g * a; const g = cx.createRadialGradient(q.x, q.y, 0, q.x, q.y, l); g.addColorStop(0, `rgba(190,232,255,${.75 * a})`); g.addColorStop(1, 'rgba(120,190,255,0)'); cx.fillStyle = g; cx.fillRect(q.x - l, q.y - l, l * 2, l * 2); cx.strokeStyle = `rgba(235,250,255,${a})`; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(q.x - l, q.y); cx.lineTo(q.x + l, q.y); cx.moveTo(q.x, q.y - l); cx.lineTo(q.x, q.y + l); cx.stroke(); }
      // the windows and the tree burn with what is heard
      const loud = d ? Math.min(1, (s?.lv ?? 0) * 1.6) : 0; glow += ((d ? .22 : 0) + .6 * loud - glow) * Math.min(1, dt * (loud > glow ? 9 : 2)); if (glow > .02) for (const [x, y, r, c, m] of [[174, 171, 20, '255,170,70', 1], [203, 170, 20, '255,170,70', 1], [203, 159, 24, '255,190,90', .7], [264, 147, 46, '255,150,70', .55]]) { const g = cx.createRadialGradient(x - 0, y, 0, x, y, r * (1 + glow * .5)); g.addColorStop(0, `rgba(${c},${(glow * .55 * m).toFixed(3)})`); g.addColorStop(1, `rgba(${c},0)`); cx.fillStyle = g; cx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); }
      cx.globalCompositeOperation = 'source-over'; cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
