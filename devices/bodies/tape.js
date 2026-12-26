// VOICE RECORDER: black glass by Vantis Orbital. A disc that turns as the take plays, with the take's own sound drawn round it: hold it
// and it stops, turn it and you scratch, throw it and it spins. REC: hold and talk, or click once to start and once to stop.
// The LOOP EDITOR: the lit part of the wave is the loop. Drag across the wave to pick one, drag its yellow ends to adjust it: a close-up
// then shows the loop's end right beside its start. Nothing of that changes the recording; TRIM and CUT OUT do, and undo brings it back.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { pixelText } from '../../kit/kit.js';
import { bookOf, CHARACTERS, inSteps, KEYS, LONGEST, seamNear, TAKES } from '../tape.js';

const LOOP_ICONS = ['M1.5 5.5H11.5M8.5 2.5L11.5 5.5L8.5 8.5', 'M3 2.5H10A2.5 3 0 0 1 10 8.5H4M6 6.5L4 8.5L6 10.5', 'M1.5 5.5H12.5M4 3L1.5 5.5L4 8M10 3L12.5 5.5L10 8'];
const slim = (q, html, tip, extra) => `<button class="slim" ${extra} title="${tip}" style="${place(q)}">${html}</button>`;
const icon = (d, name = '') => `<svg class="ico ${name}" viewBox="0 0 14 12" width="14" height="12" aria-hidden="true"><path d="${d}"/></svg>`;
const LED = '<span class="led"></span>', TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WHY = { full: ['six takes already', 'clear one of them first'], refused: ['no microphone', 'allow it in the browser: the sign beside the address'], none: ['no microphone found', 'plug one in, or plug a sound into IN'], loop: ["can't record that", 'the recorder itself plays into it'],
  granted: ['microphone ready', 'hold rec and talk'], empty: ['no take yet', 'record one first'], thick: ['that is thick enough', 'seven layers is the most'] };

export default await makeBody('tape', [28, 20], {
  extra: (L, n, q) => {
    const K = L.keys, d = L.disc;
    return `<hb-screen class="tapedisc" tabindex="0" role="slider" aria-label="the disc: where the take is" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" title="hold it: it stops · turn it: scratch · throw it: it spins · arrow keys: a little back or on" style="left:${d.x - d.r}px;top:${d.y - d.r}px;width:${d.r * 2}px;height:${d.r * 2}px"></hb-screen>
    <hb-screen class="tapewave" px="2" tabindex="0" aria-label="loop editor" title="drag across the wave: that part is the loop · drag a yellow end: adjust it (shift: finer) · drag the yellow bar: move the loop · click: play from there · wheel: zoom · double click: the whole take · arrow keys: 5 ms, with shift 1 ms" style="${place(L.screen)}"></hb-screen>
    ${Array.from({ length: TAKES }, (_, i) => `<button class="cue unset" data-i="${i}" style="left:${L.pads.x + i * L.pads.step}px;top:${L.pads.y}px;width:${L.pads.w}px;height:${L.pads.h}px"><canvas width="38" height="22"></canvas><i>${i + 1}</i></button>`).join('')}
    ${slim(K.home, icon('M3.5 2V10M12 2L5.5 6L12 10Z'), 'back to where the loop starts', 'data-do="home"')}
    ${slim(K.play, `${LED}${icon('M4 2L12 6L4 10Z', 'go')}${icon('M4.5 2V10M10.5 2V10', 'halt')}<span class="word">play</span>`, 'plays the picked take, and pauses it: it goes on from the same place', `data-toggle="${q('play')}"`)}
    ${slim(K.layer, LED + '<span class="word">layer</span>', 'record on top while it plays round and round: press to start, press to stop', 'data-layer')}
    ${slim(K.peel, 'layer off', 'takes the last layer off again', 'data-peel')}
    ${slim(K.zoomOut, icon('M2.5 6H11.5'), 'zoom out', 'data-zoom="1.8"')}${slim(K.zoomIn, icon('M2.5 6H11.5M7 1.5V10.5'), 'zoom in on the end you moved last', 'data-zoom="0.55"')}
    ${slim(K.startHere, 'start here', 'the loop starts where the take is now: find the place with the disc, or press it while it plays', 'data-do="startHere"')}${slim(K.endHere, 'end here', 'the loop ends where the take is now: find the place with the disc, or press it while it plays', 'data-do="endHere"')}
    ${slim(K.trim, 'trim', 'throws away everything outside the loop · ctrl+z brings it back', 'data-do="trim"')}${slim(K.out, 'cut out', 'throws away the lit part and joins up the rest · ctrl+z brings it back', 'data-do="out"')}${slim(K.clear, 'clear take', 'empties this place for a new take · ctrl+z brings it back', 'data-do="clear"')}
    ${slim(K.back, LED + 'reverse', 'plays it backwards', `data-toggle="${q('back')}"`)}
    ${slim(K.grid, LED + 'in time', "on: the loop lasts a whole number of the rack's steps, and every round starts on the beat", `data-toggle="${q('grid')}"`)}
    ${slim(K.tape, LED + 'like tape', 'on: SPEED changes the pitch too, and stopping runs down · off: they are apart', `data-toggle="${q('tape')}"`)}
    ${slim(K.listen, LED + 'listen', 'hear the microphone live, through the effects. Only with headphones: speakers make it howl', 'data-listen aria-pressed="false"')}
    <button class="taperec" title="hold it and talk, let go and it plays · or click: starts, click again: stops" style="${place(L.rec)};${raised(L, 8)}"><span>rec</span></button>
    ${around(L, 'loop', LOOP_ICONS.map(i => `<svg viewBox="0 0 14 11" width="14" height="11" aria-hidden="true"><path d="${i}"/></svg>`), 25)}${around(L, 'keys', KEYS, 24)}${around(L, 'kind', CHARACTERS, 24)}
    ${number('VOICE RECORDER', n, `left:${L.size[0] - 64}px;top:549px`)}`;
  },
  mount(el, inst, host, L) {
    const { p } = inst, $ = s => el.querySelector(s), book = bookOf(inst.opts, host.samples), dev = () => (inst.on() ? inst.dev : null);
    for (const id of ['loop', 'keys', 'kind']) pick(el, inst, id);
    for (const id of ['gap', 'size']) { const k = L.knobs.find(k => k.id === id); el.querySelector(`hb-knob[param$=".${id}"] .lbl`).textContent = k.label; }      // short: they stand under ECHO and ROOM
    const ready = () => { if (!dev()) host.say('press space', 'to start the sound first'); return !!dev(); };
    const tell = how => { if (WHY[how]) host.say(...WHY[how], 3200); };
    const slot = () => book.slots[p.take.base], A = () => p['a' + (p.take.base + 1)], B = () => p['b' + (p.take.base + 1)];

    // ---------- rec ----------
    const rec = $('.taperec'); let down = 0, latched = false;
    const start = async () => { if (!ready()) return; host.focusOn?.(inst.id); const how = await inst.dev.record(); if (how !== 'ok') latched = false; if (how !== 'granted' || !down) tell(how); };
    const busy = () => ['recording', 'asking'].includes(dev()?.state);
    rec.addEventListener('pointerdown', e => {
      if (e.button) return;
      rec.setPointerCapture(e.pointerId);
      if (busy()) { latched = false; down = 0; inst.dev.finish(); return; }
      down = performance.now(); latched = false; start();
    });
    const up = () => { if (!down) return; const held = performance.now() - down; down = 0; if (held < 350) { latched = true; if (busy()) host.say('recording', 'click rec again to stop', 2200); } else inst.dev?.finish(); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) rec.addEventListener(ev, up);
    rec.addEventListener('click', e => { if (e.detail) return; if (busy()) inst.dev.finish(); else { latched = true; start(); } });      // from the keyboard
    // ---------- the other keys ----------
    const playWord = $('[data-toggle$=".play"] .word'), layer = $('[data-layer]'), hear = $('[data-listen]');
    layer.addEventListener('click', async () => { if (!ready()) return; const how = await inst.dev.layer(); if (how === 'ok') host.say('layer', 'it goes on top, round after round · press again to stop', 3200); else tell(how); });
    $('[data-peel]').addEventListener('click', () => { if (dev()?.state === 'layering') return; if (book.peel(p.take.base)) { dev()?.show(); host.changed(); host.say('layer off', `${slot().ids.length - 1} left`, 1800); } else host.say('no layers', 'layer records one', 2000); });
    hear.addEventListener('click', async () => {
      if (!ready()) return;
      const d = inst.dev;
      if (d.listening) d.listen(false);
      else if (p.from.value) host.say('listen is for the microphone', 'something is plugged into IN', 2600);
      else { const how = await d.source(); if (how === 'ok') { d.listen(true); host.say('you hear yourself', 'only with headphones', 2600); } else tell(how); }
    });
    // ---------- takes ----------
    const pads = [...el.querySelectorAll('.cue')], drawn = [];
    const clear = i => {
      if (dev() && dev().state !== 'ready') { host.say('still recording', 'stop that first', 2200); return; }
      if (!book.clear(i)) { host.say('nothing here', `take ${i + 1} is empty already`, 2000); return; }
      p['a' + (i + 1)].set(0, 'ui'); p['b' + (i + 1)].set(1, 'ui'); if (i === p.take.base) p.play.set(0, 'ui');
      dev()?.show(); host.changed(); host.say(`take ${i + 1} cleared`, 'ctrl+z brings it back', 2400);
    };
    pads.forEach((b, i) => {
      b.addEventListener('click', () => { if (dev()?.state === 'layering') { host.say('still recording a layer', 'press layer to stop', 2200); return; } p.take.set(i, 'ui'); if (book.slots[i].mix && host.running && !p.play.base && !dev()?.held.length) p.play.set(1, 'ui'); });
      b.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); clear(i); });
    });
    const paintPads = () => pads.forEach((b, i) => {
      const s = book.slots[i], on = i === p.take.base, key = `${s.version}${s.lost}`;
      b.classList.toggle('on', on);
      if (drawn[i] === key) return;
      drawn[i] = key; b.classList.toggle('unset', !s.mix);
      const say = s.mix ? `take ${i + 1}, ${s.body.toFixed(1)} s${s.ids.length > 1 ? `, ${s.ids.length - 1} on top` : ''} · click: pick it · right click: clear it` : s.lost ? `take ${i + 1} is not on this computer` : `take ${i + 1}: empty · pick it and rec fills it`;
      b.title = say; b.setAttribute('aria-label', say);
      const cx = b.firstChild.getContext('2d'); cx.clearRect(0, 0, 38, 22);
      if (!s.mix) return;
      cx.fillStyle = '#39d7ff';
      for (let x = 0; x < 38; x++) { let m = 0; for (let k = Math.floor(x / 38 * 600); k < (x + 1) / 38 * 600; k++) m = Math.max(m, s.peaks[k] ?? 0); const h = Math.max(1, Math.round(m * 20)); cx.fillRect(x, 11 - h / 2, 1, h); }
    });

    // ---------- the disc ----------
    const disc = $('.tapedisc'), round = () => clamp(slot().body || 2, 1, 4);      // seconds in one turn
    let grip = null, still = 0, shown = 0, spin = 0, then = 0, meter = 0;
    const angle = e => { const r = disc.getBoundingClientRect(); return Math.atan2(e.clientX - r.x - r.width / 2, r.y + r.height / 2 - e.clientY); };
    const where = () => { const d = dev(); if (!d) return still; const s = d.seen; return s.speed ? clamp(s.pos + s.speed * clamp(d.ac.currentTime - s.t, 0, 0.05), 0, slot().body) : s.pos; };
    disc.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault(); disc.focus({ preventScroll: true });
      if (!ready()) return; if (!slot().mix) { tell('empty'); return; }
      disc.setPointerCapture(e.pointerId);
      grip = { a: angle(e), pos: where(), moves: [] }; inst.dev.hand(grip.pos);
    });
    disc.addEventListener('pointermove', e => {
      if (!grip) return;
      const a = angle(e), by = ((a - grip.a + Math.PI) % TAU + TAU) % TAU - Math.PI, sec = by / TAU * round();
      grip.a = a; grip.pos = clamp(grip.pos + sec, 0, slot().body); grip.moves.push([performance.now(), sec]);
      dev()?.hand(grip.pos);
    });
    const drop = () => {
      if (!grip) return;
      const now = performance.now(), last = grip.moves.filter(m => now - m[0] < 90), v = last.length > 1 ? last.reduce((s, m) => s + m[1], 0) / Math.max(0.03, (now - last[0][0]) / 1000) : 0;
      grip = null; dev()?.hand(null, Math.abs(v) > 0.6 ? v : 0);
    };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) disc.addEventListener(ev, drop);
    disc.addEventListener('keydown', e => { const by = { ArrowLeft: -0.1, ArrowRight: 0.1, ArrowDown: -0.1, ArrowUp: 0.1 }[e.key]; if (!by || !slot().mix) return; e.preventDefault(); e.stopPropagation(); dev()?.jump(clamp(where() + by, 0, slot().body)); });
    disc.paint = (cx, w, h, u, now) => {
      const d = dev(), s = slot(), c = w / 2, R = c, k = w / (L.disc.r * 2), T = round(), at = where(), dt = Math.min(0.1, (now - then) / 1000); then = now;
      const recording = d?.state === 'recording', layering = d?.state === 'layering';
      shown = at; meter += ((d && (recording || layering || d.listening) ? d.seen.heard * (recording ? d.gains[p.from.value ? 'rack' : 'mic'] : 1) : 0) - meter) * 0.4;
      cx.clearRect(0, 0, w, h);
      const g = cx.createRadialGradient(c * 0.8, c * 0.7, 0, c, c, R); g.addColorStop(0, '#1b2431'); g.addColorStop(0.6, '#0c1018'); g.addColorStop(1, '#07090e');
      cx.fillStyle = g; cx.beginPath(); cx.arc(c, c, R, 0, TAU); cx.fill();
      if (recording) spin += dt * 1.4;
      const turn = recording ? spin : at / T * TAU, mid = R * 0.66, tall = R * 0.25;
      cx.lineWidth = k * 0.7; cx.strokeStyle = 'rgba(120, 180, 220, .10)';
      for (const r of [0.38, 0.9, 0.96]) { cx.beginPath(); cx.arc(c, c, R * r, 0, TAU); cx.stroke(); }
      // the sound, round the disc: what is under the needle is what you hear
      const N = 180, { a, b } = s.mix ? { a: A().value * s.body, b: B().value * s.body } : { a: 0, b: 0 };
      cx.lineCap = 'round'; cx.lineWidth = k * 1.7;
      for (const inside of [false, true]) {
        cx.strokeStyle = recording ? '#5a2430' : inside ? '#39d7ff' : '#27566b'; cx.beginPath();
        for (let i = 0; i < N; i++) {
          // each stroke belongs to a fixed place on the glass and to the round of the take that is near the needle now
          const own = i / N * T, time = own + Math.round((at - own) / T) * T, ang = (recording ? i / N * TAU : (at - time) / T * TAU) + (recording ? turn : 0);
          const has = s.mix && !recording && time >= 0 && time <= s.body;
          if (!recording && !has && inside) continue;
          if (has && (time >= Math.min(a, b) && time <= Math.max(a, b)) !== inside) continue;
          if (recording && inside) continue;
          const v = has ? s.peaks[Math.min(599, Math.floor(time / s.body * 600))] : 0, l = Math.max(k * 0.6, tall * v), x = Math.sin(ang), y = -Math.cos(ang);
          cx.moveTo(c + x * (mid - l), c + y * (mid - l)); cx.lineTo(c + x * (mid + l), c + y * (mid + l));
        }
        cx.stroke();
      }
      // three marks that show it turning, even with nothing on it
      cx.fillStyle = 'rgba(160, 200, 230, .5)';
      for (let i = 0; i < 3; i++) { const ang = turn + i * TAU / 3; cx.beginPath(); cx.arc(c + Math.sin(ang) * R * 0.32, c - Math.cos(ang) * R * 0.32, k * (i ? 1.2 : 2.2), 0, TAU); cx.fill(); }
      // recording: how much of the time is gone, and how loud it is
      if (recording) { cx.strokeStyle = '#ff4a3d'; cx.lineWidth = k * 3; cx.beginPath(); cx.arc(c, c, R * 0.93, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, d.seen.rec / LONGEST)); cx.stroke(); }
      if (meter > 0.01) { cx.fillStyle = recording || layering ? 'rgba(255, 74, 61, .55)' : 'rgba(57, 215, 255, .4)'; cx.beginPath(); cx.arc(c, c, R * (0.12 + 0.24 * Math.min(1, meter * 1.4)), 0, TAU); cx.fill(); }
      // needle and hub
      cx.strokeStyle = grip ? '#ffffff' : recording || layering ? '#ff4a3d' : '#ffd23f'; cx.lineWidth = k * 1.6; cx.beginPath(); cx.moveTo(c, c - R * 0.98); cx.lineTo(c, c - R * 0.4); cx.stroke();
      cx.fillStyle = '#0a0d13'; cx.beginPath(); cx.arc(c, c, R * 0.24, 0, TAU); cx.fill(); cx.strokeStyle = 'rgba(160, 200, 230, .35)'; cx.lineWidth = k * 0.7; cx.stroke();
      cx.fillStyle = recording ? '#ff8a80' : '#cfe8ff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = `${Math.round(k * 12)}px "vantis label"`;
      cx.fillText(recording ? d.seen.rec.toFixed(1) : s.mix ? at.toFixed(1) : '–', c, c + k * 0.5);
      disc.ariaValueNow = s.body ? Math.round(at / s.body * 100) : 0;
    };

    // ---------- the loop editor ----------
    const wave = $('.tapewave'), LEAST = 0.02, CLOSE = 0.03; let grab = null, touched = 'b', wanted = 0, near = 0, tall = 1, log = [];
    const view = { from: 0, to: 0, of: '' };                  // to = 0: the whole take
    const body = () => slot().body, ends = () => { const d = body(), a = A().base * d, b = B().base * d; return a <= b ? { a, b } : { a: b, b: a }; };
    // one 16th of the rack, in seconds of the take
    const step = () => 15 / host.tempo.value * p.speed.value;
    // where the loop is. IN TIME its length is whole steps: the end gives way
    const setEnds = (a, b) => {
      const d = body(); if (!d) return;
      a = clamp(a, 0, d - LEAST); b = clamp(b, a + LEAST, d);
      if (p.grid.base) b = a + (inSteps(b - a, step(), d - a) ?? b - a);
      A().set(a / d, 'ui'); B().set(b / d, 'ui');
    };
    const frame = () => { const d = body() || 1, of = p.take.base + ':' + d; if (view.of !== of) Object.assign(view, { of, to: 0 }); return view.to ? [view.from, view.to] : [0, d]; };
    const look = (from, wide) => { const d = body(); frame(); if (wide > d * 0.995) view.to = 0; else { view.from = clamp(from, 0, d - wide); view.to = view.from + wide; } };
    const zoom = (k, t, x) => { const [from, to] = frame(), wide = clamp((to - from) * k, 0.01, body()); look(t - (x ?? clamp((t - from) / (to - from), 0.1, 0.9)) * wide, wide); };
    el.querySelectorAll('[data-zoom]').forEach(k => k.addEventListener('click', () => { if (slot().mix) zoom(+k.dataset.zoom, ends()[touched]); else tell('empty'); }));
    // after a change, hear it at once instead of waiting for the round to end: the start from the start, the end from a moment before it
    let soon = 0; const listen = which => { clearTimeout(soon); soon = setTimeout(() => { const { a, b } = ends(); if (!dev() || !p.play.base || grab) return; if (which === 'b' && !p.back.base) { if (b - a > 1) inst.dev.jump(b - 0.7); } else inst.dev.jump(p.back.base ? b - 0.002 : a); }, 200); };
    inst.unsubs.push(() => clearTimeout(soon));
    // the last few milliseconds nobody should have to do by hand: the end goes to the nearest place where the wave runs on into the start
    const refine = () => {
      const { a, b } = ends(), d = body(); if (p.grid.base || p.loop.base !== 1 || b > d - 0.001) return;
      if (Math.abs(b - wanted) > 0.013) wanted = b;
      setEnds(a, seamNear(slot().mix, a, Math.min(wanted, d), Math.min(0.012, (b - a) * 0.05)).b);
    };
    const now0 = () => performance.now(), close = () => { near = performance.now() + 1800; };
    inst.unsubs.push(p.grid.on((v, _, source) => { if (source === 'mod' || source === 'restore' || !v || !body()) return; const { a, b } = ends(); if (inSteps(b - a, step(), body() - a) == null) return; setEnds(a, b); listen('a'); }));
    // a cut: keep = the stretches that stay. The take then plays from its start
    const cut = (keep, level, what) => {
      const i = p.take.base, was = body(), left = keep.reduce((s, [x, y]) => s + y - x, 0);
      if (dev() && dev().state !== 'ready') { host.say('still recording', 'stop that first', 2200); return; }
      if (left < 0.05) { host.say('that is all of it', 'drag across the part to cut out, or press clear take', 3000); return; }
      if (was - left < 0.001) { host.say('all of it is lit', 'drag across the part to keep, then trim', 3000); return; }
      const all = () => { const saved = book.cut(i, keep, level); A().set(0, 'ui'); B().set(1, 'ui'); saved?.then(ok => { if (!ok) host.say('not saved', 'storage is full: it is gone after a reload', 3000); }); };
      if (inst.dev) inst.dev.atOnce(all, null); else all();
      near = 0;
      host.changed(); host.say(what, `${(was - left).toFixed(2)} s less · ctrl+z brings it back`, 2800);
    };
    const onSample = () => { const n = slot().mix.rate, { a, b } = ends(); return [Math.round(a * n) / n, Math.round(b * n) / n]; };
    const DO = {
      home: () => { if (ready()) { const { a, b } = ends(); inst.dev.jump(p.back.base ? b - 0.002 : a); } },
      startHere: () => { const t = where(), { b } = ends(); touched = 'a'; setEnds(t, t > b - LEAST ? body() : b); refine(); close(); },
      endHere: () => { const t = where(), { a } = ends(); touched = 'b'; wanted = t; setEnds(t < a + LEAST ? 0 : a, t); refine(); close(); listen('b'); },
      trim: () => cut([onSample()], true, 'trimmed'),
      out: () => { const [a, b] = onSample(); cut([[0, a], [b, body()]], false, 'cut out'); },
      clear: () => clear(p.take.base),
    };
    el.querySelectorAll('[data-do]').forEach(k => k.addEventListener('click', () => { if (!slot().mix && k.dataset.do !== 'clear') tell('empty'); else DO[k.dataset.do](); }));
    // the mouse: where it is in the picture, 0..1
    const spot = e => { const r = wave.getBoundingClientRect(); return { x: clamp((e.clientX - r.x) / r.width, 0, 1), y: (e.clientY - r.y) / r.height, px: 1 / r.width }; };
    const MAP = 0.89, BAR = 0.225;                            // below: the small map of the whole take · above: the yellow bar over the loop
    const what = e => {
      const { x, y, px } = spot(e), { a, b } = ends(), [from, to] = frame(), t = from + x * (to - from), reach = 10 * px * (to - from), da = Math.abs(t - a), db = Math.abs(t - b);
      if (y > MAP) return 'map';
      if (Math.min(da, db) < reach) return da < db || (da === db && t < a) ? 'a' : 'b';
      return y < BAR && t > a && t < b ? 'bar' : 'new';
    };
    const CURSOR = { a: 'ew-resize', b: 'ew-resize', bar: 'grab', map: 'pointer', new: 'text' };
    const pan = e => { const [from, to] = frame(); look(spot(e).x * body() - (to - from) / 2, to - from); };
    wave.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault(); wave.focus({ preventScroll: true });
      if (!slot().mix) return;
      const [from, to] = frame(), { x } = spot(e); grab = { on: what(e), x, last: x, moved: false, ...ends(), t: from + x * (to - from), wide: to - from, by: 0 };
      if (grab.on === 'a' || grab.on === 'b') { touched = grab.on; close(); }
      wave.setPointerCapture(e.pointerId); if (grab.on === 'map') pan(e);
    });
    wave.addEventListener('pointermove', e => {
      if (!grab) { wave.style.cursor = slot().mix ? CURSOR[what(e)] : ''; return; }
      const { x, px } = spot(e);
      if (!grab.moved && Math.abs(x - grab.x) < 3 * px) return;
      grab.moved = true;
      if (grab.on === 'map') { pan(e); return; }
      grab.by += (x - grab.last) * (e.shiftKey ? 0.12 : 1) * grab.wide; grab.last = x;
      const { a, b, by, t } = grab;
      if (grab.on === 'a') setEnds(Math.min(a + by, b - LEAST), p.grid.base ? Math.min(a + by, b - LEAST) + b - a : b);      // IN TIME the length stays
      else if (grab.on === 'b') setEnds(a, Math.max(b + by, a + LEAST));
      else if (grab.on === 'bar') { const go = clamp(by, -a, body() - b); setEnds(a + go, b + go); }
      else { touched = by < 0 ? 'a' : 'b'; setEnds(Math.min(t, t + by), Math.max(t, t + by)); }
    });
    const letGo = e => {
      const g = grab; grab = null; if (!g || g.on === 'map') return;
      if (!g.moved) { if ((g.on === 'new' || g.on === 'bar') && ready()) inst.dev.jump(g.t); return; }
      if (g.on !== 'a') wanted = ends().b;
      if (!e.shiftKey) refine();
      close(); listen(g.on === 'b' ? 'b' : 'a');
    };
    wave.addEventListener('pointerup', letGo); for (const ev of ['pointercancel', 'lostpointercapture']) wave.addEventListener(ev, () => { grab = null; });
    wave.addEventListener('wheel', e => {
      if (!slot().mix) return;
      e.preventDefault(); e.stopPropagation();
      const [from, to] = frame(), { x } = spot(e); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * 0.0022), from + x * (to - from), x);
    }, { passive: false });
    wave.addEventListener('dblclick', e => { if (slot().mix && what(e) !== 'map') { setEnds(0, body()); near = 0; } });
    const byKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || !slot().mix) return;
      const act = { Enter: () => ready() && p.play.set(p.play.base ? 0 : 1, 'ui'), Home: DO.home, '[': DO.startHere, ']': DO.endHere, Delete: DO.out }[e.key];
      if (act) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) act(); }
      else if (e.currentTarget === wave && /^Arrow(Left|Right)$/.test(e.key)) {
        e.preventDefault(); e.stopPropagation();
        const { a, b } = ends(), by = (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 0.001 : 0.005);
        if (touched === 'a') setEnds(Math.min(a + by, b - LEAST), p.grid.base ? b + by : b);
        else if (p.grid.base) { const now = b - a, dir = Math.sign(by); let to = now; for (let k = 1; k <= 256 && Math.abs(to - now) < 0.001; k++) to = inSteps(Math.max(step(), now + dir * k * step()), step(), body() - a) ?? now; setEnds(a, a + to); }
        else setEnds(a, Math.max(b + by, a + LEAST));
        wanted = ends().b; close(); listen(touched);
      }
    };
    wave.addEventListener('keydown', byKey); disc.addEventListener('keydown', byKey);
    // the lowest and highest point of the wave in each column, kept until the picture shows something else
    const kept = new Map();
    const columns = (name, from, to, n) => {
      const s = slot(), key = [p.take.base, s.key, s.version, from, to, n].join(), had = kept.get(name); if (had?.key === key) return had.out;
      const { l, r, rate } = s.mix, per = (to - from) * rate / n, hop = Math.max(1, Math.floor(per / 50)), out = new Float32Array(n * 2);
      for (let x = 0; x < n; x++) {
        const i0 = Math.floor(from * rate + x * per), i1 = Math.max(i0 + 1, Math.ceil(from * rate + (x + 1) * per)); let lo = 1, hi = -1;
        for (let i = i0; i <= i1; i += hop) { const v = i < 0 || i >= l.length ? 0 : (l[i] + r[i]) / 2; if (v < lo) lo = v; if (v > hi) hi = v; }
        out[x * 2] = lo; out[x * 2 + 1] = hi;
      }
      kept.set(name, { key, out }); return out;
    };
    const say = (key, on) => { if (key.getAttribute('aria-pressed') !== String(on)) key.setAttribute('aria-pressed', on); };
    wave.paint = (cx, w, h) => {
      book.sync(); paintPads();
      const d = dev(), s = slot(), recording = d?.state === 'recording', layering = d?.state === 'layering', lit = '#bff3ff', cyan = '#39d7ff', dim = '#4a86a0', red = '#ff4a3d', top = 14, H = h - top - 1, m = top + Math.floor(H / 2), X = f => 2 + f * (w - 5);
      rec.classList.toggle('on', recording); rec.classList.toggle('asks', d?.state === 'asking'); { const word = recording ? 'stop' : 'rec'; if (rec.firstChild.textContent !== word) rec.firstChild.textContent = word; }
      say(layer, layering); if (playWord.textContent !== (p.play.base ? 'pause' : 'play')) { playWord.textContent = p.play.base ? 'pause' : 'play'; } say(hear, !!d?.listening);
      if (recording) {
        log.push(Math.min(1, d.seen.heard * d.gains[p.from.value ? 'rack' : 'mic'])); if (log.length > w) log.shift();
        cx.fillStyle = red; log.forEach((v, i) => { const l = Math.max(1, Math.round(v * H)); cx.fillRect(w - log.length + i, Math.round(m - l / 2), 1, l); });
        pixelText(cx, 'RECORDING', 2, 1, 1, red); pixelText(cx, latched ? 'CLICK TO STOP' : 'LET GO TO STOP', w - 2, 1, 1, lit, 'right'); return;
      }
      log = [];
      if (!s.mix) {
        const [one, two] = s.lost ? ['NOT ON THIS COMPUTER', 'CLEAR TAKE EMPTIES IT'] : d?.state === 'asking' ? ['ALLOW THE MICROPHONE', 'THEN HOLD REC'] : s.ids.length ? ['LOADING', ''] : [d ? 'HOLD REC AND TALK' : 'PRESS SPACE', d ? 'LET GO AND IT PLAYS' : 'THEN HOLD REC'];
        pixelText(cx, `TAKE ${p.take.base + 1}`, 2, 1, 1, dim); pixelText(cx, p.from.value ? `FROM CH ${p.from.value}` : 'FROM MIC', w - 2, 1, 1, dim, 'right');
        pixelText(cx, one, w >> 1, m - 6, 1, lit, 'center'); pixelText(cx, two, w >> 1, m + 3, 1, dim, 'center'); return;
      }
      const { a, b } = ends(), d0 = s.body, YELLOW = '#ffd23f', now = d?.seen.notes ?? [], len = (b - a) / p.speed.value, steps = (b - a) / step(), fits = p.grid.base && Math.abs(steps - Math.round(steps)) < 0.05, n16 = Math.round(steps);
      pixelText(cx, `TAKE ${p.take.base + 1}${s.ids.length > 1 ? '+' + (s.ids.length - 1) : ''}`, 2, 1, 2, layering ? red : lit);
      const held = grab?.moved && grab.on !== 'map'; if (layering) pixelText(cx, 'LAYERING', w >> 1, 1, 2, red, 'center'); else if (held) pixelText(cx, `${(touched === 'a' ? a : b).toFixed(3)}`, w >> 1, 1, 2, YELLOW, 'center');
      pixelText(cx, fits ? (n16 % 4 ? `${n16} STEP${n16 > 1 ? 'S' : ''}` : `${n16 / 4} BEAT${n16 > 4 ? 'S' : ''}`) : `${len.toFixed(2)}S`, w - 2, 1, 2, fits ? '#8dffb0' : lit, 'right');
      // a quiet take is drawn larger, or there would be nothing to aim at
      if (!held) { let m = 0; for (let k = Math.floor(a / d0 * 600); k < b / d0 * 600; k++) m = Math.max(m, s.peaks[k] ?? 0); tall = Math.min(5, Math.max(1, 0.85 / Math.max(m, 0.01))); }
      const foot = 10, high = h - top - foot - 1, mid = top + 3 + (high >> 1), up = (high >> 1) - 4, gain = up * tall;
      const strokes = (out, x0, n, color) => { for (let x = 0; x < n; x++) { const y0 = Math.max(top + 5, Math.round(mid - out[x * 2 + 1] * gain)), y1 = Math.min(top + high - 1, Math.round(mid - out[x * 2] * gain)); cx.fillStyle = typeof color === 'function' ? color(x) : color; cx.fillRect(x0 + x, y0, 1, Math.max(1, y1 - y0 + 1)); } };
      const heard = shown;
      const [from, to] = frame(), at = t => Math.round((t - from) / (to - from) * (w - 1)), bar = (t, color, y = top, l = high) => { const x = at(t); if (x >= 0 && x < w) { cx.fillStyle = color; cx.fillRect(x, y, 1, l); } };
      const all = book.pieces(p.take.base, { a, b }, p.keys.value);
      if (all) all.forEach(([x, y], i) => { const x0 = Math.max(0, at(x)), x1 = Math.min(w, Math.max(x0 + 1, at(y) - 1)); if (x1 <= x0) return; cx.fillStyle = now.some(t => t >= x && t < y) ? '#1c5a70' : i & 1 ? '#0b2632' : '#0f3341'; cx.fillRect(x0, top, x1 - x0, high); });
      else { cx.fillStyle = '#0b202b'; const x0 = Math.max(0, at(a)), x1 = Math.min(w, at(b)); if (x1 > x0) cx.fillRect(x0, top, x1 - x0, high); }
      const xa = at(a), xb = at(b); strokes(columns('w', from, to, w), 0, w, x => (x >= xa && x <= xb ? (layering ? '#ff8a80' : cyan) : '#1d4152'));
      // the loop: a bar over it (it moves the loop) and an end on either side
      const x0 = Math.max(0, xa), x1 = Math.min(w - 1, xb); cx.fillStyle = grab?.on === 'bar' ? '#ffd23f' : '#8a7226'; if (x1 > x0) cx.fillRect(x0, top, x1 - x0 + 1, 4);
      for (const [t, dir] of [[a, 1], [b, -1]]) { bar(t, YELLOW); const x = at(t); if (x >= 0 && x < w) { cx.fillRect(dir > 0 ? x : x - 4, top, 5, 4); cx.fillRect(dir > 0 ? x : x - 2, mid - 6, 3, 12); } }
      bar(heard, '#ffffff'); for (const t of now) bar(t, '#ffffff', top + 4, high - 8);
      // the map: the whole take, the loop on it, and the part that is in the picture
      const y0 = h - foot + 1, M = f => Math.round(f / d0 * (w - 1));
      cx.fillStyle = '#081620'; cx.fillRect(0, y0, w, foot - 1);
      for (let x = 0; x < w; x++) { const f = x / w * d0, v = s.peaks[Math.floor(x / w * 600)] ?? 0, l = Math.max(1, Math.round(v * (foot - 2))); cx.fillStyle = f >= a && f <= b ? '#2f93b3' : '#1a3a48'; cx.fillRect(x, Math.round(y0 + (foot - 1 - l) / 2), 1, l); }
      if (view.to) { cx.fillStyle = lit; const x0 = M(from), x1 = Math.max(x0 + 2, M(to)); cx.fillRect(x0, y0, x1 - x0, 1); cx.fillRect(x0, h - 1, x1 - x0, 1); cx.fillRect(x0, y0, 1, foot - 1); cx.fillRect(x1, y0, 1, foot - 1); }
      cx.fillStyle = '#ffffff'; cx.fillRect(M(heard), y0, 1, foot - 1);
      // the close-up, on the side away from the hand: the last moments before the end, then the first after the start. Where the wave runs on through the middle, nobody hears the join
      if (p.loop.base === 1 && b - a > 0.05 && ((held && grab.on !== 'bar') || (!grab && now0() < near))) {
        const n = 34, W = CLOSE, X = at(touched === 'a' ? a : b) < w / 2 ? w - 2 * n - 7 : 3, y = top + 6, l = high - 8;
        cx.fillStyle = '#05080c'; cx.fillRect(X - 1, y - 1, 2 * n + 5, l + 2); cx.strokeStyle = YELLOW; cx.lineWidth = 1; cx.strokeRect(X - 0.5, y - 0.5, 2 * n + 4, l + 1);
        strokes(columns('l', b - W, b, n), X + 1, n, cyan); strokes(columns('r', a, a + W, n), X + n + 2, n, '#9be9ff'); cx.fillStyle = YELLOW; cx.fillRect(X + n + 1, y, 1, l);
        pixelText(cx, 'END', X + n - 1, y + l - 6, 1, YELLOW, 'right'); pixelText(cx, 'START', X + n + 4, y + l - 6, 1, YELLOW);
      }
    };
  },
});
