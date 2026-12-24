// MUSIC BOX by Kukuk & Son. The strip of paper, its holes, the teeth that swing and the crank are drawn live over the picture. A click on the paper punches a hole or closes it;
// the crank can be taken with the mouse and turned, also backwards. Under the paper: which strip it is, and on NINE DAYS what each hole stands for.
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { NAMES, LONGS, OWN, stripOf, turned } from '../gifte.js';
import { STRIPS, TEETH, load } from '../strips.js';

const TURN = 8, MOST = 400, mod = (a, n) => ((a % n) + n) % n;       // columns the paper moves in one turn of the crank; holes on a strip of one's own

export default await makeBody('gifte', [26, 16], {
  extra: (L, n) => { const k = L.crank, r = k.r + 24; return `<hb-screen class="mb-live" style="${place(L.screen)}"></hb-screen>
    <button class="mb-paper" style="${place(L.paper)}" aria-label="the paper: arrow keys and enter punch holes" title="click: punch a hole, or close it"></button>
    <button class="mb-crank" style="left:${k.x - r}px;top:${k.y - r}px;width:${r * 2}px;height:${r * 2}px" aria-label="the crank" title="take it and turn it: the tune goes as fast as you do, also backwards · arrow keys turn it too"></button>
    <div class="mb-note" style="${place(L.note)}" aria-live="off"><b></b><span></span></div>
    <button class="mb-key" data-do="blank" style="${place({ ...L.buttons[0], x: L.buttons[0].x - L.buttons[0].w / 2, y: L.buttons[0].y - L.buttons[0].h / 2 })};${raised(L, 9)}" title="an empty strip to punch yourself">new paper</button>
    ${number('MUSIC BOX', n, 'left:176px;top:427px')}`; },
  mount(el, inst, host, L) {
    const { p } = inst, $ = s => el.querySelector(s), S = L.screen, T = L.teeth, P = L.paper, K = L.crank, paper = $('.mb-paper'), crank = $('.mb-crank'), note = $('.mb-note'), still = matchMedia('(prefers-reduced-motion: reduce)');
    const X0 = T.tip + 2, tooth = Array.from({ length: TEETH }, () => ({ at: -1e9, g: 0 })); let pos = 0, speed = 0, was = null, then = 0, held = null, heard = null, hover = null, cur = null, said = '', last = null;
    const strip = () => stripOf(p, inst.opts), byHand = () => p.turn.value === 1;
    const fetched = () => load(STRIPS[NAMES[p.strip.value]]).then(() => { said = ''; }); fetched(); inst.unsubs.push(p.strip.on(() => { heard = null; said = ''; fetched(); }));

    // ---------- punching ----------
    const cellAt = e => { const b = paper.getBoundingClientRect(), z = b.width / P.w, x = (e.clientX - b.left) / z + P.x, y = (e.clientY - b.top) / z + P.y, c = Math.round((x - X0) / T.column + pos), r = Math.round((T.y - y) / T.pitch); return r >= 0 && r < TEETH ? [c, r] : null; };
    const onStrip = ([c, r]) => { const s = strip(), [a, b] = turned(p.way.value, s.n, mod(c, s.n), r); return a * TEETH + b; };
    const punch = (cell, want) => {
      const s = strip(), at = onStrip(cell); let set = s.holes, fresh = false;
      if (!s.own) {
        if (s.from) { host.say('this one stays as it is', 'NEW PAPER gives you an empty strip'); return null; }
        if (inst.opts.paper?.length) { host.say('your own strip isn\'t empty', 'turn STRIP to YOUR OWN, or clear it there with NEW PAPER'); return null; }
        inst.opts.tuned = Math.max(0, OWN.indexOf(s.scale)); { const k = LONGS.findIndex(n => n >= s.n); p.long.set(k < 0 ? LONGS.length - 1 : k, 'ui'); } fresh = true;
      }
      set = new Set(set); const on = want ?? !set.has(at); if (on === set.has(at)) return on; if (on && set.size >= MOST) { host.say('the paper is full', `${MOST} holes`); return null; } if (on) set.add(at); else set.delete(at);
      inst.opts.paper = [...set].sort((a, b) => a - b); if (fresh) { p.strip.set(0, 'ui'); host.say('a copy of your own', 'the strip you took it from stays as it was'); }
      if (on && host.running && inst.dev) inst.dev.pluck(cell[1], inst.dev.ac.currentTime + .005, .3, .7); return on;
    };
    paper.addEventListener('pointerdown', e => {
      const cell = cellAt(e); if (e.button || !cell) return; paper.setPointerCapture(e.pointerId); cur = null; const way = punch(cell); let was_ = cell.join(); if (way === null) return;
      const move = m => { const q = cellAt(m); if (!q || q.join() === was_) return; was_ = q.join(); punch(q, way); }, off = () => { paper.removeEventListener('pointermove', move); host.changed(); }; paper.addEventListener('pointermove', move); paper.addEventListener('lostpointercapture', off, { once: true });
    });
    paper.addEventListener('pointermove', e => { hover = cellAt(e); }); paper.addEventListener('pointerleave', () => { hover = null; });
    paper.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!d && e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation(); cur ??= [Math.ceil(pos) + 4, 7];
      if (d) cur = [Math.max(Math.ceil(pos), Math.min(Math.floor(pos) + 30, cur[0] + d[0])), Math.max(0, Math.min(TEETH - 1, cur[1] + d[1]))]; else if (!e.repeat) { punch(cur); host.changed(); }
    });
    paper.addEventListener('blur', () => { cur = null; });
    $('.mb-key').addEventListener('click', () => { const own = strip().own; if (own && inst.opts.paper?.length) { inst.opts.paper = []; inst.opts.tuned = 0; } else if (own) host.say('it is empty already', 'click on the paper to punch a hole'); if (!own) p.strip.set(0, 'ui'); host.changed(); });

    // ---------- the crank ----------
    const angle = e => { const b = crank.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); }, mine = () => { if (!byHand()) { p.turn.set(1, 'ui'); host.say('you turn it now', 'BY HAND down: the rack turns it again'); } };
    crank.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); crank.setPointerCapture(e.pointerId); mine(); held = { a: angle(e), todo: 0 }; crank.classList.add('held'); if (!host.running) host.say('press space', 'and it sounds as well'); });
    crank.addEventListener('pointermove', e => { if (!held) return; const a = angle(e); let d = a - held.a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; held.a = a; held.todo += d / (2 * Math.PI) * TURN; });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) crank.addEventListener(k, () => { held = null; crank.classList.remove('held'); });
    crank.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); mine(); speed = Math.max(-16, Math.min(16, speed + d * 2.5)); });
    const go = (d, dt) => { if (host.running && inst.dev) { inst.dev.crank(d, dt); pos = inst.dev.pos; } else pos += d; };

    // ---------- what is seen ----------
    const words = (b, s) => { const k = b + '|' + s; if (k === said) return; said = k; note.firstChild.textContent = b; note.lastChild.textContent = s; };
    $('.mb-live').paint = (cx, w, h, u, now) => {
      const dt = Math.min(.1, Math.max(.001, (now - then) / 1000)); then = now; const d = inst.dev && host.running ? inst.dev : null, t = d ? d.ac.currentTime - (d.ac.outputLatency || 0) : 0, s = strip();
      if (d !== was) { was = d; if (d) d.pos = pos; }
      if (byHand()) { if (held) { const step = held.todo * Math.min(1, dt * 30); held.todo -= step; if (Math.abs(step) > 1e-5) go(step, dt); speed += (step / dt - speed) * Math.min(1, dt * 14); } else if (Math.abs(speed) > .05) { go(speed * dt, dt); speed *= Math.exp(-dt * 1.7); } else speed = 0; }      // let go of, it runs on for a while
      else { speed = 0; if (d && p.on.value) pos = d.place(t); else if (d) d.pos = pos; }
      if (d) for (const q of d.log) if (!q.seen && q.t <= t) { q.seen = true; if (t - q.t < .3 && q.g) tooth[q.r] = { at: now, g: q.g }; }
      const z = w / S.w; cx.setTransform(z, 0, 0, z, -S.x * z, -S.y * z);
      // the paper
      cx.save(); cx.beginPath(); cx.rect(X0 - 3, P.y + 1, P.x + P.w - 9 - X0, P.h); cx.clip(); const top = T.y - (TEETH - 1) * T.pitch, from = Math.floor(pos) - 1, X = c => X0 + (c - pos) * T.column;
      cx.lineWidth = 1; for (let r = 0; r < TEETH; r++) { const y = T.y - r * T.pitch; cx.strokeStyle = r % 7 ? 'rgba(96,70,40,.16)' : 'rgba(150,50,34,.4)'; cx.beginPath(); cx.moveTo(X0 - 4, y); cx.lineTo(P.x + P.w, y); cx.stroke(); }
      cx.font = '7.5px "m4 label"'; cx.textBaseline = 'middle'; cx.textAlign = 'left';
      for (let c = from; c < from + 34; c++) {
        const m = mod(c, s.n), x = X(c); cx.strokeStyle = m % 8 === 0 ? 'rgba(96,70,40,.42)' : 'rgba(96,70,40,.13)'; if (m % 2 === 0) { cx.beginPath(); cx.moveTo(x, top - 4); cx.lineTo(x, T.y + 5); cx.stroke(); }
        if (m === 0) { cx.fillStyle = 'rgba(255,252,240,.5)'; cx.fillRect(x - 11, P.y, 8, P.h); cx.strokeStyle = 'rgba(120,92,52,.5)'; cx.setLineDash([2, 3]); cx.beginPath(); cx.moveTo(x - 7, P.y); cx.lineTo(x - 7, P.y + P.h); cx.stroke(); cx.setLineDash([]); }      // here its two ends are glued together
        for (let r = 0; r < TEETH; r++) {
          const [a, b] = turned(p.way.value, s.n, m, r); if (!s.holes.has(a * TEETH + b)) continue; const y = T.y - r * T.pitch; cx.fillStyle = 'rgba(255,253,244,.9)'; cx.beginPath(); cx.arc(x + .6, y + .9, 3.9, 0, 7); cx.fill(); cx.fillStyle = '#14291f'; cx.beginPath(); cx.arc(x, y, 3.7, 0, 7); cx.fill(); cx.fillStyle = '#1f4a35'; cx.beginPath(); cx.arc(x + .8, y + 1, 2.4, 0, 7); cx.fill();
        }
      }
      if (s.said) { cx.fillStyle = '#8f2f24'; for (const [c0, , day] of firsts(s)) { const c1 = turned(p.way.value & 2, s.n, c0, 0)[0]; for (const c of [c1 + Math.floor(pos / s.n) * s.n, c1 + (Math.floor(pos / s.n) + 1) * s.n]) if (c > from - 8 && c < from + 34) cx.fillText(s.days[day].toUpperCase(), X(c) + 3, P.y + 6); } }
      const over = cur ?? (hover && !held ? hover : null); if (over) { cx.strokeStyle = cur ? '#c2402f' : 'rgba(143,47,36,.75)'; cx.lineWidth = 1.4; cx.beginPath(); cx.arc(X(over[0]), T.y - over[1] * T.pitch, 5.2, 0, 7); cx.stroke(); }
      const shade = cx.createLinearGradient(X0 - 4, 0, X0 + 22, 0); shade.addColorStop(0, 'rgba(60,40,16,.42)'); shade.addColorStop(1, 'rgba(60,40,16,0)'); cx.fillStyle = shade; cx.fillRect(X0 - 4, P.y, 26, P.h); const far = cx.createLinearGradient(P.x + P.w - 40, 0, P.x + P.w - 8, 0); far.addColorStop(0, 'rgba(60,40,16,0)'); far.addColorStop(1, 'rgba(60,40,16,.34)'); cx.fillStyle = far; cx.fillRect(P.x + P.w - 40, P.y, 40, P.h); cx.restore();
      // teeth that swing
      cx.lineCap = 'round'; for (let r = 0; r < TEETH; r++) { const q = tooth[r], a = (now - q.at) / 1000; if (a > 1.2) continue; const e = Math.exp(-a * 4.2) * q.g, y = T.y - r * T.pitch + 2, y1 = still.matches ? 0 : Math.sin(a * (110 + r * 9)) * 3 * e; cx.strokeStyle = `rgba(255,226,160,${(.95 * e).toFixed(3)})`; cx.lineWidth = 4.4; cx.beginPath(); cx.moveTo(S.x + 2, y); cx.lineTo(T.tip - 5, y + y1); cx.stroke(); }
      // the crank: an arm on the axle, a wooden knob that stands up from its end
      const turn = pos / TURN * Math.PI * 2 - .6, ex = Math.cos(turn) * K.r, ey = Math.sin(turn) * K.r, side = L.view.side, tp = L.view.top, at = (x, y, z0) => [K.x + x - side * z0, K.y + y + tp * z0], line = (z0, wide, col, dx = 0, dy = 0) => { const [a, b] = at(dx, dy, z0), [c, e] = at(ex + dx, ey + dy, z0); cx.strokeStyle = col; cx.lineWidth = wide; cx.beginPath(); cx.moveTo(a, b); cx.lineTo(c, e); cx.stroke(); };
      line(0, 13, 'rgba(48,28,8,.16)', 9, 12); line(0, 9, 'rgba(48,28,8,.2)', 8, 11); for (let i = 0; i < 5; i++) line(K.z + i, 11, i < 4 ? '#77746c' : '#c4c1b8'); line(K.z + 5, 7, '#dedbd2'); line(K.z + 5, 2, '#fbfaf5', -.6, -1.6);
      const disc = (x, y, z0, r, col) => { const [a, b] = at(x, y, z0); cx.fillStyle = col; cx.beginPath(); cx.arc(a, b, r, 0, 7); cx.fill(); }; disc(0, 0, K.z + 6, 7.5, '#8d8a81'); disc(0, 0, K.z + 8, 7, '#efece3'); disc(0, 0, K.z + 8.2, 3, '#a39f95');
      for (let i = 0; i <= K.up; i += 1.5) { const f = i / K.up, r = 7.5 + 4.2 * Math.sin(Math.PI * Math.min(1, .12 + f * .62)); disc(ex, ey, K.z + 6 + i, r, `rgb(${96 + 50 * f | 0},${30 + 22 * f | 0},${22 + 16 * f | 0})`); } const [kx, ky] = at(ex, ey, K.z + 6 + K.up), g = cx.createRadialGradient(kx - 3, ky - 4, 0, kx, ky, 11); g.addColorStop(0, '#e8a08c'); g.addColorStop(.35, '#b4493a'); g.addColorStop(1, '#8f2f24'); cx.fillStyle = g; cx.beginPath(); cx.arc(kx, ky, 10, 0, 7); cx.fill();
      cx.setTransform(1, 0, 0, 1, 0, 0);
      // what the note under the paper says
      if (s.said) { const under = over && s.said.get(onStrip(over) / TEETH | 0); if (p.on.value && d) { const c = turned(p.way.value & 2, s.n, mod(Math.floor(pos + 1e-6), s.n), 0)[0]; if (c !== last) { last = c; heard = s.said.get(c) ?? heard; } } const q = under ?? heard; if (q) words(`${s.days[q[2]]} ${q[3]}`, q[4]); else words('nine days', s.about); }
      else words(NAMES[p.strip.value], s.about);
    };
  },
});
// the first hole of every day
const first = new WeakMap(), firsts = s => { if (!first.has(s.said)) { const seen = new Set(); first.set(s.said, [...s.said.values()].filter(h => !seen.has(h[2]) && seen.add(h[2])).map(h => [h[0], h[1], h[2]])); } return first.get(s.said); };
