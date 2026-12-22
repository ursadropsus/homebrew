// VOICE RECORDER: black glass by Vantis Orbital. A disc that turns as the take plays, with the take's own sound drawn round it: hold it
// and it stops, turn it and you scratch, throw it and it spins. REC: hold and talk, or click once to start and once to stop.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { pixelText } from '../../kit/kit.js';
import { bookOf, CHARACTERS, KEYS, LONGEST, TAKES } from '../tape.js';

const LOOP_ICONS = ['M1.5 5.5H11.5M8.5 2.5L11.5 5.5L8.5 8.5', 'M3 2.5H10A2.5 3 0 0 1 10 8.5H4M6 6.5L4 8.5L6 10.5', 'M1.5 5.5H12.5M4 3L1.5 5.5L4 8M10 3L12.5 5.5L10 8'];
const slim = (q, html, tip, extra) => `<button class="slim" ${extra} title="${tip}" style="${place(q)}">${html}</button>`;
const LED = '<span class="led"></span>', TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WHY = { full: ['six takes already', 'right click a take to clear it'], refused: ['no microphone', 'allow it in the browser: the sign beside the address'], none: ['no microphone found', 'plug one in, or plug a sound into IN'], loop: ["can't record that", 'the recorder itself plays into it'],
  granted: ['microphone ready', 'hold rec and talk'], empty: ['no take yet', 'record one first'], thick: ['that is thick enough', 'seven layers is the most'] };

export default await makeBody('tape', [22, 17], {
  extra: (L, n, q) => {
    const K = L.keys, d = L.disc;
    return `<hb-screen class="tapedisc" tabindex="0" role="slider" aria-label="the disc: where the take is" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" title="hold it: it stops · turn it: scratch · throw it: it spins · arrow keys: a little back or on" style="left:${d.x - d.r}px;top:${d.y - d.r}px;width:${d.r * 2}px;height:${d.r * 2}px"></hb-screen>
    <hb-screen class="tapewave" px="2" title="drag an end to trim the take · click: go there · double click: the whole take again" style="${place(L.screen)}"></hb-screen>
    ${Array.from({ length: TAKES }, (_, i) => `<button class="cue unset" data-i="${i}" style="left:${L.pads.x + i * L.pads.step}px;top:${L.pads.y}px;width:${L.pads.w}px;height:${L.pads.h}px"><canvas width="38" height="22"></canvas><i>${i + 1}</i></button>`).join('')}
    ${slim(K.play, LED + 'play', 'plays the picked take', `data-toggle="${q('play')}"`)}
    ${slim(K.layer, LED + '<span class="word">layer</span>', 'record on top while it plays round and round: press to start, press to stop', 'data-layer')}
    ${slim(K.peel, 'take off', 'takes the last layer off again', 'data-peel')}
    ${slim(K.back, LED + 'reverse', 'plays it backwards', `data-toggle="${q('back')}"`)}
    ${slim(K.grid, LED + 'in time', "on: every round starts on the rack's beat, and lasts a whole number of steps", `data-toggle="${q('grid')}"`)}
    ${slim(K.tape, LED + 'like tape', 'on: SPEED changes the pitch too, and stopping runs down · off: they are apart', `data-toggle="${q('tape')}"`)}
    ${slim(K.listen, LED + 'listen', 'hear the microphone live, through the effects. Only with headphones: speakers make it howl', 'data-listen aria-pressed="false"')}
    <button class="taperec" title="hold it and talk, let go and it plays · or click: starts, click again: stops" style="${place(L.rec)};${raised(L, 9)}"><span>rec</span></button>
    ${around(L, 'loop', LOOP_ICONS.map(i => `<svg viewBox="0 0 14 11" width="14" height="11" aria-hidden="true"><path d="${i}"/></svg>`), 25)}${around(L, 'keys', KEYS, 24)}${around(L, 'kind', CHARACTERS, 24)}
    ${number('VOICE RECORDER', n, `left:${L.size[0] - 70}px;top:463px`)}`;
  },
  mount(el, inst, host, L) {
    const { p } = inst, $ = s => el.querySelector(s), book = bookOf(inst.opts, host.samples), dev = () => (inst.on() ? inst.dev : null);
    for (const id of ['loop', 'keys', 'kind']) pick(el, inst, id);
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
    const layer = $('[data-layer]'), hear = $('[data-listen]');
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

    // ---------- the long view: trim, pieces, words ----------
    const wave = $('.tapewave'); let edge = null, log = [];
    const frac = e => { const r = wave.getBoundingClientRect(); return clamp((e.clientX - r.x - 4) / (r.width - 8), 0, 1); }, near = e => { const x = frac(e), da = Math.abs(x - A().base), db = Math.abs(x - B().base); return Math.min(da, db) > 0.035 ? null : da < db || (da === db && x < A().base) ? 'a' : 'b'; };
    wave.addEventListener('pointerdown', e => {
      if (e.button || !slot().mix) return;
      e.preventDefault(); edge = near(e);
      if (edge) wave.setPointerCapture(e.pointerId); else if (ready()) inst.dev.jump(frac(e) * slot().body);
    });
    wave.addEventListener('pointermove', e => {
      if (!edge) { wave.style.cursor = slot().mix && near(e) ? 'ew-resize' : ''; return; }
      const least = 0.03 / slot().body, x = frac(e);
      if (edge === 'a') A().set(Math.min(x, B().base - least), 'ui'); else B().set(Math.max(x, A().base + least), 'ui');
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) wave.addEventListener(ev, () => { edge = null; });
    wave.addEventListener('dblclick', () => { if (!slot().mix) return; A().set(0, 'ui'); B().set(1, 'ui'); });
    wave.paint = (cx, w, h) => {
      book.sync(); paintPads();
      const d = dev(), s = slot(), recording = d?.state === 'recording', layering = d?.state === 'layering', lit = '#bff3ff', cyan = '#39d7ff', dim = '#2b6076', red = '#ff4a3d', top = 9, H = h - top - 1, m = top + Math.floor(H / 2), X = f => 2 + f * (w - 5);
      rec.classList.toggle('on', recording); rec.classList.toggle('asks', d?.state === 'asking'); rec.firstChild.textContent = recording ? 'stop' : 'rec';
      layer.setAttribute('aria-pressed', layering); hear.setAttribute('aria-pressed', !!d?.listening);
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
      const a = Math.min(A().value, B().value), b = Math.max(A().value, B().value), all = book.pieces(p.take.base, { a: a * s.body, b: b * s.body }, p.keys.value), now = d?.seen.notes ?? [];
      if (all) all.forEach(([x, y], i) => { const x0 = Math.round(X(x / s.body)), x1 = Math.max(x0 + 1, Math.round(X(y / s.body)) - 1), on = now.some(t => t >= x && t < y); cx.fillStyle = on ? '#1c5a70' : i & 1 ? '#0b2632' : '#0f3341'; cx.fillRect(x0, top, x1 - x0, H); });
      for (let x = 0; x < w - 4; x++) { let v = 0; for (let k = Math.floor(x / (w - 4) * 600); k < (x + 1) / (w - 4) * 600; k++) v = Math.max(v, s.peaks[k] ?? 0); const f = x / (w - 4), l = Math.max(1, Math.round(v * H)); cx.fillStyle = f >= a && f <= b ? (layering ? '#ff8a80' : cyan) : '#1d4152'; cx.fillRect(x + 2, Math.round(m - l / 2), 1, l); }
      cx.fillStyle = '#ffd23f'; for (const [f, dir] of [[a, 1], [b, -1]]) { const x = Math.round(X(f)); cx.fillRect(x, top, 1, H); cx.fillRect(dir > 0 ? x : x - 2, top, 3, 2); cx.fillRect(dir > 0 ? x : x - 2, top + H - 2, 3, 2); }
      cx.fillStyle = '#ffffff'; cx.fillRect(Math.round(X(shown / s.body)), top, 1, H); for (const t of now) cx.fillRect(Math.round(X(t / s.body)), top + 3, 1, H - 6);
      const len = (b - a) * s.body / p.speed.value, steps = d && p.grid.value ? d.steps() : 0;
      pixelText(cx, `TAKE ${p.take.base + 1}${s.ids.length > 1 ? ' +' + (s.ids.length - 1) : ''}`, 2, 1, 1, lit);
      pixelText(cx, layering ? 'LAYER' : all ? `${all.length} ${p.keys.value === 1 ? 'WORDS' : 'PIECES'}` : '', (w >> 1) + 6, 1, 1, layering ? red : cyan, 'center');
      pixelText(cx, steps ? (steps % 4 ? `${steps}/16` : `${steps / 4} BEAT${steps > 4 ? 'S' : ''}`) : `${len.toFixed(1)}S`, w - 2, 1, 1, steps ? '#ffd23f' : lit, 'right');
    };
  },
});
