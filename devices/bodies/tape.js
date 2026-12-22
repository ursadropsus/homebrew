// VOICE RECORDER: black glass by Vantis Orbital. A disc that turns as the take plays, with the take's own sound drawn round it: hold it
// and it stops, turn it and you scratch, throw it and it spins. REC: hold and talk, or click once to start and once to stop.
// The LOOP EDITOR: a view of the whole take, of the loop, or of the JOIN, where the loop's end stands right beside its start. Moving the
// yellow ends changes nothing in the recording; the row of cuts below does, and undo brings it back.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { pixelText } from '../../kit/kit.js';
import { bookOf, CHARACTERS, KEYS, LONGEST, seamNear, TAKES } from '../tape.js';

const LOOP_ICONS = ['M1.5 5.5H11.5M8.5 2.5L11.5 5.5L8.5 8.5', 'M3 2.5H10A2.5 3 0 0 1 10 8.5H4M6 6.5L4 8.5L6 10.5', 'M1.5 5.5H12.5M4 3L1.5 5.5L4 8M10 3L12.5 5.5L10 8'];
const slim = (q, html, tip, extra) => `<button class="slim" ${extra} title="${tip}" style="${place(q)}">${html}</button>`;
const icon = (d, name = '') => `<svg class="ico ${name}" viewBox="0 0 14 12" width="14" height="12" aria-hidden="true"><path d="${d}"/></svg>`;
const LED = '<span class="led"></span>', TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WHY = { full: ['six takes already', 'right click a take to clear it'], refused: ['no microphone', 'allow it in the browser: the sign beside the address'], none: ['no microphone found', 'plug one in, or plug a sound into IN'], loop: ["can't record that", 'the recorder itself plays into it'],
  granted: ['microphone ready', 'hold rec and talk'], empty: ['no take yet', 'record one first'], thick: ['that is thick enough', 'seven layers is the most'] };

export default await makeBody('tape', [28, 20], {
  extra: (L, n, q) => {
    const K = L.keys, d = L.disc;
    return `<hb-screen class="tapedisc" tabindex="0" role="slider" aria-label="the disc: where the take is" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" title="hold it: it stops · turn it: scratch · throw it: it spins · arrow keys: a little back or on" style="left:${d.x - d.r}px;top:${d.y - d.r}px;width:${d.r * 2}px;height:${d.r * 2}px"></hb-screen>
    <hb-screen class="tapewave" px="2" tabindex="0" aria-label="loop editor" title="drag a yellow end: trim (shift: finer) · drag inside: move the whole loop · click: go there · wheel: zoom · double click: the whole take · keys: [ and ] put the ends here, arrows nudge, enter pauses, delete cuts out" style="${place(L.screen)}"></hb-screen>
    ${Array.from({ length: TAKES }, (_, i) => `<button class="cue unset" data-i="${i}" style="left:${L.pads.x + i * L.pads.step}px;top:${L.pads.y}px;width:${L.pads.w}px;height:${L.pads.h}px"><canvas width="38" height="22"></canvas><i>${i + 1}</i></button>`).join('')}
    ${slim(K.home, icon('M3.5 2V10M12 2L5.5 6L12 10Z'), 'back to where the loop starts', 'data-do="home"')}
    ${slim(K.play, `${LED}${icon('M4 2L12 6L4 10Z', 'go')}${icon('M4.5 2V10M10.5 2V10', 'halt')}<span class="word">play</span>`, 'plays the picked take, and pauses it: it goes on from the same place', `data-toggle="${q('play')}"`)}
    ${slim(K.layer, LED + '<span class="word">layer</span>', 'record on top while it plays round and round: press to start, press to stop', 'data-layer')}
    ${slim(K.peel, 'take off', 'takes the last layer off again', 'data-peel')}
    ${[['all', 'the whole take'], ['loop', 'just the loop, as large as it goes'], ['join', "the loop's end beside its start, close up: drag either side until the wave runs on through the middle"]].map(([v, t]) => slim(K[v], v, t, `data-view="${v}" aria-pressed="false"`)).join('')}
    ${slim(K.startHere, 'start here', 'the loop starts where the take is now. Works while it plays, too', 'data-do="startHere"')}${slim(K.endHere, 'end here', 'the loop ends where the take is now. Works while it plays, too', 'data-do="endHere"')}
    ${[['startLess', 'the start', -1], ['startMore', 'the start', 1], ['endLess', 'the end', -1], ['endMore', 'the end', 1]].map(([k, t, d]) => slim(K[k], icon(d < 0 ? 'M9 2L4 6L9 10Z' : 'M5 2L10 6L5 10Z'), `${t} 10 ms ${d < 0 ? 'earlier' : 'later'} · shift: 1 ms · hold: goes on`, `data-nudge="${k.startsWith('start') ? 'a' : 'b'}${d}"`)).join('')}
    ${slim(K.half, '1/2', 'the loop half as long', 'data-do="half"')}${slim(K.fit, 'fit to beat', 'moves the end so that the loop lasts a whole number of steps at the tempo of the rack', 'data-do="fit"')}${slim(K.twice, 'x2', 'the loop twice as long', 'data-do="twice"')}
    ${slim(K.smooth, 'smooth', 'looks for a place near the end where the wave fits the start, so the join is not heard', 'data-do="smooth"')}
    ${slim(K.before, 'cut before', 'takes away everything before the start · ctrl+z brings it back', 'data-do="before"')}${slim(K.out, 'cut out', 'takes away what is between the two ends and joins up the rest · ctrl+z brings it back', 'data-do="out"')}${slim(K.after, 'cut after', 'takes away everything after the end · ctrl+z brings it back', 'data-do="after"')}
    ${slim(K.keep, 'keep loop', 'takes away everything but the loop · ctrl+z brings it back', 'data-do="keep"')}${slim(K.copy, 'copy to new take', 'the loop as a take of its own, in the next empty place', 'data-do="copy"')}
    ${slim(K.back, LED + 'reverse', 'plays it backwards', `data-toggle="${q('back')}"`)}
    ${slim(K.grid, LED + 'in time', "on: every round starts on the rack's beat, and lasts a whole number of steps", `data-toggle="${q('grid')}"`)}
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
    pads.forEach((b, i) => {
      b.addEventListener('click', () => { if (dev()?.state === 'layering') { host.say('still recording a layer', 'press layer to stop', 2200); return; } p.take.set(i, 'ui'); if (book.slots[i].mix && host.running && !p.play.base && !dev()?.held.length) p.play.set(1, 'ui'); });
      b.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); if (dev()?.state === 'layering' || !book.clear(i)) return; p['a' + (i + 1)].set(0, 'ui'); p['b' + (i + 1)].set(1, 'ui'); dev()?.show(); host.changed(); host.say(`take ${i + 1} cleared`, 'ctrl+z brings it back', 2400); });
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
    const wave = $('.tapewave'), LEAST = 0.02; let view = { mode: 'all', from: 0, to: 1, wide: 0.05 }, grab = null, touched = 'b', log = [];
    const body = () => slot().body, ends = () => { const d = body(), a = A().base * d, b = B().base * d; return a <= b ? { a, b } : { a: b, b: a }; };
    const setEnds = (a, b) => { const d = body(); if (!d) return; a = clamp(a, 0, d - LEAST); b = clamp(b, a + LEAST, d); A().set(a / d, 'ui'); B().set(b / d, 'ui'); };
    const frame = () => {                                      // the stretch of the take in the picture
      const d = body() || 1, { a, b } = ends();
      if (view.mode === 'all') return [0, d];
      if (view.mode === 'loop' && !grab) { const air = (b - a) * 0.06; view.from = Math.max(0, a - air); view.to = Math.min(d, b + air); }
      return [clamp(view.from, 0, d - 0.01), clamp(view.to, view.from + 0.01, d)];
    };
    const show = mode => { view.mode = mode; el.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === mode)); };
    el.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
    show('all');
    // after the end was moved close up, hear the join soon instead of waiting for a whole round
    let soon = 0; const hearJoin = () => { clearTimeout(soon); soon = setTimeout(() => { const { a, b } = ends(); if (view.mode === 'join' && dev() && p.play.base && b - a > 1 && !p.back.base) inst.dev.jump(b - 0.5); }, 220); };
    inst.unsubs.push(() => clearTimeout(soon));
    const move = (which, by) => { const { a, b } = ends(); touched = which; if (which === 'a') setEnds(Math.min(a + by, b - LEAST), b); else setEnds(a, Math.max(b + by, a + LEAST)); hearJoin(); };
    // nudging: once, or on and on while held
    el.querySelectorAll('[data-nudge]').forEach(k => {
      let timer = 0; const which = k.dataset.nudge[0], way = +k.dataset.nudge.slice(1), once = e => slot().mix && move(which, way * (e.shiftKey ? 0.001 : 0.01)), stop = () => { clearTimeout(timer); timer = 0; };
      k.addEventListener('pointerdown', e => { if (e.button) return; if (!slot().mix) { tell('empty'); return; } once(e); const again = () => { once(e); timer = setTimeout(again, 55); }; timer = setTimeout(again, 380); });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) k.addEventListener(ev, stop);
      k.addEventListener('click', e => { if (!e.detail) once(e); }); inst.unsubs.push(stop);
    });
    // a cut: keep = the stretches that stay; then where the ends are, and how much further on the take plays (null: from the start)
    const cut = (keep, a, b, shift, what) => {
      const i = p.take.base, was = body(), left = keep.reduce((s, [x, y]) => s + y - x, 0);
      if (dev() && dev().state !== 'ready') { host.say('still recording', 'stop that first', 2200); return; }
      if (left < 0.05) { host.say('nothing would be left', 'right click a take to clear it', 2600); return; }
      if (was - left < 0.001) { host.say('nothing to cut', 'move the yellow ends first', 2400); return; }
      const all = () => { const saved = book.cut(i, keep), d = body(); A().set(clamp(a / d, 0, 1), 'ui'); B().set(b == null ? 1 : clamp(b / d, 0, 1), 'ui'); saved?.then(ok => { if (!ok) host.say('not saved', 'storage is full: it is gone after a reload', 3000); }); };
      if (inst.dev) inst.dev.atOnce(all, shift); else all();
      if (view.mode === 'free') show('all');
      host.changed(); host.say(what, `${(was - left).toFixed(2)} s less · ctrl+z brings it back`, 2800);
    };
    const DO = {
      home: () => { if (ready()) { const { a, b } = ends(); inst.dev.jump(p.back.base ? b - 0.002 : a); } },
      startHere: () => { const t = where(), { b } = ends(); touched = 'a'; setEnds(t, t > b - LEAST ? body() : b); host.say('start', `${ends().a.toFixed(3)} s`, 1600); },
      endHere: () => { const t = where(), { a } = ends(); touched = 'b'; setEnds(t < a + LEAST ? 0 : a, t); hearJoin(); host.say('end', `${ends().b.toFixed(3)} s`, 1600); },
      half: () => { const { a, b } = ends(); setEnds(a, a + (b - a) / 2); hearJoin(); },
      twice: () => { const { a, b } = ends(); if (a + 2 * (b - a) > body() + 0.001) { host.say('the take is too short', 'for twice as long', 2200); return; } setEnds(a, a + 2 * (b - a)); hearJoin(); },
      fit: () => { if (!ready()) return; const f = inst.dev.fit(); if (!f) { host.say('too short', 'not even one step at this tempo', 2400); return; } setEnds(ends().a, f.b); hearJoin(); host.say('fits the beat', f.steps % 4 ? `${f.steps} steps` : f.steps === 4 ? 'one beat' : `${f.steps / 4} beats`, 2200); },
      smooth: () => { const { a, b } = ends(), f = seamNear(slot().mix, a, b, Math.min(p.grid.base ? 0.012 : 0.06, (b - a) * 0.1)); setEnds(a, f.b); hearJoin(); host.say(f.like > 0.8 ? 'smooth' : 'as smooth as it gets', f.like > 0.8 ? `the end moved ${Math.round((f.b - b) * 1000)} ms` : 'turn up CROSSFADE for the rest', 2600); },
      before: () => { const { a, b } = onSample(ends()); cut([[a, body()]], 0, b - a, -a, 'cut before'); },
      after: () => { const { a, b } = onSample(ends()); cut([[0, b]], a, null, 0, 'cut after'); },
      keep: () => { const { a, b } = onSample(ends()); cut([[a, b]], 0, null, -a, 'only the loop'); },
      out: () => { const { a, b } = onSample(ends()); cut([[0, a], [b, body()]], 0, null, null, 'cut out'); },
      copy: () => { const to = book.slots.findIndex(s => !s.ids.length), { a, b } = onSample(ends()); if (to < 0) { tell('full'); return; } book.cut(p.take.base, [[a, b]], to); p['a' + (to + 1)].set(0, 'ui'); p['b' + (to + 1)].set(1, 'ui'); host.changed(); host.say(`copied to take ${to + 1}`, `${(b - a).toFixed(2)} s`, 2400); },
    };
    const onSample = ({ a, b }) => { const n = slot().mix.rate; return { a: Math.round(a * n) / n, b: Math.round(b * n) / n }; };
    el.querySelectorAll('[data-do]').forEach(k => k.addEventListener('click', () => { if (!slot().mix) tell('empty'); else DO[k.dataset.do](); }));
    // the mouse: where it is in the picture, 0..1
    const spot = e => { const r = wave.getBoundingClientRect(); return { x: clamp((e.clientX - r.x) / r.width, 0, 1), y: (e.clientY - r.y) / r.height, px: 1 / r.width }; };
    const MAP = 0.87;                                         // below this: the small map of the whole take
    const what = e => {
      const { x, y, px } = spot(e), { a, b } = ends();
      if (view.mode === 'join') return x < 0.5 ? 'joinB' : 'joinA';
      if (y > MAP) return 'map';
      const [from, to] = frame(), t = from + x * (to - from), near = 10 * px * (to - from), da = Math.abs(t - a), db = Math.abs(t - b);
      if (Math.min(da, db) < near) return da < db || (da === db && t < a) ? 'a' : 'b';
      return t > a && t < b ? 'loop' : 'out';
    };
    const CURSOR = { a: 'ew-resize', b: 'ew-resize', joinA: 'grab', joinB: 'grab', map: 'pointer' };
    wave.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault(); wave.focus({ preventScroll: true });
      if (!slot().mix) return;
      const [from, to] = frame(); grab = { on: what(e), x: spot(e).x, last: spot(e).x, moved: false, ...ends(), from, to, by: 0 };
      if (grab.on === 'a' || grab.on === 'b') touched = grab.on;
      wave.setPointerCapture(e.pointerId); if (grab.on === 'map') pan(e);
    });
    const pan = e => { const { x } = spot(e), d = body(), half = (grab.to - grab.from) / 2; if (half * 2 > d - 0.002) return; show('free'); const c = clamp(x * d, half, d - half); view.from = c - half; view.to = c + half; };
    wave.addEventListener('pointermove', e => {
      if (!grab) { wave.style.cursor = slot().mix ? CURSOR[what(e)] ?? '' : ''; return; }
      const { x, px } = spot(e), join = grab.on.startsWith('join');
      if (!grab.moved && Math.abs(x - grab.x) < 3 * px) return;
      grab.moved = true;
      if (grab.on === 'map') { pan(e); return; }
      grab.by += (x - grab.last) * (e.shiftKey ? 0.12 : 1) * (join ? view.wide * 2 : grab.to - grab.from); grab.last = x;
      const { a, b, by } = grab, d = body();
      if (grab.on === 'a') setEnds(Math.min(a + by, b - LEAST), b);
      else if (grab.on === 'b') setEnds(a, Math.max(b + by, a + LEAST));
      else if (grab.on === 'joinB') { touched = 'b'; setEnds(a, Math.max(b - by, a + LEAST)); hearJoin(); }        // the wave moves with the hand, so the end goes the other way
      else if (grab.on === 'joinA') { touched = 'a'; setEnds(Math.min(a - by, b - LEAST), b); hearJoin(); }
      else if (grab.on === 'loop') { const go = clamp(by, -a, d - b); setEnds(a + go, b + go); }
    });
    const letGo = () => { const g = grab; grab = null; if (g && !g.moved && (g.on === 'loop' || g.on === 'out') && ready()) inst.dev.jump(g.from + g.x * (g.to - g.from)); };
    wave.addEventListener('pointerup', letGo); for (const ev of ['pointercancel', 'lostpointercapture']) wave.addEventListener(ev, () => { grab = null; });
    wave.addEventListener('wheel', e => {
      if (!slot().mix) return;
      e.preventDefault(); e.stopPropagation();
      const k = Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * 0.0022), d = body();
      if (view.mode === 'join') { view.wide = clamp(view.wide * k, 0.004, 0.5); return; }
      const [from, to] = frame(), { x } = spot(e), t = from + x * (to - from), wide = clamp((to - from) * k, 0.01, d);
      if (wide > d * 0.995) { show('all'); return; }
      show('free'); view.from = clamp(t - x * wide, 0, d - wide); view.to = view.from + wide;
    }, { passive: false });
    wave.addEventListener('dblclick', e => { if (slot().mix && what(e) !== 'map' && view.mode !== 'join') setEnds(0, body()); });
    const byKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || !slot().mix) return;
      const act = { Enter: () => ready() && p.play.set(p.play.base ? 0 : 1, 'ui'), Home: DO.home, '[': DO.startHere, ']': DO.endHere, Delete: DO.out }[e.key];
      if (act) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) act(); }
      else if (e.currentTarget === wave && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); move(touched, (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 0.001 : 0.01)); }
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
    wave.paint = (cx, w, h) => {
      book.sync(); paintPads();
      const d = dev(), s = slot(), recording = d?.state === 'recording', layering = d?.state === 'layering', lit = '#bff3ff', cyan = '#39d7ff', dim = '#4a86a0', red = '#ff4a3d', top = 14, H = h - top - 1, m = top + Math.floor(H / 2), X = f => 2 + f * (w - 5);
      rec.classList.toggle('on', recording); rec.classList.toggle('asks', d?.state === 'asking'); rec.firstChild.textContent = recording ? 'stop' : 'rec';
      layer.setAttribute('aria-pressed', layering); if (playWord.textContent !== (p.play.base ? 'pause' : 'play')) { playWord.textContent = p.play.base ? 'pause' : 'play'; } hear.setAttribute('aria-pressed', !!d?.listening);
      if (recording) {
        log.push(Math.min(1, d.seen.heard * d.gains[p.from.value ? 'rack' : 'mic'])); if (log.length > w) log.shift();
        cx.fillStyle = red; log.forEach((v, i) => { const l = Math.max(1, Math.round(v * H)); cx.fillRect(w - log.length + i, Math.round(m - l / 2), 1, l); });
        pixelText(cx, 'RECORDING', 2, 1, 1, red); pixelText(cx, latched ? 'CLICK TO STOP' : 'LET GO TO STOP', w - 2, 1, 1, lit, 'right'); return;
      }
      log = [];
      if (!s.mix) {
        const [one, two] = s.lost ? ['NOT ON THIS COMPUTER', 'RIGHT CLICK CLEARS IT'] : d?.state === 'asking' ? ['ALLOW THE MICROPHONE', 'THEN HOLD REC'] : s.ids.length ? ['LOADING', ''] : [d ? 'HOLD REC AND TALK' : 'PRESS SPACE', d ? 'LET GO AND IT PLAYS' : 'THEN HOLD REC'];
        pixelText(cx, `TAKE ${p.take.base + 1}`, 2, 1, 1, dim); pixelText(cx, p.from.value ? `FROM CH ${p.from.value}` : 'FROM MIC', w - 2, 1, 1, dim, 'right');
        pixelText(cx, one, w >> 1, m - 6, 1, lit, 'center'); pixelText(cx, two, w >> 1, m + 3, 1, dim, 'center'); return;
      }
      const { a, b } = ends(), d0 = s.body, YELLOW = '#ffd23f', now = d?.seen.notes ?? [], len = (b - a) / p.speed.value, beats = len / (60 / host.tempo.value), whole = Math.abs(beats * 4 - Math.round(beats * 4)) < 0.012 && beats > 0.2;
      pixelText(cx, `TAKE ${p.take.base + 1}${s.ids.length > 1 ? ' +' + (s.ids.length - 1) : ''}`, 2, 1, 1, lit);
      pixelText(cx, `${beats.toFixed(2)} BEATS`, 2, 7, 1, whole ? '#8dffb0' : lit);
      if (layering) pixelText(cx, 'LAYERING', w >> 1, 1, 2, red, 'center'); else pixelText(cx, `${a.toFixed(3)}-${b.toFixed(3)}`, w >> 1, 1, 2, YELLOW, 'center');
      pixelText(cx, `${len.toFixed(2)}S`, w - 2, 1, 2, whole ? '#8dffb0' : lit, 'right');
      const foot = 10, high = h - top - foot - 1, mid = top + (high >> 1), up = (high >> 1) - 1, gain = 0.96 * up;
      const strokes = (out, x0, n, color) => { for (let x = 0; x < n; x++) { const y0 = Math.round(mid - out[x * 2 + 1] * gain), y1 = Math.round(mid - out[x * 2] * gain); cx.fillStyle = typeof color === 'function' ? color(x) : color; cx.fillRect(x0 + x, y0, 1, Math.max(1, y1 - y0 + 1)); } };
      const heard = shown;
      if (view.mode === 'join') {
        // left: the last moments before the end · right: the first after the start. Where the wave goes on through the middle, nobody hears the loop
        const n = (w >> 1) - 1, W = view.wide, fade = p.seam.value > 0.0065 ? Math.min(p.seam.value, 0.45 * (b - a)) / W * n : 0;
        if (fade) { cx.fillStyle = '#0f3341'; cx.fillRect(n + 1, top, Math.min(n, fade), high); }
        strokes(columns('l', b - W, b, n), 0, n, layering ? '#ff8a80' : cyan); strokes(columns('r', a, a + W, n), n + 1, n, '#9be9ff');
        cx.fillStyle = YELLOW; cx.fillRect(n, top, 1, high);
        cx.fillStyle = '#ffffff'; if (heard > b - W && heard <= b) cx.fillRect(Math.round((heard - b + W) / W * n), top, 1, high); if (heard >= a && heard < a + W) cx.fillRect(n + 1 + Math.round((heard - a) / W * n), top, 1, high);
        pixelText(cx, `${Math.round(W * 1000)} MS`, 2, h - 7, 1, dim); pixelText(cx, 'END', n - 2, h - 7, 1, YELLOW, 'right'); pixelText(cx, 'START', n + 4, h - 7, 1, YELLOW); return;
      }
      const [from, to] = frame(), at = t => Math.round((t - from) / (to - from) * (w - 1)), bar = (t, color, y = top, l = high) => { const x = at(t); if (x >= 0 && x < w) { cx.fillStyle = color; cx.fillRect(x, y, 1, l); } };
      const all = book.pieces(p.take.base, { a, b }, p.keys.value);
      if (all) all.forEach(([x, y], i) => { const x0 = Math.max(0, at(x)), x1 = Math.min(w, Math.max(x0 + 1, at(y) - 1)); if (x1 <= x0) return; cx.fillStyle = now.some(t => t >= x && t < y) ? '#1c5a70' : i & 1 ? '#0b2632' : '#0f3341'; cx.fillRect(x0, top, x1 - x0, high); });
      else { cx.fillStyle = '#0b202b'; const x0 = Math.max(0, at(a)), x1 = Math.min(w, at(b)); if (x1 > x0) cx.fillRect(x0, top, x1 - x0, high); }
      const xa = at(a), xb = at(b); strokes(columns('w', from, to, w), 0, w, x => (x >= xa && x <= xb ? (layering ? '#ff8a80' : cyan) : '#1d4152'));
      for (const [t, dir] of [[a, 1], [b, -1]]) { bar(t, YELLOW); const x = at(t); if (x >= 0 && x < w) for (const y of [top, top + high - 3]) cx.fillRect(dir > 0 ? x : x - 3, y, 4, 3); }
      bar(heard, '#ffffff'); for (const t of now) bar(t, '#ffffff', top + 4, high - 8);
      // the map: the whole take, the loop on it, and the part that is in the picture
      const y0 = h - foot + 1, M = f => Math.round(f / d0 * (w - 1));
      cx.fillStyle = '#081620'; cx.fillRect(0, y0, w, foot - 1);
      for (let x = 0; x < w; x++) { const f = x / w * d0, v = s.peaks[Math.floor(x / w * 600)] ?? 0, l = Math.max(1, Math.round(v * (foot - 2))); cx.fillStyle = f >= a && f <= b ? '#2f93b3' : '#1a3a48'; cx.fillRect(x, Math.round(y0 + (foot - 1 - l) / 2), 1, l); }
      if (view.mode !== 'all') { cx.fillStyle = lit; const x0 = M(from), x1 = Math.max(x0 + 2, M(to)); cx.fillRect(x0, y0, x1 - x0, 1); cx.fillRect(x0, h - 1, x1 - x0, 1); cx.fillRect(x0, y0, 1, foot - 1); cx.fillRect(x1, y0, 1, foot - 1); }
      cx.fillStyle = '#ffffff'; cx.fillRect(M(heard), y0, 1, foot - 1);
    };
  },
});
