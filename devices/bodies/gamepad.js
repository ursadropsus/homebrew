// GAMEPAD by Kleinkram: the controller itself, of our own design, with two sockets at each part of it that a hand can move: its notes (brass, left) and its dial (steel, right). It shows what the hands do:
// sticks lean, keys and triggers light up, fingers leave a trace on the touchpad, sockets ring while they play. Two bodies (SHAPES): with a touchpad and
// without (how all of it leans, dips and says who it plays: gamepad.juice.js); the one that fits comes by itself when a controller is there. AMOUNT is one knob for all sockets: it is for the one touched last.
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { raf, caf } from '../../kit/frames.js';
import { pad, connect, listen } from '../../kit/pads.js';
import { HANDS } from '../gamepad.js';
import { createJuice, hueOf } from './gamepad.juice.js';

const LIT = '#ffd98a', NOTE = '#ffd23f', TOUCH = '#6fe3ff', FACE = { cross: [0, 47], square: [-47, 0], triangle: [0, -47], circle: [47, 0] }, CROSS = { down: [0, 47], left: [-47, 0], up: [0, -47], right: [47, 0] };
const picture = f => { const i = new Image(); i.src = new URL(`gamepad/${f}.webp`, import.meta.url).href; return i; }, STICKS = { left: picture('stick'), right: picture('stick-r') };

export default await makeBody('gamepad', [24, 17], {
  extra: (L, n, q) => { const k = id => { const e = L.keys.find(k => k.id === id); return `${place(e)};${raised(L, L.keylift)}`; }; return `<canvas class="padlive" width="${L.size[0] * 2}" height="${L.size[1] * 2}"></canvas><button class="padhint" title="turns on the touchpad, tilt, shake, trigger resistance and rumble of a PS5 controller"></button>
    <button class="padkey padshape" data-toggle="${q('shape')}" title="which controller this is · it changes by itself when one is there" style="${k('shape')}"></button>
    <button class="padkey padconnect" title="for a PS5 controller: adds its touchpad, tilt, shake, trigger resistance and rumble (Chrome or Edge ask which one) · any other is there as soon as you press a button on it" style="${k('connect')}">connect</button>
    <button class="padkey" data-toggle="${q('tune')}" title="on: every note is one of the chord the rack is on, and held notes move along with it · off: any note of the scale" style="${k('tune')}">chord</button>
    <button class="padkey" data-toggle="${q('on')}" aria-label="gamepad on" title="switches the whole controller on and off" style="${k('on')}">on</button>
    ${number('GAMEPAD', n, 'left:189px;top:390px')}<p class="padlegend"><b></b>notes<b></b>dials</p>`; },
  mount(el, inst, host, L, pick) {
    const { p } = inst, $ = s => el.querySelector(s), live = $('.padlive'), cx = live.getContext('2d'), hint = $('.padhint'), shell = $('.shell'), front = $('.front'), now = () => pad(p.which.value - 1);
    const jacks = L.jacks.filter(j => j.slot != null), outs = [...el.querySelectorAll('.out')], amount = i => el.querySelector(`hb-knob[param="${p[`amt${i + 1}`].id}"] .lbl`);
    outs.forEach((o, i) => { const h = HANDS[jacks[i].slot], b = o.querySelector('.jack'); o.dataset.hand = h.id; o.querySelector('i').textContent = h.sign; const note = !!jacks[i].note; o.dataset.kind = note ? 'note' : 'dial'; if (note) o.querySelector('i').textContent = ''; b.setAttribute('aria-label', `${h.name}, ${note ? 'notes' : 'dial'}`); b.title = note ? `${h.name}, NOTES · drag it to an instrument: this plays it · again to another: it plays both` : `${h.name}, DIAL · drag it to a knob: this turns it · again to another: it turns both · to one it turns already: unplugged · AMOUNT says how far`; });
    const about = slot => { pick(slot); amount(slot).textContent = 'amount'; outs.forEach((o, i) => o.classList.toggle('about', !jacks[i].note && jacks[i].slot === slot)); };
    outs.forEach((o, i) => { if (!jacks[i].note) for (const e of ['hb-grab', 'focusin']) o.querySelector('.jack').addEventListener(e, () => about(jacks[i].slot)); }); about(0);

    // ---------- which of the two it is ----------
    const swap = () => {
      const v = p.shape.value; shell.src = shell.src.replace(/body-\d/, 'body-' + v); front.dataset.relief = front.dataset.relief.replace(/relief[-\d]*\.webp/, v ? 'relief-1.webp' : 'relief.webp');
      outs.forEach((o, i) => { o.hidden = (jacks[i].only ?? v) !== v; }); el.dataset.pad = v ? 'plain' : 'touch'; $('.padshape').textContent = v ? 'xbox' : 'ps5'; drawn = '';
    };
    let drawn = '', name = null;
    const met = () => { const q = now(), is = q ? q.name + !!q.full : ''; if (is + p.shape.base === name) return; name = is + p.shape.base; const v = { DualSense: 0, Xbox: 1 }[q?.name]; if (v != null && p.shape.base !== v) p.shape.set(v, 'quiet');
      hint.textContent = !q ? (p.shape.base ? 'press a button on a controller' : 'press any button · ps5: click here') : q.name === 'DualSense' && !q.full ? 'click here to turn on the touchpad' : ''; hint.disabled = !hint.textContent || (!q && !!p.shape.base); hint.classList.toggle('ask', !!q && !hint.disabled); hint.classList.toggle('can', !q && !hint.disabled); $('.padconnect').classList.toggle('ask', q?.name === 'DualSense' && !q.full); $('.padconnect').classList.toggle('there', !!q?.full); drawn = ''; };
    inst.unsubs.push(p.shape.on(() => { swap(); met(); }), p.which.on(met), listen(met)); swap(); met();
    const bring = async () => { const t0 = performance.now();
      try { const got = await connect(); if (got === null) host.say('not in this browser', 'chrome and edge can', 3000); else if (got) host.say('connected', 'touchpad, tilt and shake play too', 2500); else if (performance.now() - t0 < 400) host.say('no list came up', 'the touchpad needs chrome or edge', 4000); else host.say('none chosen', now() ? 'sticks and buttons still work' : 'or press a button on any controller', 2500); }
      catch { host.say('could not open it', 'is another program using it?', 3500); }
      met();
    };
    for (const b of [$('.padconnect'), hint]) b.addEventListener('click', bring);
    // a cable from something that isn't coming in yet: say so, or it would just stay silent
    outs.forEach((o, i) => { if (HANDS[jacks[i].slot].touch) o.querySelector('.jack').addEventListener('hb-grab', () => { const q = now(); if (q && !q.full) setTimeout(() => host.say('touchpad is off', 'click it to turn it on', 4000), 2100); }); });

    // ---------- what the hands do ----------
    const at = {}; for (const j of jacks) if (j.note) (at[HANDS[j.slot].id] ??= {})[j.only ?? 'all'] = j; const spot = id => at[id][p.shape.value] ?? at[id].all;
    const glow = (x, y, r, c, a) => { const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.globalAlpha = a; cx.globalCompositeOperation = 'lighter'; cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; };
    const ring = (x, y, r, c, a = 1, w = 2) => { cx.globalAlpha = a; cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.stroke(); cx.globalAlpha = 1; };
    let trail = [], frame = 0, before = performance.now(); const juice = createJuice({ el, inst, host, size: L.size, HANDS, spot });
    // a key that is held: its own piece of the picture, pressed in
    const sunk = (x, y, r) => { if (!shell.naturalWidth) return; const k = shell.naturalWidth / (L.size[0] + L.margin.left + L.margin.right); cx.save(); cx.beginPath(); cx.arc(x, y, r + 1, 0, 7); cx.clip(); cx.fillStyle = '#1b1712'; cx.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2); cx.drawImage(shell, (x - r + L.margin.left) * k, (y - r + L.margin.top) * k, r * 2 * k, r * 2 * k, x - r * .9 + .8, y - r * .9 + 2.4, r * 1.8, r * 1.8); cx.restore(); };
    const paint = () => {
      frame = raf(paint); if (el.classList.contains('away')) return; const at_ = performance.now(), dt = Math.min(.1, (at_ - before) / 1000); before = at_;
      const q = now(), s = p.on.value ? q?.state : null, d = inst.dev, B = L.bases[p.shape.value], P = L.pad, sound = d?.sounding, hands = host.handsOf(inst.id), playing = new Set([...sound?.values() ?? []].map(n => n.slot));
      const fingers = s && !p.shape.value ? s.touch.filter(t => t.on) : []; fingers.forEach((t, i) => trail.push([t.x, t.y, 1, i])); trail = trail.map(([x, y, a, i]) => [x, y, a - dt * 1.7, i]).filter(t => t[2] > 0).slice(-120);
      const r2 = v => Math.round(v * 60), kept = d?.kept ?? {}, l = kept.l ?? [s?.lx ?? 0, s?.ly ?? 0], r = kept.r ?? [s?.rx ?? 0, s?.ry ?? 0];
      const is = [l, r].flat().map(r2).join() + '|' + (s ? [r2(s.l2), r2(s.r2), Object.keys(s.b).filter(k => s.b[k]), d && s.accel && q.full ? d.lean.map(r2) : '', d ? [r2(d.shaken), r2(d.wound.l.v), r2(d.wound.r.v)] : ''].join() : '-') + '|' + trail.length + '|' + [...sound ?? []].map(([k, n]) => k + n.d) + '|' + hands + '|' + p.span.value + '|' + !!kept.l + !!kept.r + STICKS.left.complete + STICKS.right.complete;
      // what is held, where, and how much: the body dips there
      const held = []; if (s) {
        for (const [k, [x, y]] of Object.entries(FACE)) if (s.b[k]) held.push({ id: k, x: B.face[0] + x, y: B.face[1] + y, much: 1 }); for (const [k, [x, y]] of Object.entries(CROSS)) if (s.b[k]) held.push({ id: k, x: B.dpad[0] + x, y: B.dpad[1] + y, much: 1 });
        for (const [k, x] of [['l1', 144], ['r1', 550]]) if (s.b[k]) held.push({ id: k, x, y: 56, much: 1 }); for (const [k, x] of [['l2', 144], ['r2', 550]]) if (s[k] > .03) held.push({ id: k, x, y: 24, much: 1.5 * s[k] });
        for (const [k, v] of [['left', l], ['right', r]]) { const [x, y] = B[k], m = Math.hypot(...v); if (m > .08) held.push({ x: L.size[0] / 2 + v[0] / m * L.size[0] / 2, y: L.size[1] / 2 - v[1] / m * L.size[1] / 2, much: m * .6 }); if (s.b[k === 'left' ? 'l3' : 'r3']) held.push({ id: k === 'left' ? 'l3' : 'r3', x, y, much: 1 }); }
        L.small[p.shape.value].forEach(([x, y], i) => { const k = i ? 'options' : 'create'; if (s.b[k]) held.push({ id: k, x, y, much: .7 }); });
        fingers.forEach((t, i) => held.push({ id: 'tx' + i, x: P.x + t.x * P.w, y: P.y + (1 - t.y) * P.h, much: s.b.pad ? 1.3 : .5 }));
      }
      const tip = q?.full && s && d ? d.lean.map(v => Math.max(-1, Math.min(1, v / .75))) : [0, 0]; juice.lean(tip, s && d ? d.shaken : 0, held, at_); juice.press(held, at_); juice.turned(at_);
      if (is === drawn && !trail.length && !juice.busy) return; drawn = juice.busy ? '' : is;
      cx.setTransform(2, 0, 0, 2, 0, 0); cx.clearRect(0, 0, ...L.size);
      // the touchpad: the notes as columns or rows while it plays somebody, and where the fingers were
      if (!p.shape.value) {
        cx.save(); cx.beginPath(); cx.roundRect(P.x, P.y, P.w, P.h, 18); cx.clip(); const up = L.view.top * 2.6;
        for (const [id, wide] of [['tx', true], ['ty', false]]) { const slot = HANDS.findIndex(h => h.id === id); if (!hands.some(h => h[0] === slot)) continue; const on = new Set([...sound?.values() ?? []].filter(n => n.slot === slot).map(n => n.d)); for (let i = 0, N = p.span.value; i < N; i++) { cx.fillStyle = on.has(i) ? 'rgba(255,178,46,.55)' : i % 2 ? 'rgba(35,38,43,.07)' : 'rgba(35,38,43,0)'; if (wide) cx.fillRect(P.x + P.w * i / N, P.y, P.w / N, P.h); else cx.fillRect(P.x, P.y + P.h * (N - 1 - i) / N, P.w, P.h / N); } }
        // a comet behind each finger: broad and blue, then a bright line in it
        for (const [c, w, much] of [['#0fa3d6', 22, .55], ['#6fe3ff', 11, .8], ['#ffffff', 4, .95]]) for (const n of [0, 1]) { const line = trail.filter(t => t[3] === n); cx.lineCap = 'round'; cx.strokeStyle = c; for (let i = 1; i < line.length; i++) { const [x, y, a] = line[i], [X, Y, A] = line[i - 1]; if (a - A > .16) continue; cx.globalAlpha = much * a * a; cx.lineWidth = 1 + w * a; cx.beginPath(); cx.moveTo(P.x + X * P.w, P.y + (1 - Y) * P.h + up); cx.lineTo(P.x + x * P.w, P.y + (1 - y) * P.h + up); cx.stroke(); } } cx.globalAlpha = 1;
        for (const t of fingers) { const x = P.x + t.x * P.w, y = P.y + (1 - t.y) * P.h + up; cx.fillStyle = TOUCH; cx.beginPath(); cx.arc(x, y, 9, 0, 7); cx.fill(); ring(x, y, 13, '#1c7ea0', .8); }
        cx.restore();
      }
      if (s) {
        for (const [k, [x, y]] of Object.entries(FACE)) if (s.b[k]) { sunk(B.face[0] + x - 2.6, B.face[1] + y + 1.7, 27); ring(B.face[0] + x - 2.6, B.face[1] + y + 1.7, 28, hueOf(k), .95, 4); glow(B.face[0] + x - 2.6, B.face[1] + y + 1.7, 44, hueOf(k), .55); }
        for (const [k, [x, y]] of Object.entries(CROSS)) if (s.b[k]) { sunk(B.dpad[0] + x - 2.3, B.dpad[1] + y + 1.5, 24); glow(B.dpad[0] + x - 2.3, B.dpad[1] + y + 1.5, 42, LIT, .95); }
        for (const [k, x] of [['l2', 144], ['r2', 550]]) if (s[k] > .01) { cx.fillStyle = hueOf(k); cx.globalAlpha = .35 + .45 * s[k]; cx.beginPath(); cx.roundRect(x - 70, 40 - 32 * s[k], 140, 32 * s[k], 8); cx.fill(); cx.globalAlpha = 1; glow(x, 24, 80, hueOf(k), .8 * s[k]); }
        for (const [k, x] of [['l1', 144], ['r1', 550]]) if (s.b[k]) glow(x, 56, 58, LIT, .7);
        L.small[p.shape.value].forEach(([x, y], i) => { if (s.b[i ? 'options' : 'create']) glow(x, y, 18, LIT, .9); });
      }
      for (const [side, v, ids, held] of [['left', l, ['lx', 'ly'], kept.l], ['right', r, ['rx', 'ry'], kept.r]]) {
        const [X, Y] = B[side], e = L.extras[side === 'left' ? 0 : 1].rect, w = e[2] - e[0], h = e[3] - e[1], home = L.bases[0][side], x = v[0] * 11, y = -v[1] * 11;
        glow(X, Y, 1, '#000', 0); cx.fillStyle = 'rgba(0,0,0,.28)'; cx.beginPath(); cx.arc(X + x * .6 + 3, Y + y * .6 + 6, 27, 0, 7); cx.fill();
        const far = Math.hypot(...v); if (far > .08) { const w = Math.atan2(-v[1], v[0]); cx.fillStyle = hueOf('lx'); cx.globalAlpha = .75 * far; cx.beginPath(); cx.arc(X - 1.4, Y + .9, 47, w - .16 - .5 * far, w + .16 + .5 * far); cx.arc(X - 1.4, Y + .9, 47 - 13 * far, w + .16 + .5 * far, w - .16 - .5 * far, true); cx.fill(); cx.globalAlpha = 1; }      // which way, how far
        if (STICKS[side].naturalWidth) cx.drawImage(STICKS[side], X + e[0] - home[0] + x, Y + e[1] - home[1] + y, w, h);
        const slot = HANDS.findIndex(q => q.id === ids[0]), dial = [...sound?.values() ?? []].filter(n => n.slot === slot || n.slot === slot + 1).map(n => n.d);
        if (hands.some(q => q[0] === slot || q[0] === slot + 1)) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; cx.fillStyle = dial.includes(i) ? NOTE : 'rgba(255,255,255,.45)'; cx.beginPath(); cx.arc(X + Math.sin(a) * 39.5 - 1.4, Y - Math.cos(a) * 39.5 + .9, dial.includes(i) ? 3.6 : 1.8, 0, 7); cx.fill(); }
        if (held) ring(X - 5 + x, Y + 3 + y, 22, '#ffb02e', .95, 2.5); if (s?.b[side === 'left' ? 'l3' : 'r3']) glow(X + x - 5, Y + y + 3, 30, LIT, .8);
      }
      // how it is held: two little levels, and a ring that jumps when it's shaken
      if (!p.shape.value) {
        const lean = q?.full && d ? d.lean.map(v => Math.max(-1, Math.min(1, v / .75))) : [0, 0], g = spot('gx'), h = spot('gy'), k = spot('shake');
        for (const [x, y, dx, dy, v] of [[g.x + 9.8, g.y - 24, 1, 0, lean[0]], [h.x + 9.8, h.y - 38, 0, -1, lean[1]]]) { cx.strokeStyle = 'rgba(35,38,43,.35)'; cx.lineWidth = 5; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(x - 18 * dx, y - 18 * dy); cx.lineTo(x + 18 * dx, y + 18 * dy); cx.stroke(); cx.fillStyle = q?.full ? '#e8694f' : 'rgba(35,38,43,.5)'; cx.beginPath(); cx.arc(x + 18 * v * dx, y + 18 * v * dy, 4.5, 0, 7); cx.fill(); }
        if (d?.shaken > .03) ring(k.x + 9.8, k.y, 20 + 14 * d.shaken, LIT, d.shaken);
      }
      for (const [k, id, side] of [['l', 'lwind', 'left'], ['r', 'rwind', 'right']]) { const w = d?.wound[k], slot = HANDS.findIndex(h => h.id === id); if (!w || (!hands.some(h => h[0] === slot) && !inst.opts.links?.[slot]) || Math.abs(w.v) < .01) continue; const [X, Y] = B[side]; cx.strokeStyle = LIT; cx.globalAlpha = .8; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(X - 1.4, Y + .9, 44, -Math.PI / 2, -Math.PI / 2 + w.v * Math.PI * 1.9, w.v < 0); cx.stroke(); cx.globalAlpha = 1; }      // how far it is wound
      for (const slot of playing) { const j = spot(HANDS[slot].id); if (j) ring(j.x - 1, j.y + 1, 11.5, NOTE, .95, 2.5); }
      juice.draw(cx, at_);
    };
    paint(); inst.unsubs.push(() => caf(frame));
  },
});
