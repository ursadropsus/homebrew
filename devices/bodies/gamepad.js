// GAMEPAD by Kleinkram: the window shows the controller as it is held, and what each OUT is. To give an OUT another source: click its name, then
// move or press something on the controller (or click it in the window). The keys under the window say which parts play notes as well.
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { pad, connect } from '../../kit/pads.js';
import { SOURCES, OUTS, FROM, nameFor } from '../gamepad.js';

const COLORS = ['#ff8a3d', '#6fe3ff', '#ffd23f', '#ff8fc7'], INK = '#8fd6cd', DIM = '#2f5c59', LIT = '#fff3c4', at = n => SOURCES.findIndex(s => s.name === n);
const SAYS = { nbuttons: ['buttons', 'the four buttons and the four arrows: eight notes'], nleft: ['left', 'the left stick is a dial of eight notes: push it out, then go round'], nright: ['right', 'the right stick is a dial of eight notes: push it out, then go round'], ntouch: ['touch', 'a finger on the touchpad runs over two octaves, higher up is louder · two fingers: two notes'], ntriggers: ['pull', 'L2 is the root, R2 the fifth: the faster you pull, the louder'], nshake: ['shake', 'every shake is a hit'], hold: ['hold', 'on: click a stick in and it stays where it is, click again to let it go'], on: ['on', 'switches the whole pad on and off'] };
// where everything is in the window (336 × 152), and which sources a click there picks
const AT = { l: [118, 92], r: [218, 92], touch: [130, 22, 76, 38], l2: [58, 6], r2: [278, 6], tilt: [168, 128] };
const KEYS = { up: [74, 46], down: [74, 74], left: [60, 60], right: [88, 60], triangle: [262, 46], cross: [262, 74], square: [248, 60], circle: [276, 60], l1: [74, 20], r1: [262, 20], create: [116, 34], options: [220, 34] };
// the inputs that can be meant by moving them: how far each is from rest
const reach = (s, d) => SOURCES.map((q, i) => (i === 0 || / (push|crank)$/.test(q.name) ? 0 : /^finger/.test(q.name) ? 0 : Math.abs(q.of(s, d))));

export default await makeBody('gamepad', [16, 18], {
  extra: (L, n, q) => `<hb-screen class="padview" style="${place(L.screen)}" title="what the controller does · click an OUT's name, then something in here or on the controller"></hb-screen>
    ${L.keys.filter(k => k.id !== 'connect').map(k => `<button class="padkey" data-toggle="${q(k.id)}" aria-label="${SAYS[k.id][0]}" title="${SAYS[k.id][1]}" style="${place(k)};${raised(L, L.keylift)}">${SAYS[k.id][0]}</button>`).join('')}
    <button class="padkey padconnect" title="any controller is there as soon as you press a button on it · for a DualSense (PS5), this adds its touchpad, tilt, shake, trigger resistance and vibration: Chrome or Edge ask which one" style="${place(L.keys.find(k => k.id === 'connect'))};${raised(L, L.keylift)}">connect</button>
    ${Array.from({ length: OUTS }, (_, i) => { const j = L.jacks.find(j => j.slot === i); return `<button class="padsrc" data-src="${i}" style="${place({ x: j.x - 20, y: j.y + 17, w: 100, h: 14 })}"></button>`; }).join('')}
    ${number('GAMEPAD', n, 'right:24px;top:58px')}`,
  mount(el, inst, host) {
    const { p } = inst, view = el.querySelector('.padview'), names = [...el.querySelectorAll('.padsrc')], src = i => p[`src${i + 1}`], idle = { wound: { l: 0, r: 0 }, finger: { x: .5, y: .5 }, pinch: 0, lean: [0, 0], shaken: 0 };
    const now = () => pad(p.which.value - 1), dev = () => inst.dev ?? idle;
    let armed = -1, rest = null, kind = '', shown = [];
    const label = () => { kind = now()?.name ?? ''; names.forEach((b, i) => { const t = i === armed ? 'move it…' : nameFor(src(i).value, kind); if (shown[i] !== t) { shown[i] = t; b.textContent = t; b.title = `OUT ${i + 1} is: ${t} · click, then move or press what it should be instead`; } b.classList.toggle('armed', i === armed); }); };
    const arm = i => { armed = armed === i ? -1 : i; rest = null; label(); if (armed >= 0) host.say(`out ${i + 1}`, now() ? 'move or press what it should be' : 'click what it should be in the window', 3000); };
    const give = i => { if (i < 0 || armed < 0) return; const was = armed; armed = -1; src(was).set(i, 'ui'); label(); host.say(`out ${was + 1}`, 'is ' + nameFor(i, kind), 1800); };
    names.forEach((b, i) => { b.addEventListener('click', () => arm(i)); b.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); src(i).nudge(e.key === 'ArrowUp' ? 1 : -1); } else if (e.key === 'Escape' && armed >= 0) { e.stopPropagation(); arm(armed); } }); });
    for (let i = 0; i < OUTS; i++) inst.unsubs.push(src(i).on(label)); label();
    el.querySelector('.padconnect').addEventListener('click', async () => {
      try { const got = await connect(); if (got === null) host.say('not in this browser', 'chrome and edge can', 3000); else if (got) host.say(got, 'touchpad, tilt and triggers too', 2500); else host.say('none chosen', now() ? 'sticks and buttons still work' : 'or press a button on any controller', 2500); }
      catch { host.say('could not open it', 'is another program using it?', 3500); }
    });

    // a click in the window: what is there. Again on the same thing: its next side
    const options = (x, y) => {
      const near = (q, r) => Math.hypot(x - q[0], y - q[1]) < r, T = AT.touch;
      for (const [k, q] of Object.entries(KEYS)) if (near(q, 9)) return [SOURCES.findIndex(s => s.key === k)];
      if (x > T[0] && x < T[0] + T[2] && y > T[1] && y < T[1] + T[3]) return ['finger across', 'finger up', 'finger on', 'pinch', 'pad click'].map(at);
      for (const [k, w] of [['l', 'left'], ['r', 'right']]) if (near(AT[k], 24)) { const dx = Math.abs(x - AT[k][0]), dy = Math.abs(y - AT[k][1]); return Math.hypot(dx, dy) < 7 ? [`${w} push`, `${w} crank`, k === 'l' ? 'L3' : 'R3'].map(at) : [at(dx > dy ? `${w} across` : `${w} up`)]; }
      if (y < 14) return [at(x < 168 ? 'L2' : 'R2')]; if (near(AT.tilt, 26)) return ['tilt side', 'tilt front', 'shake'].map(at); return [];
    };
    view.addEventListener('click', e => { if (armed < 0) return; const r = view.getBoundingClientRect(), o = options((e.clientX - r.x) / r.width * 336, (e.clientY - r.y) / r.height * 152); if (o.length) { const k = o.indexOf(src(armed).value); give(o[(k + 1) % o.length]); } });

    // armed: whatever moves away most from where it was is meant
    const listenFor = () => {
      const q = now(); if (armed < 0 || !q) return; const v = reach(q.state, dev()), t = q.state.touch[0];
      if (!rest) { rest = { v, touch: t.on ? [t.x, t.y] : null }; return; }
      if (t.on) { rest.touch ??= [t.x, t.y]; const dx = Math.abs(t.x - rest.touch[0]), dy = Math.abs(t.y - rest.touch[1]) * .56; if (Math.max(dx, dy) > .16) return give(at(dx > dy ? 'finger across' : 'finger up')); } else rest.touch = null;
      let best = 0, i = -1; v.forEach((x, k) => { const d = x - rest.v[k]; if (d > best && k !== at('pinch') && k !== at('shake')) { best = d; i = k; } }); if (best > .6) give(i); else v.forEach((x, k) => { rest.v[k] = Math.min(rest.v[k], x); });
    };
    view.paint = (cx, w, h) => {
      const q = now(), s = q?.state, d = dev(), z = w / 336, on = !!p.on.value; if ((q?.name ?? '') !== kind) label(); listenFor();
      cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#0b1d1d'; cx.fillRect(0, 0, 336, 152); cx.lineWidth = 1.5; cx.lineJoin = 'round'; cx.globalAlpha = on ? 1 : .4;
      const used = new Map(); for (let i = 0; i < OUTS; i++) used.set(SOURCES[src(i).value].name, COLORS[(i + inst.n - 1) % 4]);      // what goes out shows in its cable's colour
      const col = (...ks) => { for (const k of ks) if (used.has(k)) return used.get(k); return INK; }, ring = (x, y, r, c, fill) => { cx.beginPath(); cx.arc(x, y, r, 0, 7); if (fill) { cx.fillStyle = fill; cx.fill(); } cx.strokeStyle = c; cx.stroke(); };
      const dx = d.lean[0] * 5, dy = d.lean[1] * 4;                    // the outline leans with the pad
      cx.strokeStyle = s ? DIM : '#1f403e'; cx.beginPath(); cx.moveTo(52 + dx, 22); cx.bezierCurveTo(110, 8 + dy, 226, 8 + dy, 284 + dx, 22); cx.bezierCurveTo(316, 48, 326, 146, 296 + dx, 146 + dy); cx.bezierCurveTo(272, 146, 258, 114, 238, 114); cx.lineTo(98, 114); cx.bezierCurveTo(78, 114, 64, 146, 40 + dx, 146 + dy); cx.bezierCurveTo(10, 146, 20, 48, 52 + dx, 22); cx.stroke();
      for (const [k, name, x] of [['l2', 'L2', 30], ['r2', 'R2', 250]]) { cx.strokeStyle = col(name); cx.strokeRect(x, 5, 56, 6); cx.fillStyle = col(name); cx.fillRect(x, 5, 56 * (s?.[k] ?? 0), 6); }
      const T = AT.touch; cx.strokeStyle = s && !q.full ? DIM : col('finger across', 'finger up', 'finger on', 'pinch', 'pad click'); cx.strokeRect(...T); if (s?.b.pad) { cx.fillStyle = 'rgba(255,243,196,.25)'; cx.fillRect(...T); }
      if (s) for (const t of s.touch) if (t.on) ring(T[0] + t.x * T[2], T[1] + (1 - t.y) * T[3], 4, LIT, LIT);
      for (const [k, w2, x, y, c3] of [['l', 'left', s?.lx, s?.ly, 'l3'], ['r', 'right', s?.rx, s?.ry, 'r3']]) {
        const [X, Y] = AT[k], c = col(`${w2} across`, `${w2} up`, `${w2} push`, `${w2} crank`), kept = d.kept?.[k];
        ring(X, Y, 20, c); if (p['n' + w2].value) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; cx.fillStyle = d.sounding?.get(w2)?.d === i ? LIT : DIM; cx.fillRect(X + Math.sin(a) * 26 - 1.5, Y - Math.cos(a) * 26 - 1.5, 3, 3); }
        if (used.has(`${w2} crank`)) { cx.strokeStyle = LIT; cx.beginPath(); cx.arc(X, Y, 23, -Math.PI / 2, -Math.PI / 2 + d.wound[k] * Math.PI * 2); cx.stroke(); }
        if (kept) ring(X + kept[0] * 13, Y - kept[1] * 13, 9, '#ffb02e'); ring(X + (x ?? 0) * 13, Y - (y ?? 0) * 13, 9, c, s?.b[c3] ? LIT : '#17403e');
      }
      for (const [k, [x, y]] of Object.entries(KEYS)) ring(x, y, k === 'create' || k === 'options' ? 4 : 6.5, col(SOURCES.find(q => q.key === k).name), s?.b[k] ? LIT : '#17403e');
      ring(...AT.tilt, 14, s && !q.full ? DIM : col('tilt side', 'tilt front', 'shake')); if (q?.full) ring(AT.tilt[0] + d.lean[0] * 11, AT.tilt[1] - d.lean[1] * 11, 3 + d.shaken * 6, LIT, LIT);
      cx.globalAlpha = 1; cx.font = '9px "kleinkram label", monospace'; cx.textAlign = 'center'; cx.fillStyle = armed >= 0 ? LIT : INK;
      if (armed >= 0) cx.fillText(`OUT ${armed + 1}: ${s ? 'MOVE OR PRESS IT' : 'CLICK WHAT IT IS'}`, 168, 76); else if (!s) cx.fillText('PRESS A BUTTON ON A CONTROLLER', 168, 76); else if (inst.dev?.lost && performance.now() - inst.dev.lost < 1800) { cx.fillStyle = '#ffb02e'; cx.fillText('PLUG NOTES INTO AN INSTRUMENT', 168, 76); }
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
