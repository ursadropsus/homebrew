// MIDI KEYBOARD by Kleinkram: a real keyboard as a module, of our own design. Its parts show what the hands do: keys light up, pointers turn, sliders move.
// Without a hand on the real one the mouse plays it. LEARN: it lights one part after the other, and what moves on the keyboard then is that part.
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { raf, caf } from '../../kit/frames.js';
import { state, learn, learns, forgetAll, bus, PARTS, BUTTONS, reverse, reversed } from '../../kit/midikeys.js';
import { HANDS } from '../midikeys.js';

const NOTE = '#ffc22e', LOW = '#4fc3d9', ASK = '#ff5a3c', DARK = [1, 3, 6, 8, 10], img = new Image(); img.src = new URL('./midikeys/caps.webp', import.meta.url).href;
export default await makeBody('midikeys', [36, 16], {
  extra: (L, n, q) => { const k = id => { const e = L.keys.find(k => k.id === id); return `${place(e)};${raised(L, L.keylift)}`; }; return `<canvas class="padlive" width="${L.size[0] * 2}" height="${L.size[1] * 2}"></canvas><div class="mkhands" title=""></div>
    <button class="padkey mklearn" title="which knob is which: press it, then move what lights up here on your keyboard, one after the other · click a part here to jump to it · press again to end" style="${k('learn')}">learn</button>
    <button class="padkey" data-toggle="${q('tune')}" title="on: pads, buttons, knobs and sliders play notes of the chord the rack is on · off: any note of the scale" style="${k('tune')}">chord</button>
    <button class="padkey" data-toggle="${q('on')}" aria-label="midi keyboard on" title="switches the whole module on and off" style="${k('on')}">on</button>
    <button class="padkey mkforget" title="forgets everything LEARN was shown" style="${k('forget')}">forget</button>
    <button class="padkey mkreverse" title="for a pedal that works the wrong way round: press it if notes ring on while your foot is off the pedal" style="${k('reverse')}">reverse</button>
    ${number('MIDI KEYBOARD', n, 'left:38px;top:235px')}<p class="padlegend mklegend"><b></b>notes<b></b>dials</p><p class="mkhint" role="status"></p>`; },
  mount(el, inst, host, L, pick) {
    const { p } = inst, $ = s => el.querySelector(s), live = $('.padlive'), cx = live.getContext('2d'), hands = $('.mkhands'), hint = $('.mkhint'), B = L.board, K = B.keys;
    const jacks = L.jacks.filter(j => j.slot != null), outs = [...el.querySelectorAll('.out')], amount = i => el.querySelector(`hb-knob[param="${p[`amt${i + 1}`].id}"] .lbl`);
    outs.forEach((o, i) => { const h = HANDS[jacks[i].slot], b = o.querySelector('.jack'), note = !!jacks[i].note; o.dataset.hand = h.id; o.dataset.kind = note ? 'note' : 'dial'; o.querySelector('i').textContent = note ? '' : h.sign; b.setAttribute('aria-label', `${h.name}, ${note ? 'notes' : 'dial'}`); b.title = h.id === 'pedal' ? note ? 'pedal, NOTES · drag it to an instrument: the pedal plays it, and no longer holds what the keys play' : 'pedal, DIAL · drag it to a knob: this turns it · again to another: it turns both · to one it turns already: unplugged. The pedal goes on holding what the keys play' : note ? `${h.name}, NOTES · drag it to an instrument: this plays it · again to another: it plays both` : `${h.name}, DIAL · drag it to a knob: this turns it · again to another: it turns both · to one it turns already: unplugged · AMOUNT says how far`; });
    const about = slot => { pick(slot); amount(slot).textContent = 'amount'; outs.forEach((o, i) => o.classList.toggle('about', !jacks[i].note && jacks[i].slot === slot)); };
    outs.forEach((o, i) => { if (!jacks[i].note) for (const e of ['hb-grab', 'focusin']) o.querySelector('.jack').addEventListener(e, () => about(jacks[i].slot)); }); about(HANDS.findIndex(h => h.id === 'k1'));

    // ---------- where everything is ----------
    const wide = K.w / 36, whites = n => { let c = 0; for (let i = 0; i < n; i++) if (!DARK.includes(i % 12)) c++; return c; };
    const keyBox = i => { const x = K.x + wide * whites(i); return DARK.includes(i % 12) ? [x - wide * .28, K.y + 1, wide * .56, K.h * .62] : [x + .8, K.y, wide - 1.6, K.h]; };
    const spots = { dial: [...B.dial, 40, 40] }; B.knobs.forEach(([x, y], i) => { spots['k' + (i + 1)] = [x, y, 34, 34]; }); B.sliders.forEach(([x, y], i) => { spots['f' + (i + 1)] = [x, y, 26, 110]; }); B.pads.forEach(([x, y], i) => { spots['p' + (i + 1)] = [x, y, B.pw, B.ph]; }); B.buttons.forEach(([x, y], i) => { spots[BUTTONS[i]] = [x, y, B.bw, B.bh]; }); B.wheels.forEach(([x, y], i) => { spots[i ? 'mod' : 'bend'] = [x, y, 24, 100]; });
    const partAt = (x, y) => Object.entries(spots).find(([, [X, Y, w, h]]) => Math.abs(x - X) <= w / 2 && Math.abs(y - Y) <= h / 2)?.[0];
    const keyAt = (x, y) => { if (y < K.y || y > K.y + K.h || x < K.x || x >= K.x + K.w) return null; const all = Array.from({ length: K.n }, (_, i) => i).filter(i => { const [X, Y, w, h] = keyBox(i); return x >= X - 1 && x <= X + w + 1 && y >= Y && y <= Y + h; }); return all.length ? (all.find(i => DARK.includes(i % 12)) ?? all[0]) + K.low : null; };

    // ---------- by mouse: as if it came from the keyboard ----------
    const at = e => { const r = hands.getBoundingClientRect(); return [(e.clientX - r.x) / r.width * L.size[0], (e.clientY - r.y) / r.height * L.size[1]]; };
    const send = m => { if (!inst.dev?.take(m) && m.kind === 'key') { if (!host.running) { if (m.v) host.say('press space', 'to start'); } else if (m.v && !host.handsOf(inst.id).some(h => h[0] < 2)) host.say('KEYS has no cable', 'drag its brass socket to an instrument', 2500); } };
    const key = (n, v) => { if (v) state.held.set(n, v); else state.held.delete(n); if (v) state.v.vel = v; send({ part: 'keys', kind: 'key', n, v }); }, turn = (id, v, by) => { state.v[id] = v; send({ part: id, kind: 'turn', v, by }); }, hit = (id, v) => { state.v[id] = v; state.on[id] = v > 0; send({ part: id, kind: 'hit', v }); };
    let held = null;
    const let_ = () => { if (!held) return; const h = held; held = null; if (h.n != null) key(h.n, 0); else if (h.id === 'bend') turn('bend', 0); else if (h.hit) hit(h.id, 0); };
    hands.addEventListener('pointerdown', e => {
      if (e.button) return; const [x, y] = at(e), id = partAt(x, y);
      if (learns()) { if (PARTS.includes(id)) learn(id); return; }
      const n = keyAt(x, y); if (n == null && !id) return; hands.setPointerCapture(e.pointerId);
      if (n != null) { held = { n }; const [, Y, , h] = keyBox(n - K.low); key(n, .35 + .65 * (y - Y) / h); return; }
      const push = /^p\d/.test(id) || BUTTONS.includes(id); held = { id, y, v: state.v[id] ?? 0, hit: push }; if (push) hit(id, .85);
    });
    hands.addEventListener('pointermove', e => {
      const [x, y] = at(e); if (!held) { const id = partAt(x, y), h = HANDS.find(h => h.id === id); hands.title = h ? learns() ? `${h.name}: click, then move it on your keyboard` : h.name : ''; hands.style.cursor = id || keyAt(x, y) != null ? 'pointer' : ''; return; }
      if (held.n != null) { const n = keyAt(x, y); if (n != null && n !== held.n) { const old = held.n; held.n = n; key(n, .75); key(old, 0); } return; }
      if (held.hit) return; const long = held.id === 'bend' ? 45 : /^f|mod/.test(held.id) ? B.slot[1] - B.slot[0] : 110, v = Math.min(1, Math.max(held.id === 'bend' ? -1 : 0, held.v + (held.y - y) / long)); if (v !== state.v[held.id]) turn(held.id, v, v - (state.v[held.id] ?? 0));
    });
    for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) hands.addEventListener(e, let_);

    // ---------- LEARN ----------
    const show = () => { const id = learns(), h = HANDS.find(h => h.id === id); $('.mklearn').classList.toggle('there', !!id); hint.textContent = h ? `move ${h.name}` : ''; hint.hidden = !h; drawn = ''; };
    let drawn = ''; $('.mklearn').addEventListener('click', () => { if (learns()) { learn(null); return; } if (!host.midiOn?.()) host.say('MIDI is off', 'press the MIDI key on the plate at the bottom first', 4000); learn(PARTS[0]); });
    $('.mkforget').addEventListener('click', () => { forgetAll(); host.say('forgotten', 'LEARN shows it again', 2000); });
    const next = e => { show(); if (e.detail && !learns()) host.say('all learnt', 'every part is where it belongs', 2500); }; bus.addEventListener('learn', next);
    inst.unsubs.push(() => bus.removeEventListener('learn', next), () => { if (![...host.inst.values()].some(i => i !== inst && i.type === 'midikeys')) learn(null); }); show();

    const flipped = () => { $('.mkreverse').classList.toggle('there', reversed()); $('.mkreverse').setAttribute('aria-pressed', reversed()); }; bus.addEventListener('reverse', flipped); inst.unsubs.push(() => bus.removeEventListener('reverse', flipped)); flipped();
    $('.mkreverse').addEventListener('click', () => { const m = reverse(!reversed()); if (m) for (const i of host.inst.values()) if (i.type === 'midikeys') i.dev?.take(m); host.say(reversed() ? 'pedal reversed' : 'pedal as it comes', 'foot down: notes ring on', 2500); });

    // ---------- what the hands do ----------
    const up = (z, x, y) => [x - L.view.side * z, y + L.view.top * z]; let frame = 0;
    const box = (x, y, w, h, z, c, a, r = 3) => { [x, y] = up(z, x, y); cx.globalAlpha = a; cx.fillStyle = c; cx.beginPath(); cx.roundRect(x, y, w, h, r); cx.fill(); cx.globalAlpha = 1; };
    const glow = (x, y, r, c, a) => { const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.globalAlpha = a; cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2); cx.globalAlpha = 1; };
    const line = (x, y, a, r0, r1, z) => { [x, y] = up(z, x, y); cx.strokeStyle = '#fbf4e2'; cx.lineWidth = 2.6; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(x + Math.sin(a) * r0, y - Math.cos(a) * r0); cx.lineTo(x + Math.sin(a) * r1, y - Math.cos(a) * r1); cx.stroke(); };
    const paint = now => {
      frame = raf(paint); if (el.classList.contains('away')) return; const V = state.v, ask = learns(), beat = ask ? .5 + .5 * Math.sin(now / 170) : 0, split = host.handsOf(inst.id).some(h => h[0] === 1) ? p.split.value : null, own = [...inst.dev?.sounding.keys() ?? []];
      const is = [...HANDS.slice(3).map(h => Math.round((V[h.id] ?? 0) * 127)), ...state.held.keys(), split, ask, Math.round(beat * 12), p.on.value, img.complete, state.pedal, own.length].join(); if (is === drawn) return; drawn = is;
      cx.setTransform(2, 0, 0, 2, 0, 0); cx.clearRect(0, 0, ...L.size); const dim = p.on.value ? 1 : .35;
      // two instruments on one keyboard: a line where the one ends, and a tint on the low keys
      if (split != null && split > K.low) { const x = K.x + wide * whites(Math.min(K.n, split - K.low)); box(K.x, K.y, x - K.x, 5, 6, LOW, .75, 2); box(x - 1, K.y - 3, 3, K.h + 5, 6, LOW, .9, 1); }
      const lit = new Set([...state.held.keys(), ...own.filter(k => k.includes(':n')).map(k => +k.split(':n')[1])]);
      for (const dark of [false, true]) for (const n of lit) { const i = n - K.low; if (i < 0 || i >= K.n || DARK.includes(i % 12) !== dark) continue; const [x, y, w, h] = keyBox(i), c = split != null && n < split ? LOW : NOTE, down = state.held.has(n); cx.save(); cx.beginPath(); if (!dark) { cx.rect(0, 0, ...L.size); for (const j of [i - 1, i + 1]) if (j >= 0 && j < K.n && DARK.includes(j % 12)) { const [X, Y, W, H] = keyBox(j), [a, b] = up(14, X, Y); cx.rect(a + W + 1.5, b - 6, -W - 3, H + 7); } cx.clip('evenodd'); } box(x, y, w, h, dark ? 14 : 6, c, (down ? .85 : .4) * dim); cx.restore(); }
      B.knobs.forEach(([x, y], i) => line(x, y, (-135 + 270 * V['k' + (i + 1)]) * Math.PI / 180, 4, 10, 12)); line(...B.dial, V.dial * 2 * Math.PI, 6, 14, 14);
      // slider caps: cut out of one picture of all nine in the middle
      const [x0, y0, x1, y1] = L.extras[0].rect, k = img.naturalWidth / (x1 - x0); if (k) B.sliders.forEach(([x], i) => { const dy = (.5 - V['f' + (i + 1)]) * (B.slot[1] - B.slot[0]), a = x - 20; cx.drawImage(img, (a - x0) * k, 0, 42 * k, img.naturalHeight, a, y0 + dy, 42, y1 - y0); });
      B.wheels.forEach(([x, y], i) => { const v = i ? V.mod ?? 0 : ((V.bend ?? 0) + 1) / 2, Y = y + 40 - 80 * v, bright = Math.abs(i ? V.mod ?? 0 : V.bend ?? 0) > .01; box(x - 7, Y - 3, 14, 6, 8, bright ? NOTE : '#14161a', bright ? .95 : .7, 3); });
      B.pads.forEach(([x, y], i) => { const v = V['p' + (i + 1)]; if (v > .01) { glow(...up(6, x, y), 42, NOTE, .5 * v); box(x - B.pw / 2, y - B.ph / 2, B.pw, B.ph, 6, NOTE, .4 + .6 * v, 4); } const [X, Y] = up(6, x - B.pw / 2 + 5, y - B.ph / 2 + 12); cx.fillStyle = v > .01 ? '#2a2620' : 'rgba(251,244,226,.65)'; cx.font = '10px "kleinkram label", sans-serif'; cx.fillText(i + 1, X, Y); });
      B.buttons.forEach(([x, y], i) => { if (V[BUTTONS[i]] > .01) { glow(...up(5, x, y), 30, NOTE, .6); box(x - B.bw / 2, y - B.bh / 2, B.bw, B.bh, 5, NOTE, .85); } }); if (V.push > .01) glow(...up(14, ...B.dial), 26, NOTE, .8);
      const q = spots[ask === 'push' ? 'dial' : ask]; if (q) { const [x, y, w, h] = q, [X, Y] = up(8, x, y), m = 4 + 3 * beat; cx.globalAlpha = .55 + .45 * beat; cx.strokeStyle = ASK; cx.lineWidth = 4; cx.beginPath(); cx.roundRect(X - w / 2 - m, Y - h / 2 - m, w + m * 2, h + m * 2, 9); cx.stroke(); cx.globalAlpha = 1; }
    };
    paint(0); inst.unsubs.push(() => caf(frame));
  },
});
